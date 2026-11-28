import { describe, expect, it } from "vitest";

import { resolverPeriodo, intervaloDoPreset } from "@/lib/periodo";

import {
  filtrarClientes,
  fimDaVerba,
  montarVisaoGeral,
  ordenarClientes,
  type Entrada,
  type LinhaResumo,
} from "./calcular";

const HOJE = "2026-11-28";
const CARGA_HOJE = "2026-11-28T16:02:38+00:00";

const linha = (parcial: Partial<LinhaResumo>): LinhaResumo => ({
  cliente_id: "a",
  plataforma: "google_ads",
  tipo_conversao: "lead",
  contagem_disponivel: true,
  investimento: 1000,
  impressoes: 10000,
  cliques: 500,
  conversoes: 50,
  campanhas: 1,
  ...parcial,
});

const fontes = (carga = CARGA_HOJE) =>
  ["google_ads", "meta_ads", "ga4", "search_console"].map((fonte) => ({
    cliente_id: "a",
    fonte,
    ultima_carga: carga,
  }));

const entrada = (parcial: Partial<Entrada> = {}): Entrada => ({
  periodo: resolverPeriodo({}, HOJE),
  hoje: HOJE,
  clientes: [{ id: "a", nome: "Álamo", logoUrl: null }],
  contas: [{ cliente_id: "a", plataforma: "google_ads" }],
  atual: [linha({})],
  anterior: [linha({ investimento: 800, conversoes: 40 })],
  verbas: [
    { cliente_id: "a", plataforma: "google_ads", verba_periodo: 1000, dias_sem_verba: 0, verba_mensal_final: 1100 },
  ],
  metas: [{ cliente_id: "a", plataforma: "google_ads", cpc_meta: 2.5, ctr_meta: 0.04 }],
  metasConversao: [{ cliente_id: "a", plataforma: "google_ads", tipo_conversao: "lead", cpa_meta: 25 }],
  frescor: fontes(),
  ...parcial,
});

const primeiro = (e: Entrada) => montarVisaoGeral(e).clientes[0];
const ids = (e: Entrada) => primeiro(e).alertas.map((a) => a.id);
const comVerba = (verba_periodo: number) =>
  entrada({
    verbas: [{ cliente_id: "a", plataforma: "google_ads", verba_periodo, dias_sem_verba: 0, verba_mensal_final: verba_periodo }],
  });

describe("métricas", () => {
  it("calcula a partir das somas e compara com as metas", () => {
    const [google] = primeiro(entrada()).plataformas;
    expect(google.cpc).toEqual({ valor: 2, meta: 2.5, situacao: "bom" });
    expect(google.ctr).toEqual({ valor: 0.05, meta: 0.04, situacao: "bom" });
    expect(google.conversoes[0]).toMatchObject({ quantidade: 50, anterior: 40, cpa: 20, situacaoCpa: "bom" });
    expect(ids(entrada())).toEqual([]);
  });

  it("soma os tipos separados e usa só o investimento do tipo no CPA", () => {
    const e = entrada({
      atual: [linha({ investimento: 600, conversoes: 30 }), linha({ tipo_conversao: "compra", investimento: 400, conversoes: 4 })],
    });
    const [lead, compra] = primeiro(e).plataformas[0].conversoes;
    expect([lead.tipo, lead.cpa, compra.tipo, compra.cpa]).toEqual(["lead", 20, "compra", 100]);
    expect(montarVisaoGeral(e).carteira.conversoes.map((c) => [c.tipo, c.quantidade])).toEqual([
      ["lead", 30],
      ["compra", 4],
    ]);
  });

  it("não calcula CPA sem classificação e avisa", () => {
    const e = entrada({ atual: [linha({ tipo_conversao: "nao_classificado", campanhas: 3 })], anterior: [] });
    expect(primeiro(e).plataformas[0].conversoes[0].cpa).toBeNull();
    expect(montarVisaoGeral(e).carteira.conversoes[0].cpa).toBeNull();
    expect(primeiro(e).alertas.find((a) => a.id === "sem-classificacao")?.descricao).toContain("3 campanhas");
  });

  it("mostra traço para conversões que a plataforma não envia", () => {
    const e = entrada({
      atual: [linha({ plataforma: "meta_ads", tipo_conversao: "mensagem", contagem_disponivel: false, conversoes: 0 })],
      anterior: [],
    });
    const meta = primeiro(e).plataformas.find((p) => p.plataforma === "meta_ads")!;
    expect(meta.conversoes[0]).toMatchObject({ disponivel: false, quantidade: null, cpa: null });
    expect(montarVisaoGeral(e).carteira.conversoes).toEqual([]);
  });

  it("aponta metas não atingidas", () => {
    const e = entrada({
      metas: [{ cliente_id: "a", plataforma: "google_ads", cpc_meta: 1.5, ctr_meta: 0.06 }],
      metasConversao: [{ cliente_id: "a", plataforma: "google_ads", tipo_conversao: "lead", cpa_meta: 15 }],
    });
    expect(ids(e)).toEqual(["cpc-google_ads", "ctr-google_ads", "cpa-lead-google_ads"]);
  });
});

