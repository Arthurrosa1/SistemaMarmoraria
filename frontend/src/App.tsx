import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { ApiError } from "@/api/client";
import { AuthProvider } from "@/auth/AuthContext";
import { RequireAuth } from "@/auth/RequireAuth";
import { AppLayout } from "@/components/layout/AppLayout";
import { Spinner } from "@/components/Feedback";
import { ToastProvider } from "@/components/Toast";
import LoginPage from "@/pages/LoginPage";

// Páginas internas carregadas sob demanda (recharts é pesado).
const DashboardPage = lazy(() => import("@/pages/DashboardPage"));
const OrcamentosPage = lazy(() => import("@/pages/OrcamentosPage"));
const PedidosPage = lazy(() => import("@/pages/PedidosPage"));
const ClientesPage = lazy(() => import("@/pages/ClientesPage"));
const EstoquePage = lazy(() => import("@/pages/EstoquePage"));
const FinanceiroPage = lazy(() => import("@/pages/FinanceiroPage"));
const RelatoriosPage = lazy(() => import("@/pages/RelatoriosPage"));
const ConfiguracoesPage = lazy(() => import("@/pages/ConfiguracoesPage"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // não insiste em erros de autenticação/validação
      retry: (falhas, erro) => !(erro instanceof ApiError && erro.status >= 400 && erro.status < 500) && falhas < 2,
    },
  },
});

function Carregando() {
  return (
    <div className="tela-cheia" style={{ minHeight: "50vh" }}>
      <Spinner />
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<Carregando />}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route element={<RequireAuth />}>
                  <Route element={<AppLayout />}>
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/orcamentos" element={<OrcamentosPage />} />
                    <Route path="/pedidos" element={<PedidosPage />} />
                    <Route path="/clientes" element={<ClientesPage />} />
                    <Route path="/estoque" element={<EstoquePage />} />
                    <Route path="/financeiro" element={<FinanceiroPage />} />
                    <Route path="/relatorios" element={<RelatoriosPage />} />
                    <Route path="/configuracoes" element={<ConfiguracoesPage />} />
                  </Route>
                </Route>
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
