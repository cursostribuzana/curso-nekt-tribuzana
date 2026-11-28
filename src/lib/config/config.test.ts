import { describe, expect, it } from "vitest";

import { lerNumero, escreverNumero } from "@/lib/numero-br";

import {
  errosPorCampo,
  esquemaClassificacao,
  esquemaMeta,
  esquemaMetaConversao,
  esquemaModelo,
  esquemaSenha,
  esquemaUsuario,
  esquemaVerba,
} from "./esquemas";
import { conferirLogo, TAMANHO_MAXIMO } from "./logo";
import { sugerirTipo } from "./sugestao";

describe("números digitados", () => {
  it.each([
    ["1500", 1500],
    ["1.500", 1500],
    ["1.234,56", 1234.56],
    ["R$ 3.000,00", 3000],
    ["2,5%", 2.5],
    ["0,95", 0.95],
  ])("lê %s", (texto, valor) => {
    expect(lerNumero(texto)).toBe(valor);
  });

  it.each(["", "1.5", "1,234.56", "-3", "abc", "1.00.000", "1e5", "12,"])("recusa %s", (texto) => {
    expect(lerNumero(texto)).toBeNull();
  });

  it("escreve no mesmo formato que lê", () => {
    expect(escreverNumero(1234.5)).toBe("1.234,5");
    expect(lerNumero(escreverNumero(1234.5))).toBe(1234.5);
    expect(escreverNumero(null)).toBe("");
  });
});

describe("verbas e metas", () => {
  const base = { plataforma: "google_ads", mes: "2026-11" };

  it("converte mês e valor", () => {
    expect(esquemaVerba.parse({ ...base, valor: "R$ 2.000,50" })).toEqual({
      plataforma: "google_ads",
      mes: "2026-11-01",
      valor: 2000.5,
    });
    expect(esquemaVerba.parse({ ...base, valor: "0" }).valor).toBe(0);
  });

  it("aponta o campo com erro", () => {
    const r = esquemaVerba.safeParse({ plataforma: "x", mes: "2026-13", valor: "1.5" });
    expect(r.success).toBe(false);
    if (!r.success) expect(Object.keys(errosPorCampo(r.error)).sort()).toEqual(["mes", "plataforma", "valor"]);
  });

  it("guarda o CTR como fração e aceita campos em branco", () => {
    expect(esquemaMeta.parse({ ...base, cpc: "", ctr: "2,5" })).toMatchObject({ cpc: null, ctr: 0.025 });
    expect(esquemaMeta.safeParse({ ...base, cpc: "0", ctr: "" }).success).toBe(false);
    expect(esquemaMeta.safeParse({ ...base, cpc: "", ctr: "150" }).success).toBe(false);
    expect(esquemaMetaConversao.parse({ ...base, tipo: "lead", cpa: "15", conversoes: "" })).toMatchObject({
      cpa: 15,
      conversoes: null,
    });
  });

  it("explica em português o erro de um campo opcional", () => {
    const r = esquemaMeta.safeParse({ ...base, cpc: "0", ctr: "150" });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(errosPorCampo(r.error)).toEqual({
        cpc: "Informe um valor maior que zero.",
        ctr: "Valor alto demais.",
      });
    }
    const c = esquemaMetaConversao.safeParse({ ...base, tipo: "lead", cpa: "abc", conversoes: "" });
    if (!c.success) expect(errosPorCampo(c.error)).toEqual({ cpa: "Use números no formato 1.234,56." });
    expect(c.success).toBe(false);
  });

  it("não aceita 'não classificado' como tipo gravado", () => {
    expect(
      esquemaClassificacao.safeParse([{ plataforma: "meta_ads", campanhaId: "1", tipo: "nao_classificado" }]).success,
    ).toBe(false);
    expect(esquemaClassificacao.safeParse([{ plataforma: "meta_ads", campanhaId: "1", tipo: null }]).success).toBe(true);
  });
});

describe("usuários", () => {
  it("exige empresa só para o papel cliente", () => {
    expect(esquemaUsuario.safeParse({ nome: "A", papel: "cliente", clienteId: "" }).success).toBe(false);
    expect(esquemaUsuario.parse({ nome: "A", papel: "agencia", clienteId: "x" }).clienteId).toBeNull();
    expect(esquemaUsuario.parse({ nome: "A", papel: "cliente", clienteId: "x" }).clienteId).toBe("x");
  });

  it("confere a senha e o modelo", () => {
    expect(esquemaSenha.safeParse({ senha: "1234567", confirmacao: "1234567" }).success).toBe(false);
    expect(esquemaSenha.safeParse({ senha: "12345678", confirmacao: "12345679" }).success).toBe(false);
    expect(esquemaSenha.safeParse({ senha: "12345678", confirmacao: "12345678" }).success).toBe(true);
    expect(esquemaModelo.safeParse("anthropic/claude-sonnet-4.5").success).toBe(true);
    expect(esquemaModelo.safeParse("claude").success).toBe(false);
  });
});

describe("sugestão pelo nome", () => {
  it.each([
    ["[Leads] FIM — Cópia", "lead"],
    ["[TBZ] [PMAX] [CADASTRO] [CALENDÁRIO]", "cadastro"],
    ["Campanha WhatsApp", "mensagem"],
    ["Vendas de verão", "compra"],
    ["Ligações da loja", "chamada"],
    ["pmax-parceiros-laiki", null],
  ])("%s → %s", (nome, tipo) => {
    expect(sugerirTipo(nome)).toBe(tipo);
  });
});

describe("logo", () => {
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
  const svg = (miolo: string, atributos = "") =>
    new TextEncoder().encode(`<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg" ${atributos}>${miolo}</svg>`);

  it("aceita PNG e SVG simples", () => {
    expect(conferirLogo(png)).toMatchObject({ logo: { extensao: "png" } });
    expect(conferirLogo(svg('<defs><path id="a"/></defs><use href="#a" fill="url(#g)"/>'))).toMatchObject({
      logo: { extensao: "svg" },
    });
  });

  it.each([
    svg("<script>alert(1)</script>"),
    svg("", 'onload="alert(1)"'),
    svg('<a href="javascript:alert(1)">x</a>'),
    svg('<image href="https://exemplo.com/x.png"/>'),
    svg("<style>@import 'x.css';</style>"),
    svg('<rect style="fill:url(https://exemplo.com/a)"/>'),
    svg("<foreignObject></foreignObject>"),
  ])("recusa SVG com código ou links externos", (arquivo) => {
    expect(conferirLogo(arquivo)).toHaveProperty("erro");
  });

  it("recusa outros formatos, vazio e grande demais", () => {
    expect(conferirLogo(new TextEncoder().encode("<html></html>"))).toHaveProperty("erro");
    expect(conferirLogo(new Uint8Array())).toHaveProperty("erro");
    expect(conferirLogo(new Uint8Array(TAMANHO_MAXIMO + 1))).toHaveProperty("erro");
  });
});
