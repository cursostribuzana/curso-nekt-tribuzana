import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { TelaSimples } from "@/components/tela-simples";
import { CriarSenha } from "@/components/usuarios/convite";
import { criarClienteServidor } from "@/lib/supabase/server";
import { convitePendente } from "@/lib/usuarios/convite";

export const metadata: Metadata = { title: "Criar senha" };

export default async function PaginaCriarSenha() {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getUser();
  if (!data.user?.email) redirect("/login");
  if (!convitePendente(data.user.app_metadata)) redirect("/");

  return (
    <TelaSimples titulo="Crie sua" complemento="senha">
      <CriarSenha email={data.user.email} />
    </TelaSimples>
  );
}
