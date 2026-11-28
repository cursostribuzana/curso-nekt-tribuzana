import { GraficoDispersao, GraficoSemana } from "@/components/graficos/campanhas";
import {
  desempenhoPorDiaDaSemana,
  investimentoPorTipo,
  montarCampanhas,
  tiposDoGrafico,
} from "@/lib/cliente/calcular";
import { consultarCampanhas, consultarDiaDaSemana, intervalos } from "@/lib/cliente/consultar";
import { dinheiro, percentual } from "@/lib/formato";
import { nomeDoTipo } from "@/lib/midia";

import type { PropsDeAba } from "./aba-midia";
import { SemDados } from "./comum";
import { TabelaCampanhas } from "./tabela-campanhas";
import { Ranking } from "./tabelas";

export async function AbaCampanhas({ clienteId, periodo, estado }: PropsDeAba) {
  const { atual } = intervalos(periodo);
  const [linhas, semana] = await Promise.all([
    consultarCampanhas(clienteId, atual, estado.plataforma),
    consultarDiaDaSemana(clienteId, atual, estado.plataforma),
  ]);
  if (linhas.length === 0) return <SemDados />;

  const campanhas = montarCampanhas(linhas);
  const distribuicao = investimentoPorTipo(campanhas);

  return (
    <div className="space-y-5">
      <GraficoDispersao campanhas={campanhas} />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Ranking campanhas={campanhas} />
        <section className="bg-card rounded-xl border p-4" aria-label="Investimento por tipo de conversão">
          <h2 className="mb-3 text-base font-bold">Investimento por tipo de conversão</h2>
          <ul className="space-y-3">
            {distribuicao.map((t) => (
              <li key={t.tipo} className="text-sm">
                <div className="flex justify-between gap-3">
                  <span>{nomeDoTipo(t.tipo)}</span>
                  <span className="font-semibold">
                    {dinheiro(t.investimento)} · {percentual(t.participacao)}
                  </span>
                </div>
                <div className="bg-muted mt-1 h-2 overflow-hidden rounded-full">
                  <div className="bg-chart-atual h-full rounded-full" style={{ width: `${(t.participacao ?? 0) * 100}%` }} />
                </div>
                <div className="text-muted-foreground mt-0.5 text-xs">
                  {t.campanhas === 1 ? "1 campanha" : `${t.campanhas} campanhas`}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <GraficoSemana pontos={desempenhoPorDiaDaSemana(semana)} tipos={tiposDoGrafico(semana)} />

      <TabelaCampanhas
        campanhas={campanhas}
        comPlataforma={!estado.plataforma}
        nomeDoArquivo={`campanhas-${clienteId}-${atual.inicio}-a-${atual.fim}.csv`}
      />
    </div>
  );
}
