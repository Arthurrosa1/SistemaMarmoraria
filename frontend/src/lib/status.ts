import type { CategoriaGasto, CategoriaMaterial, ItemEstoque, StatusOrcamento, StatusPedido } from "@/api/types";

export type Tone = "gray" | "amber" | "blue" | "green" | "red" | "purple";

export const TONE_COLOR: Record<Tone, string> = {
  gray: "#9a9ba8",
  amber: "#f5a524",
  blue: "#38bdf8",
  green: "#22c55e",
  red: "#f2495c",
  purple: "#8b5cf6",
};

export const STATUS_PEDIDO_TONE: Record<StatusPedido, Tone> = {
  "Orçamento": "gray",
  "Aguardando material": "amber",
  "Em produção": "blue",
  "Instalado": "green",
  "Cancelado": "red",
};

export const STATUS_ORCAMENTO_TONE: Record<StatusOrcamento, Tone> = {
  Pendente: "amber",
  Aprovado: "blue",
  Recusado: "red",
  Convertido: "green",
};

// Cores ligadas ao material: granito no roxo da marca, mármore em marfim,
// quartzo no ciano "cristalino".
export const COR_MATERIAL: Record<CategoriaMaterial, string> = {
  Granito: "#8b5cf6",
  "Mármore": "#e8e6df",
  Quartzo: "#38bdf8",
  Porcelanato: "#f5a524",
  Ferragens: "#94a3b8",
  Outros: "#6b6d7a",
};

export const COR_GASTO: Record<CategoriaGasto, string> = {
  Material: "#8b5cf6",
  "Mão de obra": "#38bdf8",
  "Água/Luz": "#0ea5e9",
  IPTU: "#f5a524",
  "Combustível": "#f2495c",
  Aluguel: "#22c55e",
  Outros: "#94a3b8",
};

export function estoqueStatus(item: Pick<ItemEstoque, "quantidade" | "minimo">): { label: string; tone: Tone } {
  if (item.quantidade <= 0) return { label: "Esgotado", tone: "red" };
  if (item.quantidade <= item.minimo) return { label: "Baixo estoque", tone: "amber" };
  return { label: "Em estoque", tone: "green" };
}
