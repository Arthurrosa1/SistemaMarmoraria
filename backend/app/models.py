from datetime import date, datetime, timezone
from decimal import Decimal
from enum import StrEnum

from sqlalchemy import Boolean, Date, DateTime, Enum, ForeignKey, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def _agora() -> datetime:
    return datetime.now(timezone.utc)


def _str_enum(enum_cls: type[StrEnum]) -> Enum:
    # Guarda o texto legível ("Em produção") em vez do nome do membro,
    # sem criar tipo ENUM nativo (facilita migrar entre SQLite e PostgreSQL).
    return Enum(
        enum_cls,
        native_enum=False,
        length=40,
        values_callable=lambda e: [m.value for m in e],
        validate_strings=True,
    )


class TipoCliente(StrEnum):
    PESSOA_FISICA = "Pessoa física"
    EMPRESA = "Empresa"


class StatusPedido(StrEnum):
    ORCAMENTO = "Orçamento"
    AGUARDANDO_MATERIAL = "Aguardando material"
    EM_PRODUCAO = "Em produção"
    INSTALADO = "Instalado"
    CANCELADO = "Cancelado"


class StatusOrcamento(StrEnum):
    PENDENTE = "Pendente"
    APROVADO = "Aprovado"
    RECUSADO = "Recusado"
    CONVERTIDO = "Convertido"


class CategoriaMaterial(StrEnum):
    GRANITO = "Granito"
    MARMORE = "Mármore"
    QUARTZO = "Quartzo"
    PORCELANATO = "Porcelanato"
    FERRAGENS = "Ferragens"
    OUTROS = "Outros"


class TipoMovimentacao(StrEnum):
    ENTRADA = "Entrada"
    SAIDA = "Saída"


class CategoriaGasto(StrEnum):
    MATERIAL = "Material"
    MAO_DE_OBRA = "Mão de obra"
    AGUA_LUZ = "Água/Luz"
    IPTU = "IPTU"
    COMBUSTIVEL = "Combustível"
    ALUGUEL = "Aluguel"
    OUTROS = "Outros"


class Usuario(Base):
    __tablename__ = "usuarios"

    id: Mapped[int] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(160), unique=True, index=True)
    senha_hash: Mapped[str] = mapped_column(String(200))
    cargo: Mapped[str] = mapped_column(String(80), default="Administrador")
    telefone: Mapped[str] = mapped_column(String(30), default="")
    ativo: Mapped[bool] = mapped_column(Boolean, default=True)

    notif_estoque_baixo: Mapped[bool] = mapped_column(Boolean, default=True)
    notif_novos_orcamentos: Mapped[bool] = mapped_column(Boolean, default=True)
    notif_pedidos_atualizados: Mapped[bool] = mapped_column(Boolean, default=False)
    notif_resumo_semanal: Mapped[bool] = mapped_column(Boolean, default=True)

    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_agora)


class Empresa(Base):
    """Linha única com os dados da marmoraria."""

    __tablename__ = "empresa"

    id: Mapped[int] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(String(160), default="")
    cnpj: Mapped[str] = mapped_column(String(20), default="")
    endereco: Mapped[str] = mapped_column(String(240), default="")
    telefone: Mapped[str] = mapped_column(String(30), default="")


class Cliente(Base):
    __tablename__ = "clientes"

    id: Mapped[int] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(String(160), index=True)
    tipo: Mapped[TipoCliente] = mapped_column(_str_enum(TipoCliente), default=TipoCliente.PESSOA_FISICA)
    telefone: Mapped[str] = mapped_column(String(30), default="")
    email: Mapped[str] = mapped_column(String(160), default="")
    documento: Mapped[str] = mapped_column(String(20), default="")  # CPF ou CNPJ
    endereco: Mapped[str] = mapped_column(String(240), default="")
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_agora)

    pedidos: Mapped[list["Pedido"]] = relationship(back_populates="cliente")
    orcamentos: Mapped[list["Orcamento"]] = relationship(back_populates="cliente")

    @property
    def codigo(self) -> str:
        return f"CL-{self.id:03d}"


