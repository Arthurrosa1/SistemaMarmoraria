import { useMemo } from "react";
import "../dashboard/dashboard.css";
import "./relatorios.css";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

import { FaTicketAlt, FaPercentage, FaCrown, FaClipboardList } from "react-icons/fa";

import Sidebar from "../../components/sidebar/sidebar";
import Header from "../../components/header/header";
import StatCard from "../../components/statCard/statCard";

import { useData } from "../../data/DataContext";
import { CATEGORIAS_MATERIAL, getStatusTone } from "../../data/mockData";

function formatMoney(valor) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

const STATUS_CORES = {
  gray: "#9a9ba8",
  amber: "#f5a524",
  blue: "#38bdf8",
  green: "#22c55e",
};

const tooltipStyle = {
  contentStyle: {
    background: "#171922",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 12,
    color: "#f2f1ec",
  },
  labelStyle: { color: "#9a9ba8" },
  itemStyle: { color: "#f2f1ec" },
  cursor: { fill: "rgba(255,255,255,0.03)" },
};

function Relatorios() {
  const { pedidos, clientes, orcamentos } = useData();

  const ticketMedio = useMemo(() => {
    if (!pedidos.length) return 0;
    return pedidos.reduce((soma, p) => soma + p.valor, 0) / pedidos.length;
  }, [pedidos]);

  const taxaConversaoOrcamentos = useMemo(() => {
    if (!orcamentos.length) return 0;
    const convertidos = orcamentos.filter((o) => o.status === "Convertido").length;
    return Math.round((convertidos / orcamentos.length) * 100);
  }, [orcamentos]);

  const clienteDestaque = useMemo(() => {
    const totais = {};
    pedidos.forEach((p) => {
      totais[p.cliente] = (totais[p.cliente] || 0) + p.valor;
    });
    const entradas = Object.entries(totais).sort((a, b) => b[1] - a[1]);
    return entradas[0]?.[0] || "—";
  }, [pedidos]);

  const dadosPorStatus = useMemo(() => {
    const contagem = {};
    pedidos.forEach((p) => {
      contagem[p.status] = (contagem[p.status] || 0) + 1;
    });
    return Object.entries(contagem).map(([status, total]) => ({
      status,
      total,
      tone: getStatusTone(status),
    }));
  }, [pedidos]);

  const dadosPorMaterial = useMemo(() => {
    const contagem = {};
    CATEGORIAS_MATERIAL.forEach((cat) => {
      contagem[cat] = 0;
    });
    pedidos.forEach((p) => {
      const encontrada = CATEGORIAS_MATERIAL.find((cat) =>
        p.material.toLowerCase().includes(cat.toLowerCase())
      );
      contagem[encontrada || "Outros"] = (contagem[encontrada || "Outros"] || 0) + 1;
    });
    return Object.entries(contagem)
      .filter(([, total]) => total > 0)
      .map(([material, total]) => ({ material, total }));
  }, [pedidos]);

  const rankingClientes = useMemo(() => {
    const totais = {};
    pedidos.forEach((p) => {
      totais[p.cliente] = (totais[p.cliente] || 0) + p.valor;
    });
    const ordenado = Object.entries(totais)
      .map(([nome, total]) => ({ nome, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
    const maior = ordenado[0]?.total || 1;
    return ordenado.map((c) => ({ ...c, percentual: Math.round((c.total / maior) * 100) }));
  }, [pedidos]);

  return (
    <div className="dashboard">
      <Sidebar />

      <div className="dashboard-content">
        <Header title="Relatórios" />

        <div className="stats-row">
          <StatCard title="Ticket médio" value={formatMoney(ticketMedio)} subtitle="Por pedido" icon={<FaTicketAlt />} tone="blue" />
          <StatCard title="Taxa de conversão" value={`${taxaConversaoOrcamentos}%`} subtitle="Orçamentos → pedidos" icon={<FaPercentage />} tone="green" />
          <StatCard title="Cliente destaque" value={clienteDestaque} subtitle="Maior volume em pedidos" icon={<FaCrown />} tone="purple" />
          <StatCard title="Pedidos no total" value={pedidos.length} subtitle={`${clientes.length} clientes ativos`} icon={<FaClipboardList />} tone="amber" />
        </div>

        <div className="charts-row">
          <div className="panel">
            <h3>Pedidos por status</h3>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={dadosPorStatus} margin={{ left: -20, top: 10 }}>
                <XAxis dataKey="status" tick={{ fontSize: 12, fill: "#9a9ba8" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: "#9a9ba8" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="total" radius={[6, 6, 0, 0]} barSize={36}>
                  {dadosPorStatus.map((entry) => (
                    <Cell key={entry.status} fill={STATUS_CORES[entry.tone]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="panel">
            <h3>Pedidos por tipo de material</h3>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={dadosPorMaterial} layout="vertical" margin={{ left: 10, top: 10 }}>
                <XAxis type="number" tick={{ fontSize: 12, fill: "#9a9ba8" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="material" width={90} tick={{ fontSize: 12, fill: "#9a9ba8" }} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="total" fill="#8b5cf6" radius={[0, 6, 6, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel" style={{ marginTop: 18 }}>
          <h3>Clientes que mais compraram</h3>
          <div className="ranking-list">
            {rankingClientes.map((c, i) => (
              <div className="ranking-item" key={c.nome}>
                <span className="ranking-pos">{i + 1}</span>
                <div className="ranking-info">
                  <div className="ranking-header">
                    <span>{c.nome}</span>
                    <span>{formatMoney(c.total)}</span>
                  </div>
                  <div className="ranking-bar">
                    <div className="ranking-bar-fill" style={{ width: `${c.percentual}%` }} />
                  </div>
                </div>
              </div>
            ))}
            {rankingClientes.length === 0 && (
              <p style={{ color: "var(--ash-dim)" }}>Ainda não há pedidos suficientes para gerar um ranking.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Relatorios;
