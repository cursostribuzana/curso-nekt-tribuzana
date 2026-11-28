"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { esquemaEmail, esquemaUsuario, errosPorCampo } from "@/lib/config/esquemas";
import { exigirPerfil } from "@/lib/auth/sessao";
import { lerValores, mensagemDoBanco, type EstadoFormulario } from "@/lib/estado-formulario";
import { criarClienteDeServico } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/server";

import { convitePendente, montarLink } from "./convite";

export type EstadoConvite = EstadoFormulario & { link?: string };

// Só o admin. A chave de serviço é usada apenas para a parte de contas; o perfil
// é gravado com a sessão do admin, então a RLS e as proteções do banco valem.
const somenteAdmin = () => exigirPerfil(["admin"]);

async function origemDoPainel() {
  const cabecalhos = await headers();
  const origem = cabecalhos.get("origin");
  if (origem) return origem;
  const protocolo = cabecalhos.get("x-forwarded-proto") ?? "https";
  return `${protocolo}://${cabecalhos.get("host")}`;
}

const atualizarTela = () => revalidatePath("/admin/usuarios");

export async function convidar(_: EstadoConvite, formulario: FormData): Promise<EstadoConvite> {
  await somenteAdmin();
  const valores = lerValores(formulario);
  const dados = esquemaUsuario.safeParse(valores);
  const email = esquemaEmail.safeParse(valores.email);
  if (!dados.success || !email.success) {
    return {
      valores,
      campos: {
        ...(dados.success ? {} : errosPorCampo(dados.error)),
        ...(email.success ? {} : { email: email.error.issues[0].message }),
      },
    };
  }

  const servico = criarClienteDeServico();
  const convite = await servico.auth.admin.generateLink({ type: "invite", email: email.data });
  if (convite.error) {
    return {
      valores,
      erro:
        convite.error.code === "email_exists" || /already/i.test(convite.error.message)
          ? "Já existe uma conta com este e-mail. Se ela está sem acesso, use a lista “Contas sem perfil”."
          : "Não foi possível criar o convite. Tente de novo.",
    };
  }
  const { user, properties } = convite.data;

  const supabase = await criarClienteServidor();
  const perfil = await supabase.from("perfis").insert({
    user_id: user.id,
    nome: dados.data.nome,
    email: email.data,
    papel: dados.data.papel,
    cliente_id: dados.data.clienteId,
  });
  const marca = perfil.error
    ? null
    : await servico.auth.admin.updateUserById(user.id, { app_metadata: { convite_pendente: true } });

  if (perfil.error || marca?.error) {
    // desfaz a conta recém-criada para o convite poder ser refeito
    await servico.auth.admin.deleteUser(user.id);
    return { valores, erro: perfil.error ? mensagemDoBanco(perfil.error) : "Não foi possível criar o convite." };
  }

  atualizarTela();
  return {
    ok: `Acesso criado para ${email.data}. Copie o link e envie à pessoa.`,
    link: montarLink(await origemDoPainel(), properties.hashed_token, "invite"),
  };
}

/** Novo link para quem ainda não criou a senha. */
export async function gerarNovoLink(_: EstadoConvite, formulario: FormData): Promise<EstadoConvite> {
  await somenteAdmin();
  const userId = String(formulario.get("userId") ?? "");
  const supabase = await criarClienteServidor();
  const perfil = await supabase.from("perfis").select("email, ativo").eq("user_id", userId).maybeSingle();
  if (perfil.error || !perfil.data) return { erro: "Usuário não encontrado." };
  if (!perfil.data.ativo) return { erro: "Reative o usuário antes de gerar o link." };

  const servico = criarClienteDeServico();
  const conta = await servico.auth.admin.getUserById(userId);
  if (conta.error || !conta.data.user.email) return { erro: "Conta não encontrada." };
  // link de acesso só para convite pendente: não serve para trocar a senha de ninguém
  if (!convitePendente(conta.data.user.app_metadata)) {
    return { erro: "Esta pessoa já criou a senha; o convite não pode ser reenviado." };
  }

  // quem já abriu o primeiro link tem o e-mail confirmado e precisa do outro tipo
  const tipo = conta.data.user.email_confirmed_at ? "recovery" : "invite";
  const novo = await servico.auth.admin.generateLink({ type: tipo, email: conta.data.user.email });
  if (novo.error) return { erro: "Não foi possível gerar o link. Aguarde um minuto e tente de novo." };

  return {
    ok: "Novo link gerado. O anterior deixa de valer.",
    link: montarLink(await origemDoPainel(), novo.data.properties.hashed_token, tipo),
  };
}

export async function salvarUsuario(_: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  await somenteAdmin();
  const valores = lerValores(formulario);
  const dados = esquemaUsuario.safeParse(valores);
  if (!dados.success) return { valores, campos: errosPorCampo(dados.error) };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("perfis")
    .update({ nome: dados.data.nome, papel: dados.data.papel, cliente_id: dados.data.clienteId })
    .eq("user_id", valores.userId)
    .select("user_id");
  if (error) {
    return { valores, erro: error.code === "42501" ? error.message : mensagemDoBanco(error) };
  }
  if (!data.length) return { valores, erro: "Usuário não encontrado." };

  atualizarTela();
  return { ok: "Usuário salvo." };
}

export async function alternarAtivo(_: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  await somenteAdmin();
  const userId = String(formulario.get("userId") ?? "");
  const ativar = formulario.get("ativar") === "sim";

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("perfis")
    .update({ ativo: ativar })
    .eq("user_id", userId)
    .select("user_id");
  if (error) return { erro: error.code === "42501" ? error.message : mensagemDoBanco(error) };
  if (!data.length) return { erro: "Usuário não encontrado." };

  atualizarTela();
  return { ok: ativar ? "Acesso reativado." : "Acesso desativado." };
}

/** Dá acesso a uma conta criada direto no Supabase, que ainda não tem perfil. */
export async function definirAcesso(_: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  await somenteAdmin();
  const valores = lerValores(formulario);
  const dados = esquemaUsuario.safeParse(valores);
  if (!dados.success) return { valores, campos: errosPorCampo(dados.error) };

  const conta = await criarClienteDeServico().auth.admin.getUserById(valores.userId);
  if (conta.error || !conta.data.user.email) return { valores, erro: "Conta não encontrada." };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("perfis").insert({
    user_id: conta.data.user.id,
    nome: dados.data.nome,
    email: conta.data.user.email,
    papel: dados.data.papel,
    cliente_id: dados.data.clienteId,
  });
  if (error) return { valores, erro: mensagemDoBanco(error) };

  atualizarTela();
  return { ok: "Acesso definido." };
}
