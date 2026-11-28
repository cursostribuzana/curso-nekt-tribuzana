/** Cálculos da página do cliente a partir das somas do banco. Funções puras. */
import { contarDias, formatarDiaMes, somarDias, type DataISO } from "@/lib/datas";
import { dividir } from "@/lib/formato";
import { ordemDoTipo, SEM_CLASSIFICACAO } from "@/lib/midia";
import type { Periodo } from "@/lib/periodo";

export type Somas = { investimento: number; impressoes: number; cliques: number };

export type LinhaConversao = {
  tipo_conversao: string;
  contagem_disponivel: boolean;
  investimento: number;
  conversoes: number;
};

export type LinhaDiaria = LinhaConversao & Somas & { data: string; plataforma: string };

export type LinhaCampanha = LinhaConversao &
  Somas & { campanha_id: string; plataforma: string; campanha_nome: string; campanha_status: string };

export type LinhaSemana = LinhaConversao & Somas & { dia_semana: number; plataforma: string };

export const somar = <T,>(itens: T[], valor: (item: T) => number) =>
  itens.reduce((s, item) => s + valor(item), 0);

export type Totais = Somas & { ctr: number | null; cpc: number | null; cpm: number | null };

export function totalizar(linhas: Somas[]): Totais {
  const investimento = somar(linhas, (l) => l.investimento);
  const impressoes = somar(linhas, (l) => l.impressoes);
  const cliques = somar(linhas, (l) => l.cliques);
  return {
    investimento,
    impressoes,
    cliques,
    ctr: dividir(cliques, impressoes),
    cpc: dividir(investimento, cliques),
    cpm: dividir(investimento * 1000, impressoes),
  };
}

export type ConversaoPorTipo = {
  tipo: string;
  quantidade: number;
  anterior: number;
  cpa: number | null;
  cpaAnterior: number | null;
};

function porTipo(linhas: LinhaConversao[], tipo: string) {
  const doTipo = linhas.filter((l) => l.tipo_conversao === tipo && l.contagem_disponivel);
  const quantidade = somar(doTipo, (l) => l.conversoes);
  // sem classificação não há CPA: misturaria tipos diferentes
  const cpa = tipo === SEM_CLASSIFICACAO ? null : dividir(somar(doTipo, (l) => l.investimento), quantidade);
  return { quantidade, cpa };
}

/** Conversões separadas por tipo, só com o que a plataforma envia. */
export function conversoesPorTipo(atual: LinhaConversao[], anterior: LinhaConversao[]): ConversaoPorTipo[] {
  const tipos = new Set(
    [...atual, ...anterior].filter((l) => l.contagem_disponivel).map((l) => l.tipo_conversao),
  );
  return [...tipos]
    .sort((a, b) => ordemDoTipo(a) - ordemDoTipo(b))
    .map((tipo) => {
      const agora = porTipo(atual, tipo);
      const antes = porTipo(anterior, tipo);
      return {
        tipo,
        quantidade: agora.quantidade,
        anterior: antes.quantidade,
        cpa: agora.cpa,
        cpaAnterior: antes.cpa,
      };
    });
}

/** Tipos para o seletor dos gráficos, do que tem mais conversões para o que tem menos. */
export function tiposDoGrafico(linhas: LinhaConversao[]) {
  return conversoesPorTipo(linhas, [])
    .sort((a, b) => b.quantidade - a.quantidade)
    .map((c) => c.tipo);
}

export type PontoDiario = {
  data: DataISO;
  rotulo: string;
  rotuloAnterior: string | null;
  investimento: number | null;
  investimentoAnterior: number | null;
  /** conversões do período e do anterior, por tipo */
  conversoes: Record<string, number>;
  conversoesAnteriores: Record<string, number>;
};

function somarPorTipo(linhas: LinhaDiaria[]) {
  const resultado: Record<string, number> = {};
  for (const l of linhas) {
    if (!l.contagem_disponivel) continue;
    resultado[l.tipo_conversao] = (resultado[l.tipo_conversao] ?? 0) + l.conversoes;
  }
  return resultado;
}

function agruparPorData(linhas: LinhaDiaria[]) {
  const grupos = new Map<string, LinhaDiaria[]>();
  for (const l of linhas) grupos.set(l.data, [...(grupos.get(l.data) ?? []), l]);
  return grupos;
}

/**
 * Um ponto por dia do período, ao lado do dia equivalente do anterior.
 * Dia sem linha vale zero; depois do último dia com dados fica vazio.
 */
export function serieDiaria(
  periodo: Periodo,
  atual: LinhaDiaria[],
  anterior: LinhaDiaria[],
  fimComDados: DataISO | null,
): PontoDiario[] {
  const hoje = agruparPorData(atual);
  const antes = agruparPorData(anterior);
  const diasAnteriores = contarDias(periodo.comparacaoInicio, periodo.comparacaoFim);

  return Array.from({ length: contarDias(periodo.inicio, periodo.fim) }, (_, i) => {
    const data = somarDias(periodo.inicio, i);
    const dataAnterior =
      i < diasAnteriores && anterior.length > 0 ? somarDias(periodo.comparacaoInicio, i) : null;
    const semDados = fimComDados !== null && data > fimComDados;
    const linhas = hoje.get(data) ?? [];
    const linhasAnteriores = dataAnterior ? (antes.get(dataAnterior) ?? []) : [];

    return {
      data,
      rotulo: formatarDiaMes(data),
      rotuloAnterior: dataAnterior ? formatarDiaMes(dataAnterior) : null,
      investimento: semDados ? null : somar(linhas, (l) => l.investimento),
      investimentoAnterior: dataAnterior ? somar(linhasAnteriores, (l) => l.investimento) : null,
      conversoes: semDados ? {} : somarPorTipo(linhas),
      conversoesAnteriores: somarPorTipo(linhasAnteriores),
    };
  });
}

