import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { FaEnvelope, FaEye, FaEyeSlash, FaLock } from "react-icons/fa";

import { useAuth } from "@/auth/AuthContext";
import "./login.css";

export default function LoginPage() {
  const { usuario, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destino = (location.state as { from?: string } | null)?.from ?? "/dashboard";

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to={destino} replace />;

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      await login(email.trim(), senha);
      navigate(destino, { replace: true });
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível entrar.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="login-container">
      <div className="login-hero" aria-hidden>
        <div className="login-hero-content">
          <div className="logo-icon">◈</div>
          <h2>Marmorix</h2>
          <p>Orçamentos, pedidos, estoque e financeiro da sua marmoraria em um só lugar.</p>
        </div>
      </div>

      <div className="login-form-wrapper">
        <form className="login-form" onSubmit={entrar} noValidate>
          <h1>Bem-vindo!</h1>
          <p className="login-subtitle">Faça login para acessar sua conta.</p>

          {erro && (
            <div className="form-error" role="alert">
              {erro}
            </div>
          )}

          <label htmlFor="login-email">E-mail</label>
          <div className="input-group">
            <FaEnvelope aria-hidden />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="meuemail@exemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
            />
          </div>

          <label htmlFor="login-senha">Senha</label>
          <div className="input-group">
            <FaLock aria-hidden />
            <input
              id="login-senha"
              type={mostrarSenha ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Sua senha"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
            />
            <button
              type="button"
              className="toggle-senha"
              onClick={() => setMostrarSenha((v) => !v)}
              aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
            >
              {mostrarSenha ? <FaEyeSlash /> : <FaEye />}
            </button>
          </div>

          <button type="submit" className="btn-primary login-submit" disabled={enviando || !email || !senha}>
            {enviando ? "Entrando..." : "Entrar"}
          </button>

          <p className="login-footer">Esqueceu a senha? Fale com o administrador do sistema.</p>
        </form>
      </div>
    </div>
  );
}
