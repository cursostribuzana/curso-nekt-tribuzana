import { describe, expect, it } from "vitest";

import {
  dinheiro,
  dividir,
  duracao,
  inteiro,
  numeroExato,
  percentual,
  posicao,
  variacao,
  variacaoDePosicao,
} from "./formato";

// o Intl usa espaço não separável depois de "R$"
const comEspaco = (texto: string) => texto.replace(/ /g, " ");

describe("formatos", () => {
  it("segue o padrão brasileiro", () => {
    expect(comEspaco(dinheiro(2938.66))).toBe("R$ 2.938,66");
    expect(inteiro(124700)).toBe("124.700");
    expect(inteiro(44.5)).toBe("45");
    expect(numeroExato(103.234698)).toBe("103,23");
    expect(percentual(0.433)).toBe("43,3%");
  });

  it.each([null, undefined, Number.NaN, Number.POSITIVE_INFINITY])("mostra traço para %s", (valor) => {
    expect([dinheiro(valor), inteiro(valor), percentual(valor)]).toEqual(["—", "—", "—"]);
  });

  it("formata posição e duração", () => {
    expect(posicao(12.66)).toBe("12,7");
    expect(duracao(224)).toBe("03:44");
    expect(duracao(59.6)).toBe("01:00");
    expect(duracao(3725)).toBe("62:05");
    expect(duracao(null)).toBe("—");
  });

  it("trata a posição pela diferença, em que descer é bom", () => {
    expect(variacaoDePosicao(12.5, 12.7)).toEqual({ texto: "▼ 0,2", julgamento: "bom" });
    expect(variacaoDePosicao(14, 12)).toEqual({ texto: "▲ 2,0", julgamento: "ruim" });
    expect(variacaoDePosicao(12.02, 12)).toEqual({ texto: "= 0,0", julgamento: "neutro" });
    expect(variacaoDePosicao(null, 12).texto).toBe("—");
  });

  it("não divide por zero", () => {
    expect(dividir(10, 0)).toBeNull();
    expect(dividir(null, 2)).toBeNull();
    expect(dividir(10, 4)).toBe(2.5);
  });
});

describe("variação", () => {
  it("mostra seta e percentual relativo", () => {
    expect(variacao(140.1, 100)).toEqual({ texto: "▲ 40,1%", julgamento: "bom" });
    expect(variacao(95.8, 100)).toEqual({ texto: "▼ 4,2%", julgamento: "ruim" });
    expect(variacao(100.04, 100)).toEqual({ texto: "= 0,0%", julgamento: "neutro" });
  });

  it("inverte o julgamento quando subir é ruim", () => {
    expect(variacao(120, 100, "menor").julgamento).toBe("ruim");
    expect(variacao(80, 100, "menor").julgamento).toBe("bom");
    expect(variacao(120, 100, "neutro").julgamento).toBe("neutro");
  });

  it.each([
    [10, 0],
    [null, 10],
    [10, null],
  ])("não compara %s com %s", (atual, anterior) => {
    expect(variacao(atual, anterior).texto).toBe("—");
  });
});
