import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "../pages/login/login";
import Dashboard from "../pages/dashboard/dashboard";
import Pedidos from "../pages/pedidos/pedidos";
import Clientes from "../pages/clientes/clientes";
import Financeiro from "../pages/financeiro/financeiro";
import Estoque from "../pages/estoque/estoque";
import Orcamentos from "../pages/orcamentos/orcamentos";
import Relatorios from "../pages/relatorios/relatorios";
import Configuracoes from "../pages/configuracoes/configuracoes";

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/pedidos" element={<Pedidos />} />
        <Route path="/clientes" element={<Clientes />} />
        <Route path="/financeiro" element={<Financeiro />} />
        <Route path="/estoque" element={<Estoque />} />
        <Route path="/orcamentos" element={<Orcamentos />} />
        <Route path="/relatorios" element={<Relatorios />} />
        <Route path="/configuracoes" element={<Configuracoes />} />
      </Routes>
    </BrowserRouter>
  );
}

export default AppRoutes;
