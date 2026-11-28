"use server";

import { revalidatePath } from "next/cache";

import { exigirPerfil } from "@/lib/auth/sessao";
import { lerValores, mensagemDoBanco, type EstadoFormulario } from "@/lib/estado-formulario";
import { criarClienteServidor } from "@/lib/supabase/server";

import {
  errosPorCampo,
  esquemaClassificacao,
  esquemaMeta,
  esquemaMetaConversao,
  esquemaModelo,
  esquemaNome,
  esquemaVerba,
} from "./esquemas";
import { conferirLogo } from "./logo";

// Toda ação confere o papel de novo (a ação é um endereço que pode ser chamado direto)
// e grava com a sessão do usuário, então a RLS também vale.
const equipe = () => exigirPerfil(["admin", "agencia"]);

const atualizarTelas = () => revalidatePath("/", "layout");

const idDe = (formulario: FormData) => String(formulario.get("clienteId") ?? "");

const falha = (
  formulario: FormData,
  resposta: Omit<EstadoFormulario, "valores">,
): EstadoFormulario => ({ ...resposta, valores: lerValores(formulario) });

export async function salvarDados(_: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  const perfil = await equipe();
  const clienteId = idDe(formulario);
  const nome = esquemaNome.safeParse(formulario.get("nome"));
  if (!nome.success) return falha(formulario, { campos: { nome: nome.error.issues[0].message } });

  const mudancas: { nome_exibicao: string; ativo?: boolean } = { nome_exibicao: nome.data };
  // só o admin ativa ou desativa (o banco também impede os outros)
  if (perfil.papel === "admin") mudancas.ativo = formulario.get("ativo") === "on";

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("clientes")
    .update(mudancas)
    .eq("cliente_id", clienteId)
    .select("cliente_id");
  if (error) return falha(formulario, { erro: mensagemDoBanco(error) });
  if (!data.length) return falha(formulario, { erro: "Cliente não encontrado." });

  atualizarTelas();
  return { ok: "Dados salvos." };
}

export async function salvarLogo(_: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  await equipe();
  const clienteId = idDe(formulario);
  const arquivo = formulario.get("logo");
  if (!(arquivo instanceof File)) return { erro: "Escolha um arquivo." };

  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  const conferido = conferirLogo(bytes);
  if ("erro" in conferido) return { erro: conferido.erro };

  const supabase = await criarClienteServidor();
  const atual = await supabase.from("clientes").select("logo_path").eq("cliente_id", clienteId).maybeSingle();
  if (atual.error || !atual.data) return { erro: "Cliente não encontrado." };

  const caminho = `${clienteId}/logo-${Date.now()}.${conferido.logo.extensao}`;
  const envio = await supabase.storage
    .from("logos")
    .upload(caminho, bytes, { contentType: conferido.logo.contentType });
  if (envio.error) return { erro: "Não foi possível enviar o arquivo. Tente de novo." };

  const gravacao = await supabase.from("clientes").update({ logo_path: caminho }).eq("cliente_id", clienteId);
  if (gravacao.error) {
    await supabase.storage.from("logos").remove([caminho]);
    return { erro: mensagemDoBanco(gravacao.error) };
  }
  // o arquivo anterior deixa de ser usado
  if (atual.data.logo_path) await supabase.storage.from("logos").remove([atual.data.logo_path]);

  atualizarTelas();
  return { ok: "Logo salva." };
}

export async function removerLogo(_: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  await equipe();
  const clienteId = idDe(formulario);
  const supabase = await criarClienteServidor();
  const atual = await supabase.from("clientes").select("logo_path").eq("cliente_id", clienteId).maybeSingle();
  if (atual.error || !atual.data?.logo_path) return { erro: "Não há logo para remover." };

  const { error } = await supabase.from("clientes").update({ logo_path: null }).eq("cliente_id", clienteId);
  if (error) return { erro: mensagemDoBanco(error) };
  await supabase.storage.from("logos").remove([atual.data.logo_path]);

  atualizarTelas();
  return { ok: "Logo removida." };
}

export async function salvarVerba(_: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  await equipe();
  const dados = esquemaVerba.safeParse(lerValores(formulario));
  if (!dados.success) return falha(formulario, { campos: errosPorCampo(dados.error) });

  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("clientes_verbas").upsert(
    {
      cliente_id: idDe(formulario),
      plataforma: dados.data.plataforma,
      verba_mensal: dados.data.valor,
      vigente_desde: dados.data.mes,
    },
    { onConflict: "cliente_id,plataforma,vigente_desde" },
  );
  if (error) return falha(formulario, { erro: mensagemDoBanco(error) });

  atualizarTelas();
  return { ok: "Verba salva." };
}

