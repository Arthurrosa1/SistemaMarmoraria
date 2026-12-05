from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import joinedload

from ..deps import DbSession, UsuarioAtual, obter_ou_404
from ..models import ItemEstoque, MovimentacaoEstoque, TipoMovimentacao
from ..schemas import ItemEstoqueOut, ItemEstoqueUpdate, MovimentacaoIn, MovimentacaoOut

router = APIRouter(prefix="/estoque", tags=["estoque"])


@router.get("", response_model=list[ItemEstoqueOut])
def listar(_: UsuarioAtual, db: DbSession):
    return db.scalars(select(ItemEstoque).order_by(ItemEstoque.material)).all()


@router.patch("/{item_id}", response_model=ItemEstoqueOut)
def atualizar(item_id: int, dados: ItemEstoqueUpdate, _: UsuarioAtual, db: DbSession):
    item = obter_ou_404(db, ItemEstoque, item_id, "Item de estoque")
    for campo, valor in dados.model_dump(exclude_unset=True, exclude_none=True).items():
        setattr(item, campo, valor)
    item.atualizado_em = datetime.now(timezone.utc)
    db.commit()
    return item


@router.get("/movimentacoes", response_model=list[MovimentacaoOut])
def listar_movimentacoes(
    _: UsuarioAtual, db: DbSession, limite: int = Query(50, ge=1, le=500)
):
    movs = db.scalars(
        select(MovimentacaoEstoque)
        .options(joinedload(MovimentacaoEstoque.item), joinedload(MovimentacaoEstoque.usuario))
        .order_by(MovimentacaoEstoque.criado_em.desc(), MovimentacaoEstoque.id.desc())
        .limit(limite)
    ).all()
    return [
        MovimentacaoOut(
            id=m.id,
            material=m.item.material,
            tipo=m.tipo,
            quantidade=float(m.quantidade),
            observacao=m.observacao,
            usuario=m.usuario.nome if m.usuario else None,
            criado_em=m.criado_em,
        )
        for m in movs
    ]


@router.post("/movimentacoes", response_model=ItemEstoqueOut, status_code=status.HTTP_201_CREATED)
def registrar_movimentacao(dados: MovimentacaoIn, usuario: UsuarioAtual, db: DbSession):
    # Compara em Python (casefold) porque o lower() do SQLite ignora acentos maiúsculos.
    alvo = dados.material.casefold()
    item = next(
        (i for i in db.scalars(select(ItemEstoque).with_for_update()) if i.material.casefold() == alvo),
        None,
    )

    if dados.tipo == TipoMovimentacao.SAIDA:
        if item is None:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Material não encontrado no estoque.")
        if item.quantidade < dados.quantidade:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                f"Quantidade insuficiente: há apenas {item.quantidade} m² de {item.material}.",
            )

    if item is None:
        item = ItemEstoque(
            material=dados.material,
            categoria=dados.categoria,
            quantidade=0,
            localizacao=dados.localizacao,
        )
        db.add(item)
        db.flush()

    if dados.tipo == TipoMovimentacao.ENTRADA:
        item.quantidade += dados.quantidade
    else:
        item.quantidade -= dados.quantidade
    if dados.localizacao:
        item.localizacao = dados.localizacao
    item.atualizado_em = datetime.now(timezone.utc)

    db.add(
        MovimentacaoEstoque(
            item_id=item.id,
            tipo=dados.tipo,
            quantidade=dados.quantidade,
            observacao=dados.observacao,
            usuario_id=usuario.id,
        )
    )
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def excluir(item_id: int, _: UsuarioAtual, db: DbSession):
    db.delete(obter_ou_404(db, ItemEstoque, item_id, "Item de estoque"))
    db.commit()
