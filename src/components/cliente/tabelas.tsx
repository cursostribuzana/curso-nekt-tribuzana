"use client";

/** Tabelas das abas Campanhas, Site, Busca orgânica e Relatórios. */
import { Download } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Sigla } from "@/components/metricas";
import { Tabela, Truncado, type Coluna } from "@/components/tabela";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Campanha } from "@/lib/cliente/calcular";
import { formatarData } from "@/lib/datas";
import { dinheiro, dividir, duracao, inteiro, numeroExato, percentual, posicao } from "@/lib/formato";
import { nomeDoTipo, PLATAFORMAS, type Plataforma } from "@/lib/midia";
import { nomeDoDispositivo, nomeDoPais } from "@/lib/rotulos";

const texto = <T,>(id: string, titulo: string, ler: (l: T) => string, longo = false): Coluna<T> => ({
  id,
  titulo,
  nome: titulo,
  esquerda: true,
  valor: ler,
  mostrar: (l) => (longo ? <Truncado texto={ler(l)} /> : ler(l)),
});

const numero = <T,>(
  id: string,
  nome: string,
  ler: (l: T) => number | null,
  formato: (v: number | null) => string = inteiro,
  titulo: React.ReactNode = nome,
): Coluna<T> => ({ id, titulo, nome, valor: ler, mostrar: (l) => formato(ler(l)) });

// ---------- Campanhas ----------
type Medida = "conversoes" | "investimento" | "cpa";

