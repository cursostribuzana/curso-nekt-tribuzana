import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

import type { DefinicaoDeTexto } from "../src/lib/relatorios/textos";

export type Usuario = "TESTE_ADMIN" | "TESTE_CLIENTE";

export const temUsuario = (u: Usuario) => Boolean(process.env[`${u}_EMAIL`] && process.env[`${u}_SENHA`]);

export const faltaUsuario = (u: Usuario) => `Preencha ${u}_EMAIL e ${u}_SENHA no .env.local.`;

export async function entrar(page: Page, u: Usuario) {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(process.env[`${u}_EMAIL`]!);
  await page.getByLabel("Senha").fill(process.env[`${u}_SENHA`]!);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

export async function esperarNaoEncontrado(page: Page, caminho: string) {
  await page.goto(caminho);
  await expect(page.getByRole("heading", { name: /Página não\s*encontrada/ })).toBeVisible();
}

/** Um texto curto que cumpre o formato de cada caixa, sem usar a IA. */
export function textoValido(definicao: DefinicaoDeTexto) {
  switch (definicao.formato) {
    case "marcadores":
      return "• Item do teste automático.";
    case "numerados":
      return "1. Ação do teste automático.";
    case "expectativa":
      return "→ Estável · 10 a 12";
    default:
      return "Texto do teste automático.";
  }
}

/** Apaga somente o relatório criado pelo teste (e o PDF dele), com a chave de serviço. */
export async function apagarRelatorioDeTeste(id: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) throw new Error(`Sem a chave de serviço: apague à mão o relatório ${id}.`);
  const servico = createClient(url, chave, { auth: { persistSession: false } });

  const { data, error } = await servico.from("relatorios").select("pdf_path").eq("id", id).maybeSingle();
  if (error) throw new Error(`Não foi possível limpar o relatório ${id}: ${error.message}`);
  if (data?.pdf_path) await servico.storage.from("relatorios").remove([data.pdf_path]);
  const apagado = await servico.from("relatorios").delete().eq("id", id);
  if (apagado.error) throw new Error(`Não foi possível apagar o relatório ${id}: ${apagado.error.message}`);
}
