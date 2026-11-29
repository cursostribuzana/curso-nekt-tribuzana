import { describe, expect, it } from "vitest";

import {
  causaDoCpa,
  compararPeriodos,
  linkNaRede,
  metricasDoCriativo,
  montarCriativos,
  paginaDeDestino,
  planoDeAcao,
  urlSegura,
  type FichaCriativo,
  type LinhaCriativo,
} from "./analise";

const linha = (extra: Partial<LinhaCriativo> = {}): LinhaCriativo => ({
  anuncio_id: "a",
  anuncio_nome: "Anúncio A",
  campanha_id: "c",
  campanha_nome: "Campanha",
  conjunto_nome: "Conjunto",
  tipo_conversao: "lead",
  contagem_disponivel: true,
  investimento: 100,
  impressoes: 10_000,
  cliques: 200,
  conversoes: 20,
  engajamento: 300,
  video_reproducoes: 0,
  video_thruplay: 0,
  video_p25: 0,
  video_p50: 0,
  video_p75: 0,
  video_p100: 0,
  dias_com_entrega: 10,
  ranking_qualidade: null,
  ranking_engajamento: null,
  ranking_conversao: null,
  ...extra,
});

const ficha = (extra: Partial<FichaCriativo> = {}): FichaCriativo => ({
  anuncio_id: "a",
  anuncio_nome: "Anúncio A",
  anuncio_status: "ATIVA",
  campanha_id: "c",
  campanha_nome: "Campanha",
  conjunto_nome: "Conjunto",
  formato: "IMAGEM",
  titulo: null,
  texto: null,
  cta: null,
  url_destino: null,
  instagram_permalink: null,
  previa_url: null,
  miniatura_url: null,
  qtd_midias: 1,
  primeira_data: "2026-11-01T00:00:00",
  ultima_data: "2026-11-28T00:00:00",
  ...extra,
});

const m = (extra: Partial<LinhaCriativo> = {}, formato = "IMAGEM") => metricasDoCriativo(linha(extra), formato);
const idsDasAcoes = (acoes: { id: string }[]) => acoes.map((a) => a.id).sort();

/** Anúncio A ao lado de um B estável, que serve de média. */
function comparado(a: Partial<LinhaCriativo>, antes: Partial<LinhaCriativo> | null, f: Partial<FichaCriativo> = {}) {
  const outro = linha({ anuncio_id: "b" });
  const [criativo] = montarCriativos(
    [ficha(f), ficha({ anuncio_id: "b" })],
    [linha(a), outro],
    antes ? [linha(antes), outro] : [outro],
    new Map(),
  ).filter((c) => c.id === "a");
  return criativo;
}

describe("métricas do criativo", () => {
  it("calcula as taxas a partir das somas", () => {
    expect(m()).toMatchObject({ ctr: 0.02, cpc: 0.5, cpm: 10, cpa: 5, taxaConversao: 0.1, engajamento: 0.03 });
  });

  it("não calcula CPA sem classificação nem sem contagem", () => {
    expect(m({ tipo_conversao: "nao_classificado" })).toMatchObject({ cpa: null, conversoes: 20 });
    expect(m({ contagem_disponivel: false })).toMatchObject({ cpa: null, conversoes: null });
  });

  it("só mostra retenção em anúncios de vídeo", () => {
    const video = { video_reproducoes: 1000, video_p25: 400, video_p100: 50 };
    expect(m(video, "VIDEO").video).toMatchObject({ p25: 0.4, p100: 0.05 });
    expect(m(video, "IMAGEM").video).toBeNull();
  });
});

describe("comparação com o período anterior", () => {
  it("o CPA decide a situação", () => {
    expect(compararPeriodos(m({ conversoes: 40 }), m()).situacao).toBe("melhorou");
    expect(compararPeriodos(m({ conversoes: 10, cliques: 400 }), m()).situacao).toBe("piorou");
  });

  it("variação pequena é estável, mesmo com mais conversões por mais verba", () => {
    const dobro = m({ investimento: 200, impressoes: 20_000, cliques: 400, conversoes: 40 });
    const { situacao, mudancas } = compararPeriodos(dobro, m());
    expect(situacao).toBe("estavel");
    expect(mudancas.map((x) => x.metrica)).toEqual(["conversoes"]);
  });

  it("sem CPA, junta as métricas de eficiência", () => {
    const sem = { tipo_conversao: "nao_classificado" } as const;
    expect(compararPeriodos(m({ ...sem, cliques: 300 }), m(sem)).situacao).toBe("melhorou");
    // CTR melhor com CPM pior
    expect(compararPeriodos(m({ ...sem, investimento: 200, cliques: 300 }), m(sem)).situacao).toBe("misto");
  });

  it("não conclui nada com pouco volume", () => {
    const pouco = { impressoes: 100, cliques: 3, conversoes: 1 };
    expect(compararPeriodos(m(pouco), m()).situacao).toBe("poucos-dados");
  });

  it("separa quem começou, parou ou nunca veiculou", () => {
    expect(compararPeriodos(m(), null).situacao).toBe("sem-base");
    expect(compararPeriodos(null, m()).situacao).toBe("parou");
    // conversão atribuída depois não conta como veiculação
    expect(compararPeriodos(m({ impressoes: 0, investimento: 0 }), m()).situacao).toBe("parou");
    expect(compararPeriodos(null, null).situacao).toBeNull();
  });

  it("aponta a principal causa da alta do CPA", () => {
    expect(causaDoCpa(m({ investimento: 200 }), m())).toBe("cpm");
    expect(causaDoCpa(m({ cliques: 100 }), m())).toBe("ctr");
    expect(causaDoCpa(m({ conversoes: 10 }), m())).toBe("taxa");
  });
});

