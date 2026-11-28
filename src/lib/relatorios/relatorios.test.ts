import { describe, expect, it, vi } from "vitest";

import { tetoDoEixo } from "@/components/relatorio/graficos";

import { caminhoDoPdf, nomeDoDownload } from "./arquivo";
import { avisosDeAtraso } from "./avisos";
import { montarDados } from "./dados";
import { EXEMPLO } from "./exemplo";
import { extrairJson, montarPrompt, pedirTextos, validarTextos } from "./ia";
import { inicialDisponivel } from "./limites";
import { periodoDoRelatorio, periodosDisponiveis, rotuloDaSemana, semanasAte } from "./periodos";
import { pendencias, problemaDoTexto, textosDoRelatorio, todosOsTextos, valorCentral } from "./textos";
import { montarVariaveis } from "./variaveis";

describe("períodos", () => {
  it("usa o mês e a semana completos anteriores como padrão", () => {
    expect(periodosDisponiveis("mensal", "2026-11-28")[0]).toMatchObject({
      inicio: "2026-10-01",
      fim: "2026-10-31",
      rotulo: "outubro de 2026",
      rotuloAnterior: "setembro de 2026",
    });
    expect(periodosDisponiveis("semanal", "2026-11-28")[0]).toMatchObject({ inicio: "2026-11-16", fim: "2026-11-22" });
    // na segunda, a semana que acabou de terminar
    expect(periodosDisponiveis("semanal", "2026-11-30")[0]).toMatchObject({ inicio: "2026-11-23", fim: "2026-11-29" });
    expect(periodosDisponiveis("mensal", "2026-12-01")[0].inicio).toBe("2026-11-01");
  });

  it("escreve o rótulo da semana como no SQL", () => {
    expect(rotuloDaSemana("2026-10-19", "2026-10-25")).toBe("19 a 25 out 2026");
    expect(rotuloDaSemana("2026-09-28", "2026-10-04")).toBe("28 set a 04 out 2026");
  });

  it("lista as 8 semanas até a do relatório", () => {
    const s = semanasAte("2026-11-16", 8);
    expect([s[0].inicio, s[7].inicio, s[7].fim]).toEqual(["2026-09-28", "2026-11-16", "2026-11-22"]);
    expect(periodoDoRelatorio("semanal", "2026-11-16").anterior).toEqual({ inicio: "2026-11-09", fim: "2026-11-15" });
  });
});

describe("foto dos dados", () => {
  const dados = montarDados(EXEMPLO.mensal);

  it("separa conversões por tipo e ordena pelo volume", () => {
    expect(dados.midia.total.conversoes.map((c) => [c.tipo, c.quantidade])).toEqual([
      ["lead", 420],
      ["cadastro", 80],
    ]);
    expect(dados.tipoPrincipal).toBe("lead");
    expect(dados.midia.google_ads.conversoes[0].cpa).toBeCloseTo(1000 / 80, 5);
  });

  it("calcula participação, verba e as 3 campanhas", () => {
    expect(dados.midia.google_ads.participacao).toBeCloseTo(0.4, 5);
    expect(dados.midia.total.verba).toBe(2600);
    expect(dados.temCadastros).toBe(true);
    expect(dados.campanhas.map((c) => c.conversoes)).toEqual([300, 120, 80]);
    expect(dados.diario.meta_ads?.pontos).toHaveLength(31);
  });

  it("sem linhas, mostra falta de dado em vez de zero", () => {
    const vazio = montarDados({ ...EXEMPLO.mensal, atual: [], anterior: [], campanhas: [], dias: [] });
    expect(vazio.midia.total.investimento).toEqual({ atual: null, anterior: null });
    expect(vazio.campanhas).toEqual([]);
    expect(textosDoRelatorio(vazio).some((t) => t.chave.startsWith("ia_campanha"))).toBe(false);
  });

  it("monta 8 semanas no semanal", () => {
    const s = montarDados(EXEMPLO.semanal);
    expect(s.semanas).toHaveLength(8);
    expect(s.semanas[7]).toMatchObject({ rotulo: "16/11–22/11" });
    expect(s.diario).toEqual({});
  });

  it("gera as variáveis com os nomes do Guia", () => {
    const v = montarVariaveis(dados);
    expect(v.cliente_nome).toBe("Cliente Exemplo");
    expect(v.gads_conversoes_cadastro).toBe("80");
    expect(v.gads_conversoes).toBe("80");
    // com dois tipos não existe total de conversões
    expect(v.total_conversoes).toBeUndefined();
    expect(v.total_cpa).toBeUndefined();
    expect(v.canal_1_nome).toBe("google / cpc");
    expect(v.periodo_inicio).toBe("01/10/2026");
    const semanal = montarVariaveis(montarDados(EXEMPLO.semanal));
    expect(Object.keys(semanal)).toEqual(expect.arrayContaining(["s0_label", "s3_investimento", "semana_label"]));
  });
});

