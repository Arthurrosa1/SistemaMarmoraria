import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../dashboard/dashboard.css";
import "../pedidos/pedidos.css";
import "../../components/modal/modal.css";
import "./configuracoes.css";

import Sidebar from "../../components/sidebar/sidebar";
import Header from "../../components/header/header";

function useSalvoFeedback() {
  const [salvo, setSalvo] = useState(false);

  useEffect(() => {
    if (!salvo) return;
    const timer = setTimeout(() => setSalvo(false), 2500);
    return () => clearTimeout(timer);
  }, [salvo]);

  return [salvo, () => setSalvo(true)];
}

function Switch({ id, checked, onChange, label, description }) {
  return (
    <div className="switch-row">
      <div className="switch-text">
        <strong>{label}</strong>
        {description && <span>{description}</span>}
      </div>
      <label className="switch" htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="switch-track">
          <span className="switch-thumb" />
        </span>
      </label>
    </div>
  );
}

function PerfilSection() {
  const [nome, setNome] = useState("Arthur Rosa");
  const [email, setEmail] = useState("arthur@marmorix.com.br");
  const [telefone, setTelefone] = useState("(47) 99900-1122");
  const [cargo, setCargo] = useState("Administrador");
  const [salvo, marcarSalvo] = useSalvoFeedback();

  function handleSubmit(e) {
    e.preventDefault();
    marcarSalvo();
  }

  return (
    <div className="panel">
      <h3>Perfil</h3>
      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-field">
            <label>Nome</label>
            <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} />
          </div>
          <div className="form-field">
            <label>Cargo</label>
            <input type="text" value={cargo} onChange={(e) => setCargo(e.target.value)} />
          </div>
        </div>

        <div className="form-row">
          <div className="form-field">
            <label>E-mail</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="form-field">
            <label>Telefone</label>
            <input type="text" value={telefone} onChange={(e) => setTelefone(e.target.value)} />
          </div>
        </div>

        <div className="settings-actions">
          <button type="submit" className="btn-primary">Salvar alterações</button>
          {salvo && <span className="settings-feedback">Alterações salvas.</span>}
        </div>
      </form>
    </div>
  );
}

function EmpresaSection() {
  const [nomeEmpresa, setNomeEmpresa] = useState("Marmorix Granitos e Mármores");
  const [cnpj, setCnpj] = useState("12.345.678/0001-90");
  const [endereco, setEndereco] = useState("Rua das Pedras, 450 - São José, SC");
  const [telefone, setTelefone] = useState("(47) 3255-8800");
  const [salvo, marcarSalvo] = useSalvoFeedback();

  function handleSubmit(e) {
    e.preventDefault();
    marcarSalvo();
  }

  return (
    <div className="panel">
      <h3>Dados da empresa</h3>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label>Nome da empresa</label>
          <input type="text" value={nomeEmpresa} onChange={(e) => setNomeEmpresa(e.target.value)} />
        </div>

        <div className="form-row">
          <div className="form-field">
            <label>CNPJ</label>
            <input type="text" value={cnpj} onChange={(e) => setCnpj(e.target.value)} />
          </div>
          <div className="form-field">
            <label>Telefone comercial</label>
            <input type="text" value={telefone} onChange={(e) => setTelefone(e.target.value)} />
          </div>
        </div>

        <div className="form-field">
          <label>Endereço</label>
          <input type="text" value={endereco} onChange={(e) => setEndereco(e.target.value)} />
        </div>

        <div className="settings-actions">
          <button type="submit" className="btn-primary">Salvar alterações</button>
          {salvo && <span className="settings-feedback">Alterações salvas.</span>}
        </div>
      </form>
    </div>
  );
}

function NotificacoesSection() {
  const [estoqueBaixo, setEstoqueBaixo] = useState(true);
  const [novosOrcamentos, setNovosOrcamentos] = useState(true);
  const [pedidosAtualizados, setPedidosAtualizados] = useState(false);
  const [resumoSemanal, setResumoSemanal] = useState(true);

  return (
    <div className="panel">
      <h3>Notificações</h3>

      <Switch
        id="notif-estoque"
        checked={estoqueBaixo}
        onChange={setEstoqueBaixo}
        label="Alertas de estoque baixo"
        description="Avisar quando um material atingir a quantidade mínima."
      />
      <Switch
        id="notif-orcamentos"
        checked={novosOrcamentos}
        onChange={setNovosOrcamentos}
        label="Novos orçamentos"
        description="Avisar quando um orçamento for cadastrado."
      />
      <Switch
        id="notif-pedidos"
        checked={pedidosAtualizados}
        onChange={setPedidosAtualizados}
        label="Pedidos atualizados"
        description="Avisar quando o status de um pedido mudar."
      />
      <Switch
        id="notif-resumo"
        checked={resumoSemanal}
        onChange={setResumoSemanal}
        label="Resumo semanal por e-mail"
        description="Receber um resumo financeiro toda segunda-feira."
      />
    </div>
  );
}

function SegurancaSection() {
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erro, setErro] = useState("");
  const [salvo, marcarSalvo] = useSalvoFeedback();

  function handleSubmit(e) {
    e.preventDefault();
    if (!senhaAtual || !novaSenha) {
      setErro("Preencha a senha atual e a nova senha.");
      return;
    }
    if (novaSenha !== confirmarSenha) {
      setErro("A confirmação não coincide com a nova senha.");
      return;
    }
    setErro("");
    setSenhaAtual("");
    setNovaSenha("");
    setConfirmarSenha("");
    marcarSalvo();
  }

  return (
    <div className="panel">
      <h3>Segurança</h3>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label>Senha atual</label>
          <input type="password" value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)} />
        </div>

        <div className="form-row">
          <div className="form-field">
            <label>Nova senha</label>
            <input type="password" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} />
          </div>
          <div className="form-field">
            <label>Confirmar nova senha</label>
            <input type="password" value={confirmarSenha} onChange={(e) => setConfirmarSenha(e.target.value)} />
          </div>
        </div>

        {erro && <span className="form-error">{erro}</span>}

        <div className="settings-actions">
          <button type="submit" className="btn-primary">Atualizar senha</button>
          {salvo && <span className="settings-feedback">Senha atualizada.</span>}
        </div>
      </form>
    </div>
  );
}

function SessaoSection() {
  const navigate = useNavigate();

  return (
    <div className="panel panel-sessao">
      <h3>Sessão</h3>
      <p>Você está conectado como <strong>Arthur Rosa</strong> (Administrador).</p>
      <button type="button" className="btn-secondary" onClick={() => navigate("/")}>
        Sair da conta
      </button>
    </div>
  );
}

function Configuracoes() {
  return (
    <div className="dashboard">
      <Sidebar />

      <div className="dashboard-content">
        <Header title="Configurações" />

        <div className="settings-grid">
          <PerfilSection />
          <EmpresaSection />
          <NotificacoesSection />
          <SegurancaSection />
        </div>

        <SessaoSection />
      </div>
    </div>
  );
}

export default Configuracoes;
