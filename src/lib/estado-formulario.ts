/** Resposta de uma ação de formulário. */
export type EstadoFormulario = {
  ok?: string;
  erro?: string;
  campos?: Record<string, string>;
  /** o que foi digitado, para não se perder quando há erro */
  valores?: Record<string, string>;
};

export const lerValores = (formulario: FormData) =>
  Object.fromEntries(
    [...formulario.entries()].flatMap(([nome, v]) => (typeof v === "string" ? [[nome, v]] : [])),
  ) as Record<string, string>;

/** Mensagens em português para os erros do banco que a pessoa pode causar. */
export function mensagemDoBanco(erro: { code?: string; message: string }) {
  if (erro.code === "42501") return "Você não tem permissão para fazer isso.";
  if (erro.code === "23505") return "Já existe um registro igual.";
  if (erro.code === "23503") return "O registro ligado a este não existe mais. Atualize a página.";
  return "Não foi possível salvar agora. Tente de novo.";
}
