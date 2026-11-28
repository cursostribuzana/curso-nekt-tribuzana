/**
 * Entrada → Visão geral → cliente → gerar relatório → revisar → PDF → download.
 * Não usa a IA. Cria um relatório no banco e o apaga no final.
 */
import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { todosOsTextos } from "../src/lib/relatorios/textos";
import { apagarRelatorioDeTeste, entrar, faltaUsuario, temUsuario, textoValido } from "./apoio";

test.describe("relatório semanal de ponta a ponta", () => {
  test.skip(!temUsuario("TESTE_ADMIN"), faltaUsuario("TESTE_ADMIN"));
  test.skip(process.env.E2E_GRAVAR !== "sim", "Grava no banco: rode com E2E_GRAVAR=sim.");

  let criado: string | null = null;

  test.afterAll(async () => {
    if (criado) await apagarRelatorioDeTeste(criado);
  });

  test("cria, preenche, finaliza e baixa", async ({ page }) => {
    await entrar(page, "TESTE_ADMIN");
    await expect(page.getByRole("heading", { name: /Visão geral/ })).toBeVisible();

    await page.locator('a[href^="/clientes/conexorama"]').first().click();
    await page.getByRole("link", { name: "Gerar relatório" }).click();
    await page.getByText("Semanal", { exact: true }).click();
    const ciente = page.getByRole("checkbox", { name: /Gerar mesmo assim/ });
    if (await ciente.isVisible()) await ciente.check();
    await page.getByRole("button", { name: "Criar rascunho" }).click();

    await page.waitForURL(/\/relatorios\/[0-9a-f-]{36}$/);
    criado = page.url().split("/").at(-1)!;
    await expect(page.getByRole("button", { name: "Finalizar" })).toBeDisabled();

    const textos = todosOsTextos("semanal");
    for (const definicao of textos) {
      await page.getByRole("button", { name: new RegExp(`^Página ${definicao.pagina}:`) }).click();
      const campo = page.locator(`#texto-${definicao.chave}`);
      await campo.fill(textoValido(definicao));
      await campo.blur();
      await expect(page.getByText("✓ Rascunho salvo")).toBeVisible();
    }

    // o que foi digitado continua depois de recarregar
    await page.reload();
    await page.getByRole("button", { name: /^Página 2:/ }).click();
    await expect(page.locator("#texto-ia_semana_resumo")).toHaveValue(textoValido(textos[0]));

    await page.getByRole("button", { name: "Finalizar" }).click();
    await page.getByRole("button", { name: "Confirmar e gerar PDF" }).click();
    const baixar = page.getByRole("link", { name: "Baixar PDF" });
    await expect(baixar).toBeVisible({ timeout: 90_000 });
    await expect(page.getByText(/^Finalizado ·/)).toBeVisible();

    const [download] = await Promise.all([page.waitForEvent("download"), baixar.click()]);
    expect(download.suggestedFilename()).toMatch(/^relatorio-semanal-.*\.pdf$/);
    const pdf = readFileSync(await download.path()).toString("latin1");
    expect(pdf.startsWith("%PDF")).toBe(true);
    expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(6);
  });
});
