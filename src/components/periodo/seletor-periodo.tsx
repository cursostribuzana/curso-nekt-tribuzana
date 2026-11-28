"use client";

import { CalendarDays, ChevronDown, LoaderCircle } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Popover } from "radix-ui";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { comParametros } from "@/lib/cliente/parametros";
import { contarDias, formatarDiaMes, type DataISO } from "@/lib/datas";
import { consultaDoPeriodo, intervaloDoPreset, PRESETS, type Periodo } from "@/lib/periodo";
import { cn } from "@/lib/utils";

export function SeletorPeriodo({ periodo, hoje, ontem }: { periodo: Periodo; hoje: DataISO; ontem: DataISO }) {
  const router = useRouter();
  const caminho = usePathname();
  const parametros = useSearchParams();
  const [carregando, iniciar] = useTransition();
  const [aberto, setAberto] = useState(false);
  const [personalizado, setPersonalizado] = useState(false);

  function ir(inicio: DataISO, fim: DataISO, preset?: string) {
    setAberto(false);
    // mantém a aba e a plataforma; o dia escolhido deixa de valer no período novo
    const periodoNovo = Object.fromEntries(new URLSearchParams(consultaDoPeriodo(inicio, fim, preset)));
    const consulta = comParametros(parametros.toString(), { p: null, dia: null, ...periodoNovo });
    iniciar(() => router.push(`${caminho}${consulta}`, { scroll: false }));
  }

  function aplicar(formulario: FormData) {
    const inicio = String(formulario.get("inicio"));
    const fim = String(formulario.get("fim"));
    if (inicio && fim) ir(inicio, fim);
  }

  return (
    <Popover.Root
      open={aberto}
      onOpenChange={(novo) => {
        setAberto(novo);
        setPersonalizado(periodo.preset === "personalizado");
      }}
    >
      <Popover.Trigger asChild>
        <Button variant="outline" className="max-w-full" aria-busy={carregando}>
          {carregando ? (
            <LoaderCircle className="animate-spin" aria-hidden="true" />
          ) : (
            <CalendarDays aria-hidden="true" />
          )}
          <span className="truncate">
            {periodo.rotulo} · {formatarDiaMes(periodo.inicio)} a {formatarDiaMes(periodo.fim)}
          </span>
          <ChevronDown aria-hidden="true" />
          {carregando ? <span className="sr-only">Carregando o período</span> : null}
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          aria-label="Escolher período"
          className="bg-popover text-popover-foreground z-50 w-64 rounded-lg border p-1.5 shadow-lg"
        >
          <ul>
            {PRESETS.map((opcao) => (
              <li key={opcao.id}>
                <button
                  type="button"
                  aria-current={periodo.preset === opcao.id ? "true" : undefined}
                  className={cn(
                    "hover:bg-muted w-full cursor-pointer rounded-md px-3 py-2 text-left text-sm",
                    periodo.preset === opcao.id && !personalizado && "bg-muted font-medium",
                  )}
                  onClick={() => {
                    const datas = intervaloDoPreset(opcao.id, hoje);
                    ir(datas.inicio, datas.fim, datas.preset);
                  }}
                >
                  {opcao.rotulo}
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                aria-expanded={personalizado}
                className={cn(
                  "hover:bg-muted w-full cursor-pointer rounded-md px-3 py-2 text-left text-sm",
                  personalizado && "bg-muted font-medium",
                )}
                onClick={() => setPersonalizado(!personalizado)}
              >
                Personalizado…
              </button>
            </li>
          </ul>
          {personalizado ? (
            <FormularioDatas periodo={periodo} ontem={ontem} aplicar={aplicar} />
          ) : null}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function FormularioDatas({
  periodo,
  ontem,
  aplicar,
}: {
  periodo: Periodo;
  ontem: DataISO;
  aplicar: (formulario: FormData) => void;
}) {
  const [inicio, setInicio] = useState(periodo.inicio);
  const [fim, setFim] = useState(periodo.fim);
  const erro =
    !inicio || !fim
      ? "Informe as duas datas."
      : inicio > fim
        ? "O início precisa ser antes do fim."
        : contarDias(inicio, fim) > 366
          ? "Escolha no máximo um ano."
          : null;

  return (
    <form action={aplicar} className="space-y-3 border-t px-3 pt-3 pb-2">
      <label className="text-muted-foreground block space-y-1 text-xs">
        <span>Início</span>
        <Input type="date" name="inicio" value={inicio} max={ontem} onChange={(e) => setInicio(e.target.value)} />
      </label>
      <label className="text-muted-foreground block space-y-1 text-xs">
        <span>Fim</span>
        <Input type="date" name="fim" value={fim} max={ontem} onChange={(e) => setFim(e.target.value)} />
      </label>
      <p aria-live="polite" className="text-destructive text-xs">
        {erro}
      </p>
      <Button type="submit" size="sm" className="w-full" disabled={Boolean(erro)}>
        Aplicar
      </Button>
    </form>
  );
}
