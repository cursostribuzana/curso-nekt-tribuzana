import "server-only";

import type { DataISO } from "@/lib/datas";
import { todasAsLinhas } from "@/lib/supabase/paginar";
import { criarClienteServidor } from "@/lib/supabase/server";

import type { FichaCriativo, LinhaCriativo } from "./analise";

/** Consultas da aba Criativos, com a sessão do usuário (sob a RLS). */

/** o bucket é privado: endereço das miniaturas que vale por 1 hora */
const VALIDADE_SEG = 3600;

export async function consultarDesempenho(
  clienteId: string,
  intervalo: { inicio: DataISO; fim: DataISO },
): Promise<LinhaCriativo[]> {
  const supabase = await criarClienteServidor();
  return todasAsLinhas(
    (de, ate) =>
      supabase
        .rpc("ads_criativos_desempenho", { p_cliente: clienteId, p_inicio: intervalo.inicio, p_fim: intervalo.fim })
        .range(de, ate),
    "o desempenho dos criativos",
  );
}

export async function consultarFichas(clienteId: string): Promise<FichaCriativo[]> {
  const supabase = await criarClienteServidor();
  return todasAsLinhas(
    (de, ate) =>
      supabase
        .from("ads_criativos")
        .select(
          "anuncio_id, anuncio_nome, anuncio_status, campanha_id, campanha_nome, conjunto_nome, formato, titulo, texto, cta, url_destino, instagram_permalink, previa_url, miniatura_url, qtd_midias, primeira_data, ultima_data",
        )
        .eq("cliente_id", clienteId)
        .order("chave")
        .range(de, ate),
    "os criativos",
  );
}

/** Endereço assinado da miniatura de cada anúncio que já tem cópia no Storage. */
export async function consultarMiniaturas(clienteId: string) {
  const supabase = await criarClienteServidor();
  const copias = await todasAsLinhas(
    (de, ate) =>
      supabase
        .from("ads_criativos_miniaturas")
        .select("anuncio_id, storage_path")
        .eq("cliente_id", clienteId)
        .not("storage_path", "is", null)
        .order("chave")
        .range(de, ate),
    "as miniaturas",
  );

  const enderecos = new Map<string, string>();
  if (copias.length === 0) return enderecos;

  // sem a imagem a aba continua útil: a falha só fica registrada no servidor
  const { data, error } = await supabase.storage
    .from("criativos")
    .createSignedUrls(
      copias.map((c) => c.storage_path!),
      VALIDADE_SEG,
    );
  if (error) {
    console.error("Não foi possível assinar as miniaturas:", error.message);
    return enderecos;
  }

  const porCaminho = new Map(data.map((a) => [a.path, a.signedUrl]));
  for (const c of copias) {
    const url = porCaminho.get(c.storage_path!);
    if (url) enderecos.set(c.anuncio_id, url);
  }
  return enderecos;
}
