import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import type { Database } from "@/lib/database.types";
import { env } from "@/lib/env";

/** Cliente com a sessão do usuário: toda consulta passa pela RLS. */
export async function criarClienteServidor() {
  const armazenamento = await cookies();

  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => armazenamento.getAll(),
        setAll(novos) {
          try {
            novos.forEach(({ name, value, options }) => armazenamento.set(name, value, options));
          } catch {
            // Em Server Components os cookies são somente leitura; o proxy renova a sessão.
          }
        },
      },
    },
  );
}
