/**
 * Datas do painel como texto "AAAA-MM-DD", no fuso de São Paulo.
 * As contas usam UTC para não sofrer com o fuso do servidor.
 */
export type DataISO = string;

const FUSO = "America/Sao_Paulo";
const DIA = 86_400_000;

const ms = (data: DataISO) => Date.parse(`${data}T00:00:00Z`);
const deMs = (valor: number) => new Date(valor).toISOString().slice(0, 10);

export function ehDataValida(texto: unknown): texto is DataISO {
  if (typeof texto !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const valor = ms(texto);
  return !Number.isNaN(valor) && deMs(valor) === texto;
}

export const somarDias = (data: DataISO, dias: number) => deMs(ms(data) + dias * DIA);

/** Quantidade de dias de um intervalo, contando as duas pontas. */
export const contarDias = (inicio: DataISO, fim: DataISO) => Math.round((ms(fim) - ms(inicio)) / DIA) + 1;

/** 1 = segunda … 7 = domingo */
export const diaDaSemana = (data: DataISO) => new Date(ms(data)).getUTCDay() || 7;

export const primeiroDiaDoMes = (data: DataISO) => `${data.slice(0, 7)}-01`;

export function diasNoMes(data: DataISO) {
  const [ano, mes] = data.split("-").map(Number);
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate();
}

export const ultimoDiaDoMes = (data: DataISO) => `${data.slice(0, 7)}-${String(diasNoMes(data)).padStart(2, "0")}`;

export const menorData = (a: DataISO, b: DataISO) => (a < b ? a : b);

/** Data de São Paulo para um instante. */
export function dataEmSaoPaulo(instante: Date | string): DataISO {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(instante));
}

export function horaEmSaoPaulo(instante: Date | string) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" }).format(
    new Date(instante),
  );
}

/** DD/MM/AAAA */
export const formatarData = (data: DataISO) => `${data.slice(8, 10)}/${data.slice(5, 7)}/${data.slice(0, 4)}`;

/** DD/MM */
export const formatarDiaMes = (data: DataISO) => `${data.slice(8, 10)}/${data.slice(5, 7)}`;
