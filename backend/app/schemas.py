"""Esquemas da API.

A API fala camelCase em JSON (padrão do front em TypeScript), enquanto o
código Python continua em snake_case — o alias_generator faz a ponte.
"""

from datetime import date, datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints
from pydantic.alias_generators import to_camel

from .models import (
    CategoriaGasto,
    CategoriaMaterial,
    StatusOrcamento,
    StatusPedido,
    TipoCliente,
    TipoMovimentacao,
)

Texto = Annotated[str, StringConstraints(strip_whitespace=True, max_length=240)]
TextoObrigatorio = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
Dinheiro = Annotated[Decimal, Field(ge=0, max_digits=12, decimal_places=2)]
Quantidade = Annotated[Decimal, Field(gt=0, max_digits=12, decimal_places=2)]


class Schema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


# ---------- Auth / usuário ----------


class LoginIn(Schema):
    email: EmailStr
    senha: str = Field(min_length=1)


class Notificacoes(Schema):
    estoque_baixo: bool
    novos_orcamentos: bool
    pedidos_atualizados: bool
    resumo_semanal: bool


class UsuarioOut(Schema):
    id: int
    nome: str
    email: str
    cargo: str
    telefone: str
    notificacoes: Notificacoes


class TokenOut(Schema):
    access_token: str
    token_type: str = "bearer"
    usuario: UsuarioOut


class PerfilIn(Schema):
    nome: TextoObrigatorio
    email: EmailStr
    cargo: Texto = ""
    telefone: Texto = ""


class TrocarSenhaIn(Schema):
    senha_atual: str
    nova_senha: str = Field(min_length=6, max_length=128)


class EmpresaSchema(Schema):
    nome: Texto = ""
    cnpj: Texto = ""
    endereco: Texto = ""
    telefone: Texto = ""


# ---------- Clientes ----------


class ClienteIn(Schema):
    nome: TextoObrigatorio
    tipo: TipoCliente = TipoCliente.PESSOA_FISICA
    telefone: Texto = ""
    email: Texto = ""
    documento: Texto = ""
    endereco: Texto = ""


class ClienteOut(Schema):
    id: int
    codigo: str
    nome: str
    tipo: TipoCliente
    telefone: str
    email: str
    documento: str
    endereco: str
    total_pedidos: int = 0
    ultimo_pedido: date | None = None


class ClienteResumo(Schema):
    id: int
    nome: str


# ---------- Pedidos ----------


class PedidoIn(Schema):
    cliente_id: int
    material: TextoObrigatorio
    valor: Dinheiro
    status: StatusPedido = StatusPedido.ORCAMENTO
    data: date | None = None
    observacoes: Texto = ""


class PedidoUpdate(Schema):
    cliente_id: int | None = None
    material: TextoObrigatorio | None = None
    valor: Dinheiro | None = None
    status: StatusPedido | None = None
    data: date | None = None
    observacoes: Texto | None = None


class PedidoOut(Schema):
    id: int
    codigo: str
    cliente: ClienteResumo
    material: str
    valor: float
    status: StatusPedido
    data: date
    observacoes: str


# ---------- Orçamentos ----------


class OrcamentoIn(Schema):
    cliente_id: int
    material: TextoObrigatorio
    valor_estimado: Dinheiro
    validade: date | None = None


class OrcamentoOut(Schema):
    id: int
    codigo: str
    cliente: ClienteResumo
    material: str
    valor_estimado: float
    validade: date | None
    status: StatusOrcamento
    data: date


# ---------- Estoque ----------


class ItemEstoqueOut(Schema):
    id: int
    codigo: str
    material: str
    categoria: CategoriaMaterial
    quantidade: float
    minimo: float
    localizacao: str
    atualizado_em: datetime


class ItemEstoqueUpdate(Schema):
    categoria: CategoriaMaterial | None = None
    minimo: Annotated[Decimal, Field(ge=0, max_digits=12, decimal_places=2)] | None = None
    localizacao: Texto | None = None


class MovimentacaoIn(Schema):
    material: TextoObrigatorio
    categoria: CategoriaMaterial = CategoriaMaterial.OUTROS
    tipo: TipoMovimentacao
    quantidade: Quantidade
    localizacao: Texto = ""
    observacao: Texto = ""


class MovimentacaoOut(Schema):
    id: int
    material: str
    tipo: TipoMovimentacao
    quantidade: float
    observacao: str
    usuario: str | None
    criado_em: datetime


# ---------- Financeiro ----------


class GastoOut(Schema):
    id: int
    codigo: str
    titulo: str
    categoria: CategoriaGasto
    valor: float
    data: date
    descricao: str
    pedido_id: int | None
    pedido_codigo: str | None = None
    pedido_cliente: str | None = None
    nota_fiscal: str
    anexo_nome: str | None


class PontoMensal(Schema):
    mes: str  # "2026-08"
    receita: float
    despesa: float


class ResumoFinanceiro(Schema):
    total_recebido: float
    total_custos: float
    saldo: float
    maior_categoria: str | None
    por_mes: list[PontoMensal]
    por_categoria: list["TotalPorRotulo"]


# ---------- Dashboard / relatórios ----------


class TotalPorRotulo(Schema):
    rotulo: str
    total: float


class DashboardOut(Schema):
    pedidos_abertos: int
    pedidos_hoje: int
    clientes_ativos: int
    clientes_novos_mes: int
    em_producao: int
    faturamento_mes: float
    faturamento_variacao: float | None  # % em relação ao mês anterior
    faturamento_por_mes: list[TotalPorRotulo]
    estoque_por_categoria: list[TotalPorRotulo]
    pedidos_recentes: list[PedidoOut]
    alertas_estoque: int


class RelatorioOut(Schema):
    ticket_medio: float
    taxa_conversao: float
    cliente_destaque: str | None
    total_pedidos: int
    total_clientes: int
    pedidos_por_status: list[TotalPorRotulo]
    pedidos_por_categoria: list[TotalPorRotulo]
    ranking_clientes: list[TotalPorRotulo]


ResumoFinanceiro.model_rebuild()
