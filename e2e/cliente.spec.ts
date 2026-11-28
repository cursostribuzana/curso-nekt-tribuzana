/** O usuário cliente vê só a própria empresa. Apenas leitura. */
import { expect, test } from "@playwright/test";

import { entrar, esperarNaoEncontrado, faltaUsuario, temUsuario } from "./apoio";

test.describe("usuário cliente", () => {
  test.skip(!temUsuario("TESTE_CLIENTE"), faltaUsuario("TESTE_CLIENTE"));

  test("entra na própria empresa e não abre o que é de outra", async ({ page }) => {
    await entrar(page, "TESTE_CLIENTE");
    await expect(page).toHaveURL(/\/clientes\/[^/?]+/);
    const propria = new URL(page.url()).pathname.split("/")[2];
    const outra = propria === "conexorama" ? "tribuzana" : "conexorama";

    await expect(page.getByRole("link", { name: "Gerar relatório" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Configurações" })).toHaveCount(0);

    await esperarNaoEncontrado(page, `/clientes/${outra}`);
    await esperarNaoEncontrado(page, `/relatorios/novo?cliente=${outra}`);
    await esperarNaoEncontrado(page, "/configuracoes");
    await esperarNaoEncontrado(page, "/admin/usuarios");

    await page.goto("/visao-geral");
    await expect(page).toHaveURL(new RegExp(`/clientes/${propria}`));
  });
});
