/**
 * Criativos do Meta Ads: métricas, comparação com o período anterior e o que
 * fazer. Funções puras, com regras fixas (sem IA) para que todo aviso possa
 * ser conferido com os números.
 */
import type { LinhaConversao, Somas } from "@/lib/cliente/calcular";
import { somar, totalizar } from "@/lib/cliente/calcular";
import { dinheiro, dividir, inteiro, percentual, type Sentido } from "@/lib/formato";
import { nomeDoTipo, SEM_CLASSIFICACAO } from "@/lib/midia";

export const LIMITES = {
  /** abaixo disto não se compara CTR, CPM nem retenção */
  impressoes: 500,
  reproducoes: 500,
  /** abaixo disto não se compara CPC nem taxa de conversão */
  cliques: 20,
  /** abaixo disto não se compara CPA */
  conversoes: 5,
  /** variação mínima para dizer que melhorou ou piorou */
  variacao: 0.15,
  /** queda de CTR ou alta de CPM que pede ação */
  quedaForteDeCtr: 0.3,
  altaDeCpm: 0.25,
  /** em relação à média dos outros criativos */
  cpaAlto: 1.3,
  cpaBom: 0.8,
  ctrBaixo: 0.7,
  taxaBaixa: 0.5,
  /** parte das reproduções que chega a 25% do vídeo */
  retencaoMinima: 0.25,
} as const;

/** Soma de um anúncio no período, como vem do banco. */
export type LinhaCriativo = LinhaConversao &
  Somas & {
    anuncio_id: string;
    anuncio_nome: string;
    campanha_id: string;
    campanha_nome: string;
    conjunto_nome: string;
    engajamento: number;
    video_reproducoes: number;
    video_thruplay: number;
    video_p25: number;
    video_p50: number;
    video_p75: number;
    video_p100: number;
    dias_com_entrega: number;
    ranking_qualidade: string | null;
    ranking_engajamento: string | null;
    ranking_conversao: string | null;
  };

/** Cadastro do anúncio (tabela ads_criativos). */
export type FichaCriativo = {
  anuncio_id: string | null;
  anuncio_nome: string | null;
  anuncio_status: string | null;
  campanha_id: string | null;
  campanha_nome: string | null;
  conjunto_nome: string | null;
  formato: string | null;
  titulo: string | null;
  texto: string | null;
  cta: string | null;
  url_destino: string | null;
  instagram_permalink: string | null;
  previa_url: string | null;
  miniatura_url: string | null;
  qtd_midias: number | null;
  primeira_data: string | null;
  ultima_data: string | null;
};

export type Video = {
  reproducoes: number;
  thruplay: number;
  /** frações das reproduções que chegaram a cada ponto */
  p25: number | null;
  p50: number | null;
  p75: number | null;
  p100: number | null;
};

export type Metricas = Somas & {
  conversoes: number | null;
  ctr: number | null;
  cpc: number | null;
  cpm: number | null;
  cpa: number | null;
  /** conversões por clique */
  taxaConversao: number | null;
  /** engajamentos por impressão */
  engajamento: number | null;
  video: Video | null;
  dias: number;
};

export type Situacao = "melhorou" | "piorou" | "misto" | "estavel" | "sem-base" | "parou" | "poucos-dados";

export const SITUACOES: Record<Situacao, string> = {
  melhorou: "Melhorou",
  piorou: "Piorou",
  misto: "Resultado misto",
  estavel: "Estável",
  "sem-base": "Sem período anterior",
  parou: "Parou de veicular",
  "poucos-dados": "Poucos dados",
};

export type Metrica = "cpa" | "conversoes" | "ctr" | "cpc" | "cpm" | "retencao";

export const NOMES_DAS_METRICAS: Record<Metrica, string> = {
  cpa: "CPA",
  conversoes: "Conversões",
  ctr: "CTR",
  cpc: "CPC",
  cpm: "CPM",
  retencao: "Vídeo até 25%",
};

export type Mudanca = {
  metrica: Metrica;
  antes: number;
  depois: number;
  /** null quando o valor anterior era zero */
  variacao: number | null;
  melhorou: boolean;
};

export type Prioridade = "alta" | "media" | "oportunidade";