describe("textos", () => {
  it("tem as quantidades e limites do Guia", () => {
    expect(todosOsTextos("mensal")).toHaveLength(12);
    expect(todosOsTextos("semanal")).toHaveLength(9);
  });

  const definicao = (chave: string) => [...todosOsTextos("mensal"), ...todosOsTextos("semanal")].find((t) => t.chave === chave)!;

  it("confere limite e formato", () => {
    expect(problemaDoTexto(definicao("ia_analise_midias"), "a".repeat(300))).toBeNull();
    expect(problemaDoTexto(definicao("ia_analise_midias"), "a".repeat(301))).toContain("1 caractere");
    expect(problemaDoTexto(definicao("ia_analise_midias"), "**oi**")).toContain("marcações");
    expect(problemaDoTexto(definicao("ia_problemas"), "• um\n• dois")).toBeNull();
    expect(problemaDoTexto(definicao("ia_problemas"), "um\n• dois")).not.toBeNull();
    expect(problemaDoTexto(definicao("ia_problemas"), Array(6).fill("• x").join("\n"))).toContain("no máximo 5");
    expect(problemaDoTexto(definicao("ia_proximos_passos"), "1. um\n2. dois")).toBeNull();
    expect(problemaDoTexto(definicao("ia_tendencia"), "a\n\nb")).toBeNull();
    expect(problemaDoTexto(definicao("ia_tendencia"), "a\n\nb\n\nc")).not.toBeNull();
    expect(problemaDoTexto(definicao("ia_semana_resumo"), "  ")).toBe("Texto vazio.");
  });

  it("lê o valor central da expectativa", () => {
    expect(valorCentral("↗ Leve alta · 125 a 135")).toBe(130);
    expect(valorCentral("→ Estável · 1.200 a 1.300")).toBe(1250);
    expect(valorCentral("Sem base")).toBeNull();
  });

  it("lista o que impede finalizar", () => {
    const dados = montarDados(EXEMPLO.semanal);
    expect(pendencias(dados, {})).toHaveLength(9);
  });
});

describe("IA", () => {
  const dados = montarDados(EXEMPLO.semanal);
  const pedidos = textosDoRelatorio(dados).slice(0, 2);

  it("monta o pedido com limites, regras e dados", () => {
    const prompt = montarPrompt(dados, { cliente_nome: "X" }, pedidos, { ia_comparativo: "longo" });
    expect(prompt).toContain('"ia_semana_resumo": no máximo 200 caracteres');
    expect(prompt).toContain("recusada: longo");
    expect(prompt).toContain("expectativa, não uma garantia");
    expect(prompt).toContain('DADOS: {"cliente_nome":"X"}');
  });

  it("aceita só o que cumpre os limites", () => {
    const json = extrairJson('```json\n{"ia_semana_resumo":"Boa semana, 10 leads.","ia_comparativo":""}\n```');
    const { aceitos, recusados } = validarTextos(json, pedidos);
    expect(Object.keys(aceitos)).toEqual(["ia_semana_resumo"]);
    expect(recusados.ia_comparativo).toBe("Texto vazio.");
    expect(extrairJson("nada")).toBeNull();
  });

  const resposta = (status: number, corpo: unknown) => async () => new Response(JSON.stringify(corpo), { status });

  it("devolve textos, tokens e custo", async () => {
    const r = await pedirTextos({
      chave: "k",
      modelo: "a/b",
      prompt: "p",
      pedidos,
      buscar: resposta(200, {
        model: "a/b-real",
        choices: [{ message: { content: '{"ia_semana_resumo":"10 leads.","ia_comparativo":"Subiu 2%."}' } }],
        usage: { prompt_tokens: 10, completion_tokens: 5, cost: 0.001 },
      }),
    });
    expect(r).toMatchObject({ erro: null, modelo: "a/b-real", tokensEntrada: 10, custoUsd: 0.001 });
    expect(Object.keys(r.aceitos)).toHaveLength(2);
  });

  it.each([
    [401, "chave"],
    [402, "créditos"],
    [404, "Modelo não encontrado"],
    [500, "erro 500"],
  ])("explica o erro %s", async (status, trecho) => {
    const r = await pedirTextos({ chave: "k", modelo: "a/b", prompt: "p", pedidos, buscar: resposta(status, {}) });
    expect(r.erro).toContain(trecho);
    expect(r.aceitos).toEqual({});
  });

  const pedir = (corpo: unknown) =>
    pedirTextos({ chave: "k", modelo: "a/b", prompt: "p", pedidos, buscar: resposta(200, corpo) });

  it("reserva espaço para o modelo pensar e responder", async () => {
    let enviado: Record<string, unknown> = {};
    await pedirTextos({
      chave: "k",
      modelo: "a/b",
      prompt: "p",
      pedidos,
      buscar: async (_, opcoes) => {
        enviado = JSON.parse(String(opcoes?.body));
        return new Response('{"choices":[{"message":{"content":"{}"}}]}');
      },
    });
    expect(enviado.max_tokens).toBeGreaterThanOrEqual(16_000);
    expect(enviado.reasoning).toEqual({ effort: "low" });
  });

  it("trata resposta sem texto como textos a pedir de novo, guardando o custo", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await pedir({
      choices: [{ finish_reason: "length", message: { content: null } }],
      usage: { prompt_tokens: 900, completion_tokens: 16000, cost: null },
    });
    expect(r).toMatchObject({ erro: null, cobravel: true, tokensSaida: 16000, custoUsd: null });
    expect(r.recusados.ia_comparativo).toBe("a resposta veio vazia");
  });

  it("aceita campos nulos na resposta", async () => {
    const r = await pedir({
      model: null,
      error: null,
      choices: [{ finish_reason: null, message: { content: '{"ia_semana_resumo":"10 leads."}' } }],
      usage: null,
    });
    expect(r.erro).toBeNull();
    expect(Object.keys(r.aceitos)).toEqual(["ia_semana_resumo"]);
  });

  it("explica a falha do provedor dentro de uma resposta 200", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await pedir({ error: { message: "overloaded", code: 529 } });
    expect(r).toMatchObject({ cobravel: false, aceitos: {} });
    expect(r.erro).toContain("provedor");
  });

  it("não quebra quando a rede falha", async () => {
    const r = await pedirTextos({
      chave: "k",
      modelo: "a/b",
      prompt: "p",
      pedidos,
      buscar: async () => {
        throw new Error("rede");
      },
    });
    expect(r.erro).toContain("falar com a OpenRouter");
  });
});

