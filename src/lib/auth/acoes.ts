"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { criarClienteServidor } from "@/lib/supabase/server";

import { rotaInicial } from "./acesso";
import { carregarSessao } from "./carregar-sessao";
import { mensagemDeLogin } from "./mensagens";

const credenciais = z.object({
  email: z.string().trim().pipe(z.email("Informe um e-mail válido.")),
  senha: z.string().min(1, "Informe sua senha."),
});

export type EstadoLogin = {
  email?: string;
  erro?: string;
  campos?: { email?: string; senha?: string };
};

export async function entrar(_anterior: EstadoLogin, formulario: FormData): Promise<EstadoLogin> {
  const email = String(formulario.get("email") ?? "");
  const dados = credenciais.safeParse({ email, senha: formulario.get("senha") });

  if (!dados.success) {
    const { fieldErrors } = z.flattenError(dados.error);
    return { email, campos: { email: fieldErrors.email?.[0], senha: fieldErrors.senha?.[0] } };
  }

  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.signInWithPassword({
    email: dados.data.email,
    password: dados.data.senha,
  });
  if (error) return { email, erro: mensagemDeLogin(error) };

  const sessao = await carregarSessao(supabase);
  redirect(sessao.estado === "ativo" ? rotaInicial(sessao.perfil) : "/sem-acesso");
}

export async function sair() {
  const supabase = await criarClienteServidor();
  // encerra só este navegador
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
