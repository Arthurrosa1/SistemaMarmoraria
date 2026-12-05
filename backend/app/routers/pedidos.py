from datetime import date

from fastapi import APIRouter, status
from sqlalchemy import select
from sqlalchemy.orm import joinedload

from ..deps import DbSession, UsuarioAtual, obter_ou_404
from ..models import Cliente, Pedido
from ..schemas import PedidoIn, PedidoOut, PedidoUpdate

router = APIRouter(prefix="/pedidos", tags=["pedidos"])


@router.get("", response_model=list[PedidoOut])
def listar(_: UsuarioAtual, db: DbSession):
    return db.scalars(
        select(Pedido).options(joinedload(Pedido.cliente)).order_by(Pedido.data.desc(), Pedido.id.desc())
    ).all()


@router.post("", response_model=PedidoOut, status_code=status.HTTP_201_CREATED)
def criar(dados: PedidoIn, _: UsuarioAtual, db: DbSession):
    obter_ou_404(db, Cliente, dados.cliente_id, "Cliente")
    pedido = Pedido(**dados.model_dump(exclude={"data"}), data=dados.data or date.today())
    db.add(pedido)
    db.commit()
    db.refresh(pedido)
    return pedido


@router.patch("/{pedido_id}", response_model=PedidoOut)
def atualizar(pedido_id: int, dados: PedidoUpdate, _: UsuarioAtual, db: DbSession):
    pedido = obter_ou_404(db, Pedido, pedido_id, "Pedido")
    alteracoes = dados.model_dump(exclude_unset=True, exclude_none=True)
    if "cliente_id" in alteracoes:
        obter_ou_404(db, Cliente, alteracoes["cliente_id"], "Cliente")
    for campo, valor in alteracoes.items():
        setattr(pedido, campo, valor)
    db.commit()
    db.refresh(pedido)
    return pedido


@router.delete("/{pedido_id}", status_code=status.HTTP_204_NO_CONTENT)
def excluir(pedido_id: int, _: UsuarioAtual, db: DbSession):
    db.delete(obter_ou_404(db, Pedido, pedido_id, "Pedido"))
    db.commit()
