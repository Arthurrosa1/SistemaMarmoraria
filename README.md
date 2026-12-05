# Marmorix — Sistema de Gestão para Marmorarias

Sistema web para marmorarias: orçamentos, pedidos, clientes, estoque de chapas, financeiro (com anexo de NF-e) e relatórios.

## Stack

| Camada    | Tecnologias                                                                 |
| --------- | --------------------------------------------------------------------------- |
| Frontend  | React 19, TypeScript, Vite, React Router, TanStack Query, Recharts           |
| Backend   | Python 3.12+, FastAPI, SQLAlchemy 2, Pydantic 2, JWT (PyJWT) + bcrypt        |
| Banco     | SQLite (padrão, zero configuração) ou PostgreSQL (via `docker compose`)    |

## Estrutura

```
.
├── backend/
│   ├── app/
│   │   ├── main.py          # app FastAPI, CORS, registro das rotas
│   │   ├── config.py        # configurações via variáveis de ambiente / .env
│   │   ├── database.py      # engine e sessão do SQLAlchemy
│   │   ├── models.py        # tabelas
│   │   ├── schemas.py       # contratos da API (JSON em camelCase)
│   │   ├── security.py      # hash de senha e JWT
│   │   ├── seed.py          # usuário admin + dados de demonstração
│   │   └── routers/         # auth, clientes, pedidos, orcamentos, estoque, financeiro, dashboard
│   ├── tests/               # testes da API (pytest)
│   └── requirements*.txt
├── frontend/
│   └── src/
│       ├── api/             # cliente HTTP, tipos e hooks (TanStack Query)
│       ├── auth/            # contexto de login e rota protegida
│       ├── components/      # layout, modal, formulários, toasts, cards
│       ├── lib/             # formatação (R$, datas) e cores/status
│       ├── pages/           # uma página por módulo
│       └── styles/          # tokens do tema e estilos compartilhados
└── docker-compose.yml       # PostgreSQL opcional
```

## Como rodar localmente

Pré-requisitos: **Python 3.12+** e **Node.js 20+**.

No Ubuntu/WSL, se faltar algo:

```bash
sudo apt install python3-venv python3-pip nodejs npm
```

### 1. Backend (porta 8000)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env          # ajuste SECRET_KEY e a senha do admin
python -m app.seed            # cria as tabelas, o admin e dados de demonstração
uvicorn app.main:app --reload
```

Documentação interativa da API: http://localhost:8000/docs

Login padrão (definido no `.env`): `admin@marmorix.com.br` / `admin123`.

Para criar só o admin, sem dados de exemplo: `python -m app.seed --so-admin`.

### 2. Frontend (porta 5173)

```bash
cd frontend
npm install
npm run dev
```

Acesse http://localhost:5173. Em desenvolvimento o Vite repassa `/api` para o backend.

### Usando PostgreSQL

```bash
docker compose up -d db
# em backend/.env:
DATABASE_URL=postgresql+psycopg://marmorix:marmorix@localhost:5432/marmorix
python -m app.seed
```

### Testes

```bash
cd backend && pytest
cd frontend && npm run typecheck && npm run lint
```

## Principais rotas da API

Todas sob `/api` e (exceto login) exigem `Authorization: Bearer <token>`.

| Método | Rota                               | Descrição                                     |
| ------ | ---------------------------------- | --------------------------------------------- |
| POST   | `/auth/login`                      | Login (retorna token + usuário)               |
| GET/PUT| `/auth/me`                         | Perfil do usuário logado                      |
| PUT    | `/auth/me/senha`, `/auth/me/notificacoes` | Troca de senha / preferências          |
| GET/PUT| `/empresa`                         | Dados da marmoraria                           |
| CRUD   | `/clientes`                        | Clientes (com total de pedidos)               |
| CRUD   | `/pedidos`                         | Pedidos (`PATCH` para mudar status)           |
| CRUD   | `/orcamentos`                      | + `POST /{id}/aprovar`, `/recusar`, `/converter` |
| GET    | `/estoque`                         | Saldo de materiais                            |
| GET/POST | `/estoque/movimentacoes`         | Histórico e registro de entradas/saídas       |
| GET/POST/DELETE | `/gastos`                 | Gastos (multipart, com anexo de NF-e)         |
| GET    | `/gastos/{id}/anexo`               | Download do anexo                             |
| GET    | `/financeiro/resumo`               | Totais e receita × despesa por mês            |
| GET    | `/dashboard`, `/relatorios`        | Indicadores agregados                         |

## Deploy

- **Frontend (Vercel):** defina o *Root Directory* como `frontend` e a variável `VITE_API_URL` com a URL do backend. Para o React Router funcionar ao recarregar a página, adicione um rewrite de todas as rotas para `/index.html`.
- **Backend:** qualquer serviço que rode Python (Render, Railway, Fly.io...). Use PostgreSQL, defina `SECRET_KEY`, `DATABASE_URL` e inclua a URL do frontend em `CORS_ORIGINS`. Os anexos ficam em `UPLOAD_DIR` — use um disco persistente.

## Próximos passos sugeridos

- [ ] Migrações de banco com Alembic (hoje as tabelas são criadas automaticamente na inicialização)
- [ ] Cadastro de usuários e perfis de acesso (hoje há um administrador criado pelo seed)
- [ ] Itens por pedido/orçamento (vários materiais, medidas em m²) e geração de PDF do orçamento
- [ ] Envio real das notificações (e-mail/WhatsApp)
