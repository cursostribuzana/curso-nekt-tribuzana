/** Relatórios cobrem só meses completos ou semanas de segunda a domingo. */
import {
  diaDaSemana,
  formatarData,
  formatarDiaMes,
  primeiroDiaDoMes,
  somarDias,
  ultimoDiaDoMes,
  type DataISO,
} from "@/lib/datas";

export type TipoDeRelatorio = "mensal" | "semanal";

export const NOME_DO_TIPO: Record<TipoDeRelatorio, string> = { mensal: "Mensal", semanal: "Semanal" };

const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];
const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

const numeroDoMes = (d: DataISO) => Number(d.slice(5, 7)) - 1;

/** "outubro de 2026" */
export const rotuloDoMes = (inicio: DataISO) => `${MESES[numeroDoMes(inicio)]} de ${inicio.slice(0, 4)}`;

/** "19 a 25 out 2026" ou "28 set a 04 out 2026" */
export function rotuloDaSemana(inicio: DataISO, fim: DataISO) {
  const dia = (d: DataISO) => d.slice(8, 10);
  const mesDoInicio = numeroDoMes(inicio) !== numeroDoMes(fim) ? ` ${MESES_CURTOS[numeroDoMes(inicio)]}` : "";
  return `${dia(inicio)}${mesDoInicio} a ${dia(fim)} ${MESES_CURTOS[numeroDoMes(fim)]} ${fim.slice(0, 4)}`;
}

export type Intervalo = { inicio: DataISO; fim: DataISO };

export type PeriodoDoRelatorio = Intervalo & {
  tipo: TipoDeRelatorio;
  rotulo: string;
  anterior: Intervalo;
  rotuloAnterior: string;
};

function intervaloAnterior(tipo: TipoDeRelatorio, inicio: DataISO): Intervalo {
  if (tipo === "semanal") return { inicio: somarDias(inicio, -7), fim: somarDias(inicio, -1) };
  const fim = somarDias(inicio, -1);
  return { inicio: primeiroDiaDoMes(fim), fim };
}

/** Monta o período a partir do primeiro dia (dia 1 do mês ou segunda-feira). */
export function periodoDoRelatorio(tipo: TipoDeRelatorio, inicio: DataISO): PeriodoDoRelatorio {
  const fim = tipo === "mensal" ? ultimoDiaDoMes(inicio) : somarDias(inicio, 6);
  const anterior = intervaloAnterior(tipo, inicio);
  const rotular = (i: Intervalo) => (tipo === "mensal" ? rotuloDoMes(i.inicio) : rotuloDaSemana(i.inicio, i.fim));
  return { tipo, inicio, fim, rotulo: rotular({ inicio, fim }), anterior, rotuloAnterior: rotular(anterior) };
}

/** Só períodos que já terminaram, do mais recente para o mais antigo. */
export function periodosDisponiveis(tipo: TipoDeRelatorio, hoje: DataISO, quantidade = 12) {
  let inicio =
    tipo === "mensal"
      ? primeiroDiaDoMes(somarDias(primeiroDiaDoMes(hoje), -1))
      : somarDias(hoje, 1 - diaDaSemana(hoje) - 7);

  return Array.from({ length: quantidade }, () => {
    const periodo = periodoDoRelatorio(tipo, inicio);
    inicio = periodo.anterior.inicio;
    return periodo;
  });
}

/** Inícios das semanas do comparativo, da mais antiga para a do relatório. */
export const semanasAte = (inicio: DataISO, quantidade: number) =>
  Array.from({ length: quantidade }, (_, i) => {
    const segunda = somarDias(inicio, -7 * (quantidade - 1 - i));
    return { inicio: segunda, fim: somarDias(segunda, 6) };
  });

export const rotuloCurtoDaSemana = (i: Intervalo) => `${formatarDiaMes(i.inicio)}–${formatarDiaMes(i.fim)}`;

export const periodoPorExtenso = (i: Intervalo) => `${formatarData(i.inicio)} a ${formatarData(i.fim)}`;
