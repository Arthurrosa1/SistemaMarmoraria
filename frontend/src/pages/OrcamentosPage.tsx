import { useMemo, useState, type FormEvent } from "react";
import { FaCheckCircle, FaFileInvoiceDollar, FaHourglassHalf, FaPercentage, FaPlus, FaTrash } from "react-icons/fa";

import { useAcaoOrcamento, useClientes, useCriarOrcamento, useExcluirOrcamento, useOrcamentos } from "@/api/hooks";
import { STATUS_ORCAMENTO, type Orcamento, type StatusOrcamento } from "@/api/types";
import { Badge, TableStatus } from "@/components/Feedback";
import { FormActions, Input, SearchBox, Select } from "@/components/Form";
import { ConfirmDialog, Modal } from "@/components/Modal";
import { StatCard } from "@/components/StatCard";
import { useToast } from "@/components/Toast";
import { contem, formatDate, formatMoney, hojeISO } from "@/lib/format";
import { STATUS_ORCAMENTO_TONE } from "@/lib/status";

function NovoOrcamentoForm({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const { data: clientes = [] } = useClientes();
  const criar = useCriarOrcamento();
  const [clienteId, setClienteId] = useState("");
  const [material, setMaterial] = useState("");
  const [valor, setValor] = useState("");
  const [validade, setValidade] = useState("");
  const [erro, setErro] = useState("");

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!clienteId || !material.trim() || !valor) {
      setErro("Preencha cliente, material e valor estimado.");
      return;
    }
    try {
      const novo = await criar.mutateAsync({
        clienteId: Number(clienteId),
        material,
        valorEstimado: Number(valor),
        validade: validade || null,
      });
      toast.sucesso(`Orçamento ${novo.codigo} criado.`);
      onClose();
    } catch (err) {
      setErro(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <form onSubmit={salvar}>
      {erro && <span className="form-error">{erro}</span>}
      <Select label="Cliente" required value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
        <option value="">Selecione um cliente</option>
        {clientes.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nome}
          </option>
        ))}
      </Select>
      <Input
        label="Material"
        required
        placeholder="Ex: Mármore Travertino"
        value={material}
        onChange={(e) => setMaterial(e.target.value)}
      />
      <div className="form-row">
        <Input
          label="Valor estimado (R$)"
          required
          type="number"
          min="0"
          step="0.01"
          placeholder="0,00"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
        />
        <Input label="Válido até" type="date" min={hojeISO()} value={validade} onChange={(e) => setValidade(e.target.value)} />
      </div>
      <FormActions onCancel={onClose} enviando={criar.isPending} label="Salvar orçamento" />
    </form>
  );
}

function vencido(o: Orcamento) {
  return o.validade !== null && o.validade < hojeISO() && (o.status === "Pendente" || o.status === "Aprovado");
}

