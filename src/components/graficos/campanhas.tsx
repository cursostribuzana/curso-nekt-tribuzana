"use client";

import { useId, useState } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";

import type { Campanha, PontoSemana } from "@/lib/cliente/calcular";
import { dinheiro, inteiro, numeroExato } from "@/lib/formato";
import { nomeDoTipo, PLATAFORMAS, type Plataforma } from "@/lib/midia";
import { DIAS_DA_SEMANA } from "@/lib/rotulos";

import { CaixaDeValores, eixo, numeroCurto, Quadro, reaisCurto, useSeriesOcultas, type Serie } from "./base";

const controle = "border-input bg-card h-8 rounded-md border px-2 text-sm";

function SeletorDeTipo({ tipos, tipo, mudar }: { tipos: string[]; tipo: string; mudar: (t: string) => void }) {
  const id = useId();
  if (tipos.length < 2) return null;
  return (
    <label htmlFor={id} className="text-muted-foreground flex items-center gap-1.5 text-xs">
      Conversões
      <select id={id} value={tipo} onChange={(e) => mudar(e.target.value)} className={controle}>
        {tipos.map((t) => (
          <option key={t} value={t}>
            {nomeDoTipo(t)}
          </option>
        ))}
      </select>
    </label>
  );
}

const nomeDaPlataforma = (p: string) => PLATAFORMAS[p as Plataforma]?.nome ?? p;

/** Cada ponto é uma campanha: investimento × custo por conversão; o tamanho são as conversões. */
export function GraficoDispersao({ campanhas }: { campanhas: Campanha[] }) {
  const comCpa = campanhas.filter((c) => c.cpa !== null);
  const tipos = [...new Set(comCpa.map((c) => c.tipo))];
  const [escolhido, setEscolhido] = useState(tipos[0]);
  const tipo = tipos.includes(escolhido) ? escolhido : tipos[0];
  const { ocultas, alternar } = useSeriesOcultas();
  const pontos = comCpa.filter((c) => c.tipo === tipo);

  const series: (Serie & { plataforma: string })[] = [
    { id: "google_ads", plataforma: "google_ads", nome: "Google Ads", cor: "--chart-atual", forma: "barra" },
    { id: "meta_ads", plataforma: "meta_ads", nome: "Meta Ads", cor: "--chart-linha", forma: "barra" },
  ];

  if (comCpa.length === 0) {
    return (
      <section className="bg-card rounded-xl border p-4">
        <h2 className="text-base font-bold">Investimento × custo por conversão</h2>
        <p className="text-muted-foreground py-10 text-center text-sm">
          O custo por conversão aparece depois que as campanhas forem classificadas por tipo.
        </p>
      </section>
    );
  }

  return (
    <Quadro
      titulo="Investimento × custo por conversão"
      descricao={`Cada círculo é uma campanha de ${nomeDoTipo(tipo).toLowerCase()}; quanto maior, mais conversões.`}
      series={series.filter((s) => pontos.some((p) => p.plataforma === s.plataforma))}
      ocultas={ocultas}
      alternar={alternar}
      controles={<SeletorDeTipo tipos={tipos} tipo={tipo} mudar={setEscolhido} />}
      tabela={{
        colunas: ["Campanha", "Investimento", "Custo por conversão", "Conversões"],
        linhas: pontos.map((c) => [c.nome, dinheiro(c.investimento), dinheiro(c.cpa), numeroExato(c.conversoes)]),
      }}
    >
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 300 }}>
        <ScatterChart margin={{ top: 12, right: 16, left: 0, bottom: 16 }}>
          <CartesianGrid stroke="var(--border)" />
          <XAxis
            type="number"
            dataKey="investimento"
            name="Investimento"
            {...eixo}
            tickFormatter={reaisCurto}
            label={{ value: "Investimento", position: "bottom", offset: 0, fill: "var(--muted-foreground)", fontSize: 11 }}
          />
          <YAxis type="number" dataKey="cpa" name="CPA" {...eixo} width={62} tickFormatter={reaisCurto} />
          <ZAxis type="number" dataKey="conversoes" range={[80, 600]} />
          <Tooltip
            content={({ active, payload }) => {
              const c = payload?.[0]?.payload as Campanha | undefined;
              if (!active || !c) return null;
              return (
                <CaixaDeValores
                  titulo={<span className="block max-w-64 break-all">{c.nome}</span>}
                  itens={[
                    { nome: "Plataforma", valor: nomeDaPlataforma(c.plataforma) },
                    { nome: "Investimento", valor: dinheiro(c.investimento) },
                    { nome: "Custo por conversão", valor: dinheiro(c.cpa) },
                    { nome: nomeDoTipo(c.tipo), valor: numeroExato(c.conversoes) },
                  ]}
                />
              );
            }}
          />
          {series.map((s) => (
            <Scatter
              key={s.id}
              name={s.nome}
              data={pontos.filter((p) => p.plataforma === s.plataforma)}
              fill={`var(${s.cor})`}
              fillOpacity={0.8}
              hide={ocultas.has(s.id)}
              isAnimationActive={false}
            />
          ))}
        </ScatterChart>
      </ResponsiveContainer>
    </Quadro>
  );
}

