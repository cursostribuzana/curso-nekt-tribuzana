import { describe, expect, it } from "vitest";

import { consultaDoPeriodo, intervaloDoPreset, resolverPeriodo } from "./periodo";

const SABADO = "2026-11-28";

const datas = (p: ReturnType<typeof resolverPeriodo>) => [
  p.inicio,
  p.fim,
  p.comparacaoInicio,
  p.comparacaoFim,
];

function escolher(preset: Parameters<typeof intervaloDoPreset>[0], hoje: string) {
  const i = intervaloDoPreset(preset, hoje);
  return resolverPeriodo({ inicio: i.inicio, fim: i.fim, p: i.preset }, hoje);
}

describe("período padrão", () => {
  it("usa os 28 dias até ontem, comparados aos 28 anteriores", () => {
    const p = resolverPeriodo({}, SABADO);
    expect(datas(p)).toEqual(["2026-10-31", "2026-11-27", "2026-10-03", "2026-10-30"]);
    expect(p.rotulo).toBe("Últimos 28 dias");
  });

  it.each([
    [{ inicio: "2026-11-10" }],
    [{ inicio: "2026-02-30", fim: "2026-03-05" }],
    [{ inicio: "2026-11-20", fim: "2026-11-10" }],
    [{ inicio: "2026-11-28", fim: "2026-11-30" }],
    [{ inicio: "2020-01-01", fim: "2026-11-27" }],
    [{ inicio: ["2026-11-01", "2026-11-02"], fim: "2026-11-10" }],
    [{ inicio: "abc", fim: "def" }],
  ])("ignora parâmetros inválidos %o", (parametros) => {
    expect(datas(resolverPeriodo(parametros, SABADO))).toEqual(datas(resolverPeriodo({}, SABADO)));
  });

  it("não deixa o período passar de ontem", () => {
    const p = resolverPeriodo({ inicio: "2026-11-20", fim: "2026-12-15" }, SABADO);
    expect(p.fim).toBe("2026-11-27");
  });
});

describe("atalhos", () => {
  it.each([
    ["7d", ["2026-11-21", "2026-11-27", "2026-11-14", "2026-11-20"]],
    ["14d", ["2026-11-14", "2026-11-27", "2026-10-31", "2026-11-13"]],
    ["esta-semana", ["2026-11-23", "2026-11-27", "2026-11-16", "2026-11-20"]],
    ["semana-passada", ["2026-11-16", "2026-11-22", "2026-11-09", "2026-11-15"]],
    ["este-mes", ["2026-11-01", "2026-11-27", "2026-10-01", "2026-10-27"]],
    ["mes-passado", ["2026-10-01", "2026-10-31", "2026-09-01", "2026-09-30"]],
  ] as const)("%s", (preset, esperado) => {
    const p = escolher(preset, SABADO);
    expect(datas(p)).toEqual(esperado);
    expect(p.preset).toBe(preset);
  });

  it("na segunda-feira, esta semana vira a semana passada", () => {
    const p = escolher("esta-semana", "2026-11-30");
    expect(datas(p)).toEqual(["2026-11-23", "2026-11-29", "2026-11-16", "2026-11-22"]);
    expect(p.rotulo).toBe("Semana passada");
  });

  it("no dia 1, este mês vira o mês passado completo", () => {
    const p = escolher("este-mes", "2026-12-01");
    expect(datas(p)).toEqual(["2026-11-01", "2026-11-30", "2026-10-01", "2026-10-31"]);
    expect(p.rotulo).toBe("Mês passado");
  });

  it("limita a comparação ao último dia de um mês mais curto", () => {
    const p = escolher("este-mes", "2027-03-31");
    expect(datas(p)).toEqual(["2027-03-01", "2027-03-30", "2027-02-01", "2027-02-28"]);
  });

  it("compara um mês completo com o mês completo anterior", () => {
    const p = resolverPeriodo({ inicio: "2027-02-01", fim: "2027-02-28" }, "2027-03-20");
    expect(datas(p)).toEqual(["2027-02-01", "2027-02-28", "2027-01-01", "2027-01-31"]);
  });

  it("mantém a comparação de um link antigo de Este mês", () => {
    const p = resolverPeriodo({ inicio: "2026-11-01", fim: "2026-11-27", p: "este-mes" }, "2026-12-15");
    expect(datas(p)).toEqual(["2026-11-01", "2026-11-27", "2026-10-01", "2026-10-27"]);
  });

  it("ignora p quando as datas não combinam", () => {
    const p = resolverPeriodo({ inicio: "2026-11-10", fim: "2026-11-19", p: "este-mes" }, SABADO);
    expect(datas(p)).toEqual(["2026-11-10", "2026-11-19", "2026-10-31", "2026-11-09"]);
    expect(p.preset).toBe("personalizado");
  });
});

describe("endereço", () => {
  it("inclui p só quando ele muda a comparação", () => {
    expect(consultaDoPeriodo("2026-11-01", "2026-11-27", "este-mes")).toBe(
      "?inicio=2026-11-01&fim=2026-11-27&p=este-mes",
    );
    expect(consultaDoPeriodo("2026-11-01", "2026-11-27", "28d")).toBe("?inicio=2026-11-01&fim=2026-11-27");
  });
});
