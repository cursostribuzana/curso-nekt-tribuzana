import Link from "next/link";

import { Dica } from "@/components/dica";
import { Variacao } from "@/components/metricas";
import { formatarDiaMes } from "@/lib/datas";
import { dinheiro, inteiro, numeroExato, percentual, variacao } from "@/lib/formato";
import { nomeDoTipo, SEM_CLASSIFICACAO } from "@/lib/midia";
import { cn } from "@/lib/utils";
import type { Alerta, LinhaCliente, LinhaPlataforma, Metrica } from "@/lib/visao-geral/calcular";

export const rotaDeConfiguracao = (id: string) => `/configuracoes/clientes/${encodeURIComponent(id)}`;

const linkDeCadastro = "text-ring underline underline-offset-2";

export function Selos({ cliente }: { cliente: LinhaCliente }) {
  if (cliente.alertas.length === 0) {
    return (
      <span className="bg-success-soft text-success inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold">
        ✓ Sem alertas
      </span>
    );
  }
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={`Alertas de ${cliente.nome}`}>
      {cliente.alertas.map((alerta) => (
        <li key={alerta.id}>
          <Selo alerta={alerta} />
        </li>
      ))}
    </ul>
  );
}

function Selo({ alerta }: { alerta: Alerta }) {
  const critico = alerta.nivel === "critico";
  return (
    <Dica
      texto={alerta.descricao}
      className={cn(
        "rounded-full px-2.5 py-0.5 text-left text-xs font-semibold",
        critico ? "bg-destructive-soft text-destructive" : "bg-warning-soft text-warning",
      )}
    >
      <span aria-hidden="true">{critico ? "● " : "▲ "}</span>
      <span className="sr-only">{critico ? "Alerta: " : "Atenção: "}</span>
      {alerta.titulo}
    </Dica>
  );
}

export function CelulaVerba({
  linha,
  clienteId,
  podeConfigurar = true,
}: {
  linha: LinhaPlataforma;
  clienteId: string;
  /** o usuário cliente não vê as configurações */
  podeConfigurar?: boolean;
}) {
  const { verba, projecao } = linha;

  return (
    <div className="space-y-1">
      <div className="font-bold">{dinheiro(linha.investimento)}</div>
      {"alvo" in verba ? (
        <BarraDeVerba estado={verba.estado} razao={verba.razao} alvo={verba.alvo} />
      ) : verba.estado === "sem-dados" ? (
        <div className="text-muted-foreground text-xs">Sem dias com dados</div>
      ) : (
        <div className="text-muted-foreground text-xs">
          {verba.estado === "sem" ? "Sem verba" : "Verba incompleta no período"}
          {podeConfigurar ? (
            <>
              {" · "}
              <Link href={rotaDeConfiguracao(clienteId)} className={linkDeCadastro}>
                configurar
              </Link>
            </>
          ) : null}
        </div>
      )}
      {projecao ? (
        <div className={cn("text-xs", projecao.acima ? "text-destructive font-semibold" : "text-muted-foreground")}>
          Projeção até {formatarDiaMes(projecao.ate)}: {dinheiro(projecao.valor)} (
          {percentual(projecao.razao)} de {dinheiro(projecao.verbaMensal)})
        </div>
      ) : null}
    </div>
  );
}

const ESTADOS = {
  ok: { texto: "✓ no ritmo", cor: "bg-chart-atual" },
  acima: { texto: "▲ acima", cor: "bg-destructive" },
  abaixo: { texto: "▼ abaixo", cor: "bg-warning" },
} as const;

function BarraDeVerba({ estado, razao, alvo }: { estado: keyof typeof ESTADOS; razao: number | null; alvo: number }) {
  const { texto, cor } = ESTADOS[estado];
  const preenchido = Math.min(Math.max(razao ?? (estado === "acima" ? 1 : 0), 0), 1) * 100;

  return (
    <>
      <div
        role="img"
        aria-label={`${percentual(razao)} da verba proporcional, ${texto.slice(2)}`}
        className="bg-muted ml-auto h-1.5 w-full max-w-44 min-w-32 overflow-hidden rounded-full"
      >
        <div className={cn("h-full rounded-full", cor)} style={{ width: `${preenchido}%` }} />
      </div>
      <div className="text-muted-foreground text-xs">
        {texto} · {percentual(razao)} de {dinheiro(alvo)}
      </div>
    </>
  );
}

export function CelulaMetrica({
  metrica,
  formato,
}: {
  metrica: Metrica;
  formato: (v: number | null) => string;
}) {
  const { valor, meta, situacao } = metrica;
  return (
    <div className="space-y-1">
      <div>{formato(valor)}</div>
      {meta === null ? (
        <div className="text-muted-foreground text-xs">Sem meta</div>
      ) : (
        <div className="text-muted-foreground text-xs">
          {situacao && valor !== null ? (
            <span className={cn("font-semibold", situacao === "bom" ? "text-success" : "text-destructive")}>
              {situacao === "bom" ? "✓" : "!"} {valor > meta ? "acima" : valor < meta ? "abaixo" : "na meta"}
              <span className="sr-only">{situacao === "bom" ? " (bom)" : " (ruim)"}</span>
              {" · "}
            </span>
          ) : null}
          meta {formato(meta)}
        </div>
      )}
    </div>
  );
}

export function CelulaConversoes({ linha }: { linha: LinhaPlataforma }) {
  if (linha.conversoes.length === 0) return <span className="text-muted-foreground">—</span>;

  return (
    <ul className="space-y-2">
      {linha.conversoes.map((c) => (
        <li key={c.tipo}>
          <div className="flex flex-wrap items-baseline justify-end gap-x-2">
            <span className="rounded-full border px-2 text-xs font-semibold whitespace-nowrap">
              {nomeDoTipo(c.tipo)}
            </span>
            {c.disponivel ? (
              <>
                {c.quantidade !== null && !Number.isInteger(c.quantidade) ? (
                  <Dica texto={`Valor exato: ${numeroExato(c.quantidade)}`} className="font-bold">
                    {inteiro(c.quantidade)}
                  </Dica>
                ) : (
                  <span className="font-bold">{inteiro(c.quantidade)}</span>
                )}
                <Variacao dados={variacao(c.quantidade, c.anterior)} />
              </>
            ) : (
              <Dica texto="O Meta Ads envia apenas leads por enquanto." className="font-bold">
                —
              </Dica>
            )}
          </div>
          {c.disponivel ? (
            <div className="text-muted-foreground text-xs">
              {c.tipo === SEM_CLASSIFICACAO ? (
                "CPA após classificar"
              ) : (
                <>
                  CPA {dinheiro(c.cpa)}
                  {c.cpaMeta !== null ? (
                    <span
                      className={cn(
                        c.situacaoCpa === "bom" && "text-success font-semibold",
                        c.situacaoCpa === "ruim" && "text-destructive font-semibold",
                      )}
                    >
                      {" "}
                      · {c.situacaoCpa === "bom" ? "✓ " : c.situacaoCpa === "ruim" ? "! " : ""}meta{" "}
                      {dinheiro(c.cpaMeta)}
                    </span>
                  ) : null}
                </>
              )}
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
