/**
 * A "foto" do relatório: os números do período, guardados em relatorios.dados.
 * Depois de criada, o relatório não muda se os dados forem reprocessados.
 */
import { z } from "zod";

import { conversoesPorTipo, metricasDaBusca, metricasDoSite, somar, totalizar, type LinhaDiaria } from "@/lib/cliente/calcular";
import { contarDias, formatarDiaMes, somarDias, type DataISO } from "@/lib/datas";
import { dividir } from "@/lib/formato";
import { ordemDoTipo, PLATAFORMAS, SEM_CLASSIFICACAO, type Plataforma } from "@/lib/midia";

import { rotuloCurtoDaSemana, semanasAte, type PeriodoDoRelatorio } from "./periodos";

export const VERSAO_DOS_DADOS = 1;

type Numero = number | null;

export type Comparado = { atual: Numero; anterior: Numero };

export type ConversaoDoRelatorio = {
  tipo: string;
  quantidade: number;
  anterior: number;
  cpa: Numero;
  cpaAnterior: Numero;
  /** metas do período; null quando não cadastradas */
  metaCpa: Numero;
  metaQuantidade: Numero;
};

export type BlocoDeMidia = {
  investimento: Comparado;
  impressoes: Comparado;
  cliques: Comparado;
  ctr: Comparado;
  cpc: Comparado;
  cpm: Comparado;
  participacao: Numero;
  verba: Numero;
  metaCpc: Numero;
  metaCtr: Numero;
  /** do tipo com mais conversões para o com menos */
  conversoes: ConversaoDoRelatorio[];
};

export type ChaveDePlataforma = Plataforma | "total";

export type PontoDoGrafico = { rotulo: string; investimento: number; conversoes: number };

export type Semana = {
  rotulo: string;
  investimento: Numero;
  cliques: Numero;
  ctr: Numero;
  sessoes: Numero;
  cliquesOrganicos: Numero;
  /** quantidade e custo do tipo principal */
  conversoes: Numero;
  cpa: Numero;
  porTipo: { tipo: string; quantidade: number; cpa: Numero }[];
};

export type DadosDoRelatorio = {
  versao: number;
  tipo: "mensal" | "semanal";
  cliente: { id: string; nome: string; logoPath: string | null };
  periodo: PeriodoDoRelatorio;
  geradoEm: DataISO;
  midia: Record<ChaveDePlataforma, BlocoDeMidia>;
  /** tipo usado nos gráficos e na expectativa (o de mais conversões) */
  tipoPrincipal: string | null;
  temCadastros: boolean;
  campanhasSemClassificacao: number;
  site: {
    sessoes: Comparado;
    novosUsuarios: Comparado;
    visualizacoes: Comparado;
    engajamento: Comparado;
    duracaoMedia: Comparado;
  };
  organico: { cliques: Comparado; impressoes: Comparado; ctr: Comparado; posicao: Comparado };
  canais: { nome: string; sessoes: number; engajamento: Numero }[];
  consultas: { termo: string; cliques: number; impressoes: number; posicao: Numero }[];
  campanhas: {
    nome: string;
    plataforma: Plataforma;
    tipo: string;
    investimento: number;
    conversoes: number;
    cpa: Numero;
    ctr: Numero;
  }[];
  /** investimento e conversões do tipo principal de cada plataforma, por dia */
  diario: Partial<Record<Plataforma, { tipo: string | null; pontos: PontoDoGrafico[] }>>;
  /** da mais antiga para a semana do relatório (só no semanal) */
  semanas: Semana[];
};

export type LinhaDeAnuncio = {
  plataforma: string;
  tipo_conversao: string;
  contagem_disponivel: boolean;
  investimento: number;
  impressoes: number;
  cliques: number;
  conversoes: number;
  campanhas: number;
};

export type EntradaDoRelatorio = {
  periodo: PeriodoDoRelatorio;
  hoje: DataISO;
  cliente: DadosDoRelatorio["cliente"];
  plataformas: string[];
  atual: LinhaDeAnuncio[];
  anterior: LinhaDeAnuncio[];
  verbas: { plataforma: string; verba_periodo: Numero; dias_sem_verba: number }[];
  metas: { plataforma: string; cpc_meta: Numero; ctr_meta: Numero }[];
  metasConversao: { plataforma: string; tipo_conversao: string; cpa_meta: Numero; conversoes_meta_periodo: Numero }[];
  site: { atual: Parameters<typeof metricasDoSite>[0]; anterior: Parameters<typeof metricasDoSite>[0] };
  organico: { atual: Parameters<typeof metricasDaBusca>[0]; anterior: Parameters<typeof metricasDaBusca>[0] };
  canais: { origem_midia: string; sessoes: number; sessoes_engajadas: number }[];
  consultas: { consulta: string; cliques: number; impressoes: number; posicao_x_impressoes: number }[];
  campanhas: (Omit<LinhaDeAnuncio, "campanhas"> & { campanha_nome: string })[];
  /** mensal: o período; semanal: as 8 semanas */
  dias: LinhaDiaria[];
  diasDoSite: { data: string; sessoes: number }[];
  diasDaBusca: { data: string; cliques: number }[];
};

