import type { Metadata } from "next";

import { GradeDecorativa } from "@/components/marca/grade-decorativa";
import { Logo } from "@/components/marca/logo";
import { AlternarTema } from "@/components/tema/alternar-tema";
import { TituloPagina } from "@/components/titulo-pagina";

import { FormularioLogin } from "./formulario";

export const metadata: Metadata = { title: "Entrar" };

export default function PaginaLogin() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <aside className="bg-marinho relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Logo variante="negativa" className="h-10 self-start" />
        <GradeDecorativa className="absolute top-1/2 -right-24 w-[36rem] -translate-y-1/2" />
        <p className="relative max-w-sm text-2xl leading-snug font-bold text-white">
          Seus resultados de mídia paga,
          <span className="text-turquesa"> em um só lugar.</span>
        </p>
      </aside>

      <main className="flex flex-col px-6 py-6">
        <AlternarTema className="self-end" />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 py-10">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="space-y-2">
            <TituloPagina principal="Acesse o" complemento="painel" />
            <p className="text-muted-foreground text-sm">
              Use o e-mail e a senha fornecidos pela Tribuzana.
            </p>
          </div>
          <FormularioLogin />
        </div>
      </main>
    </div>
  );
}
