"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

import { Campo, Mensagem, useFormulario } from "@/components/formulario";
import { Button } from "@/components/ui/button";
import { aceitarConvite, criarSenha } from "@/lib/usuarios/acoes-convite";
import { lerLink } from "@/lib/usuarios/convite";

const ouvirTrecho = (avisar: () => void) => {
  window.addEventListener("hashchange", avisar);
  return () => window.removeEventListener("hashchange", avisar);
};

/**
 * Pede um clique antes de usar o código: assim programas que abrem links
 * automaticamente (antivírus, mensageiros) não gastam o convite.
 */
export function AceitarConvite({ contaAtual }: { contaAtual: string | null }) {
  // null enquanto está no servidor, onde o trecho depois do "#" não chega
  const trecho = useSyncExternalStore(ouvirTrecho, () => window.location.hash, () => null);
  const [estado, acao, abrindo] = useFormulario(aceitarConvite);

  if (trecho === null) return <p className="text-muted-foreground text-sm">Conferindo o link…</p>;

  if (!lerLink(trecho)) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground">Este link está incompleto. Copie o endereço inteiro que você recebeu.</p>
        <Button asChild variant="outline">
          <Link href="/login">Ir para o login</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={acao} className="space-y-4">
      <input type="hidden" name="link" value={trecho} />
      <p className="text-muted-foreground">Você recebeu um convite para o painel. Continue para criar sua senha.</p>
      {contaAtual ? (
        <p className="bg-warning-soft text-warning rounded-lg px-3 py-2 text-sm">
          ▲ Este navegador está com a conta {contaAtual}. Ao continuar, ela sai e entra a conta do convite.
        </p>
      ) : null}
      <Mensagem estado={estado} />
      <Button type="submit" className="h-11 w-full" disabled={abrindo}>
        {abrindo ? "Abrindo…" : "Aceitar convite"}
      </Button>
    </form>
  );
}

export function CriarSenha({ email }: { email: string }) {
  const [estado, acao, salvando] = useFormulario(criarSenha);
  return (
    <form action={acao} noValidate className="space-y-4">
      <input type="email" name="usuario" value={email} readOnly autoComplete="username" className="sr-only" tabIndex={-1} aria-hidden="true" />
      <p className="text-muted-foreground text-sm break-all">Conta: {email}</p>
      <Campo rotulo="Nova senha" name="senha" type="password" autoComplete="new-password" dica="Pelo menos 8 caracteres." erro={estado.campos?.senha} />
      <Campo rotulo="Repita a senha" name="confirmacao" type="password" autoComplete="new-password" erro={estado.campos?.confirmacao} />
      <Mensagem estado={estado} />
      <Button type="submit" className="h-11 w-full" disabled={salvando}>
        {salvando ? "Salvando…" : "Criar senha e entrar"}
      </Button>
    </form>
  );
}
