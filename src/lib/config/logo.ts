/** Conferência do arquivo de logo antes de guardar. */

export const TAMANHO_MAXIMO = 2 * 1024 * 1024;

const ASSINATURA_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

// um SVG pode carregar código; recusamos em vez de tentar limpar
const PERIGOS = [
  /<script/i,
  /<foreignobject/i,
  /<(iframe|embed|object)/i,
  /\son[a-z]+\s*=/i,
  /javascript:/i,
  /<!entity/i,
  /(href|src)\s*=\s*["']\s*(?!#|data:image\/(png|jpeg);)/i,
  /@import/i,
  /url\(\s*["']?\s*(?!#|data:image\/)/i,
];

export type Logo = { extensao: "png" | "svg"; contentType: "image/png" | "image/svg+xml" };

export function conferirLogo(bytes: Uint8Array): { logo: Logo } | { erro: string } {
  if (bytes.length === 0) return { erro: "Escolha um arquivo." };
  if (bytes.length > TAMANHO_MAXIMO) return { erro: "O arquivo passa de 2 MB." };

  // o tipo vem do conteúdo, não do nome do arquivo
  if (ASSINATURA_PNG.every((b, i) => bytes[i] === b)) {
    return { logo: { extensao: "png", contentType: "image/png" } };
  }

  const texto = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  if (/^﻿?\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!doctype svg[^>[]*>\s*)?<svg[\s>]/i.test(texto)) {
    if (PERIGOS.some((p) => p.test(texto))) {
      return { erro: "Este SVG tem código ou links externos. Exporte-o novamente ou envie um PNG." };
    }
    return { logo: { extensao: "svg", contentType: "image/svg+xml" } };
  }

  return { erro: "Envie um arquivo PNG ou SVG." };
}