export function Ranking({ campanhas }: { campanhas: Campanha[] }) {
  const [medida, setMedida] = useState<Medida>("investimento");
  const tipos = [...new Set(campanhas.filter((c) => c.disponivel).map((c) => c.tipo))];
  const [escolhido, setEscolhido] = useState("");
  // conversões e CPA só se comparam dentro de um mesmo tipo
  const precisaDeTipo = medida !== "investimento";
  const tipo = tipos.includes(escolhido) ? escolhido : tipos[0];

  const lista = campanhas
    .filter((c) => (precisaDeTipo ? c.tipo === tipo && c.disponivel : true))
    .filter((c) => c[medida] !== null && (c[medida] ?? 0) > 0)
    // no custo por conversão, o menor é o melhor
    .sort((a, b) => (medida === "cpa" ? a.cpa! - b.cpa! : (b[medida] ?? 0) - (a[medida] ?? 0)))
    .slice(0, 10);

  const maior = Math.max(0, ...lista.map((c) => c[medida] ?? 0));
  const formato = medida === "conversoes" ? numeroExato : dinheiro;
  const controle = "border-input bg-card h-8 rounded-md border px-2 text-sm";

  return (
    <section className="bg-card rounded-xl border p-4" aria-label="Ranking de campanhas">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <h2 className="mr-auto text-base font-bold">Ranking de campanhas</h2>
        <label className="text-muted-foreground flex items-center gap-1.5 text-xs">
          Por
          <select value={medida} onChange={(e) => setMedida(e.target.value as Medida)} className={controle}>
            <option value="investimento">Investimento</option>
            <option value="conversoes">Conversões</option>
            <option value="cpa">Menor custo por conversão</option>
          </select>
        </label>
        {precisaDeTipo && tipos.length > 1 ? (
          <label className="text-muted-foreground flex items-center gap-1.5 text-xs">
            Tipo
            <select value={tipo} onChange={(e) => setEscolhido(e.target.value)} className={controle}>
              {tipos.map((t) => (
                <option key={t} value={t}>
                  {nomeDoTipo(t)}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      {lista.length === 0 ? (
        <p className="text-muted-foreground py-6 text-center text-sm">
          {medida === "cpa" ? "Classifique as campanhas para ver o custo por conversão." : "Sem dados neste período."}
        </p>
      ) : (
        <ol className="space-y-2.5">
          {lista.map((c, i) => (
            <li key={c.id} className="text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate" title={c.nome}>
                  <span className="text-muted-foreground">{i + 1}. </span>
                  {c.nome}
                </span>
                <span className="font-semibold whitespace-nowrap">{formato(c[medida])}</span>
              </div>
              <div className="bg-muted mt-1 h-1.5 overflow-hidden rounded-full">
                <div className="bg-chart-atual h-full rounded-full" style={{ width: `${((c[medida] ?? 0) / maior) * 100}%` }} />
              </div>
              <div className="text-muted-foreground mt-0.5 text-xs">
                {PLATAFORMAS[c.plataforma as Plataforma]?.nome} · {nomeDoTipo(c.tipo)}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

// ---------- Site ----------
type Origem = { origem_midia: string; sessoes: number; sessoes_engajadas: number };

export function TabelaOrigens({ linhas }: { linhas: Origem[] }) {
  return (
    <Tabela
      compacta
      legenda="Principais origens e mídias"
      linhas={linhas}
      chave={(l) => l.origem_midia}
      ordemInicial={{ id: "sessoes", crescente: false }}
      colunas={[
        texto("origem", "Origem / mídia", (l: Origem) => l.origem_midia, true),
        numero("sessoes", "Sessões", (l: Origem) => l.sessoes),
        numero("engajamento", "Engajamento", (l: Origem) => dividir(l.sessoes_engajadas, l.sessoes), percentual),
      ]}
    />
  );
}

type OrigemDeGrupo = { grupo: string; origem: string; midia: string; sessoes: number; sessoes_engajadas: number };

const GRUPOS: Record<string, string> = { pago: "Pago", organico: "Orgânico", outros: "Outros" };

export function TabelaGrupos({ linhas }: { linhas: OrigemDeGrupo[] }) {
  const [grupo, setGrupo] = useState("pago");
  const [busca, setBusca] = useState("");
  const termo = busca.trim().toLowerCase();
  const filtradas = linhas.filter(
    (l) => (!grupo || l.grupo === grupo) && `${l.origem} / ${l.midia}`.toLowerCase().includes(termo),
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Grupo de tráfego" className="bg-muted inline-flex rounded-lg p-1">
          {[["pago", "Pago"], ["organico", "Orgânico"], ["outros", "Outros"], ["", "Todos"]].map(([valor, rotulo]) => (
            <button
              key={rotulo}
              type="button"
              aria-pressed={grupo === valor}
              onClick={() => setGrupo(valor)}
              className="text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium aria-pressed:shadow-sm"
            >
              {rotulo}
            </button>
          ))}
        </div>
        <Input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Filtrar origem ou mídia" aria-label="Filtrar origem ou mídia" className="h-9 w-full sm:ml-auto sm:w-64" />
      </div>
      <Tabela
        key={`${grupo}-${termo}`}
        legenda="Origens e mídias por grupo"
        linhas={filtradas}
        chave={(l) => `${l.grupo}|${l.origem}|${l.midia}`}
        ordemInicial={{ id: "sessoes", crescente: false }}
        porPagina={10}
        vazio={linhas.length ? "Nenhuma origem com esses filtros." : "Sem dados neste período."}
        colunas={[
          texto("origem", "Origem", (l: OrigemDeGrupo) => l.origem, true),
          texto("midia", "Mídia", (l: OrigemDeGrupo) => l.midia),
          texto("grupo", "Grupo", (l: OrigemDeGrupo) => GRUPOS[l.grupo]),
          numero("sessoes", "Sessões", (l: OrigemDeGrupo) => l.sessoes),
          numero("engajamento", "Engajamento", (l: OrigemDeGrupo) => dividir(l.sessoes_engajadas, l.sessoes), percentual),
        ]}
      />
    </div>
  );
}

type Entrada = { landing_page: string; sessoes: number; novos_usuarios: number; eventos_chave: number; sessoes_engajadas: number };

export function TabelaPaginasDeEntrada({ linhas }: { linhas: Entrada[] }) {
  return (
    <Tabela
      legenda="Páginas de entrada"
      linhas={linhas}
      chave={(l) => l.landing_page}
      ordemInicial={{ id: "sessoes", crescente: false }}
      porPagina={10}
      colunas={[
        texto("pagina", "Página de entrada", (l: Entrada) => l.landing_page || "(não informada)", true),
        numero("sessoes", "Sessões", (l: Entrada) => l.sessoes),
        numero("novos", "Novos usuários", (l: Entrada) => l.novos_usuarios),
        numero("chave", "Eventos-chave", (l: Entrada) => l.eventos_chave),
        numero("engajamento", "Engajamento", (l: Entrada) => dividir(l.sessoes_engajadas, l.sessoes), percentual),
      ]}
    />
  );
}

type Dispositivo = { categoria: string; sessoes: number; sessoes_engajadas: number; duracao_total_seg: number };

export function TabelaDispositivos({ linhas }: { linhas: Dispositivo[] }) {
  const total = linhas.reduce((s, l) => s + l.sessoes, 0);
  return (
    <Tabela
      compacta
      legenda="Dispositivos"
      linhas={linhas}
      chave={(l) => l.categoria}
      ordemInicial={{ id: "sessoes", crescente: false }}
      colunas={[
        texto("categoria", "Dispositivo", (l: Dispositivo) => nomeDoDispositivo(l.categoria)),
        numero("sessoes", "Sessões", (l: Dispositivo) => l.sessoes),
        numero("parte", "Participação", (l: Dispositivo) => dividir(l.sessoes, total), percentual),
        numero("engajamento", "Engajamento", (l: Dispositivo) => dividir(l.sessoes_engajadas, l.sessoes), percentual),
        numero("duracao", "Duração média", (l: Dispositivo) => dividir(l.duracao_total_seg, l.sessoes), duracao),
      ]}
    />
  );
}

type Cidade = { cidade: string; regiao: string; pais: string; sessoes: number; novos_usuarios: number };

export function TabelaCidades({ linhas }: { linhas: Cidade[] }) {
  return (
    <Tabela
      legenda="Cidades"
      linhas={linhas}
      chave={(l) => `${l.cidade}|${l.regiao}|${l.pais}`}
      ordemInicial={{ id: "sessoes", crescente: false }}
      porPagina={10}
      colunas={[
        texto("cidade", "Cidade", (l: Cidade) => l.cidade || "(não informada)"),
        texto("regiao", "Região", (l: Cidade) => `${l.regiao} · ${l.pais}`),
        numero("sessoes", "Sessões", (l: Cidade) => l.sessoes),
        numero("novos", "Novos usuários", (l: Cidade) => l.novos_usuarios),
      ]}
    />
  );
}

// ---------- Busca orgânica ----------
type Busca = { cliques: number; impressoes: number; posicao_x_impressoes: number };

const colunasDeBusca = <T extends Busca>(): Coluna<T>[] => [
  numero("cliques", "Cliques", (l: T) => l.cliques),
  numero("impressoes", "Impressões", (l: T) => l.impressoes),
  numero("ctr", "CTR", (l: T) => dividir(l.cliques, l.impressoes), percentual, <Sigla nome="CTR" />),
  numero("posicao", "Posição média", (l: T) => dividir(l.posicao_x_impressoes, l.impressoes), posicao),
];

function TabelaDeBusca<T extends Busca>({ legenda, primeira, linhas, chave }: { legenda: string; primeira: Coluna<T>; linhas: T[]; chave: (l: T) => string }) {
  return (
    <Tabela
      compacta
      legenda={legenda}
      linhas={linhas}
      chave={chave}
      ordemInicial={{ id: "cliques", crescente: false }}
      porPagina={10}
      colunas={[primeira, ...colunasDeBusca<T>()]}
    />
  );
}

export function TabelaConsultas({ linhas }: { linhas: (Busca & { consulta: string })[] }) {
  return <TabelaDeBusca legenda="Principais buscas" linhas={linhas} chave={(l) => l.consulta} primeira={texto<Busca & { consulta: string }>("consulta", "Busca", (l) => l.consulta, true)} />;
}

export function TabelaPaginasDaBusca({ linhas }: { linhas: (Busca & { pagina: string })[] }) {
  return <TabelaDeBusca legenda="Principais páginas" linhas={linhas} chave={(l) => l.pagina} primeira={texto<Busca & { pagina: string }>("pagina", "Página", (l) => l.pagina, true)} />;
}

export function TabelaDispositivosDaBusca({ linhas }: { linhas: (Busca & { dispositivo: string })[] }) {
  return <TabelaDeBusca legenda="Dispositivos na busca" linhas={linhas} chave={(l) => l.dispositivo} primeira={texto<Busca & { dispositivo: string }>("dispositivo", "Dispositivo", (l) => nomeDoDispositivo(l.dispositivo))} />;
}

export function TabelaPaises({ linhas }: { linhas: (Busca & { pais_codigo: string })[] }) {
  return <TabelaDeBusca legenda="Países na busca" linhas={linhas} chave={(l) => l.pais_codigo} primeira={texto<Busca & { pais_codigo: string }>("pais", "País", (l) => nomeDoPais(l.pais_codigo))} />;
}

// ---------- Relatórios ----------
export type Relatorio = {
  id: string;
  tipo: string;
  periodo_inicio: string;
  periodo_fim: string;
  status: string;
  criado_por_nome: string;
  criado_em: string;
  download: string | null;
};

export function TabelaRelatorios({ linhas }: { linhas: (Relatorio & { criadoEm: string })[] }) {
  type Linha = (typeof linhas)[number];
  return (
    <Tabela
      legenda="Histórico de relatórios"
      linhas={linhas}
      chave={(l) => l.id}
      vazio="Nenhum relatório gerado ainda."
      colunas={[
        { id: "periodo", titulo: "Período", nome: "Período", esquerda: true, valor: (l: Linha) => l.periodo_inicio, mostrar: (l: Linha) => `${formatarData(l.periodo_inicio)} a ${formatarData(l.periodo_fim)}` },
        texto("tipo", "Tipo", (l: Linha) => (l.tipo === "mensal" ? "Mensal" : "Semanal")),
        texto("autor", "Autor", (l: Linha) => l.criado_por_nome),
        { id: "data", titulo: "Gerado em", nome: "Data", esquerda: true, valor: (l: Linha) => l.criado_em, mostrar: (l: Linha) => l.criadoEm },
        texto("status", "Situação", (l: Linha) => (l.status === "final" ? "Final" : "Rascunho")),
        {
          id: "arquivo",
          titulo: "Arquivo",
          nome: "Arquivo",
          mostrar: (l: Linha) => (
            <span className="inline-flex gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href={`/relatorios/${l.id}`}>{l.status === "final" ? "Abrir" : "Continuar"}</Link>
              </Button>
              {l.download ? (
                <Button asChild variant="outline" size="sm">
                  <a href={l.download}>
                    <Download aria-hidden="true" />
                    Baixar PDF
                  </a>
                </Button>
              ) : null}
            </span>
          ),
        },
      ]}
    />
  );
}
