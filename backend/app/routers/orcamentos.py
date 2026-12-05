from datetime import date

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import joinedload

from ..deps import DbSession, UsuarioAtual, obter_ou_404
from ..models import Cliente, Orcamento, Pedido, StatusOrcamento, StatusPedido
from ..schemas import OrcamentoIn, OrcamentoOut, PedidoOut

router = APIRouter(prefix="/orcamentos", tags=["orcamentos"])


@router.get("", response_model=list[OrcamentoOut])
def listar(_: UsuarioAtual, db: DbSession):
    return db.scalars(
        select(Orcamento)
        .options(joinedload(Orcamento.cliente))
        .order_by(Orcamento.data.desc(), Orcamento.id.desc())
    ).all()


@router.post("", response_model=OrcamentoOut, status_code=status.HTTP_201_CREATED)
def criar(dados: OrcamentoIn, _: UsuarioAtual, db: DbSession):
    obter_ou_404(db, Cliente, dados.cliente_id, "Cliente")
    orcamento = Orcamento(**dados.model_dump(), data=date.today())
    db.add(orcamento)
    db.commit()
    db.refresh(orcamento)
    return orcamento


def _mudar_status(db, orcamento_id: int, de: StatusOrcamento, para: StatusOrcamento) -> Orcamento:
    orcamento = obter_ou_404(db, Orcamento, orcamento_id, "Orçamento")
    if orcamento.status != de:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f"Só é possível fazer isso com orçamentos '{de.value}' (atual: '{orcamento.status.value}').",
        )
    orcamento.status = para
    return orcamento


@router.post("/{orcamento_id}/aprovar", response_model=OrcamentoOut)
def aprovar(orcamento_id: int, _: UsuarioAtual, db: DbSession):
    orcamento = _mudar_status(db, orcamento_id, StatusOrcamento.PENDENTE, StatusOrcamento.APROVADO)
    db.commit()
    return orcamento


@router.post("/{orcamento_id}/recusar", response_model=OrcamentoOut)
def recusar(orcamento_id: int, _: UsuarioAtual, db: DbSession):
    orcamento = _mudar_status(db, orcamento_id, StatusOrcamento.PENDENTE, StatusOrcamento.RECUSADO)
    db.commit()
    return orcamento


@router.post("/{orcamento_id}/converter", response_model=PedidoOut, status_code=status.HTTP_201_CREATED)
def converter_em_pedido(orcamento_id: int, _: UsuarioAtual, db: DbSession):
    orcamento = _mudar_status(db, orcamento_id, StatusOrcamento.APROVADO, StatusOrcamento.CONVERTIDO)
    pedido = Pedido(
        cliente_id=orcamento.cliente_id,
        material=orcamento.material,
        valor=orcamento.valor_estimado,
        status=StatusPedido.AGUARDANDO_MATERIAL,
        data=date.today(),
        orcamento_id=orcamento.id,
        observacoes=f"Gerado a partir do orçamento {orcamento.codigo}.",
    )
    db.add(pedido)
    db.commit()
    db.refresh(pedido)
    return pedido


@router.delete("/{orcamento_id}", status_code=status.HTTP_204_NO_CONTENT)
def excluir(orcamento_id: int, _: UsuarioAtual, db: DbSession):
    db.delete(obter_ou_404(db, Orcamento, orcamento_id, "Orçamento"))
    db.commit()
