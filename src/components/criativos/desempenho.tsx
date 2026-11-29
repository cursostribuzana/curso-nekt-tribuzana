"use client";

import { useState } from "react";

import { Secao } from "@/components/cliente/comum";
import { Sigla, Variacao } from "@/components/metricas";
import { Tabela, type Coluna } from "@/components/tabela";
import { Button } from "@/components/ui/button";
import {
  comparaveis,
  LIMITES,
  planoDeAcao,
  PRIORIDADES,
  SITUACOES,
  type Criativo,
  type Prioridade,
  type Situacao,
} from "@/lib/criativos/analise";
import { dinheiro, inteiro, percentual, variacao, type Sentido } from "@/lib/formato";
import { nomeDoTipo, SEM_CLASSIFICACAO } from "@/lib/midia";

import { LinhaDaMudanca, LinkDoCriativo, Miniatura, SeloPrioridade, SeloSituacao, SeloStatus, TextoDaAcao } from "./pecas";

const ACOES_POR_PAGINA = 6;

function Identificacao({ criativo, children }: { criativo: Criativo; children?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <Miniatura src={criativo.imagem} nome={criativo.nome} className="size-16 rounded-lg" />
      <div className="min-w-0 space-y-1">
        <h3 className="text-sm font-bold break-words">{criativo.nome}</h3>
        <p className="text-muted-foreground text-xs break-words">
          {criativo.campanha} › {criativo.conjunto}
        </p>
        <div className="flex flex-wrap items-center gap-2">{children}</div>
      </div>
    </div>
  );
}

function PlanoDeAcao({ criativos }: { criativos: Criativo[] }) {
  const [prioridade, setPrioridade] = useState<Prioridade | "">("");
  const [visiveis, setVisiveis] = useState(ACOES_POR_PAGINA);
  const todas = planoDeAcao(criativos);
  const filtradas = prioridade ? todas.filter((a) => a.acao.prioridade === prioridade) : todas;
  const opcoes = [
    { valor: "" as const, rotulo: "Todas", quantidade: todas.length },
    ...(Object.keys(PRIORIDADES) as Prioridade[]).map((p) => ({
      valor: p,
      rotulo: PRIORIDADES[p],
      quantidade: todas.filter((a) => a.acao.prioridade === p).length,
    })),
  ];

  return (
    <Secao titulo="Onde e como agir" descricao="Da ação mais urgente e de maior verba para a menos. Visível só para a equipe.">
      {criativos.some((c) => c.atual && c.tipo === SEM_CLASSIFICACAO) ? (
        <p className="bg-warning-soft text-warning rounded-lg px-4 py-2.5 text-sm">
          ▲ Há campanhas sem tipo de conversão: as regras de custo por conversão não se aplicam aos criativos delas.
          Classifique-as para receber essas indicações.
        </p>
      ) : null}
      {todas.length === 0 ? (
        <p className="bg-card text-muted-foreground rounded-xl border p-8 text-center text-sm">
          Nenhuma ação indicada pelas regras neste período.
        </p>
      ) : (
        <>
          <div role="group" aria-label="Prioridade" className="flex flex-wrap gap-2">
            {opcoes.map((o) => (
              <Button
                key={o.rotulo}
                size="sm"
                variant={prioridade === o.valor ? "default" : "outline"}
                aria-pressed={prioridade === o.valor}
                disabled={o.quantidade === 0}
                onClick={() => {
                  setPrioridade(o.valor);
                  setVisiveis(ACOES_POR_PAGINA);
                }}
              >
                {o.rotulo} ({o.quantidade})
              </Button>
            ))}
          </div>
          <ol className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {filtradas.slice(0, visiveis).map(({ criativo, acao }) => (
              <li key={`${criativo.id}-${acao.id}`} className="bg-card space-y-3 rounded-xl border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <SeloPrioridade prioridade={acao.prioridade} />
                  <p className="font-bold">{acao.titulo}</p>
                </div>
                <Identificacao criativo={criativo}>
                  <SeloStatus status={criativo.status} />
                  <LinkDoCriativo criativo={criativo} />
                </Identificacao>
                <TextoDaAcao acao={acao} />
              </li>
            ))}
          </ol>
          {filtradas.length > visiveis ? (
            <div className="flex justify-center">
              <Button variant="outline" size="sm" onClick={() => setVisiveis(filtradas.length)}>
                Mostrar as {filtradas.length} ações
              </Button>
            </div>
          ) : null}
        </>
      )}
    </Secao>
  );
}

