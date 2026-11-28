import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EmConstrucao } from "@/components/em-construcao";
import { TituloPagina } from "@/components/titulo-pagina";
import { exigirPerfil } from "@/lib/auth/sessao";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Cliente" };

export default async function PaginaCliente({ params }: { params: Promise<{ id: string }> }) {
  const perfil = await exigirPerfil();
  const id = decodeURIComponent((await params).id);
  if (perfil.papel === "cliente" && perfil.clienteId !== id) notFound();

  const supabase = await criarClienteServidor();
  const { data: cliente, error } = await supabase
    .from("clientes")
    .select("nome_exibicao")
    .eq("cliente_id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!cliente) notFound();

  return (
    <>
      <TituloPagina principal={cliente.nome_exibicao} />
      <EmConstrucao fase={5} />
    </>
  );
}
