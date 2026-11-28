"use client";

import { Table2 } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type Serie = {
  id: string;
  nome: string;
  /** variável CSS, ex.: "--chart-atual" */
  cor: string;
  forma: "barra" | "linha" | "tracejada";
};

/** Séries que o usuário escondeu pela legenda. */
export function useSeriesOcultas() {
  const [ocultas, setOcultas] = useState<ReadonlySet<string>>(new Set());
  const alternar = (id: string) =>
    setOcultas((atual) => {
      const nova = new Set(atual);
      if (!nova.delete(id)) nova.add(id);
      return nova;
    });
  return { ocultas, alternar };
}

function Marca({ serie }: { serie: Serie }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block", serie.forma === "barra" ? "size-2.5 rounded-xs" : "h-0.5 w-3.5")}
      style={
        serie.forma === "tracejada"
          ? { backgroundImage: `repeating-linear-gradient(90deg, var(${serie.cor}) 0 4px, transparent 4px 7px)` }
          : { background: `var(${serie.cor})` }
      }
    />
  );
}

export type TabelaDoGrafico = { colunas: string[]; linhas: (string | number)[][] };

/** Quadro padrão: título, legenda clicável, alternância para tabela e estado vazio. */
export function Quadro({
  titulo,
  descricao,
  series,
  ocultas,
  alternar,
  controles,
  tabela,
  vazio,
  altura = 300,
  children,
}: {
  titulo: string;
  descricao: string;
  series?: Serie[];
  ocultas?: ReadonlySet<string>;
  alternar?: (id: string) => void;
  controles?: React.ReactNode;
  tabela: TabelaDoGrafico;
  vazio?: boolean;
  altura?: number;
  children: React.ReactNode;
}) {
  const [emTabela, setEmTabela] = useState(false);
  const idTitulo = useId();

  return (
    <section aria-labelledby={idTitulo} className="bg-card min-w-0 rounded-xl border p-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={idTitulo} className="text-base font-bold">
            {titulo}
          </h2>
          <p className="text-muted-foreground text-xs">{descricao}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {controles}
          {vazio ? null : (
            <Button variant="outline" size="sm" aria-pressed={emTabela} onClick={() => setEmTabela(!emTabela)}>
              <Table2 aria-hidden="true" />
              {emTabela ? "Ver gráfico" : "Ver tabela"}
            </Button>
          )}
        </div>
      </div>

      {vazio ? (
        <p className="text-muted-foreground py-12 text-center text-sm">Sem dados neste período.</p>
      ) : (
        <>
          {series && alternar && !emTabela ? (
            <ul className="mb-2 flex flex-wrap gap-1.5" aria-label="Séries: clique para esconder ou mostrar">
              {series.map((serie) => {
                const visivel = !ocultas?.has(serie.id);
                return (
                  <li key={serie.id}>
                    <button
                      type="button"
                      aria-pressed={visivel}
                      onClick={() => alternar(serie.id)}
                      className={cn(
                        "hover:bg-muted inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs",
                        !visivel && "text-muted-foreground line-through",
                      )}
                    >
                      <Marca serie={serie} />
                      {serie.nome}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}

          {emTabela ? (
            <div className="max-h-80 overflow-auto rounded-lg border" tabIndex={0}>
              <table className="w-full text-sm">
                <caption className="sr-only">{titulo}</caption>
                <thead className="bg-muted sticky top-0">
                  <tr>
                    {tabela.colunas.map((c, i) => (
                      <th key={c} scope="col" className={cn("px-3 py-2 text-xs", i ? "text-right" : "text-left")}>
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tabela.linhas.map((linha, i) => (
                    <tr key={i} className="border-t">
                      {linha.map((valor, j) => (
                        <td key={j} className={cn("px-3 py-1.5 whitespace-nowrap", j ? "text-right" : "text-left")}>
                          {valor}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            // em telas estreitas o gráfico rola na horizontal
            <div className="overflow-x-auto">
              <div className="min-w-136" style={{ height: altura }} role="group" aria-label={descricao}>
                {children}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

/** Caixa de valores que acompanha o mouse. */
export function CaixaDeValores({
  titulo,
  itens,
}: {
  titulo: React.ReactNode;
  itens: { nome: string; valor: string; secundario?: boolean }[];
}) {
  return (
    <div className="bg-popover text-popover-foreground min-w-48 rounded-md border px-3 py-2 text-xs shadow-lg">
      <div className="mb-1 font-bold">{titulo}</div>
      {itens.map((item) => (
        <div
          key={item.nome}
          className={cn("flex justify-between gap-4", item.secundario && "text-muted-foreground")}
        >
          <span>{item.nome}</span>
          <span className="font-semibold">{item.valor}</span>
        </div>
      ))}
    </div>
  );
}

export const eixo = { tick: { fill: "var(--chart-eixo)", fontSize: 11 }, tickLine: false, axisLine: false } as const;

const compacto = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });
export const numeroCurto = (v: number) => compacto.format(v);
const centavos = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
// valores pequenos precisam dos centavos, senão o eixo repete "R$ 0"
export const reaisCurto = (v: number) => `R$ ${(Math.abs(v) < 10 ? centavos : compacto).format(v)}`;