describe("limite do cliente", () => {
  const linha = (tentativa: number, sucesso: boolean) => ({ tentativa, sucesso });

  it("libera o conjunto de textos até um pedido entregar algo, com teto para falhas", () => {
    expect(inicialDisponivel([])).toBe(true);
    expect(inicialDisponivel([linha(1, false), linha(2, false)])).toBe(true);
    expect(inicialDisponivel([linha(1, false), linha(2, true)])).toBe(false);
    expect(inicialDisponivel([linha(1, false), linha(1, false), linha(1, false)])).toBe(false);
  });
});

describe("avisos de atraso", () => {
  const carga = (fonte: string, quando: string) => ({ fonte, ultima_carga: quando });

  it("considera que a carga traz dados até o dia anterior, no horário de São Paulo", () => {
    const frescor = [
      carga("google_ads", "2026-11-28T16:00:00Z"),
      carga("ga4", "2026-11-28T16:00:00Z"),
      // 02:00 UTC ainda é dia 22 em São Paulo
      carga("search_console", "2026-11-23T02:00:00Z"),
    ];
    expect(avisosDeAtraso(frescor, ["google_ads"], "2026-11-22")).toEqual([
      "Busca orgânica (Search Console): dados só até 21/11/2026.",
    ]);
  });

  it("avisa fonte sem dados e ignora plataforma que o cliente não tem", () => {
    const avisos = avisosDeAtraso([carga("ga4", "2026-11-28T16:00:00Z")], ["meta_ads"], "2026-10-31");
    expect(avisos).toHaveLength(2);
    expect(avisos[0]).toBe("Meta Ads: sem dados na carga mais recente.");
  });
});

describe("arquivo e gráficos", () => {
  it("guarda o PDF na pasta do cliente com um nome legível", () => {
    const caminho = caminhoDoPdf("abc", {
      tipo: "mensal",
      cliente: { id: "conexorama", nome: "Conexorama Ação & Cia.", logoPath: null },
      periodo: periodoDoRelatorio("mensal", "2026-10-01"),
    });
    expect(caminho).toBe("conexorama/abc/relatorio-mensal-conexorama-acao-cia-2026-10-01.pdf");
    expect(nomeDoDownload(caminho)).toBe("relatorio-mensal-conexorama-acao-cia-2026-10-01.pdf");
  });

  it("arredonda o teto do eixo", () => {
    expect([0, 7, 92, 144, 1500].map(tetoDoEixo)).toEqual([1, 10, 100, 200, 2000]);
  });
});
