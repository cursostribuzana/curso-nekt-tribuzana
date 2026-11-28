type ErroDeLogin = { code?: string; status?: number; name?: string };

/** Traduz os erros do Supabase Auth sem revelar se o e-mail existe. */
export function mensagemDeLogin(erro: ErroDeLogin): string {
  if (erro.code === "invalid_credentials") return "E-mail ou senha incorretos.";
  if (erro.code === "email_not_confirmed") {
    return "Seu e-mail ainda não foi confirmado. Fale com o time Tribuzana.";
  }
  if (erro.code === "user_banned") return "Seu acesso está bloqueado. Fale com o time Tribuzana.";
  if (erro.status === 429 || erro.code === "over_request_rate_limit") {
    return "Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.";
  }
  if (erro.name === "AuthRetryableFetchError" || erro.status === 0) {
    return "Não foi possível conectar. Verifique sua internet e tente de novo.";
  }
  return "Não foi possível entrar agora. Tente de novo em instantes.";
}