class Pedido(Base):
    __tablename__ = "pedidos"

    id: Mapped[int] = mapped_column(primary_key=True)
    cliente_id: Mapped[int] = mapped_column(ForeignKey("clientes.id", ondelete="RESTRICT"), index=True)
    material: Mapped[str] = mapped_column(String(160))
    valor: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    status: Mapped[StatusPedido] = mapped_column(_str_enum(StatusPedido), default=StatusPedido.ORCAMENTO)
    data: Mapped[date] = mapped_column(Date, default=date.today, index=True)
    observacoes: Mapped[str] = mapped_column(Text, default="")
    orcamento_id: Mapped[int | None] = mapped_column(ForeignKey("orcamentos.id", ondelete="SET NULL"))

    cliente: Mapped[Cliente] = relationship(back_populates="pedidos")

    @property
    def codigo(self) -> str:
        return f"PD-{self.data.year}-{self.id:03d}"


class Orcamento(Base):
    __tablename__ = "orcamentos"

    id: Mapped[int] = mapped_column(primary_key=True)
    cliente_id: Mapped[int] = mapped_column(ForeignKey("clientes.id", ondelete="RESTRICT"), index=True)
    material: Mapped[str] = mapped_column(String(160))
    valor_estimado: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    validade: Mapped[date | None] = mapped_column(Date)
    status: Mapped[StatusOrcamento] = mapped_column(
        _str_enum(StatusOrcamento), default=StatusOrcamento.PENDENTE
    )
    data: Mapped[date] = mapped_column(Date, default=date.today)

    cliente: Mapped[Cliente] = relationship(back_populates="orcamentos")

    @property
    def codigo(self) -> str:
        return f"OR-{self.data.year}-{self.id:03d}"


class ItemEstoque(Base):
    __tablename__ = "estoque"

    id: Mapped[int] = mapped_column(primary_key=True)
    material: Mapped[str] = mapped_column(String(160), unique=True)
    categoria: Mapped[CategoriaMaterial] = mapped_column(_str_enum(CategoriaMaterial))
    quantidade: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("0"))
    minimo: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("10"))
    localizacao: Mapped[str] = mapped_column(String(120), default="")
    atualizado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_agora)

    movimentacoes: Mapped[list["MovimentacaoEstoque"]] = relationship(
        back_populates="item", cascade="all, delete-orphan"
    )

    @property
    def codigo(self) -> str:
        return f"EST-{self.id:03d}"


class MovimentacaoEstoque(Base):
    __tablename__ = "movimentacoes_estoque"

    id: Mapped[int] = mapped_column(primary_key=True)
    item_id: Mapped[int] = mapped_column(ForeignKey("estoque.id", ondelete="CASCADE"), index=True)
    tipo: Mapped[TipoMovimentacao] = mapped_column(_str_enum(TipoMovimentacao))
    quantidade: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    observacao: Mapped[str] = mapped_column(String(240), default="")
    usuario_id: Mapped[int | None] = mapped_column(ForeignKey("usuarios.id", ondelete="SET NULL"))
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_agora)

    item: Mapped[ItemEstoque] = relationship(back_populates="movimentacoes")
    usuario: Mapped[Usuario | None] = relationship()


class Gasto(Base):
    __tablename__ = "gastos"

    id: Mapped[int] = mapped_column(primary_key=True)
    titulo: Mapped[str] = mapped_column(String(160))
    categoria: Mapped[CategoriaGasto] = mapped_column(_str_enum(CategoriaGasto))
    valor: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    data: Mapped[date] = mapped_column(Date, default=date.today, index=True)
    descricao: Mapped[str] = mapped_column(Text, default="")
    pedido_id: Mapped[int | None] = mapped_column(ForeignKey("pedidos.id", ondelete="SET NULL"))
    nota_fiscal: Mapped[str] = mapped_column(String(80), default="")
    anexo_nome: Mapped[str | None] = mapped_column(String(200))
    anexo_arquivo: Mapped[str | None] = mapped_column(String(200))  # nome no disco

    pedido: Mapped[Pedido | None] = relationship()

    @property
    def codigo(self) -> str:
        return f"GS-{self.id:03d}"
