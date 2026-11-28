"use client";

import { Button } from "@/components/ui/button";

export default function Erro({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6">
      <h1 className="text-2xl font-bold">Algo deu errado</h1>
      <p className="text-muted-foreground">
        Não foi possível carregar a página. Tente de novo em instantes.
      </p>
      <Button onClick={reset} className="self-start">
        Tentar de novo
      </Button>
    </main>
  );
}
