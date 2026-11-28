import { Dica } from "@/components/dica";
import type { Variacao as DadosVariacao } from "@/lib/formato";
import { SIGLAS, type Sigla as NomeSigla } from "@/lib/midia";
import { cn } from "@/lib/utils";

/** Sigla com a explicação ao passar o mouse, tocar ou focar. */
export function Sigla({ nome }: { nome: NomeSigla }) {
  return (
    <Dica texto={SIGLAS[nome]} className="underline decoration-dotted underline-offset-4">
      {nome}
    </Dica>
  );
}

/** A seta mostra a direção; a cor (e o texto para leitores de tela) diz se melhorou. */
export function Variacao({ dados, className }: { dados: DadosVariacao; className?: string }) {
  const { texto, julgamento } = dados;
  return (
    <span
      className={cn(
        "text-xs font-semibold whitespace-nowrap",
        julgamento === "bom" && "text-success",
        julgamento === "ruim" && "text-destructive",
        julgamento === "neutro" && "text-muted-foreground",
        className,
      )}
    >
      {texto === "—" ? <span aria-label="sem comparação">—</span> : texto}
      {julgamento !== "neutro" ? (
        <span className="sr-only">{julgamento === "bom" ? " melhorou" : " piorou"}</span>
      ) : null}
    </span>
  );
}

export function Cartao({
  rotulo,
  valor,
  children,
}: {
  rotulo: React.ReactNode;
  valor: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="bg-card rounded-xl border p-4">
      <div className="text-muted-foreground text-xs font-medium">{rotulo}</div>
      <div className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">{valor}</div>
      {children ? (
        <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-2 text-xs">{children}</div>
      ) : null}
    </div>
  );
}