describe("verba", () => {
  it.each([
    [1000, "ok"], // 100%
    [953, "ok"], // 104,9%
    [950, "acima"], // 105,3%
    [1250, "ok"], // 80%
    [1260, "abaixo"], // 79,4%
  ])("com alvo de %s fica %s", (alvo, estado) => {
    expect(primeiro(comVerba(alvo)).plataformas[0].verba.estado).toBe(estado);
  });

  it("pede cadastro quando falta verba no período todo ou em parte", () => {
    for (const [dias_sem_verba, estado] of [[28, "sem"], [3, "incompleta"]] as const) {
      const e = entrada({
        verbas: [{ cliente_id: "a", plataforma: "google_ads", verba_periodo: 100, dias_sem_verba, verba_mensal_final: 100 }],
      });
      expect(primeiro(e).plataformas[0].verba.estado).toBe(estado);
      expect(primeiro(e).total.verbaAlvo).toBeNull();
      expect(ids(e)).toContain("sem-verba");
    }
  });

  it("para a conta na véspera da última carga", () => {
    const periodo = resolverPeriodo({}, HOJE);
    expect(fimDaVerba(periodo, fontes())).toBe("2026-11-27");
    expect(fimDaVerba(periodo, fontes("2026-11-20T10:00:00+00:00"))).toBe("2026-11-19");
  });

  it("projeta o mês só em Este mês", () => {
    const mes = intervaloDoPreset("este-mes", HOJE);
    const e = entrada({ periodo: resolverPeriodo({ ...mes, p: mes.preset }, HOJE) });
    // 1.000 em 27 dias → 1.111,11 no mês, 1% acima de 1.100: dentro da folga
    expect(primeiro(e).plataformas[0].projecao).toMatchObject({ acima: false, ate: "2026-11-30" });
    expect(primeiro(e).plataformas[0].projecao?.valor).toBeCloseTo(1111.11, 2);

    const apertado = entrada({
      periodo: e.periodo,
      verbas: [{ cliente_id: "a", plataforma: "google_ads", verba_periodo: 1000, dias_sem_verba: 0, verba_mensal_final: 1000 }],
    });
    expect(ids(apertado)).toContain("projecao-google_ads");
    expect(primeiro(entrada()).plataformas[0].projecao).toBeNull();
  });
});

describe("atualização dos dados", () => {
  it("não avisa quando a carga rodou hoje", () => {
    expect(ids(entrada())).toEqual([]);
  });

  it("avisa quando a carga está atrasada e o período é afetado", () => {
    const alertas = primeiro(entrada({ frescor: fontes("2026-11-26T10:00:00+00:00") })).alertas;
    expect(alertas.map((a) => a.titulo)).toContain("Google Ads até 25/11");
  });

  it("não avisa se o período termina antes do atraso", () => {
    const e = entrada({
      periodo: resolverPeriodo({ inicio: "2026-11-01", fim: "2026-11-10" }, HOJE),
      frescor: fontes("2026-11-26T10:00:00+00:00"),
    });
    expect(ids(e).filter((id) => id.startsWith("atraso"))).toEqual([]);
  });

  it("avisa quando uma fonte sumiu da carga", () => {
    const e = entrada({ frescor: fontes().filter((f) => f.fonte !== "ga4") });
    expect(ids(e)).toEqual(["atraso-ga4"]);
  });
});

describe("lista", () => {
  const e = entrada({
    clientes: [
      { id: "a", nome: "Álamo", logoUrl: null },
      { id: "b", nome: "Brisa", logoUrl: null },
    ],
    contas: [
      { cliente_id: "a", plataforma: "google_ads" },
      { cliente_id: "b", plataforma: "google_ads" },
    ],
  });
  const { clientes, carteira } = montarVisaoGeral(e);
  const nomes = (l: typeof clientes) => l.map((c) => c.nome);

  it("busca sem diferenciar acentos e filtra alertas", () => {
    expect(nomes(filtrarClientes(clientes, "alamo", false))).toEqual(["Álamo"]);
    expect(nomes(filtrarClientes(clientes, "", true))).toEqual(["Brisa"]);
    expect(carteira.clientesComAlerta).toBe(1);
  });

  it("ordena e deixa quem não tem valor no fim", () => {
    expect(nomes(ordenarClientes(clientes, "nome", false))).toEqual(["Brisa", "Álamo"]);
    expect(nomes(ordenarClientes(clientes, "investimento", false))).toEqual(["Álamo", "Brisa"]);
    expect(nomes(ordenarClientes(clientes, "cpc", true))).toEqual(["Álamo", "Brisa"]);
    expect(nomes(ordenarClientes(clientes, "cpc", false))).toEqual(["Álamo", "Brisa"]);
  });
});
