import "server-only";

import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/database.types";
import { env } from "@/lib/env";

/**
 * Cliente com a chave de serviço: ignora a RLS. Use só no servidor, depois de
 * conferir o papel de quem pediu, e apenas para o que exige essa chave
 * (criar usuários e gerar links de convite).
 */
export function criarClienteDeServico() {
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!chave) throw new Error("Falta a variável SUPABASE_SERVICE_ROLE_KEY no servidor.");

  return createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, chave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
