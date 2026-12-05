from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, select

from ..deps import DbSession, UsuarioAtual
from ..models import Empresa, Usuario
from ..schemas import (
    EmpresaSchema,
    LoginIn,
    Notificacoes,
    PerfilIn,
    TokenOut,
    TrocarSenhaIn,
    UsuarioOut,
)
from ..security import criar_token, hash_senha, verificar_senha

router = APIRouter(tags=["auth"])


def usuario_out(u: Usuario) -> UsuarioOut:
    return UsuarioOut(
        id=u.id,
        nome=u.nome,
        email=u.email,
        cargo=u.cargo,
        telefone=u.telefone,
        notificacoes=Notificacoes(
            estoque_baixo=u.notif_estoque_baixo,
            novos_orcamentos=u.notif_novos_orcamentos,
            pedidos_atualizados=u.notif_pedidos_atualizados,
            resumo_semanal=u.notif_resumo_semanal,
        ),
    )


@router.post("/auth/login", response_model=TokenOut)
def login(dados: LoginIn, db: DbSession):
    usuario = db.scalar(select(Usuario).where(func.lower(Usuario.email) == dados.email.lower()))
    if usuario is None or not usuario.ativo or not verificar_senha(dados.senha, usuario.senha_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "E-mail ou senha incorretos.")
    return TokenOut(access_token=criar_token(usuario.id), usuario=usuario_out(usuario))


@router.get("/auth/me", response_model=UsuarioOut)
def me(usuario: UsuarioAtual):
    return usuario_out(usuario)


@router.put("/auth/me", response_model=UsuarioOut)
def atualizar_perfil(dados: PerfilIn, usuario: UsuarioAtual, db: DbSession):
    email = dados.email.lower()
    outro = db.scalar(select(Usuario).where(func.lower(Usuario.email) == email, Usuario.id != usuario.id))
    if outro is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Este e-mail já está em uso.")
    usuario.nome = dados.nome
    usuario.email = email
    usuario.cargo = dados.cargo
    usuario.telefone = dados.telefone
    db.commit()
    return usuario_out(usuario)


@router.put("/auth/me/senha", status_code=status.HTTP_204_NO_CONTENT)
def trocar_senha(dados: TrocarSenhaIn, usuario: UsuarioAtual, db: DbSession):
    if not verificar_senha(dados.senha_atual, usuario.senha_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Senha atual incorreta.")
    usuario.senha_hash = hash_senha(dados.nova_senha)
    db.commit()


@router.put("/auth/me/notificacoes", response_model=UsuarioOut)
def atualizar_notificacoes(dados: Notificacoes, usuario: UsuarioAtual, db: DbSession):
    usuario.notif_estoque_baixo = dados.estoque_baixo
    usuario.notif_novos_orcamentos = dados.novos_orcamentos
    usuario.notif_pedidos_atualizados = dados.pedidos_atualizados
    usuario.notif_resumo_semanal = dados.resumo_semanal
    db.commit()
    return usuario_out(usuario)


def _empresa(db) -> Empresa:
    empresa = db.scalar(select(Empresa).limit(1))
    if empresa is None:
        empresa = Empresa()
        db.add(empresa)
        db.commit()
    return empresa


@router.get("/empresa", response_model=EmpresaSchema)
def obter_empresa(_: UsuarioAtual, db: DbSession):
    return _empresa(db)


@router.put("/empresa", response_model=EmpresaSchema)
def atualizar_empresa(dados: EmpresaSchema, _: UsuarioAtual, db: DbSession):
    empresa = _empresa(db)
    for campo, valor in dados.model_dump().items():
        setattr(empresa, campo, valor)
    db.commit()
    return empresa