export const PRIORIDADES: Record<Prioridade, string> = {
  alta: "Prioridade alta",
  media: "Prioridade média",
  oportunidade: "Oportunidade",
};

export type Acao = {
  id: string;
  prioridade: Prioridade;
  /** a parte do anúncio ou da campanha a mexer */
  onde: string;
  titulo: string;
  /** os números que levaram à recomendação */
  motivo: string;
  como: string;
};

export type Criativo = {
  id: string;
  nome: string;
  campanhaId: string;
  campanha: string;
  conjunto: string;
  status: string;
  formato: string;
  titulo: string | null;
  texto: string | null;
  cta: string | null;
  midias: number;
  link: { url: string; rotulo: string } | null;
  destino: string | null;
  imagem: string | null;
  primeiraData: string | null;
  ultimaData: string | null;
  tipo: string;
  disponivel: boolean;
  atual: Metricas | null;
  anterior: Metricas | null;
  avaliacoes: { qualidade: string | null; engajamento: string | null; conversao: string | null };
  /** null quando não veiculou em nenhum dos dois períodos */
  situacao: Situacao | null;
  mudancas: Mudanca[];
  acoes: Acao[];
};

// ===================== Textos e links =====================

const FORMATOS: Record<string, string> = {
  IMAGEM: "Imagem",
  VIDEO: "Vídeo",
  DINAMICO: "Dinâmico",
  CARROSSEL: "Carrossel",
};

export const nomeDoFormato = (formato: string) => FORMATOS[formato] ?? "Outro formato";

const CHAMADAS: Record<string, string> = {
  APPLY_NOW: "Candidatar-se",
  LEARN_MORE: "Saiba mais",
  SHOP_NOW: "Comprar agora",
  SIGN_UP: "Cadastre-se",
  SUBSCRIBE: "Assinar",
  DOWNLOAD: "Baixar",
  CONTACT_US: "Fale conosco",
  WHATSAPP_MESSAGE: "Enviar mensagem no WhatsApp",
  GET_OFFER: "Obter oferta",
  BOOK_TRAVEL: "Reservar",
};

export const nomeDaChamada = (cta: string) => CHAMADAS[cta] ?? cta.replaceAll("_", " ").toLowerCase();

/**
 * Os endereços vêm de fora: só passam os de internet e, quando informados, os
 * dos domínios esperados.
 */
