"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type Coluna<T> = {
  id: string;
  titulo: React.ReactNode;
  /** nome usado no seletor de ordem e nos cartões do celular */
  nome: string;
  /** valor para ordenar; sem ele a coluna não é ordenável */
  valor?: (linha: T) => string | number | null;
  mostrar: (linha: T) => React.ReactNode;
  esquerda?: boolean;
};

type Ordem = { id: string; crescente: boolean };

function comparar(a: string | number, b: string | number) {
  return typeof a === "string" || typeof b === "string"
    ? String(a).localeCompare(String(b), "pt-BR")
    : a - b;
}

/**
 * Tabela ordenável que vira cartões em telas estreitas.
 * A primeira coluna é o título de cada cartão.
 */
export function Tabela<T>({
  legenda,
  colunas,
  linhas,
  chave,
  ordemInicial,
  porPagina = 15,
  vazio = "Sem dados neste período.",
  compacta = false,
}: {
  legenda: string;
  colunas: Coluna<T>[];
  linhas: T[];
  chave: (linha: T) => string;
  ordemInicial?: Ordem;
  porPagina?: number;
  vazio?: string;
  /** poucas colunas: continua como tabela em espaços médios */
  compacta?: boolean;
}) {
  const [ordem, setOrdem] = useState<Ordem | null>(ordemInicial ?? null);
  const [visiveis, setVisiveis] = useState(porPagina);

  if (linhas.length === 0) {
    return <p className="bg-card text-muted-foreground rounded-xl border p-8 text-center text-sm">{vazio}</p>;
  }

  const coluna = colunas.find((c) => c.id === ordem?.id);
  const ordenadas =
    coluna?.valor && ordem
      ? [...linhas].sort((a, b) => {
          const x = coluna.valor!(a);
          const y = coluna.valor!(b);
          // sem valor fica sempre no fim
          if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
          return (ordem.crescente ? 1 : -1) * comparar(x, y);
        })
      : linhas;
  const mostradas = ordenadas.slice(0, visiveis);
  const ordenaveis = colunas.filter((c) => c.valor);

  function ordenar(id: string) {
    setOrdem((atual) =>
      atual?.id === id
        ? { id, crescente: !atual.crescente }
        : { id, crescente: Boolean(colunas.find((c) => c.id === id)?.esquerda) },
    );
  }

  const celula = "border-b px-3 py-2.5 text-right align-top";
  // classes escritas por extenso para o Tailwind encontrá-las
  const classes = compacta
    ? { soCartoes: "@md:hidden", soTabela: "hidden @md:block" }
    : { soCartoes: "@2xl:hidden", soTabela: "hidden @2xl:block" };

  return (
    <div className="@container">
      {ordenaveis.length > 0 ? (
        <div className={cn("mb-2 flex items-center justify-end gap-2", classes.soCartoes)}>
          <label className="text-muted-foreground flex items-center gap-2 text-sm">
            Ordenar por
            <select
              value={ordem?.id ?? ""}
              onChange={(e) => ordenar(e.target.value)}
              className="border-input bg-card text-foreground h-9 rounded-md border px-2 text-sm"
            >
              {ordem ? null : <option value="">Padrão</option>}
              {ordenaveis.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </label>
          {ordem ? (
            <Button
              variant="outline"
              size="icon"
              aria-label={ordem.crescente ? "Ordem crescente. Inverter" : "Ordem decrescente. Inverter"}
              onClick={() => ordenar(ordem.id)}
            >
              {ordem.crescente ? <ArrowUp aria-hidden="true" /> : <ArrowDown aria-hidden="true" />}
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className={cn("bg-card overflow-x-auto rounded-xl border", classes.soTabela)}>
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{legenda}</caption>
          <thead>
            <tr>
              {colunas.map((c) => {
                const ativa = ordem?.id === c.id;
                const Icone = !ativa ? ArrowUpDown : ordem.crescente ? ArrowUp : ArrowDown;
                return (
                  <th
                    key={c.id}
                    scope="col"
                    aria-sort={ativa ? (ordem.crescente ? "ascending" : "descending") : undefined}
                    className={cn(
                      "text-muted-foreground border-b px-3 py-2.5 text-xs font-semibold whitespace-nowrap",
                      c.esquerda ? "text-left" : "text-right",
                    )}
                  >
                    <span className="inline-flex items-center gap-1">
                      {c.titulo}
                      {c.valor ? (
                        <button
                          type="button"
                          onClick={() => ordenar(c.id)}
                          aria-label={`Ordenar por ${c.nome}`}
                          className={cn("cursor-pointer", ativa && "text-foreground")}
                        >
                          <Icone className="size-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {mostradas.map((linha) => (
              <tr key={chave(linha)} className="last:[&>*]:border-b-0">
                {colunas.map((c, i) =>
                  i === 0 ? (
                    <th key={c.id} scope="row" className={cn(celula, "text-left font-medium")}>
                      {c.mostrar(linha)}
                    </th>
                  ) : (
                    <td key={c.id} className={cn(celula, c.esquerda && "text-left")}>
                      {c.mostrar(linha)}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className={cn("space-y-3", classes.soCartoes)}>
        {mostradas.map((linha) => (
          <li key={chave(linha)} className="bg-card overflow-hidden rounded-xl border">
            <div className="bg-muted px-4 py-2.5 text-sm font-semibold break-words">{colunas[0].mostrar(linha)}</div>
            <dl className="py-1">
              {colunas.slice(1).map((c) => (
                <div key={c.id} className="flex items-start justify-between gap-4 px-4 py-1.5">
                  <dt className="text-muted-foreground shrink-0 text-xs">{c.titulo}</dt>
                  <dd className="min-w-0 text-right text-sm break-words">{c.mostrar(linha)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>

      {ordenadas.length > visiveis ? (
        <div className="mt-3 flex items-center justify-center gap-3">
          <span className="text-muted-foreground text-xs">
            Mostrando {mostradas.length} de {ordenadas.length}
          </span>
          <Button variant="outline" size="sm" onClick={() => setVisiveis(visiveis + porPagina * 2)}>
            Mostrar mais
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/** Texto longo cortado com reticências; o nome inteiro aparece ao passar o mouse. */
export function Truncado({ texto }: { texto: string }) {
  return (
    <span title={texto} className="line-clamp-2 break-all @md:block @md:max-w-56 @md:truncate @3xl:max-w-80">
      {texto}
    </span>
  );
}
