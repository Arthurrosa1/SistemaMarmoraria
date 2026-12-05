// Tipos espelhando os schemas do backend (backend/app/schemas.py).
// Datas chegam como string ISO ("2026-08-12" / "2026-08-12T10:00:00Z").

export const STATUS_PEDIDO = [
  "Orçamento",
  "Aguardando material",
  "Em produção",
  "Instalado",
  "Cancelado",
] as const;
export type StatusPedido = (typeof STATUS_PEDIDO)[number];

export const STATUS_ORCAMENTO = ["Pendente", "Aprovado", "Recusado", "Convertido"] as const;
export type StatusOrcamento = (typeof STATUS_ORCAMENTO)[number];

export const TIPOS_CLIENTE = ["Pessoa física", "Empresa"] as const;
export type TipoCliente = (typeof TIPOS_CLIENTE)[number];

export const CATEGORIAS_MATERIAL = [
  "Granito",
  "Mármore",
  "Quartzo",
  "Porcelanato",
  "Ferragens",
  "Outros",
] as const;
export type CategoriaMaterial = (typeof CATEGORIAS_MATERIAL)[number];

export const TIPOS_MOVIMENTACAO = ["Entrada", "Saída"] as const;
export type TipoMovimentacao = (typeof TIPOS_MOVIMENTACAO)[number];

export const CATEGORIAS_GASTO = [
  "Material",
  "Mão de obra",
  "Água/Luz",
  "IPTU",
  "Combustível",
  "Aluguel",
  "Outros",
] as const;
export type CategoriaGasto = (typeof CATEGORIAS_GASTO)[number];

export interface Notificacoes {
  estoqueBaixo: boolean;
  novosOrcamentos: boolean;
  pedidosAtualizados: boolean;
  resumoSemanal: boolean;
}

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  cargo: string;
  telefone: string;
  notificacoes: Notificacoes;
}

export interface TokenResponse {
  accessToken: string;
  tokenType: string;
  usuario: Usuario;
}

export interface Empresa {
  nome: string;
  cnpj: string;
  endereco: string;
  telefone: string;
}

export interface ClienteResumo {
  id: number;
  nome: string;
}

export interface Cliente {
  id: number;
  codigo: string;
  nome: string;
  tipo: TipoCliente;
  telefone: string;
  email: string;
  documento: string;
  endereco: string;
  totalPedidos: number;
  ultimoPedido: string | null;
}

export type ClienteInput = Pick<Cliente, "nome" | "tipo" | "telefone" | "email" | "documento" | "endereco">;

export interface Pedido {
  id: number;
  codigo: string;
  cliente: ClienteResumo;
  material: string;
  valor: number;
  status: StatusPedido;
  data: string;
  observacoes: string;
}

export interface PedidoInput {
  clienteId: number;
  material: string;
  valor: number;
  status: StatusPedido;
  data?: string;
  observacoes?: string;
}

export interface Orcamento {
  id: number;
  codigo: string;
  cliente: ClienteResumo;
  material: string;
  valorEstimado: number;
  validade: string | null;
  status: StatusOrcamento;
  data: string;
}

export interface OrcamentoInput {
  clienteId: number;
  material: string;
  valorEstimado: number;
  validade: string | null;
}

export interface ItemEstoque {
  id: number;
  codigo: string;
  material: string;
  categoria: CategoriaMaterial;
  quantidade: number;
  minimo: number;
  localizacao: string;
  atualizadoEm: string;
}

export interface MovimentacaoInput {
  material: string;
  categoria: CategoriaMaterial;
  tipo: TipoMovimentacao;
  quantidade: number;
  localizacao: string;
  observacao: string;
}

export interface Movimentacao {
  id: number;
  material: string;
  tipo: TipoMovimentacao;
  quantidade: number;
  observacao: string;
  usuario: string | null;
  criadoEm: string;
}

export interface Gasto {
  id: number;
  codigo: string;
  titulo: string;
  categoria: CategoriaGasto;
  valor: number;
  data: string;
  descricao: string;
  pedidoId: number | null;
  pedidoCodigo: string | null;
  pedidoCliente: string | null;
  notaFiscal: string;
  anexoNome: string | null;
}

export interface GastoInput {
  titulo: string;
  categoria: CategoriaGasto;
  valor: string;
  data: string;
  descricao: string;
  pedidoId: string;
  notaFiscal: string;
  anexo: File | null;
}

export interface TotalPorRotulo {
  rotulo: string;
  total: number;
}

export interface ResumoFinanceiro {
  totalRecebido: number;
  totalCustos: number;
  saldo: number;
  maiorCategoria: string | null;
  porMes: { mes: string; receita: number; despesa: number }[];
  porCategoria: TotalPorRotulo[];
}

export interface Dashboard {
  pedidosAbertos: number;
  pedidosHoje: number;
  clientesAtivos: number;
  clientesNovosMes: number;
  emProducao: number;
  faturamentoMes: number;
  faturamentoVariacao: number | null;
  faturamentoPorMes: TotalPorRotulo[];
  estoquePorCategoria: TotalPorRotulo[];
  pedidosRecentes: Pedido[];
  alertasEstoque: number;
}

export interface Relatorio {
  ticketMedio: number;
  taxaConversao: number;
  clienteDestaque: string | null;
  totalPedidos: number;
  totalClientes: number;
  pedidosPorStatus: TotalPorRotulo[];
  pedidosPorCategoria: TotalPorRotulo[];
  rankingClientes: TotalPorRotulo[];
}
