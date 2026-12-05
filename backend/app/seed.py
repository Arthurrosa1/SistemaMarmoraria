"""Popula o banco com o usuário admin e dados de demonstração.

Uso:
    python -m app.seed            # cria admin + dados de exemplo (se o banco estiver vazio)
    python -m app.seed --so-admin # cria apenas o usuário administrador
"""

import sys
from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy import func, select

from .config import get_settings
from .database import Base, SessionLocal, engine
from .models import (
    CategoriaGasto as CG,
    CategoriaMaterial as CM,
    Cliente,
    Empresa,
    Gasto,
    ItemEstoque,
    MovimentacaoEstoque,
    Orcamento,
    Pedido,
    StatusOrcamento as SO,
    StatusPedido as SP,
    TipoCliente as TC,
    TipoMovimentacao,
    Usuario,
)
from .security import hash_senha


def criar_admin(db) -> Usuario:
    settings = get_settings()
    admin = db.scalar(select(Usuario).where(Usuario.email == settings.admin_email.lower()))
    if admin is None:
        admin = Usuario(
            nome="Administrador",
            email=settings.admin_email.lower(),
            senha_hash=hash_senha(settings.admin_password),
            cargo="Administrador",
        )
        db.add(admin)
        db.commit()
        print(f"Usuário admin criado: {settings.admin_email}")
    return admin


