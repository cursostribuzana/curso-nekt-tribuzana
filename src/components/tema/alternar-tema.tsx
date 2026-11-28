"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

const OPCOES = [
  { valor: "light", rotulo: "Tema claro", Icone: Sun },
  { valor: "dark", rotulo: "Tema escuro", Icone: Moon },
  { valor: "system", rotulo: "Tema do sistema", Icone: Monitor },
] as const;

const semInscricao = () => () => {};

export function AlternarTema({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  // No servidor o tema é desconhecido; só marca a opção depois de montar.
  const montado = useSyncExternalStore(semInscricao, () => true, () => false);

  return (
    <div role="group" aria-label="Tema" className={cn("bg-muted inline-flex rounded-md p-0.5", className)}>
      {OPCOES.map(({ valor, rotulo, Icone }) => {
        const ativo = montado && theme === valor;
        return (
          <button
            key={valor}
            type="button"
            aria-label={rotulo}
            aria-pressed={ativo}
            title={rotulo}
            onClick={() => setTheme(valor)}
            className={cn(
              "text-muted-foreground inline-flex size-8 cursor-pointer items-center justify-center rounded",
              ativo && "bg-card text-foreground shadow-sm",
            )}
          >
            <Icone className="size-4" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
