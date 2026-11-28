import { describe, expect, it } from "vitest";

import { montarCsv } from "./csv";

describe("CSV", () => {
  it("usa ponto e vírgula, vírgula decimal e marca de acentos", () => {
    expect(montarCsv(["Campanha", "Valor"], [["Ação", 1234.5]])).toBe("﻿Campanha;Valor\r\nAção;1234,5");
  });

  it("protege separadores, aspas e valores vazios", () => {
    expect(montarCsv(["a", "b", "c"], [['x;y "z"', null, Number.NaN]])).toBe(
      '﻿a;b;c\r\n"x;y ""z""";;',
    );
  });

  it.each(["=1+1", "+55", "-2", "@soma"])("não deixa %s virar fórmula", (texto) => {
    expect(montarCsv(["a"], [[texto]])).toBe(`﻿a\r\n'${texto}`);
  });

  it("mantém números negativos como número", () => {
    expect(montarCsv(["a"], [[-2.5]])).toBe("﻿a\r\n-2,5");
  });
});
