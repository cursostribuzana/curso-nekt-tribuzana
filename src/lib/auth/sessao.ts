import "server-only";

import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { criarClienteServidor } from "@/lib/supabase/server";

import type { Papel, Perfil } from "./acesso";
import { carregarSessao } from "./carregar-sessao";

/** Uma única consulta por requisição, mesmo que layout e página peçam. */
export const obterSessao = cache(async () => carregarSessao(await criarClienteServidor()));

/**
 * Segunda barreira além do proxy: toda página protegida confere o acesso.
 * Papel não permitido vê "não encontrado".
 */
export async function exigirPerfil(papeis?: Papel[]): Promise<Perfil> {
  const sessao = await obterSessao();
  if (sessao.estado === "anonimo") redirect("/login");
  if (sessao.estado === "sem_acesso") redirect("/sem-acesso");
  if (papeis && !papeis.includes(sessao.perfil.papel)) notFound();
  return sessao.perfil;
}
