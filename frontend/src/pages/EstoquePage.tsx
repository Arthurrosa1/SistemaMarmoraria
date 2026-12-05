import { useMemo, useState, type FormEvent } from "react";
import { FaArrowDown, FaArrowUp, FaBoxes, FaCubes, FaEdit, FaExchangeAlt, FaExclamationTriangle, FaTimesCircle } from "react-icons/fa";

import { useAtualizarItemEstoque, useEstoque, useMovimentacoes, useRegistrarMovimentacao } from "@/api/hooks";
import {
  CATEGORIAS_MATERIAL,
  TIPOS_MOVIMENTACAO,
  type CategoriaMaterial,
  type ItemEstoque,
  type TipoMovimentacao,
} from "@/api/types";
import { Badge, EmptyState, TableStatus } from "@/components/Feedback";
import { FormActions, Input, SearchBox, Select } from "@/components/Form";
import { Modal } from "@/components/Modal";
import { StatCard } from "@/components/StatCard";
import { useToast } from "@/components/Toast";
import { contem, formatDate, formatDateTime, formatNumber } from "@/lib/format";
import { estoqueStatus } from "@/lib/status";

function MovimentacaoForm({
  itens,
  inicial,
  onClose,
}: {
  itens: ItemEstoque[];
  inicial?: { material: string; tipo: TipoMovimentacao };
  onClose: () => void;
}) {
  const toast = useToast();
  const registrar = useRegistrarMovimentacao();
  const [material, setMaterial] = useState(inicial?.material ?? "");
  const [categoria, setCategoria] = useState<CategoriaMaterial>("Granito");
  const [tipo, setTipo] = useState<TipoMovimentacao>(inicial?.tipo ?? "Entrada");
  const [quantidade, setQuantidade] = useState("");
  const [localizacao, setLocalizacao] = useState("");
  const [observacao, setObservacao] = useState("");
  const [erro, setErro] = useState("");

  const existente = itens.find((i) => i.material.toLowerCase() === material.trim().toLowerCase());

  async function salvar(e: FormEvent) {
    e.preventDefault();
    const qtd = Number(quantidade);
    if (!material.trim() || !(qtd > 0)) {
      setErro("Informe o material e uma quantidade maior que zero.");
      return;
    }
    if (tipo === "Saída" && (!existente || existente.quantidade < qtd)) {
      setErro(
        existente
          ? `Quantidade insuficiente: há ${formatNumber(existente.quantidade)} m² em estoque.`
          : "Esse material não existe no estoque.",
      );
      return;
    }
    try {
      await registrar.mutateAsync({ material, categoria, tipo, quantidade: qtd, localizacao, observacao });
      toast.sucesso(`${tipo} de ${formatNumber(qtd)} m² registrada.`);
      onClose();
    } catch (err) {
      setErro(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <form onSubmit={salvar}>
      {erro && <span className="form-error">{erro}</span>}
      <Input
        label="Material"
        required
        placeholder="Ex: Granito Preto São Gabriel"
        value={material}
        onChange={(e) => setMaterial(e.target.value)}
        list="materiais-existentes"
        hint={
          material.trim() &&
          (existente
            ? `Saldo atual: ${formatNumber(existente.quantidade)} m² · ${existente.localizacao || "sem localização"}`
            : "Material novo — será cadastrado no estoque.")
        }
      />
      <datalist id="materiais-existentes">
        {itens.map((i) => (
          <option key={i.id} value={i.material} />
        ))}
      </datalist>
      <div className="form-row">
        <Select label="Tipo de movimentação" value={tipo} onChange={(e) => setTipo(e.target.value as TipoMovimentacao)}>
          {TIPOS_MOVIMENTACAO.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </Select>
        <Input
          label="Quantidade (m²)"
          required
          type="number"
          min="0.01"
          step="0.01"
          placeholder="0,00"
          value={quantidade}
          onChange={(e) => setQuantidade(e.target.value)}
        />
      </div>
      <div className="form-row">
        {!existente && (
          <Select label="Categoria" value={categoria} onChange={(e) => setCategoria(e.target.value as CategoriaMaterial)}>
            {CATEGORIAS_MATERIAL.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        )}
        <Input
          label="Localização"
          placeholder={existente?.localizacao || "Ex: Galpão A - Rua 3"}
          value={localizacao}
          onChange={(e) => setLocalizacao(e.target.value)}
        />
      </div>
      <Input
        label="Observação"
        placeholder="Ex: NF 1234 / pedido PD-2026-041"
        value={observacao}
        onChange={(e) => setObservacao(e.target.value)}
      />
      <FormActions onCancel={onClose} enviando={registrar.isPending} label="Registrar movimentação" />
    </form>
  );
}

function EditarItemForm({ item, onClose }: { item: ItemEstoque; onClose: () => void }) {
  const toast = useToast();
  const atualizar = useAtualizarItemEstoque();
  const [minimo, setMinimo] = useState(String(item.minimo));
  const [localizacao, setLocalizacao] = useState(item.localizacao);
  const [categoria, setCategoria] = useState(item.categoria);
  const [erro, setErro] = useState("");

  async function salvar(e: FormEvent) {
    e.preventDefault();
    try {
      await atualizar.mutateAsync({ id: item.id, dados: { minimo: Number(minimo) || 0, localizacao, categoria } });
      toast.sucesso(`${item.material} atualizado.`);
      onClose();
    } catch (err) {
      setErro(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <form onSubmit={salvar}>
      {erro && <span className="form-error">{erro}</span>}
      <div className="form-row">
        <Select label="Categoria" value={categoria} onChange={(e) => setCategoria(e.target.value as CategoriaMaterial)}>
          {CATEGORIAS_MATERIAL.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <Input
          label="Estoque mínimo (m²)"
          type="number"
          min="0"
          step="0.01"
          value={minimo}
          onChange={(e) => setMinimo(e.target.value)}
          hint="Abaixo disso o material entra em alerta."
        />
      </div>
      <Input label="Localização" value={localizacao} onChange={(e) => setLocalizacao(e.target.value)} />
      <FormActions onCancel={onClose} enviando={atualizar.isPending} label="Salvar" />
    </form>
  );
}

type FiltroStatus = "" | "alerta";

export default function EstoquePage() {
  const { data: itens = [], isLoading, error, refetch } = useEstoque();
  const { data: movimentacoes = [], isLoading: carregandoMovs } = useMovimentacoes();

  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<FiltroStatus>("");
  const [movimentando, setMovimentando] = useState<{ material: string; tipo: TipoMovimentacao } | "nova" | null>(null);
  const [editando, setEditando] = useState<ItemEstoque | null>(null);

  const filtrados = useMemo(
    () =>
      itens.filter(
        (i) => (!filtro || i.quantidade <= i.minimo) && contem(busca, i.material, i.categoria, i.localizacao),
      ),
    [itens, busca, filtro],
  );

  const baixo = itens.filter((i) => i.quantidade > 0 && i.quantidade <= i.minimo).length;
  const esgotados = itens.filter((i) => i.quantidade <= 0).length;
  const total = itens.reduce((s, i) => s + i.quantidade, 0);

  return (
    <>
      <div className="stats-row">
        <StatCard title="Materiais cadastrados" value={itens.length} subtitle="Itens monitorados" icon={<FaBoxes />} tone="blue" carregando={isLoading} />
        <StatCard title="Baixo estoque" value={baixo} subtitle="Abaixo do mínimo" trend={baixo ? false : undefined} icon={<FaExclamationTriangle />} tone="amber" carregando={isLoading} />
        <StatCard title="Esgotados" value={esgotados} subtitle="Sem saldo disponível" trend={esgotados ? false : undefined} icon={<FaTimesCircle />} tone="red" carregando={isLoading} />
        <StatCard title="Total em estoque" value={`${formatNumber(total)} m²`} subtitle="Somando todos os itens" icon={<FaCubes />} tone="purple" carregando={isLoading} />
      </div>

      <div className="page-toolbar">
        <div className="page-toolbar-filtros">
          <SearchBox value={busca} onChange={setBusca} placeholder="Buscar por material, categoria ou local..." />
          <select className="filtro-select" value={filtro} onChange={(e) => setFiltro(e.target.value as FiltroStatus)} aria-label="Filtrar">
            <option value="">Todos os itens</option>
            <option value="alerta">Só baixo estoque / esgotados</option>
          </select>
        </div>
        <button className="btn-primary" onClick={() => setMovimentando("nova")}>
          <FaExchangeAlt /> Nova movimentação
        </button>
      </div>

      <section className="panel">
        <h3>
          Materiais<span className="contador">{filtrados.length}</span>
        </h3>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Material</th>
                <th>Categoria</th>
                <th className="num">Quantidade</th>
                <th className="num">Mínimo</th>
                <th>Status</th>
                <th>Localização</th>
                <th>Atualizado</th>
                <th aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              <TableStatus
                colSpan={8}
                carregando={isLoading}
                erro={error}
                onRetry={() => refetch()}
                vazio={!filtrados.length}
                mensagemVazio={itens.length ? "Nenhum material encontrado" : "Nenhum material no estoque"}
              />
              {filtrados.map((item) => {
                const status = estoqueStatus(item);
                return (
                  <tr key={item.id}>
                    <td>{item.material}</td>
                    <td>{item.categoria}</td>
                    <td className="num">{formatNumber(item.quantidade)} m²</td>
                    <td className="num" style={{ color: "var(--ash)" }}>
                      {formatNumber(item.minimo)} m²
                    </td>
                    <td>
                      <Badge tone={status.tone}>{status.label}</Badge>
                    </td>
                    <td>{item.localizacao || "—"}</td>
                    <td>{formatDate(item.atualizadoEm)}</td>
                    <td>
                      <div className="table-actions">
                        <button
                          className="btn-mini success"
                          onClick={() => setMovimentando({ material: item.material, tipo: "Entrada" })}
                          title="Registrar entrada"
                          aria-label={`Entrada de ${item.material}`}
                        >
                          <FaArrowDown />
                        </button>
                        <button
                          className="btn-mini danger"
                          onClick={() => setMovimentando({ material: item.material, tipo: "Saída" })}
                          disabled={item.quantidade <= 0}
                          title="Registrar saída"
                          aria-label={`Saída de ${item.material}`}
                        >
                          <FaArrowUp />
                        </button>
                        <button className="btn-mini ghost" onClick={() => setEditando(item)} aria-label={`Editar ${item.material}`}>
                          <FaEdit />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h3>Últimas movimentações</h3>
        {carregandoMovs ? (
          <span className="skeleton" />
        ) : !movimentacoes.length ? (
          <EmptyState titulo="Nenhuma movimentação registrada" />
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Material</th>
                  <th>Tipo</th>
                  <th className="num">Quantidade</th>
                  <th>Observação</th>
                  <th>Por</th>
                </tr>
              </thead>
              <tbody>
                {movimentacoes.map((m) => (
                  <tr key={m.id}>
                    <td>{formatDateTime(m.criadoEm)}</td>
                    <td>{m.material}</td>
                    <td>
                      <Badge tone={m.tipo === "Entrada" ? "green" : "red"}>{m.tipo}</Badge>
                    </td>
                    <td className="num">
                      {m.tipo === "Entrada" ? "+" : "−"}
                      {formatNumber(m.quantidade)} m²
                    </td>
                    <td className="cell-truncate">{m.observacao || "—"}</td>
                    <td>{m.usuario ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {movimentando && (
        <Modal title="Movimentação de estoque" onClose={() => setMovimentando(null)}>
          <MovimentacaoForm
            itens={itens}
            inicial={movimentando === "nova" ? undefined : movimentando}
            onClose={() => setMovimentando(null)}
          />
        </Modal>
      )}

      {editando && (
        <Modal title={editando.material} onClose={() => setEditando(null)}>
          <EditarItemForm item={editando} onClose={() => setEditando(null)} />
        </Modal>
      )}
    </>
  );
}
