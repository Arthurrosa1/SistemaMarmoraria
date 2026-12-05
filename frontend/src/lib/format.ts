const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const moedaCompacta = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});
const numero = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

export const formatMoney = (valor: number) => moeda.format(valor);
export const formatMoneyCompact = (valor: number) => moedaCompacta.format(valor);
export const formatNumber = (valor: number) => numero.format(valor);

/** "2026-08-12" ou ISO completo → "12/08/2026". Datas puras não sofrem fuso. */
export function formatDate(valor: string | null | undefined): string {
  if (!valor) return "—";
  const soData = /^\d{4}-\d{2}-\d{2}$/.exec(valor);
  if (soData) {
    const [ano, mes, dia] = valor.split("-");
    return `${dia}/${mes}/${ano}`;
  }
  return new Date(valor).toLocaleDateString("pt-BR");
}

export function formatDateTime(valor: string): string {
  return new Date(valor).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

/** "2026-08" → "Ago/26" */
export function formatMes(chave: string): string {
  const [ano, mes] = chave.split("-");
  return `${MESES[Number(mes) - 1]}/${ano.slice(2)}`;
}

export function formatPercent(valor: number): string {
  const sinal = valor > 0 ? "+" : "";
  return `${sinal}${valor.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
}

export function hojeISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Normaliza para busca sem acento e sem diferenciar maiúsculas. */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function contem(termo: string, ...campos: (string | null | undefined)[]): boolean {
  const t = normalizar(termo.trim());
  if (!t) return true;
  return campos.some((c) => c && normalizar(c).includes(t));
}
