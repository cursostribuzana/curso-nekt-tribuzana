import "server-only";

import type { DataISO } from "@/lib/datas";
import type { Periodo } from "@/lib/periodo";
import { exigir } from "@/lib/supabase/paginar";
import { criarClienteServidor } from "@/lib/supabase/server";

import { fimDaVerba, type Entrada } from "./calcular";

/**
 * Busca as somas no banco. Roda com a sessão do usuário, então a RLS vale.
 * Com "clienteId", traz só aquele cliente (página do cliente).
 */
export async function consultarVisaoGeral(periodo: Periodo, hoje: DataISO, clienteId?: string) {
  const supabase = await criarClienteServidor();
  const filtro = clienteId ? { p_cliente: clienteId } : {};

  const clientesAtivos = supabase.from("clientes").select("cliente_id, nome_exibicao, logo_path");
  const contasDeAnuncio = supabase.from("ads_clientes").select("cliente_id, plataforma");

  const [respClientes, respContas, respFrescor] = await Promise.all([
    // a página de um cliente abre mesmo se ele estiver inativo (para a equipe)
    clienteId ? clientesAtivos.eq("cliente_id", clienteId) : clientesAtivos.eq("ativo", true),
    clienteId ? contasDeAnuncio.eq("cliente_id", clienteId) : contasDeAnuncio,
    supabase.rpc("frescor_dados", filtro),
  ]);
  const clientes = exigir(respClientes, "os clientes");
  const contas = exigir(respContas, "as contas de anúncio");
  const frescor = exigir(respFrescor, "a atualização dos dados");

  const intervalo = { p_inicio: periodo.inicio, p_fim: periodo.fim };
  const fimVerba = fimDaVerba(periodo, frescor);

  const [atual, anterior, verbas, metas, metasConversao] = await Promise.all([
    supabase.rpc("ads_resumo", { ...intervalo, ...filtro }),
    supabase.rpc("ads_resumo", {
      p_inicio: periodo.comparacaoInicio,
      p_fim: periodo.comparacaoFim,
      ...filtro,
    }),
    // sem nenhum dia com dados no período, a função devolve vazio
    supabase.rpc("verba_periodo", { p_inicio: periodo.inicio, p_fim: fimVerba, ...filtro }),
    supabase.rpc("metas_periodo", { p_fim: periodo.fim, ...filtro }),
    supabase.rpc("metas_conversao_periodo", { ...intervalo, ...filtro }),
  ]);

  // logos ficam num bucket privado: endereço temporário
  const caminhos = clientes.flatMap((c) => (c.logo_path ? [c.logo_path] : []));
  const assinadas = caminhos.length
    ? exigir(await supabase.storage.from("logos").createSignedUrls(caminhos, 3600), "as logos")
    : [];
  const urlDaLogo = new Map(assinadas.map((a) => [a.path, a.signedUrl]));

  const entrada: Entrada = {
    periodo,
    hoje,
    clientes: clientes.map((c) => ({
      id: c.cliente_id,
      nome: c.nome_exibicao,
      logoUrl: (c.logo_path && urlDaLogo.get(c.logo_path)) || null,
    })),
    contas: contas.flatMap((c) =>
      c.cliente_id && c.plataforma ? [{ cliente_id: c.cliente_id, plataforma: c.plataforma }] : [],
    ),
    atual: exigir(atual, "a mídia do período"),
    anterior: exigir(anterior, "a mídia do período anterior"),
    verbas: exigir(verbas, "as verbas"),
    metas: exigir(metas, "as metas"),
    metasConversao: exigir(metasConversao, "as metas de conversão"),
    frescor,
  };

  const ultimaCarga = frescor.map((f) => f.ultima_carga).sort().at(-1) ?? null;

  return { entrada, ultimaCarga };
}
