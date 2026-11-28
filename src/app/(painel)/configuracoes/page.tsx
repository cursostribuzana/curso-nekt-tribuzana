import type { Metadata } from "next";

import { EmConstrucao } from "@/components/em-construcao";
import { TituloPagina } from "@/components/titulo-pagina";
import { exigirPerfil } from "@/lib/auth/sessao";

export const metadata: Metadata = { title: "Configurações" };

export default async function PaginaConfiguracoes() {
  await exigirPerfil(["admin", "agencia"]);

  return (
    <>
      <TituloPagina principal="Configurações" complemento="dos clientes" />
      <EmConstrucao fase={6} />
    </>
  );
}
