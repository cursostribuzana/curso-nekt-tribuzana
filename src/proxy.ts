import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { decidirAcesso } from "@/lib/auth/acesso";
import { carregarSessao } from "@/lib/auth/carregar-sessao";
import type { Database } from "@/lib/database.types";
import { env } from "@/lib/env";

/** Renova a sessão (cookies) e aplica as regras de acesso antes de cada página. */
export async function proxy(request: NextRequest) {
  let resposta = NextResponse.next({ request });
  const cabecalhosDaSessao: Record<string, string> = {};

  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(novos, cabecalhos) {
          novos.forEach(({ name, value }) => request.cookies.set(name, value));
          resposta = NextResponse.next({ request });
          novos.forEach(({ name, value, options }) => resposta.cookies.set(name, value, options));
          Object.assign(cabecalhosDaSessao, cabecalhos);
        },
      },
    },
  );

  const decisao = decidirAcesso(request.nextUrl.pathname, await carregarSessao(supabase));

  let final = resposta;
  if (decisao.tipo === "redirecionar") {
    final = NextResponse.redirect(new URL(decisao.para, request.url));
  } else if (decisao.tipo === "nao_encontrado") {
    // caminho inexistente: o Next responde com a página 404 sem mudar a URL
    final = NextResponse.rewrite(new URL("/_nao-encontrado", request.url), { request });
  }

  if (final !== resposta) {
    resposta.cookies.getAll().forEach((cookie) => final.cookies.set(cookie));
  }
  Object.entries(cabecalhosDaSessao).forEach(([nome, valor]) => final.headers.set(nome, valor));

  return final;
}

export const config = {
  // tudo, menos arquivos estáticos
  matcher: ["/((?!_next/static|_next/image|brand/|fonts/|favicon.ico|icon.svg).*)"],
};
