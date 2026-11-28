import "server-only";

import { existsSync } from "node:fs";

import { chromium } from "playwright-core";

/** No computador usa o Chrome (ou Edge) instalado; na Vercel, o Chromium enxuto. */
const LOCAIS = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];

async function abrirNavegador() {
  if (process.env.VERCEL) {
    const servidor = (await import("@sparticuz/chromium")).default;
    return chromium.launch({ executablePath: await servidor.executablePath(), args: servidor.args, headless: true });
  }
  const executablePath = process.env.CHROME_PATH || LOCAIS.find((c) => existsSync(c));
  if (!executablePath) throw new Error("Chrome não encontrado. Instale-o ou defina CHROME_PATH.");
  return chromium.launch({ executablePath, headless: true });
}

export class ErroDoPdf extends Error {}

/**
 * Abre a página de impressão com a sessão de quem pediu (a RLS continua valendo)
 * e converte em PDF 16:9. Falha se algum texto não couber na caixa.
 */
export async function gerarPdf(endereco: string, cookies: { name: string; value: string }[]) {
  const navegador = await abrirNavegador();
  try {
    const contexto = await navegador.newContext({ viewport: { width: 960, height: 540 }, locale: "pt-BR" });
    const origem = new URL(endereco).origin;
    await contexto.addCookies(cookies.map(({ name, value }) => ({ name, value, url: origem })));

    const pagina = await contexto.newPage();
    const resposta = await pagina.goto(endereco, { waitUntil: "load", timeout: 30_000 });
    if (!resposta?.ok() || new URL(pagina.url()).pathname !== new URL(endereco).pathname) {
      throw new ErroDoPdf("Não foi possível abrir as páginas do relatório.");
    }
    await pagina.waitForFunction(() => document.documentElement.dataset.relatorioPronto === "1", null, {
      timeout: 20_000,
    });

    const problemas = await pagina.evaluate(() => ({ ...document.documentElement.dataset }));
    if (problemas.semCaber) {
      throw new ErroDoPdf(`Há texto que não cabe na página ${problemas.semCaber}. Encurte e tente de novo.`);
    }
    if (problemas.imagemFalhou) throw new ErroDoPdf("Uma das logos não carregou. Tente de novo.");

    return await pagina.pdf({ width: "960px", height: "540px", printBackground: true });
  } finally {
    await navegador.close();
  }
}
