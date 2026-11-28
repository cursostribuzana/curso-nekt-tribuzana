import Link from "next/link";

import { Logo } from "@/components/marca/logo";
import { TituloPagina } from "@/components/titulo-pagina";
import { Button } from "@/components/ui/button";

export default function NaoEncontrado() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6">
      <Logo className="self-start" />
      <TituloPagina principal="Página não" complemento="encontrada" />
      <p className="text-muted-foreground">O endereço não existe ou não está disponível para você.</p>
      <Button asChild className="self-start">
        <Link href="/">Voltar ao início</Link>
      </Button>
    </main>
  );
}