describe("onde e como agir", () => {
  it("manda pausar o que gasta sem converter", () => {
    const c = comparado({ conversoes: 0 }, null);
    expect(idsDasAcoes(c.acoes)).toEqual(["sem-conversao"]);
    expect(c.acoes[0].prioridade).toBe("alta");
  });

  it("leva à página de destino quando a conversão derruba o CPA", () => {
    const c = comparado({ conversoes: 8 }, {});
    expect(idsDasAcoes(c.acoes)).toEqual(["cpa-alto", "cpa-piorou"]);
    expect(c.acoes.find((a) => a.id === "cpa-piorou")?.onde).toContain("Página de destino");
  });

  it("sugere dar verba ao que converte mais barato", () => {
    const c = comparado({ conversoes: 40 }, null);
    expect(idsDasAcoes(c.acoes)).toEqual(["escalar"]);
    expect(c.acoes[0].prioridade).toBe("oportunidade");
  });

  it("não corrige anúncio desligado, só sugere reaproveitar", () => {
    expect(comparado({ conversoes: 0 }, {}, { anuncio_status: "PAUSADA" }).acoes).toEqual([]);
    const bom = comparado({ conversoes: 40 }, {}, { anuncio_status: "PAUSADA" });
    expect(bom.acoes[0].titulo).toContain("Reativar");
  });

  it("avisa sobre a abertura do vídeo e a avaliação do Meta", () => {
    const c = comparado(
      { video_reproducoes: 2000, video_p25: 200, ranking_engajamento: "BELOW_AVERAGE_10" },
      null,
      { formato: "VIDEO" },
    );
    expect(idsDasAcoes(c.acoes)).toEqual(["abertura-do-video", "avaliacao-do-meta"]);
  });

  it("não compara custo por conversão sem classificação", () => {
    const c = comparado({ tipo_conversao: "nao_classificado", conversoes: 0 }, null);
    expect(c.acoes).toEqual([]);
  });

  it("alerta anúncio ativo que parou de entregar", () => {
    const [c] = montarCriativos([ficha()], [], [linha()], new Map());
    expect(c.situacao).toBe("parou");
    expect(idsDasAcoes(c.acoes)).toEqual(["sem-entrega"]);
  });

  it("ordena o plano pela prioridade e depois pela verba", () => {
    const criativos = montarCriativos(
      [ficha(), ficha({ anuncio_id: "b" }), ficha({ anuncio_id: "c" })],
      [linha({ conversoes: 60 }), linha({ anuncio_id: "b" }), linha({ anuncio_id: "c", conversoes: 0 })],
      [],
      new Map(),
    );
    expect(planoDeAcao(criativos)[0].acao.prioridade).toBe("alta");
    expect(planoDeAcao(criativos).at(-1)?.acao.prioridade).toBe("oportunidade");
  });
});

describe("montagem e links", () => {
  it("mantém o criativo sem veiculação e prefere a cópia da miniatura", () => {
    const meta = "https://scontent.xx.fbcdn.net/a.jpg";
    const [semCopia] = montarCriativos([ficha({ miniatura_url: meta })], [], [], new Map());
    expect(semCopia).toMatchObject({ atual: null, situacao: null, imagem: meta });
    const [comCopia] = montarCriativos([ficha({ miniatura_url: meta })], [], [], new Map([["a", "https://x/copia"]]));
    expect(comCopia.imagem).toBe("https://x/copia");
  });

  it("recusa endereços inseguros ou de outro domínio", () => {
    expect(urlSegura("javascript:alert(1)")).toBeNull();
    expect(urlSegura("https://instagram.com.exemplo.com/p/1", ["instagram.com"])).toBeNull();
    expect(urlSegura("não é um endereço")).toBeNull();
  });

  it("usa o Instagram e, sem ele, a prévia do Facebook", () => {
    expect(linkNaRede({ instagram_permalink: "https://www.instagram.com/p/abc/", previa_url: null })?.rotulo).toBe(
      "Ver no Instagram",
    );
    expect(linkNaRede({ instagram_permalink: null, previa_url: "https://fb.me/abc" })?.rotulo).toBe(
      "Ver prévia no Facebook",
    );
    expect(linkNaRede({ instagram_permalink: null, previa_url: null })).toBeNull();
  });

  it("mostra a página de destino sem rastreamento", () => {
    expect(paginaDeDestino("https://exemplo.com/lp/?utm_term={{ad.name}}")).toBe("https://exemplo.com/lp/");
  });
});