function Mudancas({ criativos, melhorou }: { criativos: Criativo[]; melhorou: boolean }) {
  const itens = criativos
    .map((criativo) => ({ criativo, mudancas: criativo.mudancas.filter((m) => m.melhorou === melhorou) }))
    .filter((i) => i.mudancas.length > 0);

  return (
    <Secao titulo={melhorou ? "O que melhorou" : "O que piorou"}>
      {itens.length === 0 ? (
        <p className="bg-card text-muted-foreground rounded-xl border p-8 text-center text-sm">
          {melhorou ? "Nenhuma melhora relevante" : "Nenhuma piora relevante"} nos criativos com dados suficientes.
        </p>
      ) : (
        <ul className="space-y-3">
          {itens.map(({ criativo, mudancas }) => (
            <li key={criativo.id} className="bg-card space-y-2 rounded-xl border p-4">
              <Identificacao criativo={criativo}>
                <SeloStatus status={criativo.status} />
                <LinkDoCriativo criativo={criativo} />
              </Identificacao>
              <ul className="space-y-1">
                {mudancas.map((m) => (
                  <LinhaDaMudanca key={m.metrica} mudanca={m} />
                ))}
              </ul>
              {/* ajuda a separar mudança de resultado de mudança de verba */}
              <p className="text-muted-foreground text-xs">
                Investimento: {dinheiro(criativo.anterior?.investimento)} → {dinheiro(criativo.atual?.investimento)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Secao>
  );
}

type Campo = "investimento" | "conversoes" | "cpa" | "ctr" | "cpc";

function Comparativo({ criativos }: { criativos: Criativo[] }) {
  const celula = (c: Criativo, campo: Campo, formato: (v: number | null) => string, sentido: Sentido) => {
    const confiavel =
      c.atual && c.anterior && campo !== "investimento" ? comparaveis(c.atual, c.anterior)[campo] : true;
    return (
      <>
        <span className="block whitespace-nowrap">{formato(c.atual?.[campo] ?? null)}</span>
        {c.anterior ? (
          <>
            <Variacao dados={variacao(c.atual?.[campo], c.anterior[campo], confiavel ? sentido : "neutro")} />
            <span className="text-muted-foreground block text-xs whitespace-nowrap">antes {formato(c.anterior[campo])}</span>
          </>
        ) : null}
      </>
    );
  };
  const numero = (id: Campo, titulo: React.ReactNode, nome: string, formato: (v: number | null) => string, sentido: Sentido): Coluna<Criativo> => ({
    id,
    titulo,
    nome,
    valor: (c) => c.atual?.[id] ?? null,
    mostrar: (c) => celula(c, id, formato, sentido),
  });

  const colunas: Coluna<Criativo>[] = [
    {
      id: "nome",
      titulo: "Criativo",
      nome: "Criativo",
      esquerda: true,
      valor: (c) => c.nome,
      mostrar: (c) => (
        <span className="block min-w-40 break-words">
          {c.nome}
          <span className="text-muted-foreground block text-xs font-normal">{nomeDoTipo(c.tipo)}</span>
        </span>
      ),
    },
    {
      id: "situacao",
      titulo: "Situação",
      nome: "Situação",
      esquerda: true,
      valor: (c) => (c.situacao ? SITUACOES[c.situacao] : null),
      mostrar: (c) => (c.situacao ? <SeloSituacao situacao={c.situacao} /> : "—"),
    },
    numero("investimento", "Investimento", "Investimento", dinheiro, "neutro"),
    numero("conversoes", "Conversões", "Conversões", inteiro, "maior"),
    numero("cpa", <Sigla nome="CPA" />, "CPA", dinheiro, "menor"),
    numero("ctr", <Sigla nome="CTR" />, "CTR", percentual, "maior"),
    numero("cpc", <Sigla nome="CPC" />, "CPC", dinheiro, "menor"),
  ];

  return (
    <Secao titulo="Comparativo por criativo" descricao="Variações em cinza têm pouco volume para concluir.">
      <Tabela
        legenda="Desempenho dos criativos comparado ao período anterior"
        colunas={colunas}
        linhas={criativos}
        chave={(c) => c.id}
        ordemInicial={{ id: "investimento", crescente: false }}
        vazio="Nenhum criativo veiculou neste período nem no anterior."
      />
    </Secao>
  );
}

export function DesempenhoDosCriativos({ criativos, comAcoes }: { criativos: Criativo[]; comAcoes: boolean }) {
  // só entram os que veiculam em algum dos dois períodos
  const comparados = criativos.filter((c) => c.situacao !== null);
  const contagem = (Object.keys(SITUACOES) as Situacao[]).map((s) => ({
    situacao: s,
    quantidade: comparados.filter((c) => c.situacao === s).length,
  }));

  return (
    <div className="space-y-6">
      <ul aria-label="Criativos por situação" className="flex flex-wrap gap-2">
        {contagem
          .filter((c) => c.quantidade > 0)
          .map((c) => (
            <li key={c.situacao} className="bg-card flex items-center gap-2 rounded-xl border px-3 py-2">
              <span className="text-xl font-bold">{c.quantidade}</span>
              <SeloSituacao situacao={c.situacao} />
            </li>
          ))}
      </ul>

      {comAcoes ? <PlanoDeAcao criativos={criativos} /> : null}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <Mudancas criativos={comparados} melhorou />
        <Mudancas criativos={comparados} melhorou={false} />
      </div>

      <Comparativo criativos={comparados} />

      <details className="bg-card rounded-xl border p-4 text-sm">
        <summary className="cursor-pointer font-semibold">Como os criativos são avaliados</summary>
        <ul className="text-muted-foreground mt-3 list-disc space-y-1.5 pl-5">
          <li>
            Uma métrica melhora ou piora quando varia {percentual(LIMITES.variacao)} ou mais em relação ao período
            anterior.
          </li>
          <li>
            Volume mínimo nos dois períodos: {inteiro(LIMITES.impressoes)} impressões para CTR e CPM, {LIMITES.cliques}{" "}
            cliques para CPC e {LIMITES.conversoes} conversões para CPA. Em conversões, basta um dos períodos.
          </li>
          <li>
            A situação segue o CPA. Sem volume para o CPA, segue CTR, CPC, CPM e retenção do vídeo; o número de conversões
            não decide, porque acompanha a verba.
          </li>
          <li>
            As médias de comparação são dos outros criativos do cliente no período, separadas por tipo de conversão.
            Campanhas sem classificação não têm CPA.
          </li>
          <li>
            Anúncios desligados não recebem correções, apenas a sugestão de reaproveitar os que tiveram bom resultado. O
            status é o da última carga.
          </li>
          <li>São regras fixas sobre os números: confirme o contexto antes de mudar a verba.</li>
        </ul>
      </details>
    </div>
  );
}
