/**
 * Sugere o tipo de conversão pelo nome da campanha. É só uma sugestão: nada é
 * gravado sem a confirmação de quem está na tela.
 */
import type { TipoConversao } from "@/lib/midia";

// a ordem define o que vence quando o nome tem mais de uma pista
const PISTAS: [Exclude<TipoConversao, "nao_classificado" | "outro">, RegExp][] = [
  ["compra", /(compra|venda|purchase|ecommerce)/],
  ["mensagem", /(whats|wpp|mensage|direct)/],
  ["chamada", /(chamada|ligac|call)/],
  ["cadastro", /(cadastro|inscri|signup)/],
  ["lead", /lead/],
];

export function sugerirTipo(nome: string) {
  const simples = nome.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return PISTAS.find(([, pista]) => pista.test(simples))?.[0] ?? null;
}
