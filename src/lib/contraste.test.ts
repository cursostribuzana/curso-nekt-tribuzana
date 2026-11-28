import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

/** Lê as variáveis de cor de um bloco (":root" ou ".dark") do globals.css. */
function tema(seletor: string): Record<string, string> {
  const inicio = css.indexOf(`\n${seletor} {`);
  const bloco = css.slice(inicio, css.indexOf("\n}", inicio));
  return Object.fromEntries(
    [...bloco.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]),
  );
}

function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: string, b: string): number {
  const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (escuro + 0.05);
}

// texto normal: 4,5:1 (WCAG AA)
const textos: [string, string][] = [
  ["foreground", "background"],
  ["foreground", "card"],
  ["foreground", "muted"],
  ["muted-foreground", "background"],
  ["muted-foreground", "card"],
  ["muted-foreground", "muted"],
  ["primary-foreground", "primary"],
  ["accent-foreground", "accent"],
  ["destructive", "background"],
  ["destructive", "card"],
  ["success", "background"],
  ["success", "card"],
  ["warning", "card"],
  ["warning", "background"],
  ["destructive", "destructive-soft"],
  ["success", "success-soft"],
  ["warning", "warning-soft"],
  ["success", "muted"],
  ["destructive", "muted"],
  ["ring", "card"],
  ["ring", "muted"],
];

// bordas de campos e indicador de foco: 3:1
const elementos: [string, string][] = [
  ["input", "card"],
  ["ring", "background"],
  ["ring", "card"],
];

describe.each([":root", ".dark"])("contraste do tema %s", (seletor) => {
  const cores = tema(seletor);

  it.each(textos)("texto %s sobre %s", (frente, fundo) => {
    expect(contraste(cores[frente], cores[fundo])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(elementos)("elemento %s sobre %s", (frente, fundo) => {
    expect(contraste(cores[frente], cores[fundo])).toBeGreaterThanOrEqual(3);
  });
});
