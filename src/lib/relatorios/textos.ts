/** Os textos de análise: quais são, limites e formato (tabela do Guia). */
import type { DadosDoRelatorio } from "./dados";
import type { TipoDeRelatorio } from "./periodos";

export type Formato = "paragrafo" | "paragrafos" | "frase" | "marcadores" | "numerados" | "expectativa";

export type DefinicaoDeTexto = {
  chave: string;
  rotulo: string;
  limite: number;
  formato: Formato;
  /** máximo de itens ou parágrafos */
  itens?: number;
  /** página em que aparece (começando em 1) */
  pagina: number;
};

const texto = (
  chave: string,
  rotulo: string,
  pagina: number,
  limite: number,
  formato: Formato,
  itens?: number,
): DefinicaoDeTexto => ({ chave, rotulo, pagina, limite, formato, itens });

const MENSAL: DefinicaoDeTexto[] = [
  texto("ia_resumo_executivo", "Resumo do mês", 2, 650, "paragrafo"),
  texto("ia_analise_midias", "Leitura das mídias", 3, 300, "paragrafo"),
  texto("ia_analise_google_ads", "Leitura do Google Ads", 4, 280, "paragrafo"),
  texto("ia_analise_meta_ads", "Leitura do Meta Ads", 5, 280, "paragrafo"),
  texto("ia_analise_site", "Leitura do site", 6, 500, "paragrafo"),
  texto("ia_analise_organico", "Leitura da busca orgânica", 7, 500, "paragrafo"),
  texto("ia_campanha_1_comentario", "Por que a campanha 1 se destacou", 8, 200, "frase"),
  texto("ia_campanha_2_comentario", "Por que a campanha 2 se destacou", 8, 200, "frase"),
  texto("ia_campanha_3_comentario", "Por que a campanha 3 se destacou", 8, 200, "frase"),
  texto("ia_problemas", "Problemas identificados", 9, 600, "marcadores", 5),
  texto("ia_sugestoes", "Sugestões", 9, 600, "marcadores", 5),
  texto("ia_proximos_passos", "Plano de ação", 10, 700, "numerados", 6),
];

const SEMANAL: DefinicaoDeTexto[] = [
  texto("ia_semana_resumo", "A semana em uma frase", 2, 200, "frase"),
  texto("ia_comparativo", "Leitura do comparativo", 3, 220, "frase"),
  texto("ia_tendencia", "Tendência", 4, 650, "paragrafos", 2),
  texto("ia_expectativa_investimento", "Expectativa de investimento", 4, 35, "expectativa"),
  texto("ia_expectativa_conversoes", "Expectativa de conversões", 4, 35, "expectativa"),
  texto("ia_expectativa_cpa", "Expectativa de custo por conversão", 4, 35, "expectativa"),
  texto("ia_destaques", "Destaques", 5, 600, "marcadores", 5),
  texto("ia_pontos_atencao", "Pontos de atenção", 5, 600, "marcadores", 5),
  texto("ia_acoes_semana", "Ações da semana", 6, 600, "numerados", 5),
];

export const todosOsTextos = (tipo: TipoDeRelatorio) => (tipo === "mensal" ? MENSAL : SEMANAL);

/** Sem a campanha, não há o que comentar. */
export function textosDoRelatorio(dados: Pick<DadosDoRelatorio, "tipo" | "campanhas">) {
  return todosOsTextos(dados.tipo).filter((t) => {
    const campanha = /^ia_campanha_(\d)_/.exec(t.chave);
    return !campanha || Number(campanha[1]) <= dados.campanhas.length;
  });
}

const FORMATOS: Record<Formato, string> = {
  paragrafo: "1 parágrafo",
  paragrafos: "até 2 parágrafos separados por uma linha em branco",
  frase: "1 a 2 frases",
  marcadores: "um item por linha começando com “• ”",
  numerados: "um item por linha começando com “1. ”, “2. ”…",
  expectativa: "direção e faixa, ex.: “↗ Leve alta · 125 a 135”",
};

export const descreverFormato = (t: DefinicaoDeTexto) =>
  t.itens && t.formato !== "paragrafos" ? `até ${t.itens} itens, ${FORMATOS[t.formato]}` : FORMATOS[t.formato];

/** Problema que impede usar o texto, ou null. */
export function problemaDoTexto(definicao: DefinicaoDeTexto, valor: string): string | null {
  const limpo = valor.trim();
  if (!limpo) return "Texto vazio.";
  if (limpo.length > definicao.limite) {
    return `Passou do limite em ${limpo.length - definicao.limite} caractere(s).`;
  }
  if (/\*\*|^\s*#{1,6}\s|`/m.test(limpo)) return "Não use marcações como ** ou #: elas aparecem no relatório.";

  const linhas = limpo.split("\n").filter((l) => l.trim());
  if (definicao.formato === "marcadores" || definicao.formato === "numerados") {
    const inicio = definicao.formato === "marcadores" ? /^• \S/ : /^\d+\. \S/;
    if (!linhas.every((l) => inicio.test(l.trim()))) return `Use ${FORMATOS[definicao.formato]}.`;
    if (linhas.length > definicao.itens!) return `Use no máximo ${definicao.itens} itens.`;
  } else if (definicao.formato === "paragrafos") {
    if (limpo.split(/\n\s*\n/).length > definicao.itens!) return "Use no máximo 2 parágrafos.";
  } else if (linhas.length > 1) {
    return "Use um único parágrafo.";
  }
  return null;
}

/** Valor central de "↗ Leve alta · 1.250 a 1.350" (1.300), para o gráfico. */
export function valorCentral(expectativa: string): number | null {
  const numeros = [...expectativa.matchAll(/\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g)]
    .map((m) => Number(m[0].replaceAll(".", "").replace(",", ".")))
    .slice(-2);
  if (numeros.length === 0) return null;
  return numeros.reduce((s, n) => s + n, 0) / numeros.length;
}

export type Textos = Record<string, string>;

export function lerTextos(bruto: unknown): Textos {
  if (!bruto || typeof bruto !== "object" || Array.isArray(bruto)) return {};
  return Object.fromEntries(
    Object.entries(bruto).filter((e): e is [string, string] => typeof e[1] === "string"),
  );
}

/** O que impede finalizar. */
export function pendencias(dados: Pick<DadosDoRelatorio, "tipo" | "campanhas">, textos: Textos) {
  return textosDoRelatorio(dados).flatMap((definicao) => {
    const problema = problemaDoTexto(definicao, textos[definicao.chave] ?? "");
    return problema ? [{ definicao, problema }] : [];
  });
}
