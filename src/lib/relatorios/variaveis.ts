/**
 * Os números da foto como "variável: valor" já formatado, com os mesmos nomes
 * do Guia e das consultas SQL. É o que a IA recebe.
 */
import { formatarData } from "@/lib/datas";
import {
  dinheiro,
  duracao,
  inteiro,
  percentual,
  posicao,
  variacao,
  variacaoDePosicao,
  type Sentido,
} from "@/lib/formato";
import { nomeDoTipo, PLATAFORMAS } from "@/lib/midia";

import type { Comparado, DadosDoRelatorio } from "./dados";
import { periodoPorExtenso } from "./periodos";

const PREFIXOS = { gads: "google_ads", meta: "meta_ads", total: "total" } as const;

type Formato = (v: number | null) => string;

export function montarVariaveis(d: DadosDoRelatorio): Record<string, string> {
  const v: Record<string, string> = {};
  const [inicio, fim] = periodoPorExtenso(d.periodo).split(" a ");

  v.cliente_nome = d.cliente.nome;
  v.data_geracao = formatarData(d.geradoEm);
  if (d.tipo === "mensal") {
    v.periodo_label = d.periodo.rotulo;
    v.periodo_anterior_label = d.periodo.rotuloAnterior;
    v.periodo_inicio = inicio;
    v.periodo_fim = fim;
  } else {
    v.semana_label = d.periodo.rotulo;
    v.semana_inicio = inicio;
    v.semana_fim = fim;
  }

  const par = (nome: string, c: Comparado, formato: Formato, sentido: Sentido = "maior") => {
    v[nome] = formato(c.atual);
    v[`${nome}_var`] = variacao(c.atual, c.anterior, sentido).texto;
  };

  for (const [prefixo, chave] of Object.entries(PREFIXOS)) {
    const m = d.midia[chave];
    par(`${prefixo}_investimento`, m.investimento, dinheiro);
    par(`${prefixo}_impressoes`, m.impressoes, inteiro);
    par(`${prefixo}_cliques`, m.cliques, inteiro);
    par(`${prefixo}_ctr`, m.ctr, percentual);
    par(`${prefixo}_cpc`, m.cpc, dinheiro);
    par(`${prefixo}_cpm`, m.cpm, dinheiro);
    if (m.participacao !== null) v[`${prefixo}_participacao`] = percentual(m.participacao);
    if (m.verba !== null) v[`${prefixo}_verba_do_periodo`] = dinheiro(m.verba);
    if (m.metaCpc !== null) v[`${prefixo}_cpc_meta`] = dinheiro(m.metaCpc);
    if (m.metaCtr !== null) v[`${prefixo}_ctr_meta`] = percentual(m.metaCtr);

    for (const c of m.conversoes) {
      const sufixo = `${prefixo}_conversoes_${c.tipo}`;
      v[sufixo] = inteiro(c.quantidade);
      v[`${sufixo}_var`] = variacao(c.quantidade, c.anterior).texto;
      v[`${prefixo}_cpa_${c.tipo}`] = dinheiro(c.cpa);
      v[`${prefixo}_cpa_${c.tipo}_var`] = variacao(c.cpa, c.cpaAnterior, "menor").texto;
      if (c.metaCpa !== null) v[`${prefixo}_cpa_${c.tipo}_meta`] = dinheiro(c.metaCpa);
      if (c.metaQuantidade !== null) v[`${prefixo}_conversoes_${c.tipo}_meta`] = inteiro(c.metaQuantidade);
    }
    // com um único tipo, os nomes do Guia continuam valendo
    if (m.conversoes.length === 1) {
      const [c] = m.conversoes;
      par(`${prefixo}_conversoes`, { atual: c.quantidade, anterior: c.anterior }, inteiro);
      par(`${prefixo}_cpa`, { atual: c.cpa, anterior: c.cpaAnterior }, dinheiro, "menor");
    }
  }

  if (d.midia.total.conversoes.length > 0) {
    v.tipos_de_conversao = d.midia.total.conversoes.map((c) => nomeDoTipo(c.tipo)).join(", ");
    v.tipo_principal = d.tipoPrincipal ? nomeDoTipo(d.tipoPrincipal) : "—";
  }
  if (d.campanhasSemClassificacao > 0) {
    v.campanhas_sem_classificacao = inteiro(d.campanhasSemClassificacao);
  }

  par("site_sessoes", d.site.sessoes, inteiro);
  par("site_novos_usuarios", d.site.novosUsuarios, inteiro);
  par("site_visualizacoes", d.site.visualizacoes, inteiro);
  par("site_taxa_engajamento", d.site.engajamento, percentual);
  par("site_duracao_media", d.site.duracaoMedia, duracao);

  par("org_cliques", d.organico.cliques, inteiro);
  par("org_impressoes", d.organico.impressoes, inteiro);
  par("org_ctr", d.organico.ctr, percentual);
  v.org_posicao = posicao(d.organico.posicao.atual);
  v.org_posicao_var = variacaoDePosicao(d.organico.posicao.atual, d.organico.posicao.anterior).texto;

  if (d.tipo === "mensal") {
    for (let n = 1; n <= 5; n++) {
      const canal = d.canais[n - 1];
      v[`canal_${n}_nome`] = canal?.nome ?? "—";
      v[`canal_${n}_sessoes`] = inteiro(canal?.sessoes);
      v[`canal_${n}_engajamento`] = percentual(canal?.engajamento);
      const consulta = d.consultas[n - 1];
      v[`consulta_${n}_termo`] = consulta?.termo ?? "—";
      v[`consulta_${n}_cliques`] = inteiro(consulta?.cliques);
      v[`consulta_${n}_impressoes`] = inteiro(consulta?.impressoes);
      v[`consulta_${n}_posicao`] = posicao(consulta?.posicao);
    }
    d.campanhas.forEach((c, i) => {
      const n = i + 1;
      v[`campanha_${n}_nome`] = c.nome;
      v[`campanha_${n}_plataforma`] = PLATAFORMAS[c.plataforma].nome;
      v[`campanha_${n}_tipo`] = nomeDoTipo(c.tipo);
      v[`campanha_${n}_investimento`] = dinheiro(c.investimento);
      v[`campanha_${n}_conversoes`] = inteiro(c.conversoes);
      v[`campanha_${n}_cpa`] = dinheiro(c.cpa);
      v[`campanha_${n}_ctr`] = percentual(c.ctr);
    });
  } else {
    // s0 é a semana do relatório; s1 a s3, as anteriores
    [...d.semanas].reverse().slice(0, 4).forEach((s, k) => {
      v[`s${k}_label`] = s.rotulo;
      v[`s${k}_investimento`] = dinheiro(s.investimento);
      v[`s${k}_cliques`] = inteiro(s.cliques);
      v[`s${k}_ctr`] = percentual(s.ctr);
      v[`s${k}_sessoes`] = inteiro(s.sessoes);
      v[`s${k}_org_cliques`] = inteiro(s.cliquesOrganicos);
      for (const c of s.porTipo) {
        v[`s${k}_conversoes_${c.tipo}`] = inteiro(c.quantidade);
        v[`s${k}_cpa_${c.tipo}`] = dinheiro(c.cpa);
      }
      if (d.tipoPrincipal) {
        v[`s${k}_conversoes`] = inteiro(s.conversoes);
        v[`s${k}_cpa`] = dinheiro(s.cpa);
      }
    });
  }

  return v;
}
