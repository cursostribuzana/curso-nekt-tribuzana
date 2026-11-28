import { describe, expect, it } from "vitest";

import { mensagemDeLogin } from "./mensagens";

describe("mensagens de login", () => {
  it.each([
    [{ code: "invalid_credentials", status: 400 }, "E-mail ou senha incorretos."],
    [{ code: "email_not_confirmed" }, "ainda não foi confirmado"],
    [{ code: "user_banned" }, "bloqueado"],
    [{ status: 429 }, "Muitas tentativas"],
    [{ name: "AuthRetryableFetchError", status: 0 }, "Verifique sua internet"],
    [{ code: "algo_novo", status: 500 }, "Tente de novo em instantes"],
  ])("traduz %o", (erro, trecho) => {
    expect(mensagemDeLogin(erro)).toContain(trecho);
  });
});
