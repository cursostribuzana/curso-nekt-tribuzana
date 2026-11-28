import "server-only";

import type { DataISO } from "@/lib/datas";
import type { Plataforma } from "@/lib/midia";
import type { Periodo } from "@/lib/periodo";
import { nomeDoDownload } from "@/lib/relatorios/arquivo";
import { exigir, todasAsLinhas } from "@/lib/supabase/paginar";
import { criarClienteServidor } from "@/lib/supabase/server";

/**
 * Consultas da página do cliente. Todas usam a sessão do usuário, e as somas
 * são feitas no banco (funções com security invoker, sob a RLS).
 */
type Intervalo = { inicio: DataISO; fim: DataISO };

const parametros = (clienteId: string, i: Intervalo) => ({
  p_cliente: clienteId,
  p_inicio: i.inicio,
  p_fim: i.fim,
});

export const intervalos = (periodo: Periodo, dia: DataISO | null = null) => ({
  atual: { inicio: periodo.inicio, fim: periodo.fim },
  anterior: { inicio: periodo.comparacaoInicio, fim: periodo.comparacaoFim },
  /** o das tabelas: um único dia quando escolhido no gráfico */
  tabelas: dia ? { inicio: dia, fim: dia } : { inicio: periodo.inicio, fim: periodo.fim },
});

const comPlataforma = (plataforma: Plataforma | null) => (plataforma ? { p_plataforma: plataforma } : {});

export async function consultarDiario(clienteId: string, intervalo: Intervalo, plataforma: Plataforma | null) {
  const supabase = await criarClienteServidor();
  return todasAsLinhas(
    (de, ate) =>
      supabase
        .rpc("ads_diario", { ...parametros(clienteId, intervalo), ...comPlataforma(plataforma) })
        .range(de, ate),
    "a mídia por dia",
  );
}

export async function consultarCampanhas(clienteId: string, intervalo: Intervalo, plataforma: Plataforma | null) {
  const supabase = await criarClienteServidor();
  return todasAsLinhas(
    (de, ate) =>
      supabase
        .rpc("ads_campanhas", { ...parametros(clienteId, intervalo), ...comPlataforma(plataforma) })
        .range(de, ate),
    "as campanhas",
  );
}

export async function consultarDiaDaSemana(clienteId: string, intervalo: Intervalo, plataforma: Plataforma | null) {
  const supabase = await criarClienteServidor();
  return exigir(
    await supabase.rpc("ads_dia_semana", { ...parametros(clienteId, intervalo), ...comPlataforma(plataforma) }),
    "o desempenho por dia da semana",
  );
}

export async function consultarSite(clienteId: string, intervalo: Intervalo) {
  const supabase = await criarClienteServidor();
  const linhas = exigir(await supabase.rpc("site_resumo", parametros(clienteId, intervalo)), "o site");
  return linhas[0];
}

export async function consultarBusca(clienteId: string, intervalo: Intervalo) {
  const supabase = await criarClienteServidor();
  const linhas = exigir(await supabase.rpc("busca_resumo", parametros(clienteId, intervalo)), "a busca orgânica");
  return linhas[0];
}

export async function consultarTrafego(clienteId: string, intervalo: Intervalo) {
  const supabase = await criarClienteServidor();
  return todasAsLinhas(
    (de, ate) => supabase.rpc("site_pago_organico", parametros(clienteId, intervalo)).range(de, ate),
    "o tráfego do site",
  );
}

export async function consultarDetalhesDoSite(clienteId: string, intervalo: Intervalo) {
  const supabase = await criarClienteServidor();
  const base = parametros(clienteId, intervalo);

  const [origens, paginas, dispositivos, cidades, grupos] = await Promise.all([
    supabase.rpc("site_origens", { ...base, p_limite: 10 }),
    supabase.rpc("site_landing_pages", { ...base, p_limite: 50 }),
    supabase.rpc("site_dispositivos", base),
    supabase.rpc("site_cidades", { ...base, p_limite: 30 }),
    todasAsLinhas(
      (de, ate) => supabase.rpc("site_origens_por_grupo", base).range(de, ate),
      "as origens de tráfego",
    ),
  ]);

  return {
    origens: exigir(origens, "as origens"),
    paginas: exigir(paginas, "as páginas de entrada"),
    dispositivos: exigir(dispositivos, "os dispositivos"),
    cidades: exigir(cidades, "as cidades"),
    grupos,
  };
}

export async function consultarBuscaDiaria(clienteId: string, intervalo: Intervalo) {
  const supabase = await criarClienteServidor();
  return exigir(await supabase.rpc("busca_diario", parametros(clienteId, intervalo)), "a busca por dia");
}

export async function consultarDetalhesDaBusca(
  clienteId: string,
  intervalo: Intervalo,
  filtros: { consulta: string; pagina: string },
) {
  const supabase = await criarClienteServidor();
  const base = parametros(clienteId, intervalo);

  const [consultas, paginas, dispositivos, paises] = await Promise.all([
    supabase.rpc("busca_consultas", { ...base, p_filtro: filtros.consulta || undefined, p_limite: 100 }),
    supabase.rpc("busca_paginas", { ...base, p_filtro: filtros.pagina || undefined, p_limite: 100 }),
    supabase.rpc("busca_dispositivos", base),
    supabase.rpc("busca_paises", { ...base, p_limite: 30 }),
  ]);

  return {
    consultas: exigir(consultas, "as buscas"),
    paginas: exigir(paginas, "as páginas"),
    dispositivos: exigir(dispositivos, "os dispositivos"),
    paises: exigir(paises, "os países"),
  };
}

export async function consultarRelatorios(clienteId: string) {
  const supabase = await criarClienteServidor();
  const relatorios = exigir(
    await supabase
      .from("relatorios")
      .select("id, tipo, periodo_inicio, periodo_fim, status, pdf_path, criado_por_nome, criado_em")
      .eq("cliente_id", clienteId)
      .order("periodo_inicio", { ascending: false })
      .order("criado_em", { ascending: false })
      .limit(200),
    "os relatórios",
  );

  // o bucket é privado: endereço de download que vale por 5 minutos
  return Promise.all(
    relatorios.map(async (r) => {
      const arquivo =
        r.status === "final" && r.pdf_path
          ? await supabase.storage
              .from("relatorios")
              .createSignedUrl(r.pdf_path, 300, { download: nomeDoDownload(r.pdf_path) })
          : null;
      return { ...r, download: arquivo?.data?.signedUrl ?? null };
    }),
  );
}
