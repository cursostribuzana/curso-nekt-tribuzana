/** CSV no padrão do Excel em português: separador ";" e vírgula decimal. */

export type CelulaCsv = string | number | null | undefined;

const decimal = new Intl.NumberFormat("pt-BR", { useGrouping: false, maximumFractionDigits: 6 });

function campo(valor: CelulaCsv) {
  if (valor === null || valor === undefined) return "";
  if (typeof valor === "number") return Number.isFinite(valor) ? decimal.format(valor) : "";
  // texto iniciado por =, +, - ou @ seria executado como fórmula pela planilha
  const seguro = /^[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor;
  return /[";\r\n]/.test(seguro) ? `"${seguro.replaceAll('"', '""')}"` : seguro;
}

export function montarCsv(cabecalho: string[], linhas: CelulaCsv[][]) {
  // a marca no início faz o Excel reconhecer os acentos
  return "﻿" + [cabecalho, ...linhas].map((l) => l.map(campo).join(";")).join("\r\n");
}
