"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { comParametros } from "@/lib/cliente/parametros";
import { dinheiro, inteiro, percentual, posicao } from "@/lib/formato";

import { CaixaDeValores, eixo, numeroCurto, Quadro, useSeriesOcultas, type Serie } from "./base";

export type Formato = "inteiro" | "percentual" | "posicao" | "dinheiro";

const FORMATOS: Record<Formato, (v: number | null) => string> = {
  inteiro,
  percentual,
  posicao,
  dinheiro,
};

export type Ponto = { data: string; rotulo: string; [serie: string]: string | number | null };

export type Medida = {
  id: string;
  nome: string;
  formato: Formato;
  series: Serie[];
  pontos: Ponto[];
  /** na posição do Google, 1 é o topo */
  inverter?: boolean;
};

/**
 * Evolução diária em linhas, com um único eixo. Havendo várias medidas, o
 * usuário escolhe qual ver. Clicar num dia filtra as tabelas.
 */
export function GraficoDeLinhas({
  titulo,
  descricao,
  medidas,
  dia,
}: {
  titulo: string;
  descricao: string;
  medidas: Medida[];
  dia: string | null;
}) {
  const router = useRouter();
  const caminho = usePathname();
  const consulta = useSearchParams();
  const { ocultas, alternar } = useSeriesOcultas();
  const [escolhida, setEscolhida] = useState(medidas[0].id);
  const medida = medidas.find((m) => m.id === escolhida) ?? medidas[0];
  const formatar = FORMATOS[medida.formato];
  const idMedida = useId();
  const idDia = useId();

  const semDados = medida.pontos.every((p) => medida.series.every((s) => !p[s.id]));
  const controle = "border-input bg-card h-8 rounded-md border px-2 text-sm";

  function filtrar(novo: string | null) {
    router.push(`${caminho}${comParametros(consulta.toString(), { dia: novo === dia ? null : novo })}`, {
      scroll: false,
    });
  }

  return (
    <Quadro
      titulo={titulo}
      descricao={descricao}
      series={medida.series}
      ocultas={ocultas}
      alternar={alternar}
      vazio={semDados}
      altura={260}
      controles={
        <>
          {medidas.length > 1 ? (
            <label htmlFor={idMedida} className="text-muted-foreground flex items-center gap-1.5 text-xs">
              Ver
              <select id={idMedida} value={medida.id} onChange={(e) => setEscolhida(e.target.value)} className={controle}>
                {medidas.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {semDados ? null : (
            <label htmlFor={idDia} className="text-muted-foreground flex items-center gap-1.5 text-xs">
              Dia das tabelas
              <select id={idDia} value={dia ?? ""} onChange={(e) => filtrar(e.target.value || null)} className={controle}>
                <option value="">Todos</option>
                {medida.pontos.map((p) => (
                  <option key={p.data} value={p.data}>
                    {p.rotulo}
                  </option>
                ))}
              </select>
            </label>
          )}
        </>
      }
      tabela={{
        colunas: ["Dia", ...medida.series.map((s) => s.nome)],
        linhas: medida.pontos.map((p) => [p.rotulo, ...medida.series.map((s) => formatar(p[s.id] as number | null))]),
      }}
    >
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 260 }}>
        <LineChart
          data={medida.pontos}
          margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          style={{ cursor: "pointer" }}
          onClick={(estado) => {
            const indice = Number(estado?.activeTooltipIndex);
            if (Number.isInteger(indice) && medida.pontos[indice]) filtrar(medida.pontos[indice].data);
          }}
        >
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="rotulo" {...eixo} minTickGap={14} />
          <YAxis
            {...eixo}
            width={54}
            reversed={medida.inverter}
            domain={medida.inverter ? ["auto", "auto"] : [0, "auto"]}
            tickFormatter={(v: number) =>
              medida.formato === "inteiro" ? numeroCurto(v) : FORMATOS[medida.formato](v)
            }
          />
          <Tooltip
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as Ponto | undefined;
              if (!active || !p) return null;
              return (
                <CaixaDeValores
                  titulo={p.rotulo}
                  itens={medida.series.map((s) => ({ nome: s.nome, valor: formatar(p[s.id] as number | null) }))}
                />
              );
            }}
          />
          {dia ? (
            <ReferenceLine x={medida.pontos.find((p) => p.data === dia)?.rotulo} stroke="var(--ring)" strokeWidth={2} />
          ) : null}
          {medida.series.map((s) => (
            <Line
              key={s.id}
              dataKey={s.id}
              stroke={`var(${s.cor})`}
              strokeWidth={2}
              strokeDasharray={s.forma === "tracejada" ? "4 4" : undefined}
              dot={medida.pontos.length <= 14}
              hide={ocultas.has(s.id)}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </Quadro>
  );
}
