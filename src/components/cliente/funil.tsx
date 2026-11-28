"use client";

import { useState } from "react";

import type { EtapaDoFunil } from "@/lib/cliente/calcular";
import { inteiro, percentual } from "@/lib/formato";

/** Um funil por tipo de conversão: tipos diferentes não se somam. */
export function Funil({ funis }: { funis: { tipo: string; nome: string; etapas: EtapaDoFunil[] }[] }) {
  const [escolhido, setEscolhido] = useState(funis[0]?.tipo);
  const funil = funis.find((f) => f.tipo === escolhido) ?? funis[0];

  if (!funil || !funil.etapas[0].valor) {
    return <p className="bg-card text-muted-foreground rounded-xl border p-8 text-center text-sm">Sem dados neste período.</p>;
  }
  const maior = funil.etapas[0].valor;

  return (
    <div className="bg-card rounded-xl border p-4">
      {funis.length > 1 ? (
        <label className="text-muted-foreground mb-3 flex items-center justify-end gap-1.5 text-xs">
          Conversões
          <select value={funil.tipo} onChange={(e) => setEscolhido(e.target.value)} className="border-input bg-card h-8 rounded-md border px-2 text-sm">
            {funis.map((f) => (
              <option key={f.tipo} value={f.tipo}>
                {f.nome}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <ol className="space-y-3">
        {funil.etapas.map((etapa) => (
          <li key={etapa.nome}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
              <span>{etapa.nome}</span>
              <span className="font-bold">{inteiro(etapa.valor)}</span>
            </div>
            <div className="bg-muted mt-1 h-3 overflow-hidden rounded-full">
              {/* largura em escala de raiz quadrada para as etapas pequenas continuarem visíveis */}
              <div className="bg-chart-atual h-full rounded-full" style={{ width: `${Math.min(Math.sqrt((etapa.valor ?? 0) / maior), 1) * 100}%` }} />
            </div>
            {etapa.explicacaoDaTaxa ? (
              <p className="text-muted-foreground mt-0.5 text-xs">
                {percentual(etapa.taxa)} {etapa.explicacaoDaTaxa}
              </p>
            ) : null}
          </li>
        ))}
      </ol>
      <p className="text-muted-foreground mt-3 text-xs">
        As barras estão em escala reduzida para as etapas menores aparecerem; use os números para comparar.
      </p>
    </div>
  );
}
