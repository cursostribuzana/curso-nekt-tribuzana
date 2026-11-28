import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/database.types";

import type { Sessao } from "./acesso";

/**
 * Descobre quem está logado e o que pode ver.
 * Falha de rede ou de banco gera erro: não pode ser confundida com "sem acesso".
 */
export async function carregarSessao(supabase: SupabaseClient<Database>): Promise<Sessao> {
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) return { estado: "anonimo" };

  const { data: perfil, error } = await supabase
    .from("perfis")
    .select("nome, papel, cliente_id, ativo")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`Não foi possível carregar o perfil: ${error.message}`);
  if (!perfil?.ativo) return { estado: "sem_acesso" };

  if (perfil.papel === "admin" || perfil.papel === "agencia") {
    return { estado: "ativo", perfil: { nome: perfil.nome, papel: perfil.papel, clienteId: null } };
  }

  if (perfil.papel !== "cliente" || !perfil.cliente_id) return { estado: "sem_acesso" };

  // A RLS só devolve a empresa se ela estiver ativa.
  const empresa = await supabase
    .from("clientes")
    .select("cliente_id")
    .eq("cliente_id", perfil.cliente_id)
    .maybeSingle();
  if (empresa.error) throw new Error(`Não foi possível carregar a empresa: ${empresa.error.message}`);
  if (!empresa.data) return { estado: "sem_acesso" };

  return {
    estado: "ativo",
    perfil: { nome: perfil.nome, papel: "cliente", clienteId: perfil.cliente_id },
  };
}
