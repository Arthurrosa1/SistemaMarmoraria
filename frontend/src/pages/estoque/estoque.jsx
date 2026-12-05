import { useState } from "react";
import "../dashboard/dashboard.css";
import "../pedidos/pedidos.css";
import "./estoque.css";

import { FaPlus, FaSearch, FaBoxes, FaExclamationTriangle, FaTimesCircle, FaCubes } from "react-icons/fa";

import Sidebar from "../../components/sidebar/sidebar";
import Header from "../../components/header/header";
import Modal from "../../components/modal/modal";
import StatCard from "../../components/statCard/statCard";

import { useData } from "../../data/DataContext";
import { CATEGORIAS_MATERIAL, getEstoqueStatus } from "../../data/mockData";

const TIPO_OPCOES = ["Entrada", "Saída"];

function NovaMovimentacaoForm({ onClose }) {
  const { estoque, registrarMovimentacaoEstoque } = useData();
  const [material, setMaterial] = useState("");
  const [categoria, setCategoria] = useState(CATEGORIAS_MATERIAL[0]);
  const [tipo, setTipo] = useState(TIPO_OPCOES[0]);
  const [quantidade, setQuantidade] = useState("");
  const [localizacao, setLocalizacao] = useState("");
  const [erro, setErro] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    const qtd = Number(quantidade);

    if (!material || !quantidade || qtd <= 0) {
      setErro("Preencha o material e uma quantidade válida.");
      return;
    }

    if (tipo === "Saída") {
      const existente = estoque.find(
        (item) => item.material.trim().toLowerCase() === material.trim().toLowerCase()
      );
      if (!existente || existente.quantidade < qtd) {
        setErro("Quantidade insuficiente em estoque para essa saída.");
        return;
      }
    }

    registrarMovimentacaoEstoque({ material, categoria, tipo, quantidade: qtd, localizacao });
    onClose();
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-field">
        <label>Material</label>
        <input
          type="text"
          placeholder="Ex: Granito Preto São Gabriel"
          value={material}
          onChange={(e) => setMaterial(e.target.value)}
          list="materiais-existentes"
        />
        <datalist id="materiais-existentes">
          {estoque.map((item) => (
            <option key={item.id} value={item.material} />
          ))}
        </datalist>
      </div>

      <div className="form-row">
        <div className="form-field">
          <label>Categoria</label>
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            {CATEGORIAS_MATERIAL.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label>Tipo de movimentação</label>
          <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
            {TIPO_OPCOES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="form-field">
          <label>Quantidade (m²)</label>
          <input
            type="number"
            min="0.01"
            step="0.01"
            placeholder="0,00"
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
          />
        </div>

        <div className="form-field">
          <label>Localização</label>
          <input
            type="text"
            placeholder="Ex: Galpão A - Rua 3"
            value={localizacao}
            onChange={(e) => setLocalizacao(e.target.value)}
          />
        </div>
      </div>

      {erro && <span className="form-error">{erro}</span>}

      <div className="modal-actions">
        <button type="button" className="btn-secondary" onClick={onClose}>
          Cancelar
        </button>
        <button type="submit" className="btn-primary">
          Registrar movimentação
        </button>
      </div>
    </form>
  );
}

function Estoque() {
  const { estoque } = useData();
  const [modalAberto, setModalAberto] = useState(false);
  const [busca, setBusca] = useState("");

  const estoqueFiltrado = estoque.filter((item) => {
    const termo = busca.toLowerCase();
    return (
      item.material.toLowerCase().includes(termo) ||
      item.categoria.toLowerCase().includes(termo)
    );
  });

  const baixoEstoque = estoque.filter((item) => item.quantidade > 0 && item.quantidade <= item.minimo).length;
  const esgotados = estoque.filter((item) => item.quantidade <= 0).length;
  const totalQuantidade = estoque.reduce((soma, item) => soma + item.quantidade, 0);

  return (
    <div className="dashboard">
      <Sidebar />

      <div className="dashboard-content">
        <Header title="Estoque" />

        <div className="stats-row">
          <StatCard title="Itens cadastrados" value={estoque.length} subtitle="Materiais monitorados" icon={<FaBoxes />} tone="blue" />
          <StatCard title="Baixo estoque" value={baixoEstoque} subtitle="Abaixo do mínimo" subtitleUp={false} icon={<FaExclamationTriangle />} tone="amber" />
          <StatCard title="Esgotados" value={esgotados} subtitle="Sem unidades disponíveis" subtitleUp={false} icon={<FaTimesCircle />} tone="red" />
          <StatCard title="Total em estoque" value={`${totalQuantidade.toLocaleString("pt-BR")} m²`} subtitle="Somando todos os itens" icon={<FaCubes />} tone="purple" />
        </div>

        <div className="page-toolbar">
          <div className="search-box">
            <FaSearch />
            <input
              type="text"
              placeholder="Buscar por material ou categoria..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          <button className="btn-primary" onClick={() => setModalAberto(true)}>
            <FaPlus />
            Nova movimentação
          </button>
        </div>

        <div className="panel panel-tabela" style={{ marginTop: 18 }}>
          <h3>Materiais em estoque ({estoqueFiltrado.length})</h3>
          <table>
            <thead>
              <tr>
                <th>Material</th>
                <th>Categoria</th>
                <th>Quantidade</th>
                <th>Status</th>
                <th>Localização</th>
                <th>Atualizado em</th>
              </tr>
            </thead>
            <tbody>
              {estoqueFiltrado.map((item) => {
                const status = getEstoqueStatus(item);
                return (
                  <tr key={item.id}>
                    <td>{item.material}</td>
                    <td>{item.categoria}</td>
                    <td className="mono">{item.quantidade.toLocaleString("pt-BR")} m²</td>
                    <td>
                      <span className={`badge badge-${status.tone}`}>{status.label}</span>
                    </td>
                    <td>{item.localizacao}</td>
                    <td>{item.atualizadoEm}</td>
                  </tr>
                );
              })}
              {estoqueFiltrado.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", color: "var(--ash-dim)", padding: 24 }}>
                    Nenhum material encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalAberto && (
        <Modal title="Nova movimentação de estoque" onClose={() => setModalAberto(false)}>
          <NovaMovimentacaoForm onClose={() => setModalAberto(false)} />
        </Modal>
      )}
    </div>
  );
}

export default Estoque;
