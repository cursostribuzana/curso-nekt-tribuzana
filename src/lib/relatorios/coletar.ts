import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/database.types";
import type { DataISO } from "@/lib/datas";
import { exigir, todasAsLinhas } from "@/lib/supabase/paginar";

import type { EntradaDoRelatorio } from "./dados";
import { semanasAte, type PeriodoDoRelatorio } from "./periodos";

/**
 * Busca no banco tudo o que o relatório precisa, com a sessão do usuário (a RLS
 * vale). Devolve null se a pessoa não puder ver o cliente.
 */
export async function coletarEntrada(
  supabase: SupabaseClient<Database>,
  clienteId: string,
  periodo: PeriodoDoRelatorio,
  hoje: DataISO,
): Promise<EntradaDoRelatorio | null> {
  const respCliente = await supabase
    .from("clientes")
    .select("cliente_id, nome_exibicao, logo_path")
    .eq("cliente_id", clienteId);
  const [cliente] = exigir(respCliente, "o cliente");
  if (!cliente) return null;

  const atual = { p_cliente: clienteId, p_inicio: periodo.inicio, p_fim: periodo.fim };
  const anterior = { p_cliente: clienteId, p_inicio: periodo.anterior.inicio, p_fim: periodo.anterior.fim };
  const semanal = periodo.tipo === "semanal";
  // o semanal desenha 8 semanas; o mensal, os dias do mês
  const historico = {
    ...atual,
    p_inicio: semanal ? semanasAte(periodo.inicio, 8)[0].inicio : periodo.inicio,
  };

  const [
    contas,
    midiaAtual,
    midiaAnterior,
    verbas,
    metas,
    metasConversao,
    siteAtual,
    siteAnterior,
    buscaAtual,
    buscaAnterior,
    canais,
    consultas,
    campanhas,
    dias,
    diasDoSite,
    diasDaBusca,
  ] = await Promise.all([
    supabase.from("ads_clientes").select("plataforma").eq("cliente_id", clienteId),
    supabase.rpc("ads_resumo", atual),
    supabase.rpc("ads_resumo", anterior),
    supabase.rpc("verba_periodo", atual),
    supabase.rpc("metas_periodo", { p_cliente: clienteId, p_fim: periodo.fim }),
    supabase.rpc("metas_conversao_periodo", atual),
    supabase.rpc("site_resumo", atual),
    supabase.rpc("site_resumo", anterior),
    supabase.rpc("busca_resumo", atual),
    supabase.rpc("busca_resumo", anterior),
    supabase.rpc("site_origens", { ...atual, p_limite: 5 }),
    supabase.rpc("busca_consultas", { ...atual, p_limite: 5 }),
    todasAsLinhas((de, ate) => supabase.rpc("ads_campanhas", atual).range(de, ate), "as campanhas"),
    todasAsLinhas((de, ate) => supabase.rpc("ads_diario", historico).range(de, ate), "a mídia por dia"),
    semanal ? supabase.rpc("site_diario", historico) : null,
    semanal ? supabase.rpc("busca_diario", historico) : null,
  ]);

  return {
    periodo,
    hoje,
    cliente: { id: cliente.cliente_id, nome: cliente.nome_exibicao, logoPath: cliente.logo_path },
    plataformas: exigir(contas, "as contas de anúncio").flatMap((c) => (c.plataforma ? [c.plataforma] : [])),
    atual: exigir(midiaAtual, "a mídia do período"),
    anterior: exigir(midiaAnterior, "a mídia do período anterior"),
    verbas: exigir(verbas, "as verbas"),
    metas: exigir(metas, "as metas"),
    metasConversao: exigir(metasConversao, "as metas de conversão"),
    site: {
      atual: exigir(siteAtual, "o site")[0],
      anterior: exigir(siteAnterior, "o site no período anterior")[0],
    },
    organico: {
      atual: exigir(buscaAtual, "a busca orgânica")[0],
      anterior: exigir(buscaAnterior, "a busca no período anterior")[0],
    },
    canais: exigir(canais, "as origens do site"),
    consultas: exigir(consultas, "as buscas"),
    campanhas,
    dias,
    diasDoSite: diasDoSite ? exigir(diasDoSite, "o site por dia") : [],
    diasDaBusca: diasDaBusca ? exigir(diasDaBusca, "a busca por dia") : [],
  };
}