export default function OrcamentosPage() {
  const toast = useToast();
  const { data: orcamentos = [], isLoading, error, refetch } = useOrcamentos();
  const acao = useAcaoOrcamento();
  const excluir = useExcluirOrcamento();

  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<StatusOrcamento | "">("");
  const [modalAberto, setModalAberto] = useState(false);
  const [excluindo, setExcluindo] = useState<Orcamento | null>(null);

  const filtrados = useMemo(
    () =>
      orcamentos.filter(
        (o) => (!filtroStatus || o.status === filtroStatus) && contem(busca, o.cliente.nome, o.material, o.codigo),
      ),
    [orcamentos, busca, filtroStatus],
  );

  const resumo = useMemo(() => {
    const conta = (s: StatusOrcamento) => orcamentos.filter((o) => o.status === s).length;
    const decididos = orcamentos.filter((o) => o.status !== "Pendente").length;
    return {
      pendentes: conta("Pendente"),
      aprovados: conta("Aprovado"),
      valorEmAberto: orcamentos
        .filter((o) => o.status === "Pendente" || o.status === "Aprovado")
        .reduce((s, o) => s + o.valorEstimado, 0),
      // conversão sobre os orçamentos já decididos (pendentes ainda não contam)
      taxa: decididos ? Math.round((conta("Convertido") / decididos) * 100) : 0,
    };
  }, [orcamentos]);

  function executar(o: Orcamento, tipo: "aprovar" | "recusar" | "converter") {
    const mensagens = {
      aprovar: `Orçamento ${o.codigo} aprovado.`,
      recusar: `Orçamento ${o.codigo} recusado.`,
      converter: `Orçamento ${o.codigo} convertido em pedido.`,
    };
    acao.mutate({ id: o.id, acao: tipo }, { onSuccess: () => toast.sucesso(mensagens[tipo]), onError: toast.erro });
  }

  return (
    <>
      <div className="stats-row">
        <StatCard title="Pendentes" value={resumo.pendentes} subtitle="Aguardando aprovação" icon={<FaHourglassHalf />} tone="amber" carregando={isLoading} />
        <StatCard title="Aprovados" value={resumo.aprovados} subtitle="Prontos para virar pedido" icon={<FaCheckCircle />} tone="blue" carregando={isLoading} />
        <StatCard title="Valor em aberto" value={formatMoney(resumo.valorEmAberto)} subtitle="Pendentes + aprovados" icon={<FaFileInvoiceDollar />} tone="purple" carregando={isLoading} />
        <StatCard title="Taxa de conversão" value={`${resumo.taxa}%`} subtitle="Dos orçamentos decididos" icon={<FaPercentage />} tone="green" carregando={isLoading} />
      </div>

      <div className="page-toolbar">
        <div className="page-toolbar-filtros">
          <SearchBox value={busca} onChange={setBusca} placeholder="Buscar por cliente, material ou nº..." />
          <select
            className="filtro-select"
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value as StatusOrcamento | "")}
            aria-label="Filtrar por status"
          >
            <option value="">Todos os status</option>
            {STATUS_ORCAMENTO.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <button className="btn-primary" onClick={() => setModalAberto(true)}>
          <FaPlus /> Novo orçamento
        </button>
      </div>

      <section className="panel">
        <h3>
          Orçamentos<span className="contador">{filtrados.length}</span>
        </h3>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Orçamento</th>
                <th>Cliente</th>
                <th>Material</th>
                <th className="num">Valor estimado</th>
                <th>Válido até</th>
                <th>Status</th>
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
                mensagemVazio={orcamentos.length ? "Nenhum orçamento encontrado" : "Nenhum orçamento cadastrado"}
              />
              {filtrados.map((o) => (
                <tr key={o.id}>
                  <td className="mono">{o.codigo}</td>
                  <td>{o.cliente.nome}</td>
                  <td className="cell-truncate" title={o.material}>
                    {o.material}
                  </td>
                  <td className="num">{formatMoney(o.valorEstimado)}</td>
                  <td>
                    {formatDate(o.validade)}
                    {vencido(o) && <span className="sub" style={{ color: "var(--danger)" }}>Vencido</span>}
                  </td>
                  <td>
                    <Badge tone={STATUS_ORCAMENTO_TONE[o.status]}>{o.status}</Badge>
                  </td>
                  <td>
                    <div className="table-actions">
                      {o.status === "Pendente" && (
                        <>
                          <button className="btn-mini success" disabled={acao.isPending} onClick={() => executar(o, "aprovar")}>
                            Aprovar
                          </button>
                          <button className="btn-mini danger" disabled={acao.isPending} onClick={() => executar(o, "recusar")}>
                            Recusar
                          </button>
                        </>
                      )}
                      {o.status === "Aprovado" && (
                        <button className="btn-mini primary" disabled={acao.isPending} onClick={() => executar(o, "converter")}>
                          Converter em pedido
                        </button>
                      )}
                      {o.status !== "Convertido" && (
                        <button className="btn-mini ghost" onClick={() => setExcluindo(o)} aria-label={`Excluir ${o.codigo}`}>
                          <FaTrash />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modalAberto && (
        <Modal title="Novo orçamento" onClose={() => setModalAberto(false)}>
          <NovoOrcamentoForm onClose={() => setModalAberto(false)} />
        </Modal>
      )}

      {excluindo && (
        <ConfirmDialog
          titulo="Excluir orçamento"
          mensagem={
            <>
              Excluir o orçamento <strong>{excluindo.codigo}</strong> de <strong>{excluindo.cliente.nome}</strong>?
            </>
          }
          confirmarLabel="Excluir"
          perigo
          carregando={excluir.isPending}
          onConfirm={() =>
            excluir.mutate(excluindo.id, {
              onSuccess: () => {
                toast.sucesso("Orçamento excluído.");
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
