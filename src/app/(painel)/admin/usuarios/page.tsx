import type { Metadata } from "next";

import { EmConstrucao } from "@/components/em-construcao";
import { TituloPagina } from "@/components/titulo-pagina";
import { exigirPerfil } from "@/lib/auth/sessao";

export const metadata: Metadata = { title: "Usuários" };

export default async function PaginaUsuarios() {
  await exigirPerfil(["admin"]);

  return (
    <>
      <TituloPagina principal="Usuários" />
      <EmConstrucao fase={6} />
    </>
  );
}
