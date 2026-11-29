"use client";

import { useState } from "react";

import { Sigla, Variacao } from "@/components/metricas";
import { Button } from "@/components/ui/button";
import {
  comparaveis,
  nomeDaAvaliacao,
  nomeDaChamada,
  nomeDoFormato,
  SITUACOES,
  type Criativo,
  type Metricas,
  type Situacao,
} from "@/lib/criativos/analise";
import { formatarData } from "@/lib/datas";
import { dinheiro, inteiro, percentual, variacao, type Sentido } from "@/lib/formato";
import { nomeDoTipo, SEM_CLASSIFICACAO } from "@/lib/midia";
import { nomeDoStatus } from "@/lib/rotulos";

import { LinkDoCriativo, Miniatura, SeloPrioridade, SeloSituacao, SeloStatus, TextoDaAcao } from "./pecas";

const POR_PAGINA = 12;

const ORDENS = {
  investimento: { rotulo: "Maior investimento", valor: (m: Metricas) => m.investimento, crescente: false },
  conversoes: { rotulo: "Mais conversões", valor: (m: Metricas) => m.conversoes, crescente: false },
  cpa: { rotulo: "Menor CPA", valor: (m: Metricas) => m.cpa, crescente: true },
  ctr: { rotulo: "Maior CTR", valor: (m: Metricas) => m.ctr, crescente: false },
  cpc: { rotulo: "Menor CPC", valor: (m: Metricas) => m.cpc, crescente: true },
} as const;

type Ordem = keyof typeof ORDENS;

function ordenar(criativos: Criativo[], ordem: Ordem) {
  const { valor, crescente } = ORDENS[ordem];
  return [...criativos].sort((a, b) => {
    const x = a.atual ? valor(a.atual) : null;
    const y = b.atual ? valor(b.atual) : null;
    // sem valor fica sempre no fim
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
    return crescente ? x - y : y - x;
  });
}

function Numero({
  rotulo,
  valor,
  comparacao,
}: {
  rotulo: React.ReactNode;
  valor: string;
  comparacao?: ReturnType<typeof variacao>;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground text-xs">{rotulo}</dt>
      <dd className="text-sm font-bold break-words">{valor}</dd>
      {comparacao && comparacao.texto !== "—" ? (
        <dd className="leading-4">
          <Variacao dados={comparacao} />
        </dd>
      ) : null}
    </div>
  );
}

function Numeros({ criativo }: { criativo: Criativo }) {
  const atual = criativo.atual!;
  const { anterior } = criativo;
  const pode = anterior ? comparaveis(atual, anterior) : null;
  // com pouco volume a variação aparece sem a cor de melhorou ou piorou
  const comparar = (campo: "investimento" | "impressoes" | "cliques" | "conversoes" | "ctr" | "cpc" | "cpm" | "cpa", sentido: Sentido, confiavel = true) =>
    anterior ? variacao(atual[campo], anterior[campo], confiavel ? sentido : "neutro") : undefined;
  const tipo = nomeDoTipo(criativo.tipo);

  return (
    <dl className="grid grid-cols-3 gap-x-3 gap-y-2.5">
      <Numero rotulo="Investimento" valor={dinheiro(atual.investimento)} comparacao={comparar("investimento", "neutro")} />
      <Numero
        rotulo={criativo.tipo === SEM_CLASSIFICACAO ? "Conversões" : tipo}
        valor={inteiro(atual.conversoes)}
        comparacao={comparar("conversoes", "maior", pode?.conversoes)}
      />
      <Numero rotulo={<Sigla nome="CPA" />} valor={dinheiro(atual.cpa)} comparacao={comparar("cpa", "menor", pode?.cpa)} />
      <Numero rotulo="Impressões" valor={inteiro(atual.impressoes)} comparacao={comparar("impressoes", "neutro")} />
      <Numero rotulo="Cliques" valor={inteiro(atual.cliques)} comparacao={comparar("cliques", "neutro")} />
      <Numero rotulo={<Sigla nome="CTR" />} valor={percentual(atual.ctr)} comparacao={comparar("ctr", "maior", pode?.ctr)} />
      <Numero rotulo={<Sigla nome="CPC" />} valor={dinheiro(atual.cpc)} comparacao={comparar("cpc", "menor", pode?.cpc)} />
      <Numero rotulo={<Sigla nome="CPM" />} valor={dinheiro(atual.cpm)} comparacao={comparar("cpm", "menor", pode?.cpm)} />
      <Numero rotulo="Engajamento" valor={percentual(atual.engajamento)} />
    </dl>
  );
}

