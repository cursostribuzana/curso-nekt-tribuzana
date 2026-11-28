"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { entrar, type EstadoLogin } from "@/lib/auth/acoes";

const inicial: EstadoLogin = {};

export function FormularioLogin() {
  const [estado, acao, enviando] = useActionState(entrar, inicial);

  return (
    <form action={acao} noValidate className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="email">E-mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={estado.email}
          required
          aria-invalid={Boolean(estado.campos?.email)}
          aria-describedby={estado.campos?.email ? "erro-email" : undefined}
        />
        {estado.campos?.email ? (
          <p id="erro-email" className="text-destructive text-sm">
            {estado.campos.email}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="senha">Senha</Label>
        <Input
          id="senha"
          name="senha"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={Boolean(estado.campos?.senha)}
          aria-describedby={estado.campos?.senha ? "erro-senha" : undefined}
        />
        {estado.campos?.senha ? (
          <p id="erro-senha" className="text-destructive text-sm">
            {estado.campos.senha}
          </p>
        ) : null}
      </div>

      <div aria-live="polite">
        {estado.erro ? (
          <p className="border-destructive text-destructive rounded-md border px-3 py-2 text-sm">
            {estado.erro}
          </p>
        ) : null}
      </div>

      <Button type="submit" className="h-11 w-full" disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