export type Campanha = {
  id: string;
  plataforma: string;
  nome: string;
  status: string;
  tipo: string;
  disponivel: boolean;
  investimento: number;
  impressoes: number;
  cliques: number;
  conversoes: number | null;
  ctr: number | null;
  cpc: number | null;
  cpa: number | null;
};

export function montarCampanhas(linhas: LinhaCampanha[]): Campanha[] {
  return linhas.map((l) => {
    const conversoes = l.contagem_disponivel ? l.conversoes : null;
    const { ctr, cpc } = totalizar([l]);
    return {
      id: `${l.plataforma}-${l.campanha_id}`,
      plataforma: l.plataforma,
      nome: l.campanha_nome,
      status: l.campanha_status,
      tipo: l.tipo_conversao,
      disponivel: l.contagem_disponivel,
      investimento: l.investimento,
      impressoes: l.impressoes,
      cliques: l.cliques,
      conversoes,
      ctr,
      cpc,
      cpa: l.tipo_conversao === SEM_CLASSIFICACAO ? null : dividir(l.investimento, conversoes),
    };
  });
}

export function investimentoPorTipo(campanhas: Campanha[]) {
  const total = somar(campanhas, (c) => c.investimento);
  const tipos = [...new Set(campanhas.map((c) => c.tipo))];
  return tipos
    .map((tipo) => {
      const doTipo = campanhas.filter((c) => c.tipo === tipo);
      const investimento = somar(doTipo, (c) => c.investimento);
      return { tipo, investimento, participacao: dividir(investimento, total), campanhas: doTipo.length };
    })
    .sort((a, b) => b.investimento - a.investimento);
}

export type PontoSemana = {
  dia: number;
  investimento: number;
  cliques: number;
  impressoes: number;
  conversoes: Record<string, number>;
};

export function desempenhoPorDiaDaSemana(linhas: LinhaSemana[]): PontoSemana[] {
  return [1, 2, 3, 4, 5, 6, 7].map((dia) => {
    const doDia = linhas.filter((l) => l.dia_semana === dia);
    const { investimento, cliques, impressoes } = totalizar(doDia);
    const conversoes: Record<string, number> = {};
    for (const l of doDia) {
      if (l.contagem_disponivel) {
        conversoes[l.tipo_conversao] = (conversoes[l.tipo_conversao] ?? 0) + l.conversoes;
      }
    }
    return { dia, investimento, cliques, impressoes, conversoes };
  });
}

export type SomasDoSite = {
  sessoes: number | null;
  novos_usuarios: number | null;
  visualizacoes: number | null;
  sessoes_engajadas: number | null;
  duracao_total_seg: number | null;
};

export function metricasDoSite(s: SomasDoSite | undefined) {
  return {
    sessoes: s?.sessoes ?? null,
    novosUsuarios: s?.novos_usuarios ?? null,
    visualizacoes: s?.visualizacoes ?? null,
    engajamento: dividir(s?.sessoes_engajadas, s?.sessoes),
    duracaoMedia: dividir(s?.duracao_total_seg, s?.sessoes),
  };
}

export type SomasDaBusca = {
  cliques: number | null;
  impressoes: number | null;
  posicao_x_impressoes: number | null;
};

export function metricasDaBusca(s: SomasDaBusca | undefined) {
  return {
    cliques: s?.cliques ?? null,
    impressoes: s?.impressoes ?? null,
    ctr: dividir(s?.cliques, s?.impressoes),
    posicao: dividir(s?.posicao_x_impressoes, s?.impressoes),
  };
}

export type EtapaDoFunil = {
  nome: string;
  valor: number | null;
  /** proporção em relação à etapa anterior */
  taxa: number | null;
  explicacaoDaTaxa: string | null;
};

export function montarFunil(
  impressoes: number,
  cliques: number,
  sessoesPagas: number,
  conversoes: number | null,
  nomeDasConversoes: string,
): EtapaDoFunil[] {
  return [
    { nome: "Impressões dos anúncios", valor: impressoes, taxa: null, explicacaoDaTaxa: null },
    {
      nome: "Cliques nos anúncios",
      valor: cliques,
      taxa: dividir(cliques, impressoes),
      explicacaoDaTaxa: "das impressões viraram clique",
    },
    {
      nome: "Sessões de tráfego pago",
      valor: sessoesPagas,
      taxa: dividir(sessoesPagas, cliques),
      explicacaoDaTaxa: "dos cliques viraram sessão no site",
    },
    {
      nome: nomeDasConversoes,
      valor: conversoes,
      taxa: dividir(conversoes, sessoesPagas),
      explicacaoDaTaxa: "em relação às sessões",
    },
  ];
}