function Retencao({ video }: { video: NonNullable<Metricas["video"]> }) {
  const pontos = [
    ["25%", video.p25],
    ["50%", video.p50],
    ["75%", video.p75],
    ["100%", video.p100],
  ] as const;
  return (
    <div className="space-y-1.5">
      <p className="text-muted-foreground text-xs">
        Retenção do vídeo · {inteiro(video.reproducoes)} reproduções · {inteiro(video.thruplay)} ThruPlays
      </p>
      <ul className="space-y-1">
        {pontos.map(([ponto, parte]) => (
          <li key={ponto} className="grid grid-cols-[2.75rem_1fr_3.25rem] items-center gap-2 text-xs">
            <span className="text-muted-foreground">{ponto}</span>
            <span className="bg-muted h-1.5 overflow-hidden rounded-full" aria-hidden="true">
              <span className="bg-chart-atual block h-full rounded-full" style={{ width: `${Math.min(parte ?? 0, 1) * 100}%` }} />
            </span>
            <span className="text-right font-semibold">{percentual(parte)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Avaliacoes({ criativo }: { criativo: Criativo }) {
  const itens = [
    ["qualidade", nomeDaAvaliacao(criativo.avaliacoes.qualidade)],
    ["engajamento", nomeDaAvaliacao(criativo.avaliacoes.engajamento)],
    ["conversão", nomeDaAvaliacao(criativo.avaliacoes.conversao)],
  ].filter(([, valor]) => valor !== null);
  if (itens.length === 0) return null;
  return (
    <p className="text-muted-foreground text-xs">
      Avaliação do Meta: {itens.map(([nome, valor]) => `${nome} ${valor}`).join(" · ")}
    </p>
  );
}

function Cartao({ criativo }: { criativo: Criativo }) {
  const { atual, acoes } = criativo;
  const [primeira, ...outras] = acoes;
  const destinoDaImagem = criativo.link?.url ?? criativo.imagem;
  const imagem = <Miniatura src={criativo.imagem} nome={criativo.nome} className="@container aspect-square w-full" />;

  return (
    <li className="bg-card flex flex-col overflow-hidden rounded-xl border">
      {destinoDaImagem && criativo.imagem ? (
        <a href={destinoDaImagem} target="_blank" rel="noopener noreferrer" tabIndex={-1}>
          {imagem}
        </a>
      ) : (
        imagem
      )}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <SeloStatus status={criativo.status} />
          <span className="rounded-full border px-2 py-0.5 text-xs font-semibold">
            {nomeDoFormato(criativo.formato)}
            {criativo.midias > 1 ? ` · ${criativo.midias} mídias` : ""}
          </span>
          {criativo.situacao ? <SeloSituacao situacao={criativo.situacao} /> : null}
        </div>

        <div className="min-w-0">
          <h3 className="text-sm font-bold break-words">{criativo.nome}</h3>
          <p className="text-muted-foreground mt-0.5 text-xs break-words">
            {criativo.campanha} › {criativo.conjunto}
          </p>
        </div>

        {criativo.titulo || criativo.texto || criativo.cta ? (
          <details className="text-sm">
            <summary className="text-ring cursor-pointer text-xs font-semibold">Texto do anúncio</summary>
            <div className="mt-2 space-y-1.5">
              {criativo.titulo ? <p className="font-semibold break-words">{criativo.titulo}</p> : null}
              {criativo.texto ? <p className="break-words whitespace-pre-line">{criativo.texto}</p> : null}
              {criativo.cta ? <p className="text-muted-foreground text-xs">Botão: {nomeDaChamada(criativo.cta)}</p> : null}
            </div>
          </details>
        ) : null}

        {atual ? (
          <>
            <Numeros criativo={criativo} />
            {atual.video ? <Retencao video={atual.video} /> : null}
            <Avaliacoes criativo={criativo} />
          </>
        ) : (
          <p className="bg-muted text-muted-foreground rounded-lg px-3 py-3 text-sm">
            Sem veiculação neste período.
            {criativo.ultimaData && criativo.primeiraData
              ? ` Veiculou entre ${formatarData(criativo.primeiraData)} e ${formatarData(criativo.ultimaData)}.`
              : ""}
          </p>
        )}

        {primeira ? (
          <div className="space-y-1.5 border-t pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <SeloPrioridade prioridade={primeira.prioridade} />
              <p className="text-sm font-semibold">{primeira.titulo}</p>
            </div>
            <details>
              <summary className="text-ring cursor-pointer text-xs font-semibold">
                Onde e como agir{outras.length > 0 ? ` (mais ${outras.length} em Desempenho)` : ""}
              </summary>
              <div className="mt-2">
                <TextoDaAcao acao={primeira} />
              </div>
            </details>
          </div>
        ) : null}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          <LinkDoCriativo criativo={criativo} />
          {criativo.destino ? (
            <a
              href={criativo.destino}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground text-xs underline underline-offset-2"
            >
              Página de destino
              <span className="sr-only"> de {criativo.nome} (abre em nova aba)</span>
            </a>
          ) : null}
        </div>
      </div>
    </li>
  );
}

export function GaleriaDeCriativos({ criativos }: { criativos: Criativo[] }) {
  const noPeriodo = criativos.filter((c) => c.atual);
  const [todos, setTodos] = useState(noPeriodo.length === 0);
  const [status, setStatus] = useState("");
  const [formato, setFormato] = useState("");
  const [situacao, setSituacao] = useState("");
  const [ordem, setOrdem] = useState<Ordem>("investimento");
  const [visiveis, setVisiveis] = useState(POR_PAGINA);

  const base = todos ? criativos : noPeriodo;
  const unicos = <T extends string>(itens: T[]) => [...new Set(itens)];
  const filtrados = ordenar(
    base.filter(
      (c) =>
        (!status || c.status === status) &&
        (!formato || c.formato === formato) &&
        (!situacao || c.situacao === situacao),
    ),
    ordem,
  );

  const controle = "border-input bg-card text-foreground h-9 rounded-md border px-2 text-sm";
  const filtro = (rotulo: string, valor: string, mudar: (v: string) => void, opcoes: [string, string][]) => (
    <label className="text-muted-foreground flex items-center gap-2 text-sm">
      {rotulo}
      <select value={valor} onChange={(e) => mudar(e.target.value)} className={controle}>
        {opcoes.map(([v, nome]) => (
          <option key={v} value={v}>
            {nome}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <section className="space-y-3" aria-label="Galeria de criativos">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-muted-foreground mr-auto text-sm" role="status">
          {filtrados.length === 1 ? "1 criativo" : `${filtrados.length} criativos`}
        </p>
        {filtro("Mostrar", todos ? "todos" : "periodo", (v) => setTodos(v === "todos"), [
          ["periodo", "Com veiculação no período"],
          ["todos", "Todos"],
        ])}
        {filtro("Status", status, setStatus, [
          ["", "Todos"],
          ...unicos(criativos.map((c) => c.status)).map((s): [string, string] => [s, nomeDoStatus(s)]),
        ])}
        {filtro("Formato", formato, setFormato, [
          ["", "Todos"],
          ...unicos(criativos.map((c) => c.formato)).map((f): [string, string] => [f, nomeDoFormato(f)]),
        ])}
        {filtro("Situação", situacao, setSituacao, [
          ["", "Todas"],
          ...unicos(criativos.map((c) => c.situacao).filter((s): s is Situacao => s !== null)).map(
            (s): [string, string] => [s, SITUACOES[s]],
          ),
        ])}
        {filtro("Ordem", ordem, (v) => setOrdem(v as Ordem), Object.entries(ORDENS).map(([v, o]): [string, string] => [v, o.rotulo]))}
      </div>

      {filtrados.length === 0 ? (
        <p className="bg-card text-muted-foreground rounded-xl border p-10 text-center text-sm">
          {base.length === 0
            ? "Nenhum criativo veiculou neste período. Escolha “Todos” em “Mostrar” ou mude as datas."
            : "Nenhum criativo com esses filtros."}
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtrados.slice(0, visiveis).map((c) => (
            <Cartao key={c.id} criativo={c} />
          ))}
        </ul>
      )}

      {filtrados.length > visiveis ? (
        <div className="flex items-center justify-center gap-3">
          <span className="text-muted-foreground text-xs">
            Mostrando {visiveis} de {filtrados.length}
          </span>
          <Button variant="outline" size="sm" onClick={() => setVisiveis(visiveis + POR_PAGINA)}>
            Mostrar mais
          </Button>
        </div>
      ) : null}
    </section>
  );
}
