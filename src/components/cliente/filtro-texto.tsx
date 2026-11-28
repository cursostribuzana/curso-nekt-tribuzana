"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Input } from "@/components/ui/input";
import { comParametros } from "@/lib/cliente/parametros";

/** Filtro de texto que pesquisa no banco (em todas as linhas, não só nas exibidas). */
export function FiltroDeTexto({ parametro, valor, rotulo }: { parametro: string; valor: string; rotulo: string }) {
  const router = useRouter();
  const caminho = usePathname();
  const consulta = useSearchParams().toString();
  const [texto, setTexto] = useState(valor);
  const [buscando, iniciar] = useTransition();
  const consultaAtual = useRef(consulta);

  useEffect(() => {
    consultaAtual.current = consulta;
  }, [consulta]);

  useEffect(() => {
    if (texto.trim() === valor) return;
    // espera a pessoa parar de digitar
    const espera = setTimeout(() => {
      iniciar(() =>
        router.replace(`${caminho}${comParametros(consultaAtual.current, { [parametro]: texto.trim() })}`, {
          scroll: false,
        }),
      );
    }, 400);
    return () => clearTimeout(espera);
  }, [texto, valor, caminho, parametro, router]);

  return (
    <div className="flex items-center gap-2">
      <Input
        type="search"
        value={texto}
        maxLength={100}
        onChange={(e) => setTexto(e.target.value)}
        placeholder={rotulo}
        aria-label={rotulo}
        className="h-9 w-full sm:w-72"
      />
      <span role="status" className="text-muted-foreground text-xs">
        {buscando ? "Buscando…" : ""}
      </span>
    </div>
  );
}
