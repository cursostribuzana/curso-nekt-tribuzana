import { describe, expect, it } from "vitest";

import { convitePendente, lerLink, montarLink } from "./convite";

describe("link de convite", () => {
  const codigo = "a1b2c3d4e5f6a7b8c9d0e1f2";

  it("leva o código só depois do #", () => {
    const link = new URL(montarLink("https://painel.exemplo", codigo, "invite"));
    expect(link.pathname).toBe("/convite");
    expect(link.search).toBe("");
    expect(lerLink(link.hash)).toEqual({ codigo, tipo: "invite" });
  });

  it.each(["", "#", "#codigo=curto&tipo=invite", `#codigo=${codigo}`, `#codigo=${codigo}&tipo=magiclink`, "#codigo=<script>alert(1)</script>&tipo=invite"])(
    "recusa %s",
    (trecho) => {
      expect(lerLink(trecho)).toBeNull();
    },
  );

  it("só considera pendente quando marcado", () => {
    expect(convitePendente({ convite_pendente: true })).toBe(true);
    expect(convitePendente({ convite_pendente: false })).toBe(false);
    expect(convitePendente(undefined)).toBe(false);
  });
});
