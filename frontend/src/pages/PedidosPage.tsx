import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";

import { useAtualizarPedido, useClientes, useCriarPedido, useExcluirPedido, usePedidos } from "@/api/hooks";
import { STATUS_PEDIDO, type Pedido, type StatusPedido } from "@/api/types";
import { TableStatus } from "@/components/Feedback";
import { FormActions, Input, SearchBox, Select, Textarea } from "@/components/Form";
import { ConfirmDialog, Modal } from "@/components/Modal";
import { useToast } from "@/components/Toast";
import { contem, formatDate, formatMoney, hojeISO } from "@/lib/format";
import { STATUS_PEDIDO_TONE } from "@/lib/status";

function PedidoForm({ pedido, onClose }: { pedido?: Pedido; onClose: () => void }) {
  const toast = useToast();
  const { data: clientes = [] } = useClientes();
  const criar = useCriarPedido();
  const atualizar = useAtualizarPedido();

  const [clienteId, setClienteId] = useState(pedido ? String(pedido.cliente.id) : "");
  const [material, setMaterial] = useState(pedido?.material ?? "");
  const [valor, setValor] = useState(pedido ? String(pedido.valor) : "");
  const [status, setStatus] = useState<StatusPedido>(pedido?.status ?? "Orçamento");
  const [data, setData] = useState(pedido?.data ?? hojeISO());
  const [observacoes, setObservacoes] = useState(pedido?.observacoes ?? "");
  const [erro, setErro] = useState("");

  const enviando = criar.isPending || atualizar.isPending;

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!clienteId || !material.trim() || !valor) {
      setErro("Preencha cliente, material e valor.");
      return;
    }
    const dados = { clienteId: Number(clienteId), material, valor: Number(valor), status, data, observacoes };
    try {
      if (pedido) {
        await atualizar.mutateAsync({ id: pedido.id, dados });
        toast.sucesso(`Pedido ${pedido.codigo} atualizado.`);
      } else {
        const novo = await criar.mutateAsync(dados);
        toast.sucesso(`Pedido ${novo.codigo} criado.`);
      }
      onClose();
    } catch (err) {
      setErro(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <form onSubmit={salvar}>
      {erro && <span className="form-error">{erro}</span>}
      <Select
        label="Cliente"
        required
        value={clienteId}
        onChange={(e) => setClienteId(e.target.value)}
        hint={
          !clientes.length && (
            <>
              Nenhum cliente cadastrado. <Link to="/clientes">Cadastre um cliente</Link> primeiro.
            </>
          )
        }
      >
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
        placeholder="Ex: Granito Preto São Gabriel"
        value={material}
        onChange={(e) => setMaterial(e.target.value)}
      />
      <div className="form-row">
        <Input
          label="Valor (R$)"
          required
          type="number"
          min="0"
          step="0.01"
          placeholder="0,00"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
        />
        <Input label="Data" type="date" value={data} onChange={(e) => setData(e.target.value)} />
      </div>
      <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as StatusPedido)}>
        {STATUS_PEDIDO.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </Select>
      <Textarea
        label="Observações"
        placeholder="Medidas, acabamento, prazo de entrega..."
        value={observacoes}
        onChange={(e) => setObservacoes(e.target.value)}
      />
      <FormActions onCancel={onClose} enviando={enviando} label={pedido ? "Salvar alterações" : "Criar pedido"} />
    </form>
  );
}

export default function PedidosPage() {
  const toast = useToast();
  const { data: pedidos = [], isLoading, error, refetch } = usePedidos();
  const atualizar = useAtualizarPedido();
  const excluir = useExcluirPedido();

  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<StatusPedido | "">("");
  const [editando, setEditando] = useState<Pedido | "novo" | null>(null);
  const [excluindo, setExcluindo] = useState<Pedido | null>(null);

  const filtrados = useMemo(
    () =>
      pedidos.filter(
        (p) =>
          (!filtroStatus || p.status === filtroStatus) && contem(busca, p.cliente.nome, p.codigo, p.material),
      ),
    [pedidos, busca, filtroStatus],
  );

  function mudarStatus(p: Pedido, status: StatusPedido) {
    atualizar.mutate(
      { id: p.id, dados: { status } },
      {
        onSuccess: () => toast.sucesso(`${p.codigo}: ${status}`),
        onError: toast.erro,
      },
    );
  }

  function confirmarExclusao() {
    if (!excluindo) return;
    excluir.mutate(excluindo.id, {
      onSuccess: () => {
        toast.sucesso(`Pedido ${excluindo.codigo} excluído.`);
        setExcluindo(null);
      },
      onError: toast.erro,
    });
  }

  return (
    <>
      <div className="page-toolbar" style={{ marginTop: 0 }}>
        <div className="page-toolbar-filtros">
          <SearchBox value={busca} onChange={setBusca} placeholder="Buscar por cliente, material ou nº do pedido..." />
          <select
            className="filtro-select"
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value as StatusPedido | "")}
            aria-label="Filtrar por status"
          >
            <option value="">Todos os status</option>
            {STATUS_PEDIDO.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <button className="btn-primary" onClick={() => setEditando("novo")}>
          <FaPlus /> Novo pedido
        </button>
      </div>

      <section className="panel">
        <h3>
          Pedidos<span className="contador">{filtrados.length}</span>
        </h3>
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
                mensagemVazio={pedidos.length ? "Nenhum pedido corresponde aos filtros" : "Nenhum pedido cadastrado"}
              />
              {filtrados.map((p) => (
                <tr key={p.id}>
                  <td className="mono">{p.codigo}</td>
                  <td>{p.cliente.nome}</td>
                  <td className="cell-truncate" title={p.material}>
                    {p.material}
                  </td>
                  <td className="num">{formatMoney(p.valor)}</td>
                  <td>
                    <select
                      className={`status-select badge-${STATUS_PEDIDO_TONE[p.status]}`}
                      value={p.status}
                      onChange={(e) => mudarStatus(p, e.target.value as StatusPedido)}
                      aria-label={`Status do pedido ${p.codigo}`}
                    >
                      {STATUS_PEDIDO.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td>{formatDate(p.data)}</td>
                  <td>
                    <div className="table-actions">
                      <button className="btn-mini ghost" onClick={() => setEditando(p)} aria-label={`Editar ${p.codigo}`}>
                        <FaEdit />
                      </button>
                      <button
                        className="btn-mini ghost"
                        onClick={() => setExcluindo(p)}
                        aria-label={`Excluir ${p.codigo}`}
                      >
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

      {editando && (
        <Modal title={editando === "novo" ? "Novo pedido" : `Editar ${editando.codigo}`} onClose={() => setEditando(null)}>
          <PedidoForm pedido={editando === "novo" ? undefined : editando} onClose={() => setEditando(null)} />
        </Modal>
      )}

      {excluindo && (
        <ConfirmDialog
          titulo="Excluir pedido"
          mensagem={
            <>
              Tem certeza que deseja excluir o pedido <strong>{excluindo.codigo}</strong> de{" "}
              <strong>{excluindo.cliente.nome}</strong>? Gastos vinculados a ele serão mantidos como gasto geral.
            </>
          }
          confirmarLabel="Excluir"
          perigo
          carregando={excluir.isPending}
          onConfirm={confirmarExclusao}
          onClose={() => setExcluindo(null)}
        />
      )}
    </>
  );
}
