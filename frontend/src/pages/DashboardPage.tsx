import { Link } from "react-router-dom";
import { Area, AreaChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FaClipboardList, FaDollarSign, FaIndustry, FaUsers } from "react-icons/fa";

import { useDashboard } from "@/api/hooks";
import type { CategoriaMaterial } from "@/api/types";
import { Badge, EmptyState, ErrorState, TableStatus } from "@/components/Feedback";
import { StatCard } from "@/components/StatCard";
import { axisTick, tooltipStyle } from "@/lib/chart";
import { formatDate, formatMes, formatMoney, formatMoneyCompact, formatNumber, formatPercent } from "@/lib/format";
import { COR_MATERIAL, STATUS_PEDIDO_TONE } from "@/lib/status";

export default function DashboardPage() {
  const { data, isLoading, error, refetch } = useDashboard();

  if (error && !data) return <ErrorState erro={error} onRetry={() => refetch()} />;

  const faturamento = data?.faturamentoPorMes.map((p) => ({ mes: formatMes(p.rotulo), valor: p.total })) ?? [];
  const variacao = data?.faturamentoVariacao;

  return (
    <>
      <div className="stats-row">
        <StatCard
          title="Pedidos em aberto"
          value={data?.pedidosAbertos}
          subtitle={data && (data.pedidosHoje ? `+${data.pedidosHoje} hoje` : "Nenhum novo hoje")}
          trend={data ? (data.pedidosHoje > 0 ? true : undefined) : undefined}
          icon={<FaClipboardList />}
          tone="blue"
          carregando={isLoading}
        />
        <StatCard
          title="Clientes ativos"
          value={data?.clientesAtivos}
          subtitle={data && (data.clientesNovosMes ? `+${data.clientesNovosMes} novos no mês` : "Últimos 12 meses")}
          trend={data?.clientesNovosMes ? true : undefined}
          icon={<FaUsers />}
          tone="purple"
          carregando={isLoading}
        />
        <StatCard
          title="Em produção"
          value={data?.emProducao}
          subtitle="Pedidos na oficina"
          icon={<FaIndustry />}
          tone="amber"
          carregando={isLoading}
        />
        <StatCard
          title="Faturamento do mês"
          value={data && formatMoney(data.faturamentoMes)}
          subtitle={variacao == null ? "Sem base no mês anterior" : `${formatPercent(variacao)} vs. mês anterior`}
          trend={variacao == null ? undefined : variacao >= 0}
          icon={<FaDollarSign />}
          tone="green"
          carregando={isLoading}
        />
      </div>

      <div className="charts-row">
        <section className="panel">
          <h3>Faturamento nos últimos 6 meses</h3>
          {isLoading ? (
            <span className="skeleton skeleton-chart" />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={faturamento} margin={{ left: 0, right: 8, top: 10 }}>
                <defs>
                  <linearGradient id="corFaturamento" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="mes" tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis
                  tick={axisTick}
                  axisLine={false}
                  tickLine={false}
                  width={70}
                  tickFormatter={(v: number) => formatMoneyCompact(v)}
                />
                <Tooltip formatter={(v) => [formatMoney(Number(v)), "Faturamento"]} {...tooltipStyle} />
                <Area type="monotone" dataKey="valor" stroke="#8b5cf6" strokeWidth={2} fill="url(#corFaturamento)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </section>

        <section className="panel">
          <h3>Estoque por categoria (m²)</h3>
          {isLoading ? (
            <span className="skeleton skeleton-chart" />
          ) : !data?.estoquePorCategoria.length ? (
            <EmptyState titulo="Nenhum material em estoque" />
          ) : (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={data.estoquePorCategoria}
                    dataKey="total"
                    nameKey="rotulo"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={3}
                    stroke="#171922"
                  >
                    {data.estoquePorCategoria.map((e) => (
                      <Cell key={e.rotulo} fill={COR_MATERIAL[e.rotulo as CategoriaMaterial] ?? "#6b6d7a"} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => `${formatNumber(Number(v))} m²`} {...tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="legenda">
                {data.estoquePorCategoria.map((item) => (
                  <div className="legenda-item" key={item.rotulo}>
                    <span
                      className="dot"
                      style={{ background: COR_MATERIAL[item.rotulo as CategoriaMaterial] ?? "#6b6d7a" }}
                    />
                    {item.rotulo}
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h3>Pedidos recentes</h3>
          <Link to="/pedidos" className="panel-link">
            Ver todos
          </Link>
        </div>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Cliente</th>
                <th>Material</th>
                <th className="num">Valor</th>
                <th>Status</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              <TableStatus
                colSpan={6}
                carregando={isLoading}
                erro={null}
                vazio={!data?.pedidosRecentes.length}
                mensagemVazio="Nenhum pedido cadastrado ainda"
              />
              {data?.pedidosRecentes.map((p) => (
                <tr key={p.id}>
                  <td className="mono">{p.codigo}</td>
                  <td>{p.cliente.nome}</td>
                  <td className="cell-truncate">{p.material}</td>
                  <td className="num">{formatMoney(p.valor)}</td>
                  <td>
                    <Badge tone={STATUS_PEDIDO_TONE[p.status]}>{p.status}</Badge>
                  </td>
                  <td>{formatDate(p.data)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
