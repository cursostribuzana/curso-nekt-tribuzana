"use client";

import { Download } from "lucide-react";
import { useState } from "react";

import { Dica } from "@/components/dica";
import { Sigla } from "@/components/metricas";
import { Tabela, Truncado, type Coluna } from "@/components/tabela";
import { Button } from "@/components/ui/button";
import type { Campanha } from "@/lib/cliente/calcular";
import { montarCsv } from "@/lib/csv";
import { dinheiro, inteiro, numeroExato, percentual } from "@/lib/formato";
import { nomeDoTipo, ordemDoTipo, PLATAFORMAS, type Plataforma } from "@/lib/midia";
import { nomeDoStatus } from "@/lib/rotulos";
import { cn } from "@/lib/utils";

const nomeDaPlataforma = (p: string) => PLATAFORMAS[p as Plataforma]?.nome ?? p;

function baixar(nome: string, conteudo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  link.click();
  URL.revokeObjectURL(url);
}

function Conversoes({ campanha }: { campanha: Campanha }) {
  if (!campanha.disponivel) {
    return <Dica texto="O Meta Ads envia apenas leads por enquanto.">—</Dica>;
  }
  const valor = campanha.conversoes;
  if (valor !== null && !Number.isInteger(valor)) {
    return <Dica texto={`Valor exato: ${numeroExato(valor)}`}>{inteiro(valor)}</Dica>;
  }
  return <>{inteiro(valor)}</>;
}

export function TabelaCampanhas({
  campanhas,
  comPlataforma,
  nomeDoArquivo,
}: {
  campanhas: Campanha[];
  comPlataforma: boolean;
  nomeDoArquivo: string;
}) {
  const [status, setStatus] = useState("");
  const [tipo, setTipo] = useState("");

  const statusPresentes = [...new Set(campanhas.map((c) => c.status))];
  const tipos = [...new Set(campanhas.map((c) => c.tipo))].sort((a, b) => ordemDoTipo(a) - ordemDoTipo(b));
  const filtradas = campanhas.filter((c) => (!status || c.status === status) && (!tipo || c.tipo === tipo));

  const colunas: Coluna<Campanha>[] = [
    { id: "nome", titulo: "Campanha", nome: "Campanha", esquerda: true, valor: (c) => c.nome, mostrar: (c) => <Truncado texto={c.nome} /> },
    ...(comPlataforma
      ? [{ id: "plataforma", titulo: "Plataforma", nome: "Plataforma", esquerda: true, valor: (c: Campanha) => c.plataforma, mostrar: (c: Campanha) => nomeDaPlataforma(c.plataforma) }]
      : []),
    {
      id: "status",
      titulo: "Status",
      nome: "Status",
      esquerda: true,
      valor: (c) => nomeDoStatus(c.status),
      mostrar: (c) => (
        <span
          className={cn(
            "inline-block rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
            c.status === "ATIVA" ? "bg-success-soft text-success" : "bg-muted text-muted-foreground",
          )}
        >
          {nomeDoStatus(c.status)}
        </span>
      ),
    },
    {
      id: "tipo",
      titulo: "Tipo",
      nome: "Tipo de conversão",
      esquerda: true,
      valor: (c) => nomeDoTipo(c.tipo),
      mostrar: (c) => <span className="rounded-full border px-2 text-xs font-semibold whitespace-nowrap">{nomeDoTipo(c.tipo)}</span>,
    },
    { id: "investimento", titulo: "Investimento", nome: "Investimento", valor: (c) => c.investimento, mostrar: (c) => dinheiro(c.investimento) },
    { id: "cliques", titulo: "Cliques", nome: "Cliques", valor: (c) => c.cliques, mostrar: (c) => inteiro(c.cliques) },
    { id: "ctr", titulo: <Sigla nome="CTR" />, nome: "CTR", valor: (c) => c.ctr, mostrar: (c) => percentual(c.ctr) },
    { id: "cpc", titulo: <Sigla nome="CPC" />, nome: "CPC", valor: (c) => c.cpc, mostrar: (c) => dinheiro(c.cpc) },
    { id: "conversoes", titulo: "Conversões", nome: "Conversões", valor: (c) => c.conversoes, mostrar: (c) => <Conversoes campanha={c} /> },
    { id: "cpa", titulo: <Sigla nome="CPA" />, nome: "CPA", valor: (c) => c.cpa, mostrar: (c) => dinheiro(c.cpa) },
  ];

  function exportar() {
    baixar(
      nomeDoArquivo,
      montarCsv(
        ["Campanha", "Plataforma", "Status", "Tipo de conversão", "Investimento", "Impressões", "Cliques", "CTR (%)", "CPC", "Conversões", "CPA"],
        filtradas.map((c) => [
          c.nome,
          nomeDaPlataforma(c.plataforma),
          nomeDoStatus(c.status),
          nomeDoTipo(c.tipo),
          c.investimento,
          c.impressoes,
          c.cliques,
          c.ctr === null ? null : c.ctr * 100,
          c.cpc,
          c.conversoes,
          c.cpa,
        ]),
      ),
    );
  }

  const controle = "border-input bg-card h-9 rounded-md border px-2 text-sm";

  return (
    <section className="space-y-3" aria-label="Campanhas">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto text-base font-bold">Campanhas</h2>
        <label className="text-muted-foreground flex items-center gap-2 text-sm">
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={controle}>
            <option value="">Todos</option>
            {statusPresentes.map((s) => (
              <option key={s} value={s}>
                {nomeDoStatus(s)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-muted-foreground flex items-center gap-2 text-sm">
          Tipo
          <select value={tipo} onChange={(e) => setTipo(e.target.value)} className={controle}>
            <option value="">Todos</option>
            {tipos.map((t) => (
              <option key={t} value={t}>
                {nomeDoTipo(t)}
              </option>
            ))}
          </select>
        </label>
        <Button variant="outline" size="sm" onClick={exportar} disabled={filtradas.length === 0}>
          <Download aria-hidden="true" />
          Exportar CSV
        </Button>
      </div>
      <Tabela
        legenda="Campanhas do período"
        colunas={colunas}
        linhas={filtradas}
        chave={(c) => c.id}
        ordemInicial={{ id: "investimento", crescente: false }}
        vazio={campanhas.length === 0 ? "Sem dados neste período." : "Nenhuma campanha com esses filtros."}
      />
    </section>
  );
}
