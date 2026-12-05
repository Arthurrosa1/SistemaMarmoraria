import { useMemo, useState } from "react";
import "../dashboard/dashboard.css";
import "../pedidos/pedidos.css";
import "./orcamentos.css";

import { FaPlus, FaSearch, FaHourglassHalf, FaCheckCircle, FaFileInvoiceDollar, FaPercentage } from "react-icons/fa";

import Sidebar from "../../components/sidebar/sidebar";
import Header from "../../components/header/header";
import Modal from "../../components/modal/modal";
import StatCard from "../../components/statCard/statCard";

import { useData } from "../../data/DataContext";
import { getOrcamentoStatusTone } from "../../data/mockData";

function formatMoney(valor) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function NovoOrcamentoForm({ onClose }) {
  const { clientes, addOrcamento } = useData();
  const [cliente, setCliente] = useState("");
  const [material, setMaterial] = useState("");
  const [valorEstimado, setValorEstimado] = useState("");
  const [validade, setValidade] = useState("");
  const [erro, setErro] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    if (!cliente || !material || !valorEstimado) {
      setErro("Preencha cliente, material e valor estimado.");
      return;
    }
    addOrcamento({ cliente, material, valorEstimado, validade });
    onClose();
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-field">
        <label>Cliente</label>
        <select value={cliente} onChange={(e) => setCliente(e.target.value)}>
          <option value="">Selecione um cliente</option>
          {clientes.map((c) => (
            <option key={c.id} value={c.nome}>{c.nome}</option>
          ))}
        </select>
      </div>

      <div className="form-field">
        <label>Material</label>
        <input
          type="text"
          placeholder="Ex: Mármore Travertino"
          value={material}
          onChange={(e) => setMaterial(e.target.value)}
        />
      </div>

      <div className="form-row">
        <div className="form-field">
          <label>Valor estimado (R$)</label>
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="0,00"
            value={valorEstimado}
            onChange={(e) => setValorEstimado(e.target.value)}
          />
        </div>

        <div className="form-field">
          <label>Válido até</label>
          <input type="date" value={validade} onChange={(e) => setValidade(e.target.value)} />
        </div>
      </div>

      {erro && <span className="form-error">{erro}</span>}

      <div className="modal-actions">
        <button type="button" className="btn-secondary" onClick={onClose}>
          Cancelar
        </button>
        <button type="submit" className="btn-primary">
          Salvar orçamento
        </button>
      </div>
    </form>
  );
}

function Orcamentos() {
  const { orcamentos, aprovarOrcamento, recusarOrcamento, converterOrcamentoEmPedido } = useData();
  const [modalAberto, setModalAberto] = useState(false);
  const [busca, setBusca] = useState("");

  const orcamentosFiltrados = orcamentos.filter((o) => {
    const termo = busca.toLowerCase();
    return (
      o.cliente.toLowerCase().includes(termo) ||
      o.material.toLowerCase().includes(termo) ||
      o.id.toLowerCase().includes(termo)
    );
  });

  const { pendentes, aprovados, valorEmAberto, taxaConversao } = useMemo(() => {
    const pendentes = orcamentos.filter((o) => o.status === "Pendente").length;
    const aprovados = orcamentos.filter((o) => o.status === "Aprovado").length;
    const convertidos = orcamentos.filter((o) => o.status === "Convertido").length;
    const valorEmAberto = orcamentos
      .filter((o) => o.status === "Pendente" || o.status === "Aprovado")
      .reduce((soma, o) => soma + o.valorEstimado, 0);
    const taxaConversao = orcamentos.length
      ? Math.round((convertidos / orcamentos.length) * 100)
      : 0;
    return { pendentes, aprovados, valorEmAberto, taxaConversao };
  }, [orcamentos]);

  return (
    <div className="dashboard">
      <Sidebar />

      <div className="dashboard-content">
        <Header title="Orçamentos" />

        <div className="stats-row">
          <StatCard title="Pendentes" value={pendentes} subtitle="Aguardando aprovação" icon={<FaHourglassHalf />} tone="amber" />
          <StatCard title="Aprovados" value={aprovados} subtitle="Prontos para virar pedido" icon={<FaCheckCircle />} tone="blue" />
          <StatCard title="Valor em aberto" value={formatMoney(valorEmAberto)} subtitle="Pendentes + aprovados" icon={<FaFileInvoiceDollar />} tone="purple" />
          <StatCard title="Taxa de conversão" value={`${taxaConversao}%`} subtitle="Viraram pedido" icon={<FaPercentage />} tone="green" />
        </div>

        <div className="page-toolbar">
          <div className="search-box">
            <FaSearch />
            <input
              type="text"
              placeholder="Buscar por cliente, material ou nº do orçamento..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          <button className="btn-primary" onClick={() => setModalAberto(true)}>
            <FaPlus />
            Novo orçamento
          </button>
        </div>

        <div className="panel panel-tabela" style={{ marginTop: 18 }}>
          <h3>Todos os orçamentos ({orcamentosFiltrados.length})</h3>
          <table>
            <thead>
              <tr>
                <th>Orçamento</th>
                <th>Cliente</th>
                <th>Material</th>
                <th>Valor estimado</th>
                <th>Válido até</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {orcamentosFiltrados.map((o) => (
                <tr key={o.id}>
                  <td className="mono">{o.id}</td>
                  <td>{o.cliente}</td>
                  <td>{o.material}</td>
                  <td>{formatMoney(o.valorEstimado)}</td>
                  <td>{o.validade || "—"}</td>
                  <td>
                    <span className={`badge badge-${getOrcamentoStatusTone(o.status)}`}>
                      {o.status}
                    </span>
                  </td>
                  <td>
                    {o.status === "Pendente" && (
                      <div className="table-actions">
                        <button type="button" className="btn-mini success" onClick={() => aprovarOrcamento(o.id)}>
                          Aprovar
                        </button>
                        <button type="button" className="btn-mini danger" onClick={() => recusarOrcamento(o.id)}>
                          Recusar
                        </button>
                      </div>
                    )}
                    {o.status === "Aprovado" && (
                      <div className="table-actions">
                        <button type="button" className="btn-mini primary" onClick={() => converterOrcamentoEmPedido(o.id)}>
                          Converter em pedido
                        </button>
                      </div>
                    )}
                    {(o.status === "Recusado" || o.status === "Convertido") && (
                      <span style={{ color: "var(--ash-dim)" }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
              {orcamentosFiltrados.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", color: "var(--ash-dim)", padding: 24 }}>
                    Nenhum orçamento encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalAberto && (
        <Modal title="Novo orçamento" onClose={() => setModalAberto(false)}>
          <NovoOrcamentoForm onClose={() => setModalAberto(false)} />
        </Modal>
      )}
    </div>
  );
}

export default Orcamentos;
