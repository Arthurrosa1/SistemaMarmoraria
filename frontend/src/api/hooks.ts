import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, request } from "./client";
import type {
  Cliente,
  ClienteInput,
  Dashboard,
  Empresa,
  Gasto,
  GastoInput,
  ItemEstoque,
  Movimentacao,
  MovimentacaoInput,
  Notificacoes,
  Orcamento,
  OrcamentoInput,
  Pedido,
  PedidoInput,
  Relatorio,
  ResumoFinanceiro,
  Usuario,
} from "./types";

// Chaves de cache. Qualquer escrita invalida os agregados (dashboard,
// relatórios, financeiro), já que quase tudo influencia esses números.
export const keys = {
  clientes: ["clientes"] as const,
  pedidos: ["pedidos"] as const,
  orcamentos: ["orcamentos"] as const,
  estoque: ["estoque"] as const,
  movimentacoes: ["estoque", "movimentacoes"] as const,
  gastos: ["gastos"] as const,
  resumoFinanceiro: ["financeiro", "resumo"] as const,
  dashboard: ["dashboard"] as const,
  relatorios: ["relatorios"] as const,
  empresa: ["empresa"] as const,
};

const AGREGADOS = [keys.dashboard, keys.relatorios, keys.resumoFinanceiro];

function useInvalidar() {
  const qc = useQueryClient();
  return (...extras: readonly (readonly string[])[]) =>
    Promise.all([...extras, ...AGREGADOS].map((queryKey) => qc.invalidateQueries({ queryKey })));
}

// ---------- Leituras ----------

export const useClientes = () => useQuery({ queryKey: keys.clientes, queryFn: () => api.get<Cliente[]>("/clientes") });
export const usePedidos = () => useQuery({ queryKey: keys.pedidos, queryFn: () => api.get<Pedido[]>("/pedidos") });
export const useOrcamentos = () =>
  useQuery({ queryKey: keys.orcamentos, queryFn: () => api.get<Orcamento[]>("/orcamentos") });
export const useEstoque = () => useQuery({ queryKey: keys.estoque, queryFn: () => api.get<ItemEstoque[]>("/estoque") });
export const useMovimentacoes = () =>
  useQuery({ queryKey: keys.movimentacoes, queryFn: () => api.get<Movimentacao[]>("/estoque/movimentacoes?limite=20") });
export const useGastos = () => useQuery({ queryKey: keys.gastos, queryFn: () => api.get<Gasto[]>("/gastos") });
export const useResumoFinanceiro = () =>
  useQuery({ queryKey: keys.resumoFinanceiro, queryFn: () => api.get<ResumoFinanceiro>("/financeiro/resumo") });
export const useDashboard = () => useQuery({ queryKey: keys.dashboard, queryFn: () => api.get<Dashboard>("/dashboard") });
export const useRelatorios = () =>
  useQuery({ queryKey: keys.relatorios, queryFn: () => api.get<Relatorio>("/relatorios") });
export const useEmpresa = () => useQuery({ queryKey: keys.empresa, queryFn: () => api.get<Empresa>("/empresa") });

// ---------- Clientes ----------

export function useSalvarCliente() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: ({ id, dados }: { id?: number; dados: ClienteInput }) =>
      id ? api.put<Cliente>(`/clientes/${id}`, dados) : api.post<Cliente>("/clientes", dados),
    onSuccess: () => invalidar(keys.clientes, keys.pedidos, keys.orcamentos),
  });
}

export function useExcluirCliente() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/clientes/${id}`),
    onSuccess: () => invalidar(keys.clientes),
  });
}

// ---------- Pedidos ----------

export function useCriarPedido() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (dados: PedidoInput) => api.post<Pedido>("/pedidos", dados),
    onSuccess: () => invalidar(keys.pedidos, keys.clientes),
  });
}

export function useAtualizarPedido() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: ({ id, dados }: { id: number; dados: Partial<PedidoInput> }) =>
      api.patch<Pedido>(`/pedidos/${id}`, dados),
    onSuccess: () => invalidar(keys.pedidos, keys.clientes),
  });
}

export function useExcluirPedido() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/pedidos/${id}`),
    onSuccess: () => invalidar(keys.pedidos, keys.clientes, keys.gastos),
  });
}

// ---------- Orçamentos ----------

export function useCriarOrcamento() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (dados: OrcamentoInput) => api.post<Orcamento>("/orcamentos", dados),
    onSuccess: () => invalidar(keys.orcamentos),
  });
}

export function useAcaoOrcamento() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: ({ id, acao }: { id: number; acao: "aprovar" | "recusar" | "converter" }) =>
      api.post<Orcamento | Pedido>(`/orcamentos/${id}/${acao}`),
    onSuccess: () => invalidar(keys.orcamentos, keys.pedidos, keys.clientes),
  });
}

export function useExcluirOrcamento() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/orcamentos/${id}`),
    onSuccess: () => invalidar(keys.orcamentos),
  });
}

// ---------- Estoque ----------

export function useRegistrarMovimentacao() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (dados: MovimentacaoInput) => api.post<ItemEstoque>("/estoque/movimentacoes", dados),
    onSuccess: () => invalidar(keys.estoque),
  });
}

export function useAtualizarItemEstoque() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: ({ id, dados }: { id: number; dados: Partial<Pick<ItemEstoque, "minimo" | "localizacao" | "categoria">> }) =>
      api.patch<ItemEstoque>(`/estoque/${id}`, dados),
    onSuccess: () => invalidar(keys.estoque),
  });
}

// ---------- Financeiro ----------

export function useCriarGasto() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (dados: GastoInput) => {
      const form = new FormData();
      form.set("titulo", dados.titulo);
      form.set("categoria", dados.categoria);
      form.set("valor", dados.valor);
      form.set("descricao", dados.descricao);
      form.set("notaFiscal", dados.notaFiscal);
      if (dados.data) form.set("data", dados.data);
      if (dados.pedidoId) form.set("pedidoId", dados.pedidoId);
      if (dados.anexo) form.set("anexo", dados.anexo);
      return api.post<Gasto>("/gastos", form);
    },
    onSuccess: () => invalidar(keys.gastos),
  });
}

export function useExcluirGasto() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/gastos/${id}`),
    onSuccess: () => invalidar(keys.gastos),
  });
}

export async function abrirAnexoGasto(gasto: Gasto) {
  // O anexo é protegido por token, então baixamos via fetch e abrimos o blob.
  const resposta = await request<Response>(`/gastos/${gasto.id}/anexo`, { raw: true });
  const url = URL.createObjectURL(await resposta.blob());
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener";
  if (!/\.(pdf|png|jpe?g)$/i.test(gasto.anexoNome ?? "")) link.download = gasto.anexoNome ?? "anexo";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// ---------- Configurações ----------

export function useSalvarEmpresa() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dados: Empresa) => api.put<Empresa>("/empresa", dados),
    onSuccess: (empresa) => qc.setQueryData(keys.empresa, empresa),
  });
}

export const usuarioApi = {
  atualizarPerfil: (dados: Pick<Usuario, "nome" | "email" | "cargo" | "telefone">) =>
    api.put<Usuario>("/auth/me", dados),
  trocarSenha: (senhaAtual: string, novaSenha: string) => api.put<void>("/auth/me/senha", { senhaAtual, novaSenha }),
  atualizarNotificacoes: (dados: Notificacoes) => api.put<Usuario>("/auth/me/notificacoes", dados),
};
