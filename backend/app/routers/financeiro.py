import uuid
from datetime import date
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import func, select
from sqlalchemy.orm import joinedload

from ..config import get_settings
from ..deps import DbSession, UsuarioAtual, obter_ou_404
from ..models import CategoriaGasto, Gasto, Pedido, StatusPedido
from ..schemas import GastoOut, PontoMensal, ResumoFinanceiro, TotalPorRotulo
from ..utils import meses_anteriores, mes_chave

router = APIRouter(tags=["financeiro"])

EXTENSOES_PERMITIDAS = {".pdf", ".xml", ".png", ".jpg", ".jpeg"}


def _gasto_out(g: Gasto) -> GastoOut:
    out = GastoOut.model_validate(g)
    if g.pedido is not None:
        out.pedido_codigo = g.pedido.codigo
        out.pedido_cliente = g.pedido.cliente.nome
    return out


@router.get("/gastos", response_model=list[GastoOut])
def listar_gastos(_: UsuarioAtual, db: DbSession):
    gastos = db.scalars(
        select(Gasto)
        .options(joinedload(Gasto.pedido).joinedload(Pedido.cliente))
        .order_by(Gasto.data.desc(), Gasto.id.desc())
    ).all()
    return [_gasto_out(g) for g in gastos]


def _salvar_anexo(anexo: UploadFile) -> tuple[str, str]:
    settings = get_settings()
    nome_original = Path(anexo.filename or "anexo").name
    extensao = Path(nome_original).suffix.lower()
    if extensao not in EXTENSOES_PERMITIDAS:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Formato de anexo não suportado. Envie PDF, XML ou imagem.",
        )
    conteudo = anexo.file.read(settings.max_upload_mb * 1024 * 1024 + 1)
    if len(conteudo) > settings.max_upload_mb * 1024 * 1024:
        raise HTTPException(
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            f"O anexo passa de {settings.max_upload_mb} MB.",
        )
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    nome_disco = f"{uuid.uuid4().hex}{extensao}"
    (settings.upload_dir / nome_disco).write_bytes(conteudo)
    return nome_original, nome_disco


@router.post("/gastos", response_model=GastoOut, status_code=status.HTTP_201_CREATED)
def criar_gasto(
    _: UsuarioAtual,
    db: DbSession,
    titulo: Annotated[str, Form(min_length=1, max_length=160)],
    categoria: Annotated[CategoriaGasto, Form()],
    valor: Annotated[str, Form()],
    data: Annotated[date | None, Form()] = None,
    descricao: Annotated[str, Form(max_length=2000)] = "",
    pedido_id: Annotated[int | None, Form(alias="pedidoId")] = None,
    nota_fiscal: Annotated[str, Form(alias="notaFiscal", max_length=80)] = "",
    anexo: Annotated[UploadFile | None, File()] = None,
):
    try:
        valor_dec = Decimal(valor.replace(",", "."))
    except InvalidOperation:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Valor inválido.") from None
    if valor_dec <= 0:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "O valor precisa ser maior que zero.")
    if pedido_id is not None:
        obter_ou_404(db, Pedido, pedido_id, "Pedido")

    anexo_nome = anexo_arquivo = None
    if anexo is not None and anexo.filename:
        anexo_nome, anexo_arquivo = _salvar_anexo(anexo)

    gasto = Gasto(
        titulo=titulo.strip(),
        categoria=categoria,
        valor=valor_dec.quantize(Decimal("0.01")),
        data=data or date.today(),
        descricao=descricao.strip(),
        pedido_id=pedido_id,
        nota_fiscal=nota_fiscal.strip(),
        anexo_nome=anexo_nome,
        anexo_arquivo=anexo_arquivo,
    )
    db.add(gasto)
    db.commit()
    db.refresh(gasto)
    return _gasto_out(gasto)


@router.get("/gastos/{gasto_id}/anexo")
def baixar_anexo(gasto_id: int, _: UsuarioAtual, db: DbSession):
    gasto = obter_ou_404(db, Gasto, gasto_id, "Gasto")
    if not gasto.anexo_arquivo:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Este gasto não tem anexo.")
    caminho = get_settings().upload_dir / gasto.anexo_arquivo
    if not caminho.is_file():
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Arquivo do anexo não encontrado.")
    return FileResponse(caminho, filename=gasto.anexo_nome)


@router.delete("/gastos/{gasto_id}", status_code=status.HTTP_204_NO_CONTENT)
def excluir_gasto(gasto_id: int, _: UsuarioAtual, db: DbSession):
    gasto = obter_ou_404(db, Gasto, gasto_id, "Gasto")
    arquivo = gasto.anexo_arquivo
    db.delete(gasto)
    db.commit()
    if arquivo:
        (get_settings().upload_dir / arquivo).unlink(missing_ok=True)


@router.get("/financeiro/resumo", response_model=ResumoFinanceiro)
def resumo(_: UsuarioAtual, db: DbSession, meses: int = 6):
    meses = max(1, min(meses, 24))
    pedidos_validos = Pedido.status != StatusPedido.CANCELADO

    total_recebido = db.scalar(select(func.coalesce(func.sum(Pedido.valor), 0)).where(pedidos_validos))
    total_custos = db.scalar(select(func.coalesce(func.sum(Gasto.valor), 0)))

    por_categoria = [
        TotalPorRotulo(rotulo=cat.value, total=float(total))
        for cat, total in db.execute(
            select(Gasto.categoria, func.sum(Gasto.valor))
            .group_by(Gasto.categoria)
            .order_by(func.sum(Gasto.valor).desc())
        )
    ]

    chaves = meses_anteriores(date.today(), meses)
    inicio = date.fromisoformat(f"{chaves[0]}-01")
    receita = {k: 0.0 for k in chaves}
    despesa = {k: 0.0 for k in chaves}
    for data_, valor in db.execute(select(Pedido.data, Pedido.valor).where(pedidos_validos, Pedido.data >= inicio)):
        if (k := mes_chave(data_)) in receita:
            receita[k] += float(valor)
    for data_, valor in db.execute(select(Gasto.data, Gasto.valor).where(Gasto.data >= inicio)):
        if (k := mes_chave(data_)) in despesa:
            despesa[k] += float(valor)

    return ResumoFinanceiro(
        total_recebido=float(total_recebido),
        total_custos=float(total_custos),
        saldo=float(total_recebido) - float(total_custos),
        maior_categoria=por_categoria[0].rotulo if por_categoria else None,
        por_mes=[PontoMensal(mes=k, receita=receita[k], despesa=despesa[k]) for k in chaves],
        por_categoria=por_categoria,
    )
