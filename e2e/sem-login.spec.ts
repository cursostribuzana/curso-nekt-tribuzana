/** Sem entrar: nada do painel pode abrir. Não usa senha e não grava nada. */
import { expect, test } from "@playwright/test";

const ID = "00000000-0000-0000-0000-000000000000";

for (const caminho of [
  "/",
  "/visao-geral",
  "/clientes/conexorama",
  "/configuracoes",
  "/admin/usuarios",
  "/relatorios/novo?cliente=conexorama",
  `/relatorios/${ID}`,
  `/relatorios/${ID}/imprimir`,
]) {
  test(`sem login, ${caminho} leva à tela de entrada`, async ({ page }) => {
    await page.goto(caminho);
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
  });
}

test("sem login, ninguém gera PDF", async ({ request, baseURL }) => {
  const resposta = await request.post(`/api/relatorios/${ID}/pdf`, {
    headers: { origin: new URL(baseURL!).origin },
    maxRedirects: 0,
  });
  expect([307, 401, 403]).toContain(resposta.status());
});

test("a entrada avisa quando os campos estão vazios", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.locator("#erro-email")).toBeVisible();
});

test("as páginas enviam os cabeçalhos de segurança", async ({ request }) => {
  const resposta = await request.get("/login");
  expect(resposta.headers()["x-frame-options"]).toBe("DENY");
  expect(resposta.headers()["x-content-type-options"]).toBe("nosniff");
});
