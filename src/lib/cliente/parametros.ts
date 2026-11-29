/** Estado da página do cliente, guardado na URL. */
import { ehDataValida, type DataISO } from "@/lib/datas";
import { ehPlataforma, type Plataforma } from "@/lib/midia";
import type { Periodo } from "@/lib/periodo";

export const ABAS = [
  { id: "resumo", rotulo: "Resumo" },
  { id: "google", rotulo: "Google Ads" },
  { id: "meta", rotulo: "Meta Ads" },
  { id: "campanhas", rotulo: "Campanhas" },
  { id: "criativos", rotulo: "Criativos" },
  { id: "site", rotulo: "Site" },
  { id: "busca", rotulo: "Busca orgânica" },
  { id: "relatorios", rotulo: "Relatórios" },
] as const;

export type AbaId = (typeof ABAS)[number]["id"];

export type EstadoCliente = {
  aba: AbaId;
  /** null = todas */
  plataforma: Plataforma | null;
  /** dia escolhido no gráfico: filtra as tabelas */
  dia: DataISO | null;
  filtroConsulta: string;
  filtroPagina: string;
  /** seção da aba Criativos */
  visao: "galeria" | "desempenho";
};

type Parametros = Record<string, string | string[] | undefined>;

const texto = (valor: string | string[] | undefined) => (typeof valor === "string" ? valor : "");

export function lerEstado(parametros: Parametros, periodo: Periodo): EstadoCliente {
  const aba = ABAS.find((a) => a.id === texto(parametros.aba))?.id ?? "resumo";
  const pedida = texto(parametros.plataforma);
  const fixa = aba === "google" ? "google_ads" : aba === "meta" ? "meta_ads" : null;
  const dia = texto(parametros.dia);

  return {
    aba,
    plataforma: fixa ?? (ehPlataforma(pedida) ? pedida : null),
    dia: ehDataValida(dia) && dia >= periodo.inicio && dia <= periodo.fim ? dia : null,
    filtroConsulta: texto(parametros.busca).slice(0, 100),
    filtroPagina: texto(parametros.pagina).slice(0, 200),
    visao: texto(parametros.visao) === "desempenho" ? "desempenho" : "galeria",
  };
}

/** Novo endereço mudando só o que for informado; null remove o parâmetro. */
export function comParametros(atual: string, mudancas: Record<string, string | null>) {
  const consulta = new URLSearchParams(atual);
  for (const [nome, valor] of Object.entries(mudancas)) {
    if (valor === null || valor === "") consulta.delete(nome);
    else consulta.set(nome, valor);
  }
  const resultado = consulta.toString();
  return resultado ? `?${resultado}` : "";
}
