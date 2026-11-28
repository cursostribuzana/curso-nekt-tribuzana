/** O que avisar antes de criar o relatório. */
import { dataEmSaoPaulo, formatarData, somarDias, type DataISO } from "@/lib/datas";
import { PLATAFORMAS } from "@/lib/midia";

const NOMES: Record<string, string> = {
  google_ads: PLATAFORMAS.google_ads.nome,
  meta_ads: PLATAFORMAS.meta_ads.nome,
  ga4: "Site (Google Analytics 4)",
  search_console: "Busca orgânica (Search Console)",
};

/**
 * Fontes que não cobrem o período. O atraso é medido pela data da última
 * carga: uma carga de hoje traz dados até ontem.
 */
export function avisosDeAtraso(
  frescor: { fonte: string; ultima_carga: string }[],
  plataformas: string[],
  fimDoPeriodo: DataISO,
) {
  return [...plataformas, "ga4", "search_console"].flatMap((fonte) => {
    const nome = NOMES[fonte];
    if (!nome) return [];
    const linha = frescor.find((f) => f.fonte === fonte);
    if (!linha) return [`${nome}: sem dados na carga mais recente.`];
    const ate = somarDias(dataEmSaoPaulo(linha.ultima_carga), -1);
    return ate < fimDoPeriodo ? [`${nome}: dados só até ${formatarData(ate)}.`] : [];
  });
}
