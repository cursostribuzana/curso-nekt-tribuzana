"use client";

/** Peças comuns dos formulários. */
import { useActionState, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { EstadoFormulario } from "@/lib/estado-formulario";
import { cn } from "@/lib/utils";

export type Acao = (estado: EstadoFormulario, formulario: FormData) => Promise<EstadoFormulario>;

export const useFormulario = (acao: Acao) => useActionState(acao, {} as EstadoFormulario);

export function Mensagem({ estado }: { estado: EstadoFormulario }) {
  return (
    <div aria-live="polite" className="empty:hidden">
      {estado.erro ? <p className="text-destructive text-sm">{estado.erro}</p> : null}
      {estado.ok ? <p className="text-success text-sm">✓ {estado.ok}</p> : null}
    </div>
  );
}

const estiloDoSelect = "border-input bg-card h-11 w-full rounded-md border px-3 text-sm disabled:opacity-60";

type PropsDoCampo = { rotulo: string; erro?: string; dica?: string; className?: string };

function Moldura({ id, rotulo, erro, dica, className, children }: PropsDoCampo & { id: string; children: React.ReactNode }) {
  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-medium">
        {rotulo}
      </label>
      {children}
      {erro ? (
        <p id={`${id}-erro`} className="text-destructive text-xs">
          {erro}
        </p>
      ) : dica ? (
        <p className="text-muted-foreground text-xs">{dica}</p>
      ) : null}
    </div>
  );
}

export function Campo({ rotulo, erro, dica, className, ...props }: PropsDoCampo & React.ComponentProps<"input">) {
  const id = useId();
  return (
    <Moldura id={id} rotulo={rotulo} erro={erro} dica={dica} className={className}>
      <Input id={id} aria-invalid={Boolean(erro)} aria-describedby={erro ? `${id}-erro` : undefined} {...props} />
    </Moldura>
  );
}

export function Selecao({ rotulo, erro, dica, className, children, ...props }: PropsDoCampo & React.ComponentProps<"select">) {
  const id = useId();
  return (
    <Moldura id={id} rotulo={rotulo} erro={erro} dica={dica} className={className}>
      <select id={id} aria-invalid={Boolean(erro)} className={estiloDoSelect} {...props}>
        {children}
      </select>
    </Moldura>
  );
}

/** Botão de ação sensível: o primeiro clique pede confirmação. */
export function BotaoComConfirmacao({
  rotulo,
  confirmacao,
  descricao,
  desativado,
}: {
  rotulo: string;
  confirmacao: string;
  /** nome completo da ação para leitores de tela */
  descricao: string;
  desativado?: boolean;
}) {
  const [confirmando, setConfirmando] = useState(false);

  if (!confirmando) {
    return (
      <Button type="button" variant="outline" size="sm" aria-label={descricao} disabled={desativado} onClick={() => setConfirmando(true)}>
        {rotulo}
      </Button>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button type="submit" size="sm" disabled={desativado} aria-label={`${confirmacao}: ${descricao}`}>
        {confirmacao}
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmando(false)}>
        Cancelar
      </Button>
    </span>
  );
}

export function Bloco({
  id,
  titulo,
  descricao,
  children,
}: {
  id?: string;
  titulo: string;
  descricao?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="bg-card min-w-0 scroll-mt-4 space-y-4 rounded-xl border p-4 md:p-5">
      <div>
        <h2 className="text-base font-bold">{titulo}</h2>
        {descricao ? <p className="text-muted-foreground text-sm">{descricao}</p> : null}
      </div>
      {children}
    </section>
  );
}
