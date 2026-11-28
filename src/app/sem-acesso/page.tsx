import type { Metadata } from "next";

import { Logo } from "@/components/marca/logo";
import { TituloPagina } from "@/components/titulo-pagina";
import { Button } from "@/components/ui/button";
import { sair } from "@/lib/auth/acoes";

export const metadata: Metadata = { title: "Acesso indisponível" };

export default function PaginaSemAcesso() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6">
      <Logo className="self-start" />
      <TituloPagina principal="Acesso" complemento="indisponível" />
      <p className="text-muted-foreground">
        Seu usuário ainda não foi liberado ou está desativado. Fale com o time Tribuzana.
      </p>
      <form action={sair}>
        <Button type="submit">Sair</Button>
      </form>
    </main>
  );
}
