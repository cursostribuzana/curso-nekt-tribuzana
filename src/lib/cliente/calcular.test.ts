import { describe, expect, it } from "vitest";

import { resolverPeriodo } from "@/lib/periodo";

import {
  conversoesPorTipo,
  desempenhoPorDiaDaSemana,
  investimentoPorTipo,
  metricasDaBusca,
  metricasDoSite,
  montarCampanhas,
  montarFunil,
  serieDiaria,
  tiposDoGrafico,
  totalizar,
  type LinhaCampanha,
  type LinhaDiaria,
} from "./calcular";
import { comParametros, lerEstado } from "./parametros";

const periodo = resolverPeriodo({ inicio: "2026-11-10", fim: "2026-11-12" }, "2026-11-28");

const dia = (data: string, parcial: Partial<LinhaDiaria> = {}): LinhaDiaria => ({
  data,
  plataforma: "google_ads",
  tipo_conversao: "lead",
  contagem_disponivel: true,
  investimento: 100,
  impressoes: 1000,
  cliques: 50,
  conversoes: 5,
  ...parcial,
});

const campanha = (parcial: Partial<LinhaCampanha>): LinhaCampanha => ({
  campanha_id: "1",
  campanha_nome: "A",
  campanha_status: "ATIVA",
  plataforma: "google_ads",
  tipo_conversao: "lead",
  contagem_disponivel: true,
  investimento: 100,
  impressoes: 1000,
  cliques: 50,
  conversoes: 4,
  ...parcial,
});

describe("totais", () => {
  it("calcula as taxas a partir das somas", () => {
    expect(totalizar([dia("a"), dia("b", { investimento: 300, impressoes: 3000, cliques: 50 })])).toMatchObject({
      investimento: 400,
      ctr: 0.025,
      cpc: 4,
      cpm: 100,
    });
    expect(totalizar([])).toMatchObject({ ctr: null, cpc: null, cpm: null });
  });

  it("separa os tipos, ignora o indisponível e não calcula CPA sem classificação", () => {
    const linhas = [
      dia("a"),
      dia("a", { tipo_conversao: "nao_classificado", conversoes: 9 }),
      dia("a", { tipo_conversao: "mensagem", contagem_disponivel: false, conversoes: 99 }),
    ];
    expect(conversoesPorTipo(linhas, [dia("b", { conversoes: 2 })])).toEqual([
      { tipo: "lead", quantidade: 5, anterior: 2, cpa: 20, cpaAnterior: 50 },
      { tipo: "nao_classificado", quantidade: 9, anterior: 0, cpa: null, cpaAnterior: null },
    ]);
    expect(tiposDoGrafico(linhas)).toEqual(["nao_classificado", "lead"]);
  });
});

describe("série diária", () => {
  it("alinha cada dia ao equivalente do período anterior", () => {
    const serie = serieDiaria(periodo, [dia("2026-11-10"), dia("2026-11-12")], [dia("2026-11-07")], "2026-11-27");
    expect(serie.map((p) => [p.rotulo, p.rotuloAnterior, p.investimento, p.investimentoAnterior])).toEqual([
      ["10/11", "07/11", 100, 100],
      ["11/11", "08/11", 0, 0],
      ["12/11", "09/11", 100, 0],
    ]);
    expect(serie[0].conversoes).toEqual({ lead: 5 });
  });

  it("deixa vazio o que ainda não chegou e o anterior sem dados", () => {
    const serie = serieDiaria(periodo, [dia("2026-11-10")], [], "2026-11-10");
    expect(serie.map((p) => p.investimento)).toEqual([100, null, null]);
    expect(serie.map((p) => p.investimentoAnterior)).toEqual([null, null, null]);
  });
});

describe("campanhas", () => {
  const lista = montarCampanhas([
    campanha({}),
    campanha({ campanha_id: "2", tipo_conversao: "nao_classificado", investimento: 300 }),
    campanha({ campanha_id: "3", plataforma: "meta_ads", tipo_conversao: "mensagem", contagem_disponivel: false }),
  ]);

  it("calcula CPA só quando há tipo e contagem", () => {
    expect(lista.map((c) => [c.conversoes, c.cpa])).toEqual([
      [4, 25],
      [4, null],
      [null, null],
    ]);
  });

  it("distribui o investimento por tipo", () => {
    expect(investimentoPorTipo(lista).map((t) => [t.tipo, t.investimento, t.participacao])).toEqual([
      ["nao_classificado", 300, 0.6],
      ["lead", 100, 0.2],
      ["mensagem", 100, 0.2],
    ]);
  });

  it("monta os sete dias da semana", () => {
    const semana = desempenhoPorDiaDaSemana([{ ...campanha({}), dia_semana: 2 }]);
    expect(semana).toHaveLength(7);
    expect(semana[1]).toMatchObject({ dia: 2, investimento: 100, conversoes: { lead: 4 } });
    expect(semana[0]).toMatchObject({ investimento: 0, conversoes: {} });
  });
});

describe("site, busca e funil", () => {
  it("calcula engajamento, duração e posição ponderada", () => {
    expect(
      metricasDoSite({ sessoes: 200, novos_usuarios: 90, visualizacoes: 400, sessoes_engajadas: 100, duracao_total_seg: 44800 }),
    ).toMatchObject({ engajamento: 0.5, duracaoMedia: 224 });
    expect(metricasDaBusca({ cliques: 10, impressoes: 200, posicao_x_impressoes: 2540 })).toMatchObject({
      ctr: 0.05,
      posicao: 12.7,
    });
    expect(metricasDoSite(undefined).sessoes).toBeNull();
  });

  it("mostra cada etapa em relação à anterior", () => {
    const funil = montarFunil(1000, 100, 80, 8, "Leads");
    expect(funil.map((e) => e.taxa)).toEqual([null, 0.1, 0.8, 0.1]);
  });
});

describe("estado na URL", () => {
  it("usa o resumo e todas as plataformas por padrão", () => {
    expect(lerEstado({ aba: "x", plataforma: "tiktok", dia: "2027-01-01" }, periodo)).toMatchObject({
      aba: "resumo",
      plataforma: null,
      dia: null,
    });
  });

  it("fixa a plataforma nas abas de anúncios e aceita um dia do período", () => {
    expect(lerEstado({ aba: "meta", plataforma: "google_ads", dia: "2026-11-11" }, periodo)).toMatchObject({
      plataforma: "meta_ads",
      dia: "2026-11-11",
    });
  });

  it("muda só os parâmetros pedidos", () => {
    expect(comParametros("inicio=2026-11-01&dia=2026-11-02", { aba: "site", dia: null })).toBe(
      "?inicio=2026-11-01&aba=site",
    );
  });
});
