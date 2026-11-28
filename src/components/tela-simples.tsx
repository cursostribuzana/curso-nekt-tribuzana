import { Logo } from "@/components/marca/logo";
import { TituloPagina } from "@/components/titulo-pagina";

/** Página centralizada, fora do painel. */
export function TelaSimples({
  titulo,
  complemento,
  children,
}: {
  titulo: string;
  complemento?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-6 px-6 py-10">
      <Logo className="self-start" />
      <TituloPagina principal={titulo} complemento={complemento} />
      {children}
    </main>
  );
}
