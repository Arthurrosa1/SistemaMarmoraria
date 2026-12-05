from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .database import Base, engine
from .routers import auth, clientes, dashboard, estoque, financeiro, orcamentos, pedidos


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Cria as tabelas que ainda não existem. Para evoluir o schema em
    # produção, o ideal é adotar migrações (Alembic).
    Base.metadata.create_all(bind=engine)
    yield


settings = get_settings()

app = FastAPI(title="Marmorix API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in (auth, clientes, pedidos, orcamentos, estoque, financeiro, dashboard):
    app.include_router(r.router, prefix="/api")


@app.get("/api/health", tags=["health"])
def health():
    return {"status": "ok"}
