from datetime import date, datetime, time, timedelta, timezone

from fastapi import APIRouter
from sqlalchemy import func, select
from sqlalchemy.orm import joinedload

from ..deps import DbSession, UsuarioAtual
from ..models import (
    CategoriaMaterial,
    Cliente,
    ItemEstoque,
    Orcamento,
    Pedido,
    StatusOrcamento,
    StatusPedido,
)
from ..schemas import DashboardOut, PedidoOut, RelatorioOut, TotalPorRotulo
from ..utils import mes_chave, meses_anteriores

router = APIRouter(tags=["dashboard"])

STATUS_ABERTOS = (StatusPedido.ORCAMENTO, StatusPedido.AGUARDANDO_MATERIAL, StatusPedido.EM_PRODUCAO)


def _count(db, stmt) -> int:
    return db.scalar(select(func.count()).select_from(stmt.subquery())) or 0


@router.get("/dashboard", response_model=DashboardOut)
def dashboard(_: UsuarioAtual, db: DbSession):
    hoje = date.today()
    inicio_mes = hoje.replace(day=1)
    validos = Pedido.status != StatusPedido.CANCELADO

    chaves = meses_anteriores(hoje, 6)
    inicio_janela = date.fromisoformat(f"{chaves[0]}-01")
    faturamento = {k: 0.0 for k in chaves}
    for data_, valor in db.execute(select(Pedido.data, Pedido.valor).where(validos, Pedido.data >= inicio_janela)):
        if (chave := mes_chave(data_)) in faturamento:  # ignora pedidos com data futura
            faturamento[chave] += float(valor)

    fat_mes = faturamento[chaves[-1]]
    fat_anterior = faturamento[chaves[-2]]
    variacao = ((fat_mes - fat_anterior) / fat_anterior * 100) if fat_anterior else None

    # "Clientes ativos" = clientes com pedido nos últimos 12 meses
    um_ano_atras = hoje - timedelta(days=365)
    clientes_ativos = _count(db, select(Pedido.cliente_id).where(Pedido.data >= um_ano_atras).distinct())

    estoque_por_categoria = [
        TotalPorRotulo(rotulo=cat.value, total=float(total))
        for cat, total in db.execute(
            select(ItemEstoque.categoria, func.sum(ItemEstoque.quantidade))
            .group_by(ItemEstoque.categoria)
            .order_by(func.sum(ItemEstoque.quantidade).desc())
        )
        if total and total > 0
    ]

    recentes = db.scalars(
        select(Pedido).options(joinedload(Pedido.cliente)).order_by(Pedido.data.desc(), Pedido.id.desc()).limit(6)
    ).all()

    return DashboardOut(
        pedidos_abertos=_count(db, select(Pedido.id).where(Pedido.status.in_(STATUS_ABERTOS))),
        pedidos_hoje=_count(db, select(Pedido.id).where(Pedido.data == hoje)),
        clientes_ativos=clientes_ativos,
        clientes_novos_mes=_count(db, select(Cliente.id).where(Cliente.criado_em >= datetime.combine(inicio_mes, time(), timezone.utc))),
        em_producao=_count(db, select(Pedido.id).where(Pedido.status == StatusPedido.EM_PRODUCAO)),
        faturamento_mes=fat_mes,
        faturamento_variacao=variacao,
        faturamento_por_mes=[TotalPorRotulo(rotulo=k, total=v) for k, v in faturamento.items()],
        estoque_por_categoria=estoque_por_categoria,
        pedidos_recentes=[PedidoOut.model_validate(p) for p in recentes],
        alertas_estoque=_count(db, select(ItemEstoque.id).where(ItemEstoque.quantidade <= ItemEstoque.minimo)),
    )


def _categoria_do_material(material: str) -> str:
    nome = material.lower()
    for cat in CategoriaMaterial:
        if cat.value.lower() in nome:
            return cat.value
    return CategoriaMaterial.OUTROS.value


@router.get("/relatorios", response_model=RelatorioOut)
def relatorios(_: UsuarioAtual, db: DbSession):
    validos = Pedido.status != StatusPedido.CANCELADO
    total_pedidos, soma = db.execute(
        select(func.count(Pedido.id), func.coalesce(func.sum(Pedido.valor), 0)).where(validos)
    ).one()

    total_orc = _count(db, select(Orcamento.id))
    convertidos = _count(db, select(Orcamento.id).where(Orcamento.status == StatusOrcamento.CONVERTIDO))

    ranking = [
        TotalPorRotulo(rotulo=nome, total=float(total))
        for nome, total in db.execute(
            select(Cliente.nome, func.sum(Pedido.valor))
            .select_from(Pedido)
            .join(Pedido.cliente)
            .where(validos)
            .group_by(Cliente.id, Cliente.nome)
            .order_by(func.sum(Pedido.valor).desc())
            .limit(5)
        )
    ]

    por_status = [
        TotalPorRotulo(rotulo=s.value, total=float(n))
        for s, n in db.execute(select(Pedido.status, func.count(Pedido.id)).group_by(Pedido.status))
    ]

    por_categoria: dict[str, int] = {}
    for (material,) in db.execute(select(Pedido.material).where(validos)):
        cat = _categoria_do_material(material)
        por_categoria[cat] = por_categoria.get(cat, 0) + 1

    return RelatorioOut(
        ticket_medio=float(soma) / total_pedidos if total_pedidos else 0.0,
        taxa_conversao=round(convertidos / total_orc * 100, 1) if total_orc else 0.0,
        cliente_destaque=ranking[0].rotulo if ranking else None,
        total_pedidos=total_pedidos,
        total_clientes=_count(db, select(Cliente.id)),
        pedidos_por_status=por_status,
        pedidos_por_categoria=[
            TotalPorRotulo(rotulo=k, total=v) for k, v in sorted(por_categoria.items(), key=lambda kv: -kv[1])
        ],
        ranking_clientes=ranking,
    )