export function urlSegura(valor: string | null | undefined, dominios?: string[]) {
  if (!valor) return null;
  try {
    const url = new URL(valor);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (dominios && !dominios.some((d) => url.hostname === d || url.hostname.endsWith(`.${d}`))) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function linkNaRede(ficha: Pick<FichaCriativo, "instagram_permalink" | "previa_url">) {
  const instagram = urlSegura(ficha.instagram_permalink, ["instagram.com"]);
  if (instagram) return { url: instagram, rotulo: "Ver no Instagram" };
  const facebook = urlSegura(ficha.previa_url, ["facebook.com", "fb.me"]);
  if (facebook) return { url: facebook, rotulo: "Ver prévia no Facebook" };
  return null;
}

/** Página de destino sem os parâmetros de rastreamento. */
export function paginaDeDestino(valor: string | null) {
  const url = urlSegura(valor);
  if (!url) return null;
  const { origin, pathname } = new URL(url);
  return `${origin}${pathname}`;
}

// ===================== Métricas =====================

export function metricasDoCriativo(l: LinhaCriativo, formato: string): Metricas {
  const { investimento, impressoes, cliques, ctr, cpc, cpm } = totalizar([l]);
  const conversoes = l.contagem_disponivel ? l.conversoes : null;
  const reproducoes = l.video_reproducoes;
  return {
    investimento,
    impressoes,
    cliques,
    ctr,
    cpc,
    cpm,
    conversoes,
    // sem classificação não há CPA: misturaria tipos diferentes
    cpa: l.tipo_conversao === SEM_CLASSIFICACAO ? null : dividir(investimento, conversoes),
    taxaConversao: dividir(conversoes, cliques),
    engajamento: dividir(l.engajamento, impressoes),
    // imagens também registram algumas reproduções em certos posicionamentos
    video:
      formato === "VIDEO" && reproducoes > 0
        ? {
            reproducoes,
            thruplay: l.video_thruplay,
            p25: dividir(l.video_p25, reproducoes),
            p50: dividir(l.video_p50, reproducoes),
            p75: dividir(l.video_p75, reproducoes),
            p100: dividir(l.video_p100, reproducoes),
          }
        : null,
    dias: l.dias_com_entrega,
  };
}

const veiculou = (m: Metricas | null): m is Metricas => m !== null && m.impressoes > 0;

// ===================== O que melhorou e o que piorou =====================

function mudanca(metrica: Metrica, antes: number | null, depois: number | null, sentido: Sentido): Mudanca | null {
  if (antes === null || depois === null || antes === depois) return null;
  const variacao = antes === 0 ? null : depois / antes - 1;
  if (variacao !== null && Math.abs(variacao) < LIMITES.variacao) return null;
  return { metrica, antes, depois, variacao, melhorou: depois > antes === (sentido === "maior") };
}

/** Quais métricas têm volume suficiente nos dois períodos para serem comparadas. */
export function comparaveis(atual: Metricas, anterior: Metricas) {
  const ambos = (valor: (m: Metricas) => number | null | undefined, minimo: number) =>
    (valor(atual) ?? 0) >= minimo && (valor(anterior) ?? 0) >= minimo;
  const impressoes = ambos((m) => m.impressoes, LIMITES.impressoes);
  return {
    cpa: atual.cpa !== null && anterior.cpa !== null && ambos((m) => m.conversoes, LIMITES.conversoes),
    conversoes:
      atual.conversoes !== null &&
      anterior.conversoes !== null &&
      Math.max(atual.conversoes, anterior.conversoes) >= LIMITES.conversoes,
    ctr: impressoes,
    cpm: impressoes,
    cpc: ambos((m) => m.cliques, LIMITES.cliques),
    retencao: ambos((m) => m.video?.reproducoes, LIMITES.reproducoes),
  } satisfies Record<Metrica, boolean>;
}

export function compararPeriodos(
  atual: Metricas | null,
  anterior: Metricas | null,
): { situacao: Situacao | null; mudancas: Mudanca[] } {
  const nada = { mudancas: [] };
  if (!veiculou(atual)) return { situacao: veiculou(anterior) ? "parou" : null, ...nada };
  if (!veiculou(anterior)) return { situacao: "sem-base", ...nada };

  const pode = comparaveis(atual, anterior);
  const mudancas = [
    pode.cpa ? mudanca("cpa", anterior.cpa, atual.cpa, "menor") : null,
    pode.conversoes ? mudanca("conversoes", anterior.conversoes, atual.conversoes, "maior") : null,
    pode.ctr ? mudanca("ctr", anterior.ctr, atual.ctr, "maior") : null,
    pode.cpc ? mudanca("cpc", anterior.cpc, atual.cpc, "menor") : null,
    pode.cpm ? mudanca("cpm", anterior.cpm, atual.cpm, "menor") : null,
    pode.retencao ? mudanca("retencao", anterior.video!.p25, atual.video!.p25, "maior") : null,
  ].filter((m) => m !== null);

  if (!pode.cpa && !pode.ctr && !pode.cpc) return { situacao: "poucos-dados", mudancas };

  // o CPA decide; sem ele, as métricas de eficiência (o volume segue a verba)
  const cpa = mudancas.find((m) => m.metrica === "cpa");
  if (pode.cpa) return { situacao: cpa ? (cpa.melhorou ? "melhorou" : "piorou") : "estavel", mudancas };

  const eficiencia = mudancas.filter((m) => m.metrica !== "conversoes");
  const boas = eficiencia.some((m) => m.melhorou);
  const ruins = eficiencia.some((m) => !m.melhorou);
  const situacao = boas && ruins ? "misto" : boas ? "melhorou" : ruins ? "piorou" : "estavel";
  return { situacao, mudancas };
}

// ===================== Onde e como agir =====================

export type Referencia = { cpa: number | null; ctr: number | null; taxaConversao: number | null };

type Avaliavel = Pick<Criativo, "id" | "tipo" | "disponivel" | "atual">;

/** Média dos outros criativos do cliente no período (o próprio fica de fora). */
export function referenciaDosOutros(todos: Avaliavel[], alvo: Avaliavel): Referencia {
  const outros = todos.filter((c) => c.id !== alvo.id && veiculou(c.atual));
  const doTipo = outros.filter((c) => c.tipo === alvo.tipo && c.disponivel && c.tipo !== SEM_CLASSIFICACAO);
  const soma = (lista: Avaliavel[], valor: (m: Metricas) => number) => somar(lista, (c) => valor(c.atual!));

  const conversoes = soma(doTipo, (m) => m.conversoes ?? 0);
  const cliquesDoTipo = soma(doTipo, (m) => m.cliques);
  const impressoes = soma(outros, (m) => m.impressoes);

  return {
    cpa: conversoes >= LIMITES.conversoes ? dividir(soma(doTipo, (m) => m.investimento), conversoes) : null,
    ctr: impressoes >= LIMITES.impressoes ? dividir(soma(outros, (m) => m.cliques), impressoes) : null,
    taxaConversao: cliquesDoTipo >= LIMITES.cliques ? dividir(conversoes, cliquesDoTipo) : null,
  };
}

export type Causa = "cpm" | "ctr" | "taxa";

/**
 * CPA = CPM ÷ (1.000 × CTR × taxa de conversão): aponta qual das três partes
 * mais empurrou o custo para cima.
 */
export function causaDoCpa(atual: Metricas, anterior: Metricas): Causa | null {
  const peso = (depois: number | null, antes: number | null) =>
    depois && antes ? Math.log(depois / antes) : null;
  const partes: [Causa, number | null][] = [
    ["cpm", peso(atual.cpm, anterior.cpm)],
    ["ctr", peso(anterior.ctr, atual.ctr)],
    ["taxa", peso(anterior.taxaConversao, atual.taxaConversao)],
  ];
  const piores = partes.filter((p): p is [Causa, number] => p[1] !== null && p[1] > 0);
  return piores.sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

const COMO_CORRIGIR: Record<Causa, { onde: string; como: string }> = {
  cpm: {
    onde: "Público e posicionamentos (conjunto de anúncios)",
    como: "Amplie ou renove o público, libere os posicionamentos automáticos e veja se há outros conjuntos disputando as mesmas pessoas.",
  },
  ctr: {
    onde: "Imagem ou vídeo e texto do anúncio",
    como: "Publique 2 ou 3 variações com outra abertura, outro visual e outro título, mantendo a mesma oferta, e compare por 7 dias.",
  },
  taxa: {
    onde: "Página de destino e formulário",
    como: "Teste o link e o evento de conversão, confira se a página repete a promessa do anúncio, reduza campos do formulário e veja a velocidade no celular.",
  },
};

const aumento = (depois: number, antes: number) => percentual(Math.abs(depois / antes - 1));

function explicarCausa(causa: Causa, atual: Metricas, anterior: Metricas) {
  if (causa === "cpm") return `o CPM foi de ${dinheiro(anterior.cpm)} para ${dinheiro(atual.cpm)}`;
  if (causa === "ctr") return `o CTR foi de ${percentual(anterior.ctr)} para ${percentual(atual.ctr)}`;
  return `a conversão por clique foi de ${percentual(anterior.taxaConversao)} para ${percentual(atual.taxaConversao)}`;
}

const ABAIXO: Record<string, string> = {
  BELOW_AVERAGE_10: "entre os 10% piores",
  BELOW_AVERAGE_20: "entre os 20% piores",
  BELOW_AVERAGE_35: "entre os 35% piores",
};

export function nomeDaAvaliacao(valor: string | null) {
  if (!valor) return null;
  if (valor === "ABOVE_AVERAGE") return "acima da média";
  if (valor === "AVERAGE") return "na média";
  return ABAIXO[valor] ?? null;
}

export function recomendar(criativo: Omit<Criativo, "acoes">, referencia: Referencia): Acao[] {
  const { atual, anterior, mudancas, tipo, situacao } = criativo;
  const ativo = criativo.status === "ATIVA";
  const classificado = criativo.disponivel && tipo !== SEM_CLASSIFICACAO;
  const nomeTipo = nomeDoTipo(tipo).toLowerCase();
  const acoes: Acao[] = [];

  if (!veiculou(atual)) {
    if (ativo && situacao === "parou") {
      acoes.push({
        id: "sem-entrega",
        prioridade: "media",
        onde: "Veiculação (campanha e conjunto)",
        titulo: "Anúncio ativo sem entrega",
        motivo: `Veiculou no período anterior (${dinheiro(anterior?.investimento)}) e não neste.`,
        como: "Confira se a campanha e o conjunto estão ligados, a verba, as datas de término e a aprovação do anúncio. Se a parada foi de propósito, pause o anúncio.",
      });
    }
    return acoes;
  }

  const { cpa } = atual;
  const bom =
    cpa !== null &&
    referencia.cpa !== null &&
    (atual.conversoes ?? 0) >= LIMITES.conversoes &&
    cpa <= referencia.cpa * LIMITES.cpaBom;

  if (bom) {
    acoes.push({
      id: "escalar",
      prioridade: "oportunidade",
      onde: ativo ? "Orçamento do conjunto de anúncios" : "Status do anúncio",
      titulo: ativo ? "Dar mais verba a este criativo" : "Reativar ou reaproveitar este criativo",
      motivo: `CPA de ${dinheiro(cpa)}, contra ${dinheiro(referencia.cpa)} na média dos outros criativos de ${nomeTipo}.`,
      como: ativo
        ? "Aumente a verba em cerca de 20% a cada 3 ou 4 dias, acompanhando o CPA, e crie variações com a mesma ideia."
        : "Reative em um conjunto com verba ou use a mesma ideia em novas peças.",
    });
  }
  // anúncio desligado não gera correções
  if (!ativo) return acoes;

  const semConversao =
    classificado &&
    atual.conversoes === 0 &&
    referencia.cpa !== null &&
    atual.investimento >= 2 * referencia.cpa;

  if (semConversao) {
    acoes.push({
      id: "sem-conversao",
      prioridade: "alta",
      onde: "Orçamento do anúncio",
      titulo: "Pausar: gasta sem converter",
      motivo: `Investiu ${dinheiro(atual.investimento)} sem nenhuma conversão; os outros criativos de ${nomeTipo} convertem a ${dinheiro(referencia.cpa)} cada.`,
      como: "Pause o anúncio e passe a verba para os que convertem. Antes de reaproveitar a peça, teste o link e o evento de conversão.",
    });
  } else if (
    cpa !== null &&
    referencia.cpa !== null &&
    cpa >= referencia.cpa * LIMITES.cpaAlto &&
    atual.investimento >= 2 * referencia.cpa
  ) {
    acoes.push({
      id: "cpa-alto",
      prioridade: "alta",
      onde: "Orçamento do anúncio",
      titulo: "Reduzir a verba: CPA acima dos demais",
      motivo: `CPA de ${dinheiro(cpa)}, ${aumento(cpa, referencia.cpa)} acima da média dos outros criativos de ${nomeTipo} (${dinheiro(referencia.cpa)}).`,
      como: "Passe parte da verba para os criativos com CPA menor e só mantenha este se uma nova variação baixar o custo.",
    });
  }

  const piorou = (metrica: Metrica) => mudancas.find((m) => m.metrica === metrica && !m.melhorou);
  /** partes do anúncio que já receberam uma recomendação */
  const tratadas = new Set<Causa>();

  const cpaPiorou = piorou("cpa");
  const causa = cpaPiorou && anterior ? causaDoCpa(atual, anterior) : null;
  if (cpaPiorou && causa) {
    tratadas.add(causa);
    acoes.push({
      id: "cpa-piorou",
      prioridade: "alta",
      onde: COMO_CORRIGIR[causa].onde,
      titulo: "O CPA subiu: corrigir a principal causa",
      motivo: `CPA foi de ${dinheiro(cpaPiorou.antes)} para ${dinheiro(cpaPiorou.depois)}, puxado porque ${explicarCausa(causa, atual, anterior!)}.`,
      como: COMO_CORRIGIR[causa].como,
    });
  }

  const ctrCaiu = piorou("ctr");
  if (ctrCaiu && !tratadas.has("ctr")) {
    tratadas.add("ctr");
    acoes.push({
      id: "ctr-caiu",
      prioridade: -(ctrCaiu.variacao ?? 0) >= LIMITES.quedaForteDeCtr ? "alta" : "media",
      onde: COMO_CORRIGIR.ctr.onde,
      titulo: "Renovar o criativo: o público clica menos",
      motivo: `CTR foi de ${percentual(ctrCaiu.antes)} para ${percentual(ctrCaiu.depois)}, sinal comum de desgaste.`,
      como: COMO_CORRIGIR.ctr.como,
    });
  }

  const cpmSubiu = piorou("cpm");
  if (cpmSubiu && !tratadas.has("cpm") && (cpmSubiu.variacao ?? 0) >= LIMITES.altaDeCpm) {
    acoes.push({
      id: "cpm-subiu",
      prioridade: "media",
      onde: COMO_CORRIGIR.cpm.onde,
      titulo: "Aparecer ficou mais caro",
      motivo: `CPM foi de ${dinheiro(cpmSubiu.antes)} para ${dinheiro(cpmSubiu.depois)}.`,
      como: COMO_CORRIGIR.cpm.como,
    });
  }

  if (
    !tratadas.has("ctr") &&
    referencia.ctr !== null &&
    atual.ctr !== null &&
    atual.impressoes >= 2 * LIMITES.impressoes &&
    atual.ctr <= referencia.ctr * LIMITES.ctrBaixo
  ) {
    acoes.push({
      id: "ctr-baixo",
      prioridade: "media",
      onde: COMO_CORRIGIR.ctr.onde,
      titulo: "Trocar visual e título: poucos cliques",
      motivo: `CTR de ${percentual(atual.ctr)}, contra ${percentual(referencia.ctr)} na média dos outros criativos.`,
      como: COMO_CORRIGIR.ctr.como,
    });
  }

  if (
    !tratadas.has("taxa") &&
    !semConversao &&
    classificado &&
    referencia.taxaConversao !== null &&
    atual.taxaConversao !== null &&
    atual.cliques >= LIMITES.cliques &&
    atual.taxaConversao <= referencia.taxaConversao * LIMITES.taxaBaixa
  ) {
    acoes.push({
      id: "taxa-baixa",
      prioridade: "media",
      onde: COMO_CORRIGIR.taxa.onde,
      titulo: "Os cliques não viram conversão",
      motivo: `${percentual(atual.taxaConversao)} dos cliques convertem, contra ${percentual(referencia.taxaConversao)} nos outros criativos de ${nomeTipo}.`,
      como: COMO_CORRIGIR.taxa.como,
    });
  }

  const { video } = atual;
  if (video && video.p25 !== null && video.reproducoes >= LIMITES.reproducoes && video.p25 < LIMITES.retencaoMinima) {
    acoes.push({
      id: "abertura-do-video",
      prioridade: "media",
      onde: "Primeiros segundos do vídeo",
      titulo: "Refazer a abertura do vídeo",
      motivo: `Só ${percentual(video.p25)} das ${inteiro(video.reproducoes)} reproduções chegam a 25% do vídeo.`,
      como: "Comece pelo problema ou pelo resultado, com texto na tela já no primeiro quadro, corte a introdução e teste uma versão mais curta.",
    });
  }

  const { qualidade, engajamento, conversao } = criativo.avaliacoes;
  const baixas = [
    { nome: "qualidade", valor: qualidade, onde: "visual" },
    { nome: "engajamento", valor: engajamento, onde: "gancho e texto" },
    { nome: "conversão", valor: conversao, onde: "oferta e página de destino" },
  ].filter((a) => a.valor !== null && a.valor in ABAIXO);

  if (baixas.length > 0 && atual.impressoes >= LIMITES.impressoes) {
    acoes.push({
      id: "avaliacao-do-meta",
      prioridade: baixas.some((a) => a.valor === "BELOW_AVERAGE_10") ? "alta" : "media",
      onde: `Anúncio: ${baixas.map((a) => a.onde).join("; ")}`,
      titulo: "O Meta avalia este anúncio abaixo da média",
      motivo: `${baixas.map((a) => `${a.nome}: ${ABAIXO[a.valor!]}`).join("; ")} entre anúncios que disputam o mesmo público.`,
      como: "Revise o item apontado: visual mais claro para qualidade, pergunta ou gancho direto para engajamento, oferta e página para conversão.",
    });
  }

  return acoes;
}

// ===================== Montagem =====================

export function montarCriativos(
  fichas: FichaCriativo[],
  atuais: LinhaCriativo[],
  anteriores: LinhaCriativo[],
  imagens: Map<string, string>,
): Criativo[] {
  const porId = <T extends { anuncio_id: string | null }>(itens: T[]) =>
    new Map(itens.map((i) => [i.anuncio_id ?? "", i]));
  const cadastro = porId(fichas);
  const agora = porId(atuais);
  const antes = porId(anteriores);
  const ids = [...new Set([...agora.keys(), ...antes.keys(), ...cadastro.keys()])].filter(Boolean);

  const base = ids.map((id) => {
    const ficha = cadastro.get(id);
    const linha = agora.get(id);
    const anterior = antes.get(id);
    const soma = linha ?? anterior;
    const formato = ficha?.formato ?? "OUTRO";
    const metricas = {
      atual: linha ? metricasDoCriativo(linha, formato) : null,
      anterior: anterior ? metricasDoCriativo(anterior, formato) : null,
    };

    return {
      id,
      nome: soma?.anuncio_nome || ficha?.anuncio_nome || id,
      campanhaId: soma?.campanha_id ?? ficha?.campanha_id ?? "",
      campanha: soma?.campanha_nome || ficha?.campanha_nome || "—",
      conjunto: soma?.conjunto_nome || ficha?.conjunto_nome || "—",
      status: ficha?.anuncio_status ?? "OUTRO",
      formato,
      titulo: ficha?.titulo || null,
      texto: ficha?.texto || null,
      cta: ficha?.cta || null,
      midias: ficha?.qtd_midias ?? 0,
      link: ficha ? linkNaRede(ficha) : null,
      destino: paginaDeDestino(ficha?.url_destino ?? null),
      // a cópia no Storage é permanente; o endereço do Meta vence em poucos dias
      imagem: imagens.get(id) ?? urlSegura(ficha?.miniatura_url, ["fbcdn.net", "facebook.com"]),
      primeiraData: ficha?.primeira_data?.slice(0, 10) ?? null,
      ultimaData: ficha?.ultima_data?.slice(0, 10) ?? null,
      tipo: soma?.tipo_conversao ?? SEM_CLASSIFICACAO,
      disponivel: soma?.contagem_disponivel ?? true,
      ...metricas,
      avaliacoes: {
        qualidade: linha?.ranking_qualidade ?? null,
        engajamento: linha?.ranking_engajamento ?? null,
        conversao: linha?.ranking_conversao ?? null,
      },
      ...compararPeriodos(metricas.atual, metricas.anterior),
    };
  });

  return base
    .map((c) => ({ ...c, acoes: recomendar(c, referenciaDosOutros(base, c)) }))
    .sort(
      (a, b) =>
        (b.atual?.investimento ?? -1) - (a.atual?.investimento ?? -1) ||
        (b.ultimaData ?? "").localeCompare(a.ultimaData ?? "") ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    );
}

const ORDEM_DA_PRIORIDADE: Record<Prioridade, number> = { alta: 0, media: 1, oportunidade: 2 };

export type AcaoDoCriativo = { criativo: Criativo; acao: Acao };

/** Todas as recomendações, da mais urgente e de maior verba para a menos. */
export function planoDeAcao(criativos: Criativo[]): AcaoDoCriativo[] {
  return criativos
    .flatMap((criativo) => criativo.acoes.map((acao) => ({ criativo, acao })))
    .sort(
      (a, b) =>
        ORDEM_DA_PRIORIDADE[a.acao.prioridade] - ORDEM_DA_PRIORIDADE[b.acao.prioridade] ||
        (b.criativo.atual?.investimento ?? 0) - (a.criativo.atual?.investimento ?? 0),
    );
}