export function GraficoSemana({ pontos, tipos }: { pontos: PontoSemana[]; tipos: string[] }) {
  const [escolhido, setEscolhido] = useState(tipos[0]);
  const tipo = tipos.includes(escolhido) ? escolhido : tipos[0];
  const { ocultas, alternar } = useSeriesOcultas();
  const nome = tipo ? nomeDoTipo(tipo) : "Conversões";

  const dados = pontos.map((p) => ({
    dia: DIAS_DA_SEMANA[p.dia - 1],
    investimento: p.investimento,
    conversoes: tipo ? (p.conversoes[tipo] ?? 0) : 0,
  }));
  const series: Serie[] = [
    { id: "investimento", nome: "Investimento", cor: "--chart-atual", forma: "barra" },
    { id: "conversoes", nome, cor: "--chart-linha", forma: "linha" },
  ];

  return (
    <Quadro
      titulo="Desempenho por dia da semana"
      descricao="Soma do período: investimento (barras, à esquerda) e conversões (linha, à direita)."
      series={series}
      ocultas={ocultas}
      alternar={alternar}
      vazio={dados.every((d) => !d.investimento)}
      altura={260}
      controles={tipo ? <SeletorDeTipo tipos={tipos} tipo={tipo} mudar={setEscolhido} /> : null}
      tabela={{
        colunas: ["Dia", "Investimento", nome],
        linhas: dados.map((d) => [d.dia, dinheiro(d.investimento), inteiro(d.conversoes)]),
      }}
    >
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 260 }}>
        <ComposedChart data={dados} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="dia" {...eixo} />
          <YAxis yAxisId="reais" {...eixo} width={62} tickFormatter={reaisCurto} />
          <YAxis yAxisId="quantidade" orientation="right" {...eixo} width={48} allowDecimals={false} tickFormatter={numeroCurto} />
          <Tooltip
            cursor={{ fill: "var(--muted)", opacity: 0.6 }}
            content={({ active, payload }) => {
              const d = payload?.[0]?.payload as (typeof dados)[number] | undefined;
              if (!active || !d) return null;
              return (
                <CaixaDeValores
                  titulo={d.dia}
                  itens={[
                    { nome: "Investimento", valor: dinheiro(d.investimento) },
                    { nome, valor: numeroExato(d.conversoes) },
                  ]}
                />
              );
            }}
          />
          <Bar yAxisId="reais" dataKey="investimento" fill="var(--chart-atual)" radius={[3, 3, 0, 0]} maxBarSize={40} hide={ocultas.has("investimento")} isAnimationActive={false} />
          <Line yAxisId="quantidade" dataKey="conversoes" stroke="var(--chart-linha)" strokeWidth={2} dot hide={ocultas.has("conversoes")} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </Quadro>
  );
}
