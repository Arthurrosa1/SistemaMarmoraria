import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FaClipboardList, FaCrown, FaPercentage, FaTicketAlt } from "react-icons/fa";

import { useRelatorios } from "@/api/hooks";
import type { StatusPedido } from "@/api/types";
import { EmptyState, ErrorState } from "@/components/Feedback";
import { StatCard } from "@/components/StatCard";
import { axisTick, tooltipStyle } from "@/lib/chart";
import { formatMoney } from "@/lib/format";
import { STATUS_PEDIDO_TONE, TONE_COLOR } from "@/lib/status";
import "./relatorios.css";

export default function RelatoriosPage() {
  const { data, isLoading, error, refetch } = useRelatorios();

  if (error && !data) return <ErrorState erro={error} onRetry={() => refetch()} />;

  const maiorRanking = data?.rankingClientes[0]?.total || 1;

  return (
    <>
      <div className="stats-row">
        <StatCard title="Ticket médio" value={data && formatMoney(data.ticketMedio)} subtitle="Por pedido" icon={<FaTicketAlt />} tone="blue" carregando={isLoading} />
        <StatCard
          title="Taxa de conversão"
          value={data && `${data.taxaConversao.toLocaleString("pt-BR")}%`}
          subtitle="Orçamentos → pedidos"
          icon={<FaPercentage />}
          tone="green"
          carregando={isLoading}
        />
        <StatCard title="Cliente destaque" value={data?.clienteDestaque ?? "—"} subtitle="Maior volume em pedidos" icon={<FaCrown />} tone="purple" carregando={isLoading} />
        <StatCard
          title="Pedidos no total"
          value={data?.totalPedidos}
          subtitle={data && `${data.totalClientes} clientes cadastrados`}
          icon={<FaClipboardList />}
          tone="amber"
          carregando={isLoading}
        />
      </div>

      <div className="charts-row iguais">
        <section className="panel">
          <h3>Pedidos por status</h3>
          {isLoading ? (
            <span className="skeleton skeleton-chart" />
          ) : !data?.pedidosPorStatus.length ? (
            <EmptyState titulo="Sem pedidos ainda" />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data.pedidosPorStatus} margin={{ left: -20, top: 10 }}>
                <XAxis dataKey="rotulo" tick={axisTick} axisLine={false} tickLine={false} interval={0} />
                <YAxis tick={axisTick} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip formatter={(v) => [String(v), "Pedidos"]} {...tooltipStyle} />
                <Bar dataKey="total" radius={[6, 6, 0, 0]} barSize={36}>
                  {data.pedidosPorStatus.map((e) => (
                    <Cell key={e.rotulo} fill={TONE_COLOR[STATUS_PEDIDO_TONE[e.rotulo as StatusPedido] ?? "gray"]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </section>

        <section className="panel">
          <h3>Pedidos por tipo de material</h3>
          {isLoading ? (
            <span className="skeleton skeleton-chart" />
          ) : !data?.pedidosPorCategoria.length ? (
            <EmptyState titulo="Sem pedidos ainda" />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data.pedidosPorCategoria} layout="vertical" margin={{ left: 10, top: 10 }}>
                <XAxis type="number" tick={axisTick} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="rotulo" width={90} tick={axisTick} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => [String(v), "Pedidos"]} {...tooltipStyle} />
                <Bar dataKey="total" fill="#8b5cf6" radius={[0, 6, 6, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </section>
      </div>

      <section className="panel">
        <h3>Clientes que mais compraram</h3>
        {isLoading ? (
          <span className="skeleton" />
        ) : !data?.rankingClientes.length ? (
          <EmptyState titulo="Ainda não há pedidos suficientes para gerar um ranking" />
        ) : (
          <ol className="ranking-list">
            {data.rankingClientes.map((c, i) => (
              <li className="ranking-item" key={c.rotulo}>
                <span className="ranking-pos">{i + 1}</span>
                <div className="ranking-info">
                  <div className="ranking-header">
                    <span>{c.rotulo}</span>
                    <span>{formatMoney(c.total)}</span>
                  </div>
                  <div className="ranking-bar">
                    <div className="ranking-bar-fill" style={{ width: `${Math.round((c.total / maiorRanking) * 100)}%` }} />
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
