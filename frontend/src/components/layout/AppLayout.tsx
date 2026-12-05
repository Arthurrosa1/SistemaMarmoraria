import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  FaBars,
  FaBell,
  FaChartLine,
  FaClipboardList,
  FaCog,
  FaDollarSign,
  FaFileInvoiceDollar,
  FaHome,
  FaSignOutAlt,
  FaUsers,
  FaWarehouse,
} from "react-icons/fa";
import type { IconType } from "react-icons";

import { useAuth } from "@/auth/AuthContext";
import { useDashboard } from "@/api/hooks";
import "./layout.css";

interface NavItem {
  to: string;
  label: string;
  icon: IconType;
}

const NAV: { secao: string; itens: NavItem[] }[] = [
  {
    secao: "Principal",
    itens: [
      { to: "/dashboard", label: "Dashboard", icon: FaHome },
      { to: "/orcamentos", label: "Orçamentos", icon: FaFileInvoiceDollar },
      { to: "/pedidos", label: "Pedidos", icon: FaClipboardList },
      { to: "/clientes", label: "Clientes", icon: FaUsers },
      { to: "/estoque", label: "Estoque", icon: FaWarehouse },
    ],
  },
  {
    secao: "Gestão",
    itens: [
      { to: "/financeiro", label: "Financeiro", icon: FaDollarSign },
      { to: "/relatorios", label: "Relatórios", icon: FaChartLine },
      { to: "/configuracoes", label: "Configurações", icon: FaCog },
    ],
  },
];

const TITULOS = Object.fromEntries(NAV.flatMap((s) => s.itens.map((i) => [i.to, i.label])));

function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/);
  return ((partes[0]?.[0] ?? "") + (partes.length > 1 ? partes[partes.length - 1][0] : "")).toUpperCase();
}

function saudacao() {
  const hora = new Date().getHours();
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
}

export function AppLayout() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuAberto, setMenuAberto] = useState(false);
  const { data: dashboard } = useDashboard();

  const titulo = TITULOS[pathname] ?? "Marmorix";
  const alertas = dashboard?.alertasEstoque ?? 0;
  const primeiroNome = usuario?.nome.split(" ")[0] ?? "";

  useEffect(() => {
    document.title = `${titulo} · Marmorix`;
  }, [titulo]);

  function sair() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${menuAberto ? "visible" : ""}`}
        onClick={() => setMenuAberto(false)}
        aria-hidden="true"
      />

      <aside className={`sidebar ${menuAberto ? "open" : ""}`} aria-label="Menu principal">
        <Link to="/dashboard" className="sidebar-logo" onClick={() => setMenuAberto(false)}>
          <div className="logo-icon" aria-hidden>
            ◈
          </div>
          <div>
            <h2>Marmorix</h2>
            <span>Sistema de Gestão</span>
          </div>
        </Link>

        <nav>
          {NAV.map((secao) => (
            <div className="sidebar-section" key={secao.secao}>
              <span className="sidebar-section-title">{secao.secao}</span>
              {secao.itens.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} onClick={() => setMenuAberto(false)}>
                  <Icon aria-hidden />
                  {label}
                  {to === "/estoque" && alertas > 0 && <span className="nav-pill">{alertas}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="avatar-iniciais" aria-hidden>
            {iniciais(usuario?.nome ?? "")}
          </div>
          <div className="sidebar-user-info">
            <strong>{usuario?.nome}</strong>
            <small>{usuario?.cargo}</small>
          </div>
          <button type="button" className="icon-button" onClick={sair} aria-label="Sair" title="Sair">
            <FaSignOutAlt />
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="header">
          <div className="header-left">
            <button
              className="icon-button menu-button"
              type="button"
              onClick={() => setMenuAberto((v) => !v)}
              aria-label="Abrir menu"
              aria-expanded={menuAberto}
            >
              <FaBars />
            </button>
            <div>
              <h1>{titulo}</h1>
              <span>
                {saudacao()}, {primeiroNome}
              </span>
            </div>
          </div>

          <div className="header-right">
            <Link
              to="/estoque"
              className="icon-button"
              aria-label={alertas ? `${alertas} alertas de estoque` : "Sem alertas"}
              title={alertas ? `${alertas} materiais com estoque baixo ou esgotado` : "Nenhum alerta"}
            >
              <FaBell />
              {alertas > 0 && <span className="notification">{alertas}</span>}
            </Link>
            <Link to="/configuracoes" className="profile" title="Meu perfil">
              <div className="avatar-iniciais" aria-hidden>
                {iniciais(usuario?.nome ?? "")}
              </div>
              <div>
                <strong>{usuario?.nome}</strong>
                <small>{usuario?.cargo}</small>
              </div>
            </Link>
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
