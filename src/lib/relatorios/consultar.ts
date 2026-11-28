import "server-only";

import { cache } from "react";
import { z } from "zod";

import { criarClienteDeServico } from "@/lib/supabase/admin";
import { exigir } from "@/lib/supabase/paginar";
import { criarClienteServidor } from "@/lib/supabase/server";

import { lerDados } from "./dados";
import { inicialDisponivel } from "./limites";
import { lerTextos } from "./textos";

/**
 * Lê um relatório com a sessão do usuário: a RLS decide quem vê (equipe tudo;
 * cliente os finais da empresa e os próprios rascunhos). Null = não encontrado.
 */
export async function lerRelatorio(id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await criarClienteServidor();
  const { data: linha, error } = await supabase.from("relatorios").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Não foi possível carregar o relatório: ${error.message}`);
  if (!linha) return null;
  const dados = lerDados(linha.dados);
  if (!dados) return null;

  // logo atual do cliente, num endereço temporário (o bucket é privado)
  const cliente = exigir(
    await supabase.from("clientes").select("logo_path").eq("cliente_id", linha.cliente_id),
    "o cliente",
  );
  const caminho = cliente[0]?.logo_path;
  const assinada = caminho ? await supabase.storage.from("logos").createSignedUrl(caminho, 3600) : null;

  return { linha, dados, textos: lerTextos(linha.textos), logo: assinada?.data?.signedUrl ?? null };
}

/** Nas páginas: uma leitura por requisição. Quem vai gravar lê de novo. */
export const consultarRelatorio = cache(lerRelatorio);

/** Quantas vezes cada texto foi regerado. O log só o servidor lê. */
export async function regeracoesUsadas(relatorioId: string) {
  const servico = criarClienteDeServico();
  const linhas = exigir(
    await servico
      .from("ia_geracoes")
      .select("tipo, chave, tentativa, sucesso")
      .eq("relatorio_id", relatorioId),
    "as gerações de texto",
  );
  const porChave: Record<string, number> = {};
  for (const l of linhas) {
    if (l.tipo === "regeracao" && l.chave && l.tentativa === 1) {
      porChave[l.chave] = (porChave[l.chave] ?? 0) + 1;
    }
  }
  return { porChave, inicialDisponivel: inicialDisponivel(linhas.filter((l) => l.tipo === "inicial")) };
}

/** Modelo definido pelo admin; na falta, a variável de ambiente. */
export async function modeloDaIa() {
  const servico = criarClienteDeServico();
  const { data, error } = await servico
    .from("configuracoes")
    .select("valor")
    .eq("chave", "openrouter_model")
    .maybeSingle();
  if (error) throw new Error(`Não foi possível ler as configurações: ${error.message}`);
  return data?.valor.trim() || process.env.OPENROUTER_MODEL?.trim() || null;
}
