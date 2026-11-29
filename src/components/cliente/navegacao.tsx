"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

import { ABAS, comParametros, type AbaId } from "@/lib/cliente/parametros";
import { PLATAFORMAS, type Plataforma } from "@/lib/midia";
import { cn } from "@/lib/utils";

function useEndereco() {
  const caminho = usePathname();
  const consulta = useSearchParams().toString();
  return (mudancas: Record<string, string | null>) => `${caminho}${comParametros(consulta, mudancas)}`;
}

export function Abas({ ativa }: { ativa: AbaId }) {
  const endereco = useEndereco();
  const barra = useRef<HTMLElement>(null);

  // no celular as abas rolam: deixa a atual visível
  useEffect(() => {
    const atual = barra.current?.querySelector<HTMLElement>("[aria-current=page]");
    if (barra.current && atual) barra.current.scrollLeft = atual.offsetLeft - 48;
  }, [ativa]);

  return (
    <nav ref={barra} aria-label="Seções do cliente" className="relative overflow-x-auto border-b">
      <ul className="flex min-w-max gap-1">
        {ABAS.map((aba) => (
          <li key={aba.id}>
            <Link
              href={endereco({ aba: aba.id === "resumo" ? null : aba.id, dia: null })}
              scroll={false}
              aria-current={aba.id === ativa ? "page" : undefined}
              className={cn(
                "text-muted-foreground hover:text-foreground block border-b-3 border-transparent px-3 py-2.5 text-sm font-medium whitespace-nowrap",
                aba.id === ativa && "border-turquesa text-foreground font-semibold",
              )}
            >
              {aba.rotulo}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function FiltroPlataforma({ ativa }: { ativa: Plataforma | null }) {
  const endereco = useEndereco();
  const opcoes = [
    { valor: null, rotulo: "Todas" },
    ...Object.entries(PLATAFORMAS).map(([valor, p]) => ({ valor: valor as Plataforma, rotulo: p.nome })),
  ];
  return (
    <div role="group" aria-label="Plataforma" className="bg-muted inline-flex rounded-lg p-1">
      {opcoes.map((o) => (
        <Link
          key={o.rotulo}
          href={endereco({ plataforma: o.valor })}
          scroll={false}
          aria-current={o.valor === ativa ? "true" : undefined}
          className={cn(
            "text-muted-foreground rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap",
            o.valor === ativa && "bg-card text-foreground shadow-sm",
          )}
        >
          {o.rotulo}
        </Link>
      ))}
    </div>
  );
}

/** Galeria ou Desempenho, dentro da aba Criativos. */
export function VisaoDosCriativos({ ativa }: { ativa: "galeria" | "desempenho" }) {
  const endereco = useEndereco();
  const opcoes = [
    { valor: "galeria", rotulo: "Galeria" },
    { valor: "desempenho", rotulo: "Desempenho" },
  ] as const;
  return (
    <div role="group" aria-label="Seção dos criativos" className="bg-muted inline-flex rounded-lg p-1">
      {opcoes.map((o) => (
        <Link
          key={o.valor}
          href={endereco({ visao: o.valor === "galeria" ? null : o.valor })}
          scroll={false}
          aria-current={o.valor === ativa ? "true" : undefined}
          className={cn(
            "text-muted-foreground rounded-md px-4 py-1.5 text-sm font-medium whitespace-nowrap",
            o.valor === ativa && "bg-card text-foreground shadow-sm",
          )}
        >
          {o.rotulo}
        </Link>
      ))}
    </div>
  );
}

/** Aviso de que as tabelas mostram um único dia, com o botão de voltar. */
export function DiaEscolhido({ rotulo }: { rotulo: string }) {
  const endereco = useEndereco();
  return (
    <p role="status" className="bg-muted flex flex-wrap items-center gap-3 rounded-lg px-4 py-2.5 text-sm">
      As tabelas abaixo mostram só o dia <strong>{rotulo}</strong>.
      <Link href={endereco({ dia: null })} scroll={false} className="text-ring inline-flex items-center gap-1 underline underline-offset-2">
        <X className="size-3.5" aria-hidden="true" />
        Ver o período todo
      </Link>
    </p>
  );
}
