from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, select

from ..deps import DbSession, UsuarioAtual, obter_ou_404
from ..models import Cliente, Orcamento, Pedido
from ..schemas import ClienteIn, ClienteOut

router = APIRouter(prefix="/clientes", tags=["clientes"])


def _com_totais(db, clientes: list[Cliente]) -> list[ClienteOut]:
    if not clientes:
        return []
    ids = [c.id for c in clientes]
    totais = {
        cid: (total, ultimo)
        for cid, total, ultimo in db.execute(
            select(Pedido.cliente_id, func.count(Pedido.id), func.max(Pedido.data))
            .where(Pedido.cliente_id.in_(ids))
            .group_by(Pedido.cliente_id)
        )
    }
    saida = []
    for c in clientes:
        total, ultimo = totais.get(c.id, (0, None))
        out = ClienteOut.model_validate(c)
        out.total_pedidos = total
        out.ultimo_pedido = ultimo
        saida.append(out)
    return saida


@router.get("", response_model=list[ClienteOut])
def listar(_: UsuarioAtual, db: DbSession):
    clientes = list(db.scalars(select(Cliente).order_by(Cliente.nome)))
    return _com_totais(db, clientes)


@router.get("/{cliente_id}", response_model=ClienteOut)
def obter(cliente_id: int, _: UsuarioAtual, db: DbSession):
    return _com_totais(db, [obter_ou_404(db, Cliente, cliente_id, "Cliente")])[0]


@router.post("", response_model=ClienteOut, status_code=status.HTTP_201_CREATED)
def criar(dados: ClienteIn, _: UsuarioAtual, db: DbSession):
    cliente = Cliente(**dados.model_dump())
    db.add(cliente)
    db.commit()
    return _com_totais(db, [cliente])[0]


@router.put("/{cliente_id}", response_model=ClienteOut)
def atualizar(cliente_id: int, dados: ClienteIn, _: UsuarioAtual, db: DbSession):
    cliente = obter_ou_404(db, Cliente, cliente_id, "Cliente")
    for campo, valor in dados.model_dump().items():
        setattr(cliente, campo, valor)
    db.commit()
    return _com_totais(db, [cliente])[0]


@router.delete("/{cliente_id}", status_code=status.HTTP_204_NO_CONTENT)
def excluir(cliente_id: int, _: UsuarioAtual, db: DbSession):
    cliente = obter_ou_404(db, Cliente, cliente_id, "Cliente")
    tem_vinculos = db.scalar(
        select(func.count()).select_from(Pedido).where(Pedido.cliente_id == cliente_id)
    ) or db.scalar(select(func.count()).select_from(Orcamento).where(Orcamento.cliente_id == cliente_id))
    if tem_vinculos:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Este cliente possui pedidos ou orçamentos e não pode ser excluído.",
        )
    db.delete(cliente)
    db.commit()
