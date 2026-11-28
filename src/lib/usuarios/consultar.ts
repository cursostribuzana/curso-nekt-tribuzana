import "server-only";

import { exigir } from "@/lib/supabase/paginar";
import { criarClienteDeServico } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/server";

import { convitePendente } from "./convite";

export type Usuario = {
  id: string;
  nome: string;
  email: string;
  papel: string;
  clienteId: string | null;
  ativo: boolean;
  pendente: boolean;
  ultimoAcesso: string | null;
};

/** Perfis e contas. Chame somente depois de exigir o papel admin. */
export async function consultarUsuarios() {
  const supabase = await criarClienteServidor();
  const [perfis, clientes] = await Promise.all([
    supabase.from("perfis").select("user_id, nome, email, papel, cliente_id, ativo").order("nome"),
    supabase.from("clientes").select("cliente_id, nome_exibicao, ativo").order("nome_exibicao"),
  ]);

  const servico = criarClienteDeServico();
  const contas = [];
  for (let pagina = 1; pagina <= 20; pagina++) {
    const { data, error } = await servico.auth.admin.listUsers({ page: pagina, perPage: 200 });
    if (error) throw new Error(`Não foi possível carregar as contas: ${error.message}`);
    contas.push(...data.users);
    if (data.users.length < 200) break;
  }
  const porId = new Map(contas.map((c) => [c.id, c]));
  const lista = exigir(perfis, "os usuários");
  const comPerfil = new Set(lista.map((p) => p.user_id));

  return {
    usuarios: lista.map((p): Usuario => {
      const conta = porId.get(p.user_id);
      return {
        id: p.user_id,
        nome: p.nome,
        email: conta?.email ?? p.email,
        papel: p.papel,
        clienteId: p.cliente_id,
        ativo: p.ativo,
        pendente: convitePendente(conta?.app_metadata),
        ultimoAcesso: conta?.last_sign_in_at ?? null,
      };
    }),
    semPerfil: contas.flatMap((c) => (!comPerfil.has(c.id) && c.email ? [{ id: c.id, email: c.email }] : [])),
    clientes: exigir(clientes, "os clientes").map((c) => ({
      id: c.cliente_id,
      nome: c.nome_exibicao,
      ativo: c.ativo,
    })),
  };
}
