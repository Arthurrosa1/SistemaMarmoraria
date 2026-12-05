import os
import tempfile

_tmp = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp}/test.db"
os.environ["UPLOAD_DIR"] = f"{_tmp}/uploads"
os.environ["SECRET_KEY"] = "chave-de-teste-com-mais-de-32-bytes-1234567890"
os.environ["ADMIN_EMAIL"] = "admin@teste.com"
os.environ["ADMIN_PASSWORD"] = "segredo123"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.seed import criar_admin, criar_dados_demo  # noqa: E402


@pytest.fixture(scope="module")
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        criar_dados_demo(db, criar_admin(db))
    with TestClient(app) as c:
        r = c.post("/api/auth/login", json={"email": "admin@teste.com", "senha": "segredo123"})
        assert r.status_code == 200, r.text
        c.headers["Authorization"] = f"Bearer {r.json()['accessToken']}"
        yield c


def test_login_invalido():
    with TestClient(app) as c:
        r = c.post("/api/auth/login", json={"email": "admin@teste.com", "senha": "errada"})
        assert r.status_code == 401


def test_rota_protegida_sem_token():
    with TestClient(app) as c:
        assert c.get("/api/clientes").status_code == 401


def test_me(client):
    r = client.get("/api/auth/me")
    assert r.status_code == 200
    assert r.json()["notificacoes"]["estoqueBaixo"] is True


def test_dashboard_e_relatorios(client):
    d = client.get("/api/dashboard").json()
    assert d["pedidosAbertos"] == 4
    assert len(d["faturamentoPorMes"]) == 6
    assert d["alertasEstoque"] == 2
    r = client.get("/api/relatorios").json()
    assert r["clienteDestaque"] == "Construtora Vale Sul"
    assert client.get("/api/financeiro/resumo").status_code == 200


def test_fluxo_cliente_pedido(client):
    r = client.post("/api/clientes", json={"nome": "Novo Cliente", "tipo": "Empresa", "telefone": "1"})
    assert r.status_code == 201
    cliente = r.json()
    assert cliente["codigo"].startswith("CL-")

    r = client.post("/api/pedidos", json={"clienteId": cliente["id"], "material": "Granito X", "valor": 1000})
    assert r.status_code == 201, r.text
    pedido = r.json()
    assert pedido["cliente"]["nome"] == "Novo Cliente"
    assert pedido["status"] == "Orçamento"

    r = client.patch(f"/api/pedidos/{pedido['id']}", json={"status": "Em produção"})
    assert r.json()["status"] == "Em produção"

    c = client.get(f"/api/clientes/{cliente['id']}").json()
    assert c["totalPedidos"] == 1

    # cliente com pedido não pode ser excluído
    assert client.delete(f"/api/clientes/{cliente['id']}").status_code == 409


def test_fluxo_orcamento(client):
    clientes = client.get("/api/clientes").json()
    r = client.post(
        "/api/orcamentos",
        json={"clienteId": clientes[0]["id"], "material": "Mármore Y", "valorEstimado": 500},
    )
    orc = r.json()
    assert orc["status"] == "Pendente"
    assert client.post(f"/api/orcamentos/{orc['id']}/converter").status_code == 409
    assert client.post(f"/api/orcamentos/{orc['id']}/aprovar").json()["status"] == "Aprovado"
    pedido = client.post(f"/api/orcamentos/{orc['id']}/converter").json()
    assert pedido["valor"] == 500
    assert pedido["material"] == "Mármore Y"


def test_estoque(client):
    r = client.post(
        "/api/estoque/movimentacoes",
        json={"material": "Mármore Carrara", "tipo": "Saída", "quantidade": 100},
    )
    assert r.status_code == 400

    r = client.post(
        "/api/estoque/movimentacoes",
        json={"material": "mármore carrara", "tipo": "Entrada", "quantidade": 5.5},
    )
    assert r.status_code == 201
    assert r.json()["quantidade"] == 13.5

    r = client.post(
        "/api/estoque/movimentacoes",
        json={"material": "Material Novo", "categoria": "Quartzo", "tipo": "Entrada", "quantidade": 3},
    )
    assert r.json()["categoria"] == "Quartzo"
    assert len(client.get("/api/estoque/movimentacoes").json()) >= 2


def test_gasto_com_anexo(client):
    r = client.post(
        "/api/gastos",
        data={"titulo": "Teste", "categoria": "Outros", "valor": "12,50"},
        files={"anexo": ("nota.pdf", b"%PDF-1.4 teste", "application/pdf")},
    )
    assert r.status_code == 201, r.text
    gasto = r.json()
    assert gasto["valor"] == 12.5
    assert gasto["anexoNome"] == "nota.pdf"

    r = client.get(f"/api/gastos/{gasto['id']}/anexo")
    assert r.status_code == 200
    assert r.content == b"%PDF-1.4 teste"

    r = client.post(
        "/api/gastos",
        data={"titulo": "Teste", "categoria": "Outros", "valor": "1"},
        files={"anexo": ("virus.exe", b"x", "application/octet-stream")},
    )
    assert r.status_code == 400


def test_trocar_senha_e_perfil(client):
    assert client.put("/api/auth/me/senha", json={"senhaAtual": "errada", "novaSenha": "outra123"}).status_code == 400
    r = client.put("/api/auth/me", json={"nome": "Arthur", "email": "admin@teste.com", "cargo": "Dono"})
    assert r.json()["nome"] == "Arthur"
    r = client.put("/api/empresa", json={"nome": "Minha Marmoraria"})
    assert r.json()["nome"] == "Minha Marmoraria"
