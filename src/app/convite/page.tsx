import type { Metadata } from "next";

import { TelaSimples } from "@/components/tela-simples";
import { AceitarConvite } from "@/components/usuarios/convite";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Convite", referrer: "no-referrer" };

export default async function PaginaConvite() {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getClaims();

  return (
    <TelaSimples titulo="Seu" complemento="convite">
      <AceitarConvite contaAtual={data?.claims.email ?? null} />
    </TelaSimples>
  );
}
