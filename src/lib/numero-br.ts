/**
 * Lê números digitados no formato brasileiro: "R$ 1.234,56", "2,5%", "1500".
 * Ponto é separador de milhar; centavos usam vírgula. "1.5" é recusado para
 * não ser confundido com quinze.
 */
const FORMATO = /^(\d{1,3}(\.\d{3})+|\d+)(,\d+)?$/;

export function lerNumero(texto: string): number | null {
  const limpo = texto.replace(/R\$|%|\s/g, "");
  if (!FORMATO.test(limpo)) return null;
  const valor = Number(limpo.replaceAll(".", "").replace(",", "."));
  return Number.isFinite(valor) ? valor : null;
}

/** Para preencher o campo com um valor salvo. */
export function escreverNumero(valor: number | null, casas = 2) {
  if (valor === null) return "";
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: casas }).format(valor);
}