def criar_dados_demo(db, admin: Usuario) -> None:
    if db.scalar(select(func.count()).select_from(Cliente)):
        print("Banco já possui dados; demonstração não foi recriada.")
        return

    hoje = date.today()

    def dias(n: int) -> date:
        return hoje - timedelta(days=n)

    db.add(
        Empresa(
            nome="Marmorix Granitos e Mármores",
            cnpj="12.345.678/0001-90",
            endereco="Rua das Pedras, 450 - São José, SC",
            telefone="(47) 3255-8800",
        )
    )

    clientes = {
        nome: Cliente(nome=nome, tipo=tipo, telefone=tel)
        for nome, tipo, tel in [
            ("Ricardo Almeida", TC.PESSOA_FISICA, "(47) 99811-2233"),
            ("Fernanda Lopes", TC.PESSOA_FISICA, "(47) 99622-1190"),
            ("Construtora Vale Sul", TC.EMPRESA, "(47) 3255-4400"),
            ("João Pedro Nascimento", TC.PESSOA_FISICA, "(47) 99944-7712"),
            ("Studio Arquitetura MZ", TC.EMPRESA, "(47) 3211-9090"),
            ("Camila Torres", TC.PESSOA_FISICA, "(47) 99123-4455"),
        ]
    }
    db.add_all(clientes.values())
    db.flush()

    pedidos_seed = [
        ("Construtora Vale Sul", "Granito Preto São Gabriel", 21400, SP.INSTALADO, 160),
        ("Studio Arquitetura MZ", "Mármore Carrara", 13800, SP.INSTALADO, 140),
        ("Ricardo Almeida", "Granito Cinza Corumbá", 5200, SP.INSTALADO, 118),
        ("Construtora Vale Sul", "Quartzo Branco Ártico", 31200, SP.INSTALADO, 95),
        ("Fernanda Lopes", "Porcelanato Calacatta", 9800, SP.INSTALADO, 70),
        ("Studio Arquitetura MZ", "Mármore Travertino", 19800, SP.INSTALADO, 48),
        ("Construtora Vale Sul", "Quartzo Branco Ártico", 27600, SP.INSTALADO, 30),
        ("João Pedro Nascimento", "Granito Cinza Corumbá", 6100, SP.ORCAMENTO, 9),
        ("Fernanda Lopes", "Mármore Carrara", 15200, SP.AGUARDANDO_MATERIAL, 5),
        ("Studio Arquitetura MZ", "Mármore Travertino", 11300, SP.EM_PRODUCAO, 3),
        ("Ricardo Almeida", "Granito Preto São Gabriel", 8400, SP.EM_PRODUCAO, 1),
    ]
    pedidos = []
    for cliente, material, valor, status_, n in pedidos_seed:
        p = Pedido(cliente=clientes[cliente], material=material, valor=Decimal(valor), status=status_, data=dias(n))
        pedidos.append(p)
    db.add_all(pedidos)
    db.flush()

    db.add_all(
        [
            Orcamento(cliente=clientes["Camila Torres"], material="Granito Cinza Corumbá",
                      valor_estimado=Decimal(7200), validade=hoje + timedelta(days=20), status=SO.PENDENTE, data=dias(2)),
            Orcamento(cliente=clientes["João Pedro Nascimento"], material="Quartzo Branco Ártico",
                      valor_estimado=Decimal(11500), validade=hoje + timedelta(days=15), status=SO.APROVADO, data=dias(6)),
            Orcamento(cliente=clientes["Studio Arquitetura MZ"], material="Mármore Travertino",
                      valor_estimado=Decimal(21300), validade=hoje + timedelta(days=10), status=SO.PENDENTE, data=dias(8)),
            Orcamento(cliente=clientes["Fernanda Lopes"], material="Porcelanato Calacatta",
                      valor_estimado=Decimal(5400), validade=dias(5), status=SO.RECUSADO, data=dias(20)),
            Orcamento(cliente=clientes["Construtora Vale Sul"], material="Quartzo Branco Ártico",
                      valor_estimado=Decimal(27600), validade=dias(20), status=SO.CONVERTIDO, data=dias(35)),
        ]
    )

    itens = [
        ItemEstoque(material="Granito Preto São Gabriel", categoria=CM.GRANITO, quantidade=Decimal(42), minimo=Decimal(15), localizacao="Galpão A - Rua 3"),
        ItemEstoque(material="Mármore Carrara", categoria=CM.MARMORE, quantidade=Decimal(8), minimo=Decimal(10), localizacao="Galpão A - Rua 1"),
        ItemEstoque(material="Quartzo Branco Ártico", categoria=CM.QUARTZO, quantidade=Decimal(0), minimo=Decimal(6), localizacao="Galpão B - Rua 2"),
        ItemEstoque(material="Granito Cinza Corumbá", categoria=CM.GRANITO, quantidade=Decimal(26), minimo=Decimal(12), localizacao="Galpão A - Rua 3"),
        ItemEstoque(material="Porcelanato Calacatta", categoria=CM.PORCELANATO, quantidade=Decimal(60), minimo=Decimal(20), localizacao="Galpão B - Rua 1"),
        ItemEstoque(material="Perfis e ferragens de fixação", categoria=CM.FERRAGENS, quantidade=Decimal(140), minimo=Decimal(50), localizacao="Almoxarifado"),
    ]
    db.add_all(itens)
    db.flush()
    for item in itens:
        if item.quantidade > 0:
            db.add(MovimentacaoEstoque(item_id=item.id, tipo=TipoMovimentacao.ENTRADA, quantidade=item.quantidade,
                                       observacao="Saldo inicial", usuario_id=admin.id))

    gastos = [
        ("Compra de chapas de granito", CG.MATERIAL, 12400, 35, pedidos[6]),
        ("Mão de obra - instalação", CG.MAO_DE_OBRA, 2800, 46, pedidos[5]),
        ("Compra de chapas de quartzo", CG.MATERIAL, 14100, 92, pedidos[3]),
        ("Aluguel do galpão", CG.ALUGUEL, 3500, 60, None),
        ("Aluguel do galpão", CG.ALUGUEL, 3500, 30, None),
        ("Aluguel do galpão", CG.ALUGUEL, 3500, 2, None),
        ("Conta de luz", CG.AGUA_LUZ, 640, 4, None),
        ("IPTU - parcela", CG.IPTU, 380, 4, None),
        ("Combustível - entregas da semana", CG.COMBUSTIVEL, 310, 3, None),
    ]
    db.add_all(
        Gasto(titulo=t, categoria=c, valor=Decimal(v), data=dias(n), pedido_id=p.id if p else None)
        for t, c, v, n, p in gastos
    )

    db.commit()
    print("Dados de demonstração criados.")


def main() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        admin = criar_admin(db)
        if "--so-admin" not in sys.argv:
            criar_dados_demo(db, admin)


if __name__ == "__main__":
    main()
