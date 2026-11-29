"use client";

/** Peças usadas pela galeria e pela seção de desempenho dos criativos. */
import { ExternalLink, ImageOff } from "lucide-react";
import { useState } from "react";

import {
  NOMES_DAS_METRICAS,
  PRIORIDADES,
  SITUACOES,
  type Acao,
  type Criativo,
  type Mudanca,
  type Prioridade,
  type Situacao,
} from "@/lib/criativos/analise";
import { dinheiro, inteiro, percentual } from "@/lib/formato";
import { nomeDoStatus } from "@/lib/rotulos";
import { cn } from "@/lib/utils";

const selo = "inline-block rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap";

export function Miniatura({ src, nome, className }: { src: string | null; nome: string; className?: string }) {
  const [falhou, setFalhou] = useState(false);
  const caixa = cn("bg-muted grid shrink-0 place-items-center overflow-hidden", className);

  if (!src || falhou) {
    return (
      <span className={caixa}>
        <span className="text-muted-foreground flex flex-col items-center gap-1 p-1 text-center text-xs">
          <ImageOff className="size-5" aria-hidden="true" />
          <span className="sr-only @[8rem]:not-sr-only">Sem miniatura</span>
        </span>
      </span>
    );
  }
  return (
    <span className={cn(caixa)}>
      {/* endereço assinado e temporário: não passa pelo otimizador de imagens */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={`Miniatura do criativo ${nome}`}
        loading="lazy"
        className="size-full object-contain"
        // a imagem pode falhar antes de o componente ficar interativo
        ref={(img) => {
          if (img?.complete && img.naturalWidth === 0) setFalhou(true);
        }}
        onError={() => setFalhou(true)}
      />
    </span>
  );
}

/** O criativo completo na rede social; sem endereço público, abre a imagem. */
export function LinkDoCriativo({ criativo, className }: { criativo: Criativo; className?: string }) {
  const classe = cn("text-ring inline-flex items-center gap-1 text-sm font-semibold underline underline-offset-2", className);
  const destino = criativo.link ?? (criativo.imagem ? { url: criativo.imagem, rotulo: "Abrir imagem" } : null);

  return (
    <span className="inline-flex flex-wrap items-center gap-x-2">
      {destino ? (
        <a href={destino.url} target="_blank" rel="noopener noreferrer" className={classe}>
          {destino.rotulo}
          <ExternalLink className="size-3.5" aria-hidden="true" />
          <span className="sr-only"> de {criativo.nome} (abre em nova aba)</span>
        </a>
      ) : null}
      {criativo.link ? null : <span className="text-muted-foreground text-xs">Sem link na rede social</span>}
    </span>
  );
}

export function SeloStatus({ status }: { status: string }) {
  return (
    <span className={cn(selo, status === "ATIVA" ? "bg-success-soft text-success" : "bg-muted text-muted-foreground")}>
      {nomeDoStatus(status)}
    </span>
  );
}

export function SeloSituacao({ situacao }: { situacao: Situacao }) {
  return (
    <span
      className={cn(
        selo,
        situacao === "melhorou" && "bg-success-soft text-success",
        situacao === "piorou" && "bg-destructive-soft text-destructive",
        (situacao === "misto" || situacao === "parou") && "bg-warning-soft text-warning",
        ["estavel", "sem-base", "poucos-dados"].includes(situacao) && "bg-muted text-muted-foreground",
      )}
    >
      {SITUACOES[situacao]}
    </span>
  );
}

export function SeloPrioridade({ prioridade }: { prioridade: Prioridade }) {
  return (
    <span
      className={cn(
        selo,
        prioridade === "alta" && "bg-destructive-soft text-destructive",
        prioridade === "media" && "bg-warning-soft text-warning",
        prioridade === "oportunidade" && "bg-success-soft text-success",
      )}
    >
      {PRIORIDADES[prioridade]}
    </span>
  );
}

const FORMATO_DA_METRICA = {
  cpa: dinheiro,
  conversoes: inteiro,
  ctr: percentual,
  cpc: dinheiro,
  cpm: dinheiro,
  retencao: percentual,
};

/** "CPA: R$ 4,00 → R$ 2,00 ▼ 50,0%" */
export function LinhaDaMudanca({ mudanca }: { mudanca: Mudanca }) {
  const formato = FORMATO_DA_METRICA[mudanca.metrica];
  return (
    <li className="flex flex-wrap items-baseline gap-x-2 text-sm">
      <span className="font-medium">{NOMES_DAS_METRICAS[mudanca.metrica]}</span>
      <span className="text-muted-foreground">
        {formato(mudanca.antes)} → {formato(mudanca.depois)}
      </span>
      {mudanca.variacao === null ? null : (
        <span className={cn("text-xs font-semibold", mudanca.melhorou ? "text-success" : "text-destructive")}>
          {mudanca.variacao > 0 ? "▲" : "▼"} {percentual(Math.abs(mudanca.variacao))}
          <span className="sr-only">{mudanca.melhorou ? " melhorou" : " piorou"}</span>
        </span>
      )}
    </li>
  );
}

export function TextoDaAcao({ acao }: { acao: Acao }) {
  return (
    <dl className="grid gap-1 text-sm">
      {(
        [
          ["Onde", acao.onde],
          ["Por quê", acao.motivo],
          ["Como", acao.como],
        ] as const
      ).map(([rotulo, valor]) => (
        <div key={rotulo} className="grid grid-cols-[4rem_1fr] gap-x-2">
          <dt className="text-muted-foreground text-xs leading-5 font-semibold">{rotulo}</dt>
          <dd className="min-w-0 break-words">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}