const comparado = (atual: Numero | undefined, anterior: Numero | undefined): Comparado => ({
  atual: atual ?? null,
  anterior: anterior ?? null,
});

function blocoDeMidia(e: EntradaDoRelatorio, chave: ChaveDePlataforma, investimentoTotal: number): BlocoDeMidia {
  const doBloco = <T extends { plataforma: string }>(l: T[]) =>
    chave === "total" ? l : l.filter((x) => x.plataforma === chave);
  const atual = doBloco(e.atual);
  const anterior = doBloco(e.anterior);
  const a = totalizar(atual);
  const b = totalizar(anterior);
  // sem nenhuma linha no período é falta de dado, não zero
  const medida = (campo: "investimento" | "impressoes" | "cliques" | "ctr" | "cpc" | "cpm") =>
    comparado(atual.length ? a[campo] : null, anterior.length ? b[campo] : null);

  const verbas = doBloco(e.verbas);
  const verbaCompleta =
    verbas.length > 0 && verbas.every((v) => v.verba_periodo !== null && v.dias_sem_verba === 0);
  // metas valem por plataforma; no total não se somam taxas
  const meta = chave === "total" ? undefined : e.metas.find((m) => m.plataforma === chave);

  const conversoes = conversoesPorTipo(atual, anterior)
    .map((c): ConversaoDoRelatorio => {
      const metaDoTipo =
        chave === "total"
          ? undefined
          : e.metasConversao.find((m) => m.plataforma === chave && m.tipo_conversao === c.tipo);
      return {
        ...c,
        metaCpa: metaDoTipo?.cpa_meta ?? null,
        metaQuantidade: metaDoTipo?.conversoes_meta_periodo ?? null,
      };
    })
    .sort((x, y) => y.quantidade - x.quantidade || ordemDoTipo(x.tipo) - ordemDoTipo(y.tipo));

  return {
    investimento: medida("investimento"),
    impressoes: medida("impressoes"),
    cliques: medida("cliques"),
    ctr: medida("ctr"),
    cpc: medida("cpc"),
    cpm: medida("cpm"),
    participacao: chave === "total" ? null : dividir(atual.length ? a.investimento : null, investimentoTotal),
    verba: verbaCompleta ? somar(verbas, (v) => v.verba_periodo!) : null,
    metaCpc: meta?.cpc_meta ?? null,
    metaCtr: meta?.ctr_meta ?? null,
    conversoes,
  };
}

const quantidadeDoTipo = (linhas: LinhaDiaria[], tipo: string | null) =>
  somar(linhas.filter((l) => l.tipo_conversao === tipo && l.contagem_disponivel), (l) => l.conversoes);

function serieDaPlataforma(e: EntradaDoRelatorio, plataforma: Plataforma, tipo: string | null): PontoDoGrafico[] {
  const { inicio, fim } = e.periodo;
  return Array.from({ length: contarDias(inicio, fim) }, (_, i) => {
    const data = somarDias(inicio, i);
    const doDia = e.dias.filter((d) => d.data === data && d.plataforma === plataforma);
    return {
      rotulo: formatarDiaMes(data),
      investimento: somar(doDia, (d) => d.investimento),
      conversoes: quantidadeDoTipo(doDia, tipo),
    };
  });
}

function montarSemanas(e: EntradaDoRelatorio, tipoPrincipal: string | null): Semana[] {
  return semanasAte(e.periodo.inicio, 8).map((semana) => {
    const dentro = (data: string) => data >= semana.inicio && data <= semana.fim;
    const anuncios = e.dias.filter((d) => dentro(d.data));
    const site = e.diasDoSite.filter((d) => dentro(d.data));
    const busca = e.diasDaBusca.filter((d) => dentro(d.data));
    const t = totalizar(anuncios);
    const porTipo = conversoesPorTipo(anuncios, []).map((c) => ({
      tipo: c.tipo,
      quantidade: c.quantidade,
      cpa: c.cpa,
    }));
    const principal = porTipo.find((c) => c.tipo === tipoPrincipal);

    return {
      rotulo: rotuloCurtoDaSemana(semana),
      investimento: anuncios.length ? t.investimento : null,
      cliques: anuncios.length ? t.cliques : null,
      ctr: anuncios.length ? t.ctr : null,
      sessoes: site.length ? somar(site, (d) => d.sessoes) : null,
      cliquesOrganicos: busca.length ? somar(busca, (d) => d.cliques) : null,
      conversoes: anuncios.length ? (principal?.quantidade ?? 0) : null,
      cpa: principal?.cpa ?? null,
      porTipo,
    };
  });
}

