/** Blocos usados pelas abas da página do cliente. */
import { Cartao, Sigla, Variacao } from "@/components/metricas";
import type { ConversaoPorTipo, Totais } from "@/lib/cliente/calcular";
import { dinheiro, inteiro, percentual, variacao, type Sentido } from "@/lib/formato";
import { nomeDoTipo, SEM_CLASSIFICACAO } from "@/lib/midia";

export function CartaoComparado({
  rotulo,
  atual,
  anterior,
  formato,
  sentido = "maior",
}: {
  rotulo: React.ReactNode;
  atual: number | null;
  anterior: number | null;
  formato: (v: number | null) => string;
  sentido?: Sentido;
}) {
  return (
    <Cartao rotulo={rotulo} valor={formato(atual)}>
      <Variacao dados={variacao(atual, anterior, sentido)} />
      <span>antes {formato(anterior)}</span>
    </Cartao>
  );
}

export const GradeDeCartoes = ({ children, rotulo }: { children: React.ReactNode; rotulo: string }) => (
  <section aria-label={rotulo} className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]">
    {children}
  </section>
);

/** Quantidade e custo de cada tipo de conversão, sem somar tipos diferentes. */
export function CartoesDeConversao({ conversoes }: { conversoes: ConversaoPorTipo[] }) {
  return conversoes.map((c) => (
    <div key={c.tipo} className="contents">
      <CartaoComparado rotulo={nomeDoTipo(c.tipo)} atual={c.quantidade} anterior={c.anterior} formato={inteiro} />
      {c.tipo === SEM_CLASSIFICACAO ? (
        <Cartao
          rotulo={
            <>
              <Sigla nome="CPA" /> · não classificadas
            </>
          }
          valor="—"
        >
          <span>após classificar as campanhas</span>
        </Cartao>
      ) : (
        <CartaoComparado
          rotulo={
            <>
              <Sigla nome="CPA" /> · {nomeDoTipo(c.tipo).toLowerCase()}
            </>
          }
          atual={c.cpa}
          anterior={c.cpaAnterior}
          formato={dinheiro}
          sentido="menor"
        />
      )}
    </div>
  ));
}

export function CartoesDeAnuncio({ atual, anterior }: { atual: Totais; anterior: Totais }) {
  return (
    <>
      <CartaoComparado rotulo="Investimento" atual={atual.investimento} anterior={anterior.investimento} formato={dinheiro} sentido="neutro" />
      <CartaoComparado rotulo="Impressões" atual={atual.impressoes} anterior={anterior.impressoes} formato={inteiro} />
      <CartaoComparado rotulo="Cliques" atual={atual.cliques} anterior={anterior.cliques} formato={inteiro} />
      <CartaoComparado rotulo={<Sigla nome="CTR" />} atual={atual.ctr} anterior={anterior.ctr} formato={percentual} />
      <CartaoComparado rotulo={<Sigla nome="CPC" />} atual={atual.cpc} anterior={anterior.cpc} formato={dinheiro} sentido="menor" />
      <CartaoComparado rotulo={<Sigla nome="CPM" />} atual={atual.cpm} anterior={anterior.cpm} formato={dinheiro} sentido="menor" />
    </>
  );
}

export function SemDados() {
  return <p className="bg-card text-muted-foreground rounded-xl border p-10 text-center text-sm">Sem dados neste período.</p>;
}

export function Secao({ titulo, descricao, children }: { titulo: string; descricao?: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 space-y-3">
      <div>
        <h2 className="text-base font-bold">{titulo}</h2>
        {descricao ? <p className="text-muted-foreground text-xs">{descricao}</p> : null}
      </div>
      {children}
    </section>
  );
}
