import {
  contarDias,
  diaDaSemana,
  diasNoMes,
  ehDataValida,
  primeiroDiaDoMes,
  somarDias,
  ultimoDiaDoMes,
  type DataISO,
} from "./datas";

export const PRESETS = [
  { id: "7d", rotulo: "Últimos 7 dias" },
  { id: "14d", rotulo: "Últimos 14 dias" },
  { id: "28d", rotulo: "Últimos 28 dias" },
  { id: "esta-semana", rotulo: "Esta semana" },
  { id: "semana-passada", rotulo: "Semana passada" },
  { id: "este-mes", rotulo: "Este mês" },
  { id: "mes-passado", rotulo: "Mês passado" },
] as const;

export type PresetId = (typeof PRESETS)[number]["id"];

export type Periodo = {
  inicio: DataISO;
  fim: DataISO;
  comparacaoInicio: DataISO;
  comparacaoFim: DataISO;
  preset: PresetId | "personalizado";
  rotulo: string;
};

type Intervalo = { inicio: DataISO; fim: DataISO; preset: PresetId };

const LIMITE_DIAS = 366;

/** Datas de um atalho. Os dados são sempre D-1, então todo período termina até ontem. */
export function intervaloDoPreset(preset: PresetId, hoje: DataISO): Intervalo {
  const ontem = somarDias(hoje, -1);
  const segunda = somarDias(hoje, 1 - diaDaSemana(hoje));

  switch (preset) {
    case "7d":
      return { preset, inicio: somarDias(ontem, -6), fim: ontem };
    case "14d":
      return { preset, inicio: somarDias(ontem, -13), fim: ontem };
    case "28d":
      return { preset, inicio: somarDias(ontem, -27), fim: ontem };
    case "esta-semana":
      // na segunda-feira ainda não há dias: mostra a semana anterior completa
      if (segunda === hoje) return intervaloDoPreset("semana-passada", hoje);
      return { preset, inicio: segunda, fim: ontem };
    case "semana-passada":
      return { preset, inicio: somarDias(segunda, -7), fim: somarDias(segunda, -1) };
    case "este-mes":
      // no dia 1 ainda não há dias: mostra o mês anterior completo
      if (primeiroDiaDoMes(hoje) === hoje) return intervaloDoPreset("mes-passado", hoje);
      return { preset, inicio: primeiroDiaDoMes(hoje), fim: ontem };
    case "mes-passado": {
      const fim = somarDias(primeiroDiaDoMes(hoje), -1);
      return { preset, inicio: primeiroDiaDoMes(fim), fim };
    }
  }
}

/** "Este mês" e "Esta semana" só valem quando as datas têm esse formato. */
function presetQueMudaComparacao(p: string | undefined, inicio: DataISO, fim: DataISO) {
  if (p === "este-mes" && inicio === primeiroDiaDoMes(inicio) && fim <= ultimoDiaDoMes(inicio)) return p;
  if (p === "esta-semana" && diaDaSemana(inicio) === 1 && contarDias(inicio, fim) <= 7) return p;
  return null;
}

function comparacao(inicio: DataISO, fim: DataISO, preset: "este-mes" | "esta-semana" | null) {
  if (preset === "esta-semana") {
    return { comparacaoInicio: somarDias(inicio, -7), comparacaoFim: somarDias(fim, -7) };
  }

  const mesInteiro = inicio === primeiroDiaDoMes(inicio) && fim === ultimoDiaDoMes(inicio);
  if (preset === "este-mes" || mesInteiro) {
    const fimAnterior = somarDias(primeiroDiaDoMes(inicio), -1);
    const dia = mesInteiro ? diasNoMes(fimAnterior) : Math.min(Number(fim.slice(8)), diasNoMes(fimAnterior));
    return {
      comparacaoInicio: primeiroDiaDoMes(fimAnterior),
      comparacaoFim: `${fimAnterior.slice(0, 7)}-${String(dia).padStart(2, "0")}`,
    };
  }

  const dias = contarDias(inicio, fim);
  return { comparacaoInicio: somarDias(inicio, -dias), comparacaoFim: somarDias(inicio, -1) };
}

type Parametros = Record<string, string | string[] | undefined>;

const texto = (valor: string | string[] | undefined) => (typeof valor === "string" ? valor : undefined);

/**
 * Lê o período da URL (?inicio=&fim=&p=). Valores inválidos caem no padrão:
 * os últimos 28 dias. "p" só diz como comparar "Este mês" e "Esta semana".
 */
export function resolverPeriodo(parametros: Parametros, hoje: DataISO): Periodo {
  const ontem = somarDias(hoje, -1);
  const inicio = texto(parametros.inicio);
  let fim = texto(parametros.fim);
  const p = texto(parametros.p);

  let intervalo: { inicio: DataISO; fim: DataISO } | null = null;
  if (ehDataValida(inicio) && ehDataValida(fim)) {
    if (fim > ontem) fim = ontem;
    if (inicio <= fim && contarDias(inicio, fim) <= LIMITE_DIAS) intervalo = { inicio, fim };
  }
  intervalo ??= intervaloDoPreset("28d", hoje);

  const especial = presetQueMudaComparacao(p, intervalo.inicio, intervalo.fim);
  // "Este mês" e "Esta semana" só são reconhecidos pelo "p". Quando as datas
  // coincidem (ex.: segunda-feira), o atalho do calendário tem preferência.
  const igual = (["semana-passada", "mes-passado", "28d", "14d", "7d"] as const).find((id) => {
    const datas = intervaloDoPreset(id, hoje);
    return datas.inicio === intervalo.inicio && datas.fim === intervalo.fim;
  });
  const preset = especial ?? igual ?? "personalizado";

  return {
    inicio: intervalo.inicio,
    fim: intervalo.fim,
    ...comparacao(intervalo.inicio, intervalo.fim, especial),
    preset,
    rotulo: PRESETS.find((opcao) => opcao.id === preset)?.rotulo ?? "Personalizado",
  };
}

/** Endereço de um período, para links compartilháveis. */
export function consultaDoPeriodo(inicio: DataISO, fim: DataISO, preset?: string) {
  const consulta = new URLSearchParams({ inicio, fim });
  if (preset === "este-mes" || preset === "esta-semana") consulta.set("p", preset);
  return `?${consulta}`;
}