export function montarDados(e: EntradaDoRelatorio): DadosDoRelatorio {
  const investimentoTotal = somar(e.atual, (l) => l.investimento);
  const midia = {
    google_ads: blocoDeMidia(e, "google_ads", investimentoTotal),
    meta_ads: blocoDeMidia(e, "meta_ads", investimentoTotal),
    total: blocoDeMidia(e, "total", investimentoTotal),
  };
  // verba do total só quando as duas plataformas que o cliente tem estão completas
  const comConta = (Object.keys(PLATAFORMAS) as Plataforma[]).filter((p) => e.plataformas.includes(p));
  midia.total.verba = comConta.every((p) => midia[p].verba !== null)
    ? somar(comConta, (p) => midia[p].verba!)
    : null;

  const principal = (bloco: BlocoDeMidia) => bloco.conversoes.find((c) => c.quantidade > 0)?.tipo ?? bloco.conversoes[0]?.tipo ?? null;
  const tipoPrincipal = principal(midia.total);

  const site = { atual: metricasDoSite(e.site.atual), anterior: metricasDoSite(e.site.anterior) };
  const organico = { atual: metricasDaBusca(e.organico.atual), anterior: metricasDaBusca(e.organico.anterior) };
  const par = <T extends Record<string, Numero>>(o: { atual: T; anterior: T }, k: keyof T) =>
    comparado(o.atual[k], o.anterior[k]);

  const campanhas = e.campanhas
    .filter((c) => c.investimento > 0 && c.contagem_disponivel)
    .sort((a, b) => b.conversoes - a.conversoes || b.investimento - a.investimento)
    .slice(0, 3)
    .map((c) => ({
      nome: c.campanha_nome,
      plataforma: c.plataforma as Plataforma,
      tipo: c.tipo_conversao,
      investimento: c.investimento,
      conversoes: c.conversoes,
      cpa: c.tipo_conversao === SEM_CLASSIFICACAO ? null : dividir(c.investimento, c.conversoes),
      ctr: dividir(c.cliques, c.impressoes),
    }));

  const diario: DadosDoRelatorio["diario"] = {};
  for (const p of comConta) {
    const tipo = principal(midia[p]);
    diario[p] = { tipo, pontos: serieDaPlataforma(e, p, tipo) };
  }

  return {
    versao: VERSAO_DOS_DADOS,
    tipo: e.periodo.tipo,
    cliente: e.cliente,
    periodo: e.periodo,
    geradoEm: e.hoje,
    midia,
    tipoPrincipal,
    temCadastros:
      midia.total.verba !== null ||
      comConta.some((p) => midia[p].verba !== null || midia[p].metaCpc !== null || midia[p].metaCtr !== null) ||
      e.metasConversao.some((m) => m.cpa_meta !== null || m.conversoes_meta_periodo !== null),
    campanhasSemClassificacao: somar(
      e.atual.filter((l) => l.tipo_conversao === SEM_CLASSIFICACAO),
      (l) => l.campanhas,
    ),
    site: {
      sessoes: par(site, "sessoes"),
      novosUsuarios: par(site, "novosUsuarios"),
      visualizacoes: par(site, "visualizacoes"),
      engajamento: par(site, "engajamento"),
      duracaoMedia: par(site, "duracaoMedia"),
    },
    organico: {
      cliques: par(organico, "cliques"),
      impressoes: par(organico, "impressoes"),
      ctr: par(organico, "ctr"),
      posicao: par(organico, "posicao"),
    },
    canais: e.canais.slice(0, 5).map((c) => ({
      nome: c.origem_midia,
      sessoes: c.sessoes,
      engajamento: dividir(c.sessoes_engajadas, c.sessoes),
    })),
    consultas: e.consultas.slice(0, 5).map((c) => ({
      termo: c.consulta,
      cliques: c.cliques,
      impressoes: c.impressoes,
      posicao: dividir(c.posicao_x_impressoes, c.impressoes),
    })),
    campanhas,
    diario: e.periodo.tipo === "mensal" ? diario : {},
    semanas: e.periodo.tipo === "semanal" ? montarSemanas(e, tipoPrincipal) : [],
  };
}

/** Confere o mínimo antes de desenhar uma foto lida do banco. */
export function lerDados(bruto: unknown): DadosDoRelatorio | null {
  const esquema = z.object({
    versao: z.literal(VERSAO_DOS_DADOS),
    tipo: z.enum(["mensal", "semanal"]),
    cliente: z.object({ id: z.string(), nome: z.string() }),
    periodo: z.object({ inicio: z.string(), fim: z.string(), rotulo: z.string() }),
    midia: z.object({ google_ads: z.object({}), meta_ads: z.object({}), total: z.object({}) }),
  });
  return esquema.safeParse(bruto).success ? (bruto as DadosDoRelatorio) : null;
}
