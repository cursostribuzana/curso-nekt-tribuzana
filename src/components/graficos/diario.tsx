"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { PontoDiario } from "@/lib/cliente/calcular";
import { comParametros } from "@/lib/cliente/parametros";
import type { DataISO } from "@/lib/datas";
import { dinheiro, inteiro, numeroExato } from "@/lib/formato";
import { nomeDoTipo } from "@/lib/midia";

import { CaixaDeValores, eixo, numeroCurto, Quadro, reaisCurto, useSeriesOcultas, type Serie } from "./base";

/**
 * Investimento (barras, eixo da esquerda) × conversões de um tipo (linha, eixo
 * da direita), com o período anterior. Clicar num dia filtra as tabelas.
 */
export function GraficoDiario({
  pontos,
  tipos,
  dia,
  descricao,
  filtraTabelas,
}: {
  pontos: PontoDiario[];
  /** do mais volumoso para o menos */
  tipos: string[];
  dia: DataISO | null;
  descricao: string;
  filtraTabelas: boolean;
}) {
  const router = useRouter();
  const caminho = usePathname();
  const consulta = useSearchParams();
  const [carregando, iniciar] = useTransition();
  const { ocultas, alternar } = useSeriesOcultas();
  const [escolhido, setEscolhido] = useState(tipos[0]);
  const tipo = tipos.includes(escolhido) ? escolhido : tipos[0];
  const idTipo = useId();
  const idDia = useId();

  const nome = tipo ? nomeDoTipo(tipo) : "Conversões";
  const series: Serie[] = [
    { id: "investimento", nome: "Investimento", cor: "--chart-atual", forma: "barra" },
    { id: "investimentoAnterior", nome: "Investimento anterior", cor: "--chart-anterior", forma: "barra" },
    { id: "conversoes", nome, cor: "--chart-linha", forma: "linha" },
    { id: "conversoesAnteriores", nome: `${nome} (anterior)`, cor: "--chart-eixo", forma: "tracejada" },
  ];

  const dados = pontos.map((p) => ({
    ...p,
    conversoes: p.investimento === null || !tipo ? null : (p.conversoes[tipo] ?? 0),
    conversoesAnteriores: p.rotuloAnterior === null || !tipo ? null : (p.conversoesAnteriores[tipo] ?? 0),
  }));
  const semDados = pontos.every((p) => !p.investimento && !p.investimentoAnterior);

  function filtrar(novo: DataISO | null) {
    iniciar(() =>
      router.push(`${caminho}${comParametros(consulta.toString(), { dia: novo === dia ? null : novo })}`, {
        scroll: false,
      }),
    );
  }

  const controle = "border-input bg-card h-8 rounded-md border px-2 text-sm";

  return (
    <Quadro
      titulo="Investimento e conversões por dia"
      descricao={descricao}
      series={series}
      ocultas={ocultas}
      alternar={alternar}
      vazio={semDados}
      controles={
        <>
          {tipos.length > 1 ? (
            <label htmlFor={idTipo} className="text-muted-foreground flex items-center gap-1.5 text-xs">
              Conversões
              <select id={idTipo} value={tipo} onChange={(e) => setEscolhido(e.target.value)} className={controle}>
                {tipos.map((t) => (
                  <option key={t} value={t}>
                    {nomeDoTipo(t)}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {filtraTabelas && !semDados ? (
            <label htmlFor={idDia} className="text-muted-foreground flex items-center gap-1.5 text-xs">
              Dia das tabelas
              <select
                id={idDia}
                value={dia ?? ""}
                aria-busy={carregando}
                onChange={(e) => filtrar(e.target.value || null)}
                className={controle}
              >
                <option value="">Todos</option>
                {pontos.map((p) => (
                  <option key={p.data} value={p.data}>
                    {p.rotulo}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </>
      }
      tabela={{
        colunas: ["Dia", "Investimento", "Anterior", nome, `${nome} (anterior)`],
        linhas: dados.map((p) => [
          p.rotulo,
          dinheiro(p.investimento),
          dinheiro(p.investimentoAnterior),
          inteiro(p.conversoes),
          inteiro(p.conversoesAnteriores),
        ]),
      }}
    >
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 300 }}>
        <ComposedChart
          data={dados}
          margin={{ top: 18, right: 0, left: 0, bottom: 0 }}
          barGap={2}
          style={filtraTabelas ? { cursor: "pointer" } : undefined}
          onClick={(estado) => {
            const indice = Number(estado?.activeTooltipIndex);
            if (filtraTabelas && Number.isInteger(indice) && dados[indice]) filtrar(dados[indice].data);
          }}
        >
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="rotulo" {...eixo} minTickGap={14} />
          <YAxis
            yAxisId="reais"
            {...eixo}
            width={62}
            tickFormatter={reaisCurto}
            label={{ value: "Investimento", position: "top", offset: 8, dx: 12, fill: "var(--muted-foreground)", fontSize: 11 }}
          />
          <YAxis
            yAxisId="quantidade"
            orientation="right"
            {...eixo}
            width={62}
            allowDecimals={false}
            tickFormatter={numeroCurto}
            label={{ value: "Conversões", position: "top", offset: 8, dx: -8, fill: "var(--muted-foreground)", fontSize: 11 }}
          />
          <Tooltip
            cursor={{ fill: "var(--muted)", opacity: 0.6 }}
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as (typeof dados)[number] | undefined;
              if (!active || !p) return null;
              return (
                <CaixaDeValores
                  titulo={
                    <>
                      {p.rotulo}
                      {p.rotuloAnterior ? (
                        <span className="text-muted-foreground font-normal"> × {p.rotuloAnterior}</span>
                      ) : null}
                    </>
                  }
                  itens={[
                    { nome: "Investimento", valor: dinheiro(p.investimento) },
                    { nome: "Investimento anterior", valor: dinheiro(p.investimentoAnterior), secundario: true },
                    { nome, valor: numeroExato(p.conversoes) },
                    { nome: `${nome} (anterior)`, valor: numeroExato(p.conversoesAnteriores), secundario: true },
                  ]}
                />
              );
            }}
          />
          {dia ? (
            <ReferenceLine
              yAxisId="reais"
              x={dados.find((p) => p.data === dia)?.rotulo}
              stroke="var(--ring)"
              strokeWidth={2}
            />
          ) : null}
          <Bar yAxisId="reais" dataKey="investimentoAnterior" fill="var(--chart-anterior)" radius={[3, 3, 0, 0]} maxBarSize={18} hide={ocultas.has("investimentoAnterior")} isAnimationActive={false} />
          <Bar yAxisId="reais" dataKey="investimento" fill="var(--chart-atual)" radius={[3, 3, 0, 0]} maxBarSize={18} hide={ocultas.has("investimento")} isAnimationActive={false} />
          <Line yAxisId="quantidade" dataKey="conversoesAnteriores" stroke="var(--chart-eixo)" strokeWidth={2} strokeDasharray="4 4" dot={false} hide={ocultas.has("conversoesAnteriores")} isAnimationActive={false} />
          <Line yAxisId="quantidade" dataKey="conversoes" stroke="var(--chart-linha)" strokeWidth={2} dot={dados.length <= 14} hide={ocultas.has("conversoes")} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </Quadro>
  );
}
