export const PLATAFORMAS = {
  google_ads: { nome: "Google Ads", curto: "Google" },
  meta_ads: { nome: "Meta Ads", curto: "Meta" },
} as const;

export type Plataforma = keyof typeof PLATAFORMAS;

export const ehPlataforma = (valor: string): valor is Plataforma => valor in PLATAFORMAS;

/** Na ordem em que aparecem na tela. */
export const TIPOS_CONVERSAO = {
  lead: "Leads",
  compra: "Compras",
  chamada: "Chamadas",
  mensagem: "Mensagens",
  cadastro: "Cadastros",
  outro: "Outras",
  nao_classificado: "Não classificadas",
} as const;

export type TipoConversao = keyof typeof TIPOS_CONVERSAO;

export const SEM_CLASSIFICACAO: TipoConversao = "nao_classificado";

export const ordemDoTipo = (tipo: string) => Object.keys(TIPOS_CONVERSAO).indexOf(tipo);

export const nomeDoTipo = (tipo: string) =>
  TIPOS_CONVERSAO[tipo as TipoConversao] ?? TIPOS_CONVERSAO.outro;

export const SIGLAS = {
  CPC: "Custo por clique: investimento dividido pelos cliques.",
  CTR: "Taxa de cliques: cliques divididos pelas impressões.",
  CPA: "Custo por conversão: investimento dividido pelas conversões.",
  CPM: "Custo por mil impressões.",
} as const;

export type Sigla = keyof typeof SIGLAS;
