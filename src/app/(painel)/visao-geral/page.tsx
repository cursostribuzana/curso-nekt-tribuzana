import type { Metadata } from "next";

import { EmConstrucao } from "@/components/em-construcao";
import { TituloPagina } from "@/components/titulo-pagina";
import { exigirPerfil } from "@/lib/auth/sessao";

export const metadata: Metadata = { title: "Visão geral" };

export default async function PaginaVisaoGeral() {
  await exigirPerfil(["admin", "agencia"]);

  return (
    <>
      <TituloPagina principal="Visão geral" complemento="dos clientes" />
      <EmConstrucao fase={4} />
    </>
  );
}
