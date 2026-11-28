import type { DadosDoRelatorio } from "@/lib/relatorios/dados";
import type { Textos } from "@/lib/relatorios/textos";

import { paginasDoMensal } from "./mensal";
import { paginasDoSemanal } from "./semanal";

export const NOMES_DAS_PAGINAS = {
  mensal: [
    "Capa", "Resumo executivo", "Mídias", "Google Ads", "Meta Ads", "Site", "Busca orgânica",
    "Campanhas em destaque", "Problemas e sugestões", "Próximos passos",
  ],
  semanal: ["Capa", "A semana em números", "Comparativo", "Próxima semana", "Destaques", "Ações da semana"],
};

/** As páginas do relatório, uma por item, na ordem do PDF. */
export function paginasDoRelatorio(dados: DadosDoRelatorio, textos: Textos, logoDoCliente: string | null) {
  const montar = dados.tipo === "mensal" ? paginasDoMensal : paginasDoSemanal;
  return montar(dados, textos, logoDoCliente);
}
