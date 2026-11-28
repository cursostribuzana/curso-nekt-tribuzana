/**
 * Testes de ponta a ponta no navegador. Usa o Chrome instalado no computador.
 * Por padrão testa o painel local; com E2E_URL, um painel já publicado.
 */
import { existsSync } from "node:fs";

import { defineConfig } from "@playwright/test";

// usuários de teste e chaves ficam no .env.local (fora do git)
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const endereco = process.env.E2E_URL || "http://localhost:3000";

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  timeout: 150_000,
  expect: { timeout: 20_000 },
  reporter: "list",
  use: {
    baseURL: endereco,
    channel: process.env.E2E_CANAL || "chrome",
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    viewport: { width: 1366, height: 900 },
    screenshot: "only-on-failure",
    // o registro detalhado guardaria a senha digitada
    trace: "off",
  },
  webServer: process.env.E2E_URL
    ? undefined
    : { command: "pnpm dev", url: `${endereco}/login`, reuseExistingServer: true, timeout: 120_000 },
});
