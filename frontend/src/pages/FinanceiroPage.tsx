import { useMemo, useState, type FormEvent } from "react";
import { Bar, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FaArrowDown, FaArrowUp, FaBalanceScale, FaChartPie, FaFileInvoice, FaPaperclip, FaPlus, FaTrash } from "react-icons/fa";

import { abrirAnexoGasto, useCriarGasto, useExcluirGasto, useGastos, usePedidos, useResumoFinanceiro } from "@/api/hooks";
import { CATEGORIAS_GASTO, type CategoriaGasto, type Gasto, type GastoInput } from "@/api/types";
import { TableStatus } from "@/components/Feedback";
import { FormActions, Input, SearchBox, Select, Textarea } from "@/components/Form";
import { ConfirmDialog, Modal } from "@/components/Modal";
import { StatCard } from "@/components/StatCard";
import { useToast } from "@/components/Toast";
import { axisTick, tooltipStyle } from "@/lib/chart";
import { contem, formatDate, formatMes, formatMoney, formatMoneyCompact, hojeISO } from "@/lib/format";
import { COR_GASTO } from "@/lib/status";

function NovoGastoForm({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const { data: pedidos = [] } = usePedidos();
  const criar = useCriarGasto();
  const [dados, setDados] = useState<GastoInput>({
    titulo: "",
    categoria: "Material",
    valor: "",
    data: hojeISO(),
    descricao: "",
    pedidoId: "",
    notaFiscal: "",
    anexo: null,
  });
  const [erro, setErro] = useState("");

  const set = <K extends keyof GastoInput>(campo: K, valor: GastoInput[K]) => setDados((d) => ({ ...d, [campo]: valor }));

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!dados.titulo.trim() || !(Number(dados.valor) > 0)) {
      setErro("Preencha o título e um valor maior que zero.");
      return;
    }
    if (dados.anexo && dados.anexo.size > 10 * 1024 * 1024) {
      setErro("O anexo deve ter no máximo 10 MB.");
      return;
    }
    try {
      await criar.mutateAsync(dados);
      toast.sucesso("Gasto registrado.");
      onClose();
    } catch (err) {
      setErro(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <form onSubmit={salvar}>
      {erro && <span className="form-error">{erro}</span>}
      <Input
        label="Título do gasto"
        required
        placeholder="Ex: Conta de luz - Agosto"
        value={dados.titulo}
        onChange={(e) => set("titulo", e.target.value)}
      />
      <div className="form-row">
        <Select label="Categoria" value={dados.categoria} onChange={(e) => set("categoria", e.target.value as CategoriaGasto)}>
          {CATEGORIAS_GASTO.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <Input
          label="Valor (R$)"
          required
          type="number"
          min="0.01"
          step="0.01"
          placeholder="0,00"
          value={dados.valor}
          onChange={(e) => set("valor", e.target.value)}
        />
      </div>
      <div className="form-row">
        <Input label="Data do gasto" type="date" value={dados.data} onChange={(e) => set("data", e.target.value)} />
        <Select label="Referente ao pedido" value={dados.pedidoId} onChange={(e) => set("pedidoId", e.target.value)}>
          <option value="">Gasto geral</option>
          {pedidos.map((p) => (
            <option key={p.id} value={p.id}>
              {p.codigo} — {p.cliente.nome}
            </option>
          ))}
        </Select>
      </div>
      <Textarea
        label="Descrição"
        placeholder="Detalhes desse gasto..."
        value={dados.descricao}
        onChange={(e) => set("descricao", e.target.value)}
      />
      <Input
        label="Nota fiscal (opcional)"
        placeholder="Número ou chave de acesso da NF-e"
        value={dados.notaFiscal}
        onChange={(e) => set("notaFiscal", e.target.value)}
      />
      <Input
        label="Anexo da NF-e (opcional)"
        type="file"
        accept=".pdf,.xml,.png,.jpg,.jpeg"
        onChange={(e) => set("anexo", e.target.files?.[0] ?? null)}
        hint={
          dados.anexo ? (
            <span className="anexo-preview">
              <FaPaperclip /> {dados.anexo.name}
            </span>
          ) : (
            "PDF, XML ou imagem, até 10 MB."
          )
        }
      />
      <FormActions onCancel={onClose} enviando={criar.isPending} label="Salvar gasto" />
    </form>
  );
}

export default function FinanceiroPage() {
  const toast = useToast();
  const { data: resumo, isLoading: carregandoResumo } = useResumoFinanceiro();
  const { data: gastos = [], isLoading, error, refetch } = useGastos();
  const excluir = useExcluirGasto();

  const [busca, setBusca] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState<CategoriaGasto | "">("");
  const [modalAberto, setModalAberto] = useState(false);
  const [excluindo, setExcluindo] = useState<Gasto | null>(null);

  const filtrados = useMemo(
    () =>
      gastos.filter(
        (g) =>
          (!filtroCategoria || g.categoria === filtroCategoria) &&
          contem(busca, g.titulo, g.descricao, g.pedidoCodigo, g.pedidoCliente, g.notaFiscal),
      ),
    [gastos, busca, filtroCategoria],
  );
  const totalFiltrado = filtrados.reduce((s, g) => s + g.valor, 0);

  const grafico = resumo?.porMes.map((p) => ({ ...p, mes: formatMes(p.mes) })) ?? [];
  const saldo = resumo?.saldo ?? 0;

  async function abrirAnexo(g: Gasto) {
    try {
      await abrirAnexoGasto(g);
    } catch (err) {
      toast.erro(err);
    }
  }

  return (
    <>
      <div className="stats-row">
        <StatCard title="Total recebido" value={resumo && formatMoney(resumo.totalRecebido)} subtitle="Pedidos não cancelados" icon={<FaArrowDown />} tone="green" carregando={carregandoResumo} />
        <StatCard title="Total de custos" value={resumo && formatMoney(resumo.totalCustos)} subtitle={`${gastos.length} lançamentos`} icon={<FaArrowUp />} tone="amber" carregando={carregandoResumo} />
        <StatCard
          title="Saldo"
          value={resumo && formatMoney(saldo)}
          subtitle={saldo >= 0 ? "Positivo" : "Negativo"}
          trend={saldo >= 0}
          icon={<FaBalanceScale />}
          tone={saldo >= 0 ? "blue" : "red"}
          carregando={carregandoResumo}
        />
        <StatCard title="Maior categoria de gasto" value={resumo?.maiorCategoria ?? "—"} subtitle="Em todo o período" icon={<FaChartPie />} tone="purple" carregando={carregandoResumo} />
      </div>

      <section className="panel">
        <h3>Receita x despesa nos últimos 6 meses</h3>
        {carregandoResumo ? (
          <span className="skeleton skeleton-chart" />
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={grafico} margin={{ left: 0, right: 8, top: 10 }}>
              <XAxis dataKey="mes" tick={axisTick} axisLine={false} tickLine={false} />
              <YAxis tick={axisTick} axisLine={false} tickLine={false} width={70} tickFormatter={(v: number) => formatMoneyCompact(v)} />
              <Tooltip formatter={(v) => formatMoney(Number(v))} {...tooltipStyle} />
              <Legend wrapperStyle={{ color: "#9a9ba8", fontSize: 12 }} />
              <Bar dataKey="despesa" name="Despesa" fill="#f5a524" radius={[6, 6, 0, 0]} barSize={26} />
              <Line type="monotone" dataKey="receita" name="Receita" stroke="#38bdf8" strokeWidth={2} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </section>

      <div className="page-toolbar">
        <div className="page-toolbar-filtros">
          <SearchBox value={busca} onChange={setBusca} placeholder="Buscar por título, descrição, pedido ou NF..." />
          <select
            className="filtro-select"
            value={filtroCategoria}
            onChange={(e) => setFiltroCategoria(e.target.value as CategoriaGasto | "")}
            aria-label="Filtrar por categoria"
          >
            <option value="">Todas as categorias</option>
            {CATEGORIAS_GASTO.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <button className="btn-primary" onClick={() => setModalAberto(true)}>
          <FaPlus /> Novo gasto
        </button>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h3>
            Lançamentos<span className="contador">{filtrados.length}</span>
          </h3>
          {filtrados.length > 0 && <span className="contador">Total: {formatMoney(totalFiltrado)}</span>}
        </div>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Título</th>
                <th>Categoria</th>
                <th>Pedido relacionado</th>
                <th className="num">Valor</th>
                <th>Data</th>
                <th>NF-e</th>
                <th aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              <TableStatus
                colSpan={7}
                carregando={isLoading}
                erro={error}
                onRetry={() => refetch()}
                vazio={!filtrados.length}
                mensagemVazio={gastos.length ? "Nenhum gasto encontrado" : "Nenhum gasto registrado"}
              />
              {filtrados.map((g) => (
                <tr key={g.id}>
                  <td>
                    {g.titulo}
                    {g.descricao && (
                      <span className="sub cell-truncate" title={g.descricao}>
                        {g.descricao}
                      </span>
                    )}
                  </td>
                  <td>
                    <span className="badge" style={{ background: `${COR_GASTO[g.categoria]}26`, color: COR_GASTO[g.categoria] }}>
                      {g.categoria}
                    </span>
                  </td>
                  <td>{g.pedidoCodigo ? `${g.pedidoCodigo} — ${g.pedidoCliente}` : <span style={{ color: "var(--ash-dim)" }}>Gasto geral</span>}</td>
                  <td className="num">{formatMoney(g.valor)}</td>
                  <td>{formatDate(g.data)}</td>
                  <td>
                    {g.anexoNome ? (
                      <button type="button" className="link-button" onClick={() => abrirAnexo(g)} title={g.notaFiscal || g.anexoNome}>
                        <FaFileInvoice /> {g.anexoNome}
                      </button>
                    ) : g.notaFiscal ? (
                      <span className="link-button" title={g.notaFiscal} style={{ cursor: "default" }}>
                        <FaFileInvoice /> Informada
                      </span>
                    ) : (
                      <span style={{ color: "var(--ash-dim)" }}>—</span>
                    )}
                  </td>
                  <td>
                    <div className="table-actions">
                      <button className="btn-mini ghost" onClick={() => setExcluindo(g)} aria-label={`Excluir ${g.titulo}`}>
                        <FaTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modalAberto && (
        <Modal title="Novo gasto" onClose={() => setModalAberto(false)} largura="lg">
          <NovoGastoForm onClose={() => setModalAberto(false)} />
        </Modal>
      )}

      {excluindo && (
        <ConfirmDialog
          titulo="Excluir gasto"
          mensagem={
            <>
              Excluir o lançamento <strong>{excluindo.titulo}</strong> de <strong>{formatMoney(excluindo.valor)}</strong>?
              {excluindo.anexoNome && " O anexo também será apagado."}
            </>
          }
          confirmarLabel="Excluir"
          perigo
          carregando={excluir.isPending}
          onConfirm={() =>
            excluir.mutate(excluindo.id, {
              onSuccess: () => {
                toast.sucesso("Gasto excluído.");
                setExcluindo(null);
              },
              onError: toast.erro,
            })
          }
          onClose={() => setExcluindo(null)}
        />
      )}
    </>
  );
}
