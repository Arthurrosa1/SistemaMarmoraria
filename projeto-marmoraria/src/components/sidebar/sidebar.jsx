import "./sidebar.css";

import {
  FaHome,
  FaClipboardList,
  FaUsers,
  FaWarehouse,
  FaFileInvoiceDollar,
  FaDollarSign,
  FaChartLine,
  FaCog,
  FaUserCircle,
} from "react-icons/fa";

import { NavLink } from "react-router-dom";
import { useSidebar } from "../../context/SidebarContext";

function Sidebar() {
  const { isOpen, close } = useSidebar();

  return (
    <>
      <div
        className={`sidebar-overlay ${isOpen ? "visible" : ""}`}
        onClick={close}
        aria-hidden="true"
      />

      <aside className={`sidebar ${isOpen ? "open" : ""}`}>

        <div className="sidebar-logo">

          <div className="logo-icon">
            ◈
          </div>

          <div>
            <h2>Marmorix</h2>
            <span>Sistema de Gestão</span>
          </div>

        </div>

        <div className="sidebar-section">
          <span>PRINCIPAL</span>

          <NavLink to="/dashboard" onClick={close}>
            <FaHome />
            Dashboard
          </NavLink>

          <NavLink to="/orcamentos" onClick={close}>
            <FaFileInvoiceDollar />
            Orçamentos
          </NavLink>

          <NavLink to="/pedidos" onClick={close}>
            <FaClipboardList />
            Pedidos
          </NavLink>

          <NavLink to="/clientes" onClick={close}>
            <FaUsers />
            Clientes
          </NavLink>

          <NavLink to="/estoque" onClick={close}>
            <FaWarehouse />
            Estoque
          </NavLink>

        </div>

        <div className="sidebar-section">

          <span>GESTÃO</span>

          <NavLink to="/financeiro" onClick={close}>
            <FaDollarSign />
            Financeiro
          </NavLink>

          <NavLink to="/relatorios" onClick={close}>
            <FaChartLine />
            Relatórios
          </NavLink>

          <NavLink to="/configuracoes" onClick={close}>
            <FaCog />
            Configurações
          </NavLink>

        </div>

        <div className="sidebar-user">

          <FaUserCircle className="user-icon" />

          <div>

            <strong>Arthur Rosa</strong>

            <small>Administrador</small>

          </div>

        </div>

      </aside>
    </>
  );
}

export default Sidebar;
