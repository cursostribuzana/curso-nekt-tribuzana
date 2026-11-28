import type { Metadata } from "next";

import { TituloPagina } from "@/components/titulo-pagina";
import { ContasSemPerfil, Convidar, ListaDeUsuarios } from "@/components/usuarios/usuarios";
import { exigirPerfil } from "@/lib/auth/sessao";
import { dataEmSaoPaulo, formatarData, horaEmSaoPaulo } from "@/lib/datas";
import { criarClienteServidor } from "@/lib/supabase/server";
import { consultarUsuarios } from "@/lib/usuarios/consultar";

export const metadata: Metadata = { title: "Usuários" };

export default async function PaginaUsuarios() {
  await exigirPerfil(["admin"]);
  const supabase = await criarClienteServidor();
  const [{ usuarios, semPerfil, clientes }, claims] = await Promise.all([
    consultarUsuarios(),
    supabase.auth.getClaims(),
  ]);

  return (
    <div className="space-y-5">
      <TituloPagina principal="Usuários" complemento="do painel" />
      <Convidar empresas={clientes} />
      <ListaDeUsuarios
        euId={claims.data?.claims.sub ?? ""}
        empresas={clientes}
        usuarios={usuarios.map((u) => ({
          ...u,
          acesso: u.ultimoAcesso
            ? `Último acesso em ${formatarData(dataEmSaoPaulo(u.ultimoAcesso))} às ${horaEmSaoPaulo(u.ultimoAcesso)}`
            : "Nunca entrou",
        }))}
      />
      <ContasSemPerfil contas={semPerfil} empresas={clientes} />
    </div>
  );
}
