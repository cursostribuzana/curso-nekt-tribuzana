import { redirect } from "next/navigation";

import { rotaInicial } from "@/lib/auth/acesso";
import { exigirPerfil } from "@/lib/auth/sessao";

export default async function PaginaInicial() {
  redirect(rotaInicial(await exigirPerfil()));
}
