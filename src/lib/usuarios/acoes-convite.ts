"use server";

/** Ações de quem recebeu o convite. */
import { redirect } from "next/navigation";

import { errosPorCampo, esquemaSenha } from "@/lib/config/esquemas";
import type { EstadoFormulario } from "@/lib/estado-formulario";
import { criarClienteDeServico } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/server";

import { convitePendente, lerLink } from "./convite";

const LINK_INVALIDO = "Este link expirou ou já foi usado. Peça um novo ao time Tribuzana.";

export async function aceitarConvite(_: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  const link = lerLink(String(formulario.get("link") ?? ""));
  if (!link) return { erro: LINK_INVALIDO };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.verifyOtp({ token_hash: link.codigo, type: link.tipo });
  if (error || !data.user) return { erro: LINK_INVALIDO };

  // o link só vale para criar a primeira senha
  if (!convitePendente(data.user.app_metadata)) {
    await supabase.auth.signOut({ scope: "local" });
    return { erro: LINK_INVALIDO };
  }
  redirect("/convite/senha");
}

export async function criarSenha(_: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  const dados = esquemaSenha.safeParse({
    senha: formulario.get("senha"),
    confirmacao: formulario.get("confirmacao"),
  });
  if (!dados.success) return { campos: errosPorCampo(dados.error) };

  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  if (!convitePendente(data.user.app_metadata)) redirect("/");

  const { error } = await supabase.auth.updateUser({ password: dados.data.senha });
  if (error) {
    return {
      erro:
        error.code === "weak_password"
          ? "Senha fraca ou conhecida em vazamentos. Escolha outra."
          : "Não foi possível salvar a senha. Tente de novo.",
    };
  }
  const marca = await criarClienteDeServico().auth.admin.updateUserById(data.user.id, {
    app_metadata: { convite_pendente: false },
  });
  if (marca.error) return { erro: "A senha foi salva, mas não concluímos o convite. Tente de novo com outra senha." };

  // atualiza a sessão para refletir o convite concluído
  await supabase.auth.refreshSession();
  redirect("/");
}