export async function salvarMeta(_: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  await equipe();
  const dados = esquemaMeta.safeParse(lerValores(formulario));
  if (!dados.success) return falha(formulario, { campos: errosPorCampo(dados.error) });

  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("clientes_metas").upsert(
    {
      cliente_id: idDe(formulario),
      plataforma: dados.data.plataforma,
      cpc_meta: dados.data.cpc,
      ctr_meta: dados.data.ctr,
      vigente_desde: dados.data.mes,
    },
    { onConflict: "cliente_id,plataforma,vigente_desde" },
  );
  if (error) return falha(formulario, { erro: mensagemDoBanco(error) });

  atualizarTelas();
  return { ok: "Meta salva." };
}

export async function salvarMetaConversao(_: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  await equipe();
  const dados = esquemaMetaConversao.safeParse(lerValores(formulario));
  if (!dados.success) return falha(formulario, { campos: errosPorCampo(dados.error) });

  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("clientes_metas_conversao").upsert(
    {
      cliente_id: idDe(formulario),
      plataforma: dados.data.plataforma,
      tipo_conversao: dados.data.tipo,
      cpa_meta: dados.data.cpa,
      conversoes_meta: dados.data.conversoes,
      vigente_desde: dados.data.mes,
    },
    { onConflict: "cliente_id,plataforma,tipo_conversao,vigente_desde" },
  );
  if (error) return falha(formulario, { erro: mensagemDoBanco(error) });

  atualizarTelas();
  return { ok: "Meta salva." };
}

const TABELAS_COM_HISTORICO = ["clientes_verbas", "clientes_metas", "clientes_metas_conversao"] as const;

/** Apaga um registro do histórico (para corrigir um lançamento errado). */
export async function excluirDoHistorico(_: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  await equipe();
  const tabela = TABELAS_COM_HISTORICO.find((t) => t === formulario.get("tabela"));
  const id = String(formulario.get("id") ?? "");
  if (!tabela || !id) return { erro: "Registro inválido." };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from(tabela)
    .delete()
    .eq("id", id)
    .eq("cliente_id", idDe(formulario))
    .select("id");
  if (error) return { erro: mensagemDoBanco(error) };
  if (!data.length) return { erro: "O registro já não existe." };

  atualizarTelas();
  return { ok: "Registro excluído." };
}

export type Classificacao = { plataforma: string; campanhaId: string; tipo: string | null };

export async function salvarClassificacoes(clienteId: string, mudancas: Classificacao[]): Promise<EstadoFormulario> {
  await equipe();
  const dados = esquemaClassificacao.safeParse(mudancas);
  if (!dados.success) return { erro: dados.error.issues[0].message };

  const supabase = await criarClienteServidor();
  const gravar = dados.data.flatMap((m) =>
    m.tipo
      ? [{ cliente_id: clienteId, plataforma: m.plataforma, campanha_id: m.campanhaId, tipo_conversao: m.tipo }]
      : [],
  );
  if (gravar.length) {
    const { error } = await supabase
      .from("campanhas_config")
      .upsert(gravar, { onConflict: "cliente_id,plataforma,campanha_id" });
    if (error) return { erro: mensagemDoBanco(error) };
  }
  for (const m of dados.data.filter((d) => d.tipo === null)) {
    const { error } = await supabase
      .from("campanhas_config")
      .delete()
      .match({ cliente_id: clienteId, plataforma: m.plataforma, campanha_id: m.campanhaId });
    if (error) return { erro: mensagemDoBanco(error) };
  }

  atualizarTelas();
  const total = dados.data.length;
  return { ok: total === 1 ? "1 campanha salva." : `${total} campanhas salvas.` };
}

/** Cria a configuração de um cliente que chegou pela Nekt. Só o admin. */
export async function ativarCliente(_: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  await exigirPerfil(["admin"]);
  const clienteId = idDe(formulario);
  const supabase = await criarClienteServidor();

  const origem = await supabase.from("ads_clientes").select("cliente_nome").eq("cliente_id", clienteId).limit(1);
  if (origem.error || !origem.data.length) return { erro: "Cliente não encontrado nos dados de anúncios." };

  const { error } = await supabase.from("clientes").insert({
    cliente_id: clienteId,
    nome_exibicao: (origem.data[0].cliente_nome || clienteId).slice(0, 80),
  });
  if (error) return { erro: mensagemDoBanco(error) };

  atualizarTelas();
  return { ok: "Cliente ativado." };
}

export async function salvarModelo(_: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  await exigirPerfil(["admin"]);
  const modelo = esquemaModelo.safeParse(formulario.get("modelo"));
  if (!modelo.success) return falha(formulario, { campos: { modelo: modelo.error.issues[0].message } });

  const supabase = await criarClienteServidor();
  const { data: usuario } = await supabase.auth.getClaims();
  const { error } = await supabase.from("configuracoes").upsert({
    chave: "openrouter_model",
    valor: modelo.data,
    atualizado_por: usuario?.claims.sub ?? null,
  });
  if (error) return falha(formulario, { erro: mensagemDoBanco(error) });

  atualizarTelas();
  return { ok: "Modelo salvo." };
}
