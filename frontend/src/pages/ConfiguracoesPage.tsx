import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { FaSignOutAlt } from "react-icons/fa";

import { useEmpresa, useSalvarEmpresa, usuarioApi } from "@/api/hooks";
import type { Empresa, Notificacoes, Usuario } from "@/api/types";
import { useAuth } from "@/auth/AuthContext";
import { Spinner } from "@/components/Feedback";
import { Input } from "@/components/Form";
import { useToast } from "@/components/Toast";
import "./configuracoes.css";

function Switch({
  id,
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <div className="switch-row">
      <label className="switch-text" htmlFor={id}>
        <strong>{label}</strong>
        {description && <span>{description}</span>}
      </label>
      <span className="switch">
        <input id={id} type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        <span className="switch-track">
          <span className="switch-thumb" />
        </span>
      </span>
    </div>
  );
}

function PerfilSection({ usuario }: { usuario: Usuario }) {
  const { setUsuario } = useAuth();
  const toast = useToast();
  const [dados, setDados] = useState({
    nome: usuario.nome,
    email: usuario.email,
    cargo: usuario.cargo,
    telefone: usuario.telefone,
  });
  const [salvando, setSalvando] = useState(false);

  const campo = (nome: keyof typeof dados) => ({
    value: dados[nome],
    onChange: (e: { target: { value: string } }) => setDados((d) => ({ ...d, [nome]: e.target.value })),
  });

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setSalvando(true);
    try {
      setUsuario(await usuarioApi.atualizarPerfil(dados));
      toast.sucesso("Perfil atualizado.");
    } catch (err) {
      toast.erro(err);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="panel">
      <h3>Meu perfil</h3>
      <form onSubmit={salvar}>
        <div className="form-row">
          <Input label="Nome" required {...campo("nome")} />
          <Input label="Cargo" {...campo("cargo")} />
        </div>
        <div className="form-row">
          <Input label="E-mail" type="email" required {...campo("email")} />
          <Input label="Telefone" type="tel" {...campo("telefone")} />
        </div>
        <button type="submit" className="btn-primary" disabled={salvando}>
          {salvando ? "Salvando..." : "Salvar alterações"}
        </button>
      </form>
    </section>
  );
}

function EmpresaForm({ empresa }: { empresa: Empresa }) {
  const toast = useToast();
  const salvar = useSalvarEmpresa();
  const [dados, setDados] = useState(empresa);

  const campo = (nome: keyof Empresa) => ({
    value: dados[nome],
    onChange: (e: { target: { value: string } }) => setDados((d) => ({ ...d, [nome]: e.target.value })),
  });

  function enviar(e: FormEvent) {
    e.preventDefault();
    salvar.mutate(dados, { onSuccess: () => toast.sucesso("Dados da empresa salvos."), onError: toast.erro });
  }

  return (
    <form onSubmit={enviar}>
      <Input label="Nome da empresa" {...campo("nome")} />
      <div className="form-row">
        <Input label="CNPJ" placeholder="00.000.000/0000-00" {...campo("cnpj")} />
        <Input label="Telefone comercial" type="tel" {...campo("telefone")} />
      </div>
      <Input label="Endereço" {...campo("endereco")} />
      <button type="submit" className="btn-primary" disabled={salvar.isPending}>
        {salvar.isPending ? "Salvando..." : "Salvar alterações"}
      </button>
    </form>
  );
}

function EmpresaSection() {
  const { data, isLoading } = useEmpresa();
  return (
    <section className="panel">
      <h3>Dados da empresa</h3>
      {isLoading || !data ? <Spinner /> : <EmpresaForm empresa={data} />}
    </section>
  );
}

const OPCOES_NOTIFICACAO: { chave: keyof Notificacoes; label: string; description: string }[] = [
  { chave: "estoqueBaixo", label: "Alertas de estoque baixo", description: "Avisar quando um material atingir a quantidade mínima." },
  { chave: "novosOrcamentos", label: "Novos orçamentos", description: "Avisar quando um orçamento for cadastrado." },
  { chave: "pedidosAtualizados", label: "Pedidos atualizados", description: "Avisar quando o status de um pedido mudar." },
  { chave: "resumoSemanal", label: "Resumo semanal por e-mail", description: "Receber um resumo financeiro toda segunda-feira." },
];

function NotificacoesSection({ usuario }: { usuario: Usuario }) {
  const { setUsuario } = useAuth();
  const toast = useToast();
  const [salvando, setSalvando] = useState(false);

  async function alternar(chave: keyof Notificacoes, valor: boolean) {
    setSalvando(true);
    try {
      setUsuario(await usuarioApi.atualizarNotificacoes({ ...usuario.notificacoes, [chave]: valor }));
    } catch (err) {
      toast.erro(err);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="panel">
      <h3>Notificações</h3>
      {OPCOES_NOTIFICACAO.map((o) => (
        <Switch
          key={o.chave}
          id={`notif-${o.chave}`}
          checked={usuario.notificacoes[o.chave]}
          onChange={(v) => alternar(o.chave, v)}
          label={o.label}
          description={o.description}
          disabled={salvando}
        />
      ))}
    </section>
  );
}

function SegurancaSection() {
  const toast = useToast();
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    if (novaSenha.length < 6) return setErro("A nova senha precisa ter ao menos 6 caracteres.");
    if (novaSenha !== confirmar) return setErro("A confirmação não coincide com a nova senha.");
    setSalvando(true);
    try {
      await usuarioApi.trocarSenha(senhaAtual, novaSenha);
      setSenhaAtual("");
      setNovaSenha("");
      setConfirmar("");
      toast.sucesso("Senha atualizada.");
    } catch (err) {
      setErro(err instanceof Error ? err.message : String(err));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="panel">
      <h3>Segurança</h3>
      <form onSubmit={salvar}>
        {erro && <span className="form-error">{erro}</span>}
        <Input label="Senha atual" type="password" autoComplete="current-password" required value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)} />
        <div className="form-row">
          <Input label="Nova senha" type="password" autoComplete="new-password" required value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} />
          <Input label="Confirmar nova senha" type="password" autoComplete="new-password" required value={confirmar} onChange={(e) => setConfirmar(e.target.value)} />
        </div>
        <button type="submit" className="btn-primary" disabled={salvando}>
          {salvando ? "Atualizando..." : "Atualizar senha"}
        </button>
      </form>
    </section>
  );
}

export default function ConfiguracoesPage() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  if (!usuario) return null;

  return (
    <>
      <div className="settings-grid">
        <PerfilSection usuario={usuario} />
        <EmpresaSection />
        <NotificacoesSection usuario={usuario} />
        <SegurancaSection />
      </div>

      <section className="panel panel-sessao">
        <div>
          <h3>Sessão</h3>
          <p>
            Você está conectado como <strong>{usuario.nome}</strong> ({usuario.email}).
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary btn-outline-danger"
          onClick={() => {
            logout();
            navigate("/login", { replace: true });
          }}
        >
          <FaSignOutAlt /> Sair da conta
        </button>
      </section>
    </>
  );
}
