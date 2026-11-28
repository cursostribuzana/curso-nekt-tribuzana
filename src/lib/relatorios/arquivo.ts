/** Nome do PDF no armazenamento: pasta do cliente, pasta do relatório, nome legível. */
import type { DadosDoRelatorio } from "./dados";

const semAcentos = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export function caminhoDoPdf(relatorioId: string, dados: Pick<DadosDoRelatorio, "tipo" | "cliente" | "periodo">) {
  const nome = `relatorio-${dados.tipo}-${semAcentos(dados.cliente.nome).slice(0, 60) || "cliente"}-${dados.periodo.inicio}`;
  return `${dados.cliente.id}/${relatorioId}/${nome}.pdf`;
}

export const nomeDoDownload = (caminho: string) => caminho.split("/").at(-1)!;
