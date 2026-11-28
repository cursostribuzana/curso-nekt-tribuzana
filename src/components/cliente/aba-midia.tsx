/** Abas Resumo, Google Ads e Meta Ads. */
import Link from "next/link";

import { Sigla } from "@/components/metricas";
import { GraficoDiario } from "@/components/graficos/diario";
import { CelulaMetrica, CelulaVerba } from "@/components/visao-geral/celulas";
import {
  conversoesPorTipo,
  metricasDaBusca,
  metricasDoSite,
  montarCampanhas,
  serieDiaria,
  somar,
  tiposDoGrafico,
  totalizar,
} from "@/lib/cliente/calcular";
import { consultarBusca, consultarCampanhas, consultarDiario, consultarSite, intervalos } from "@/lib/cliente/consultar";
import type { EstadoCliente } from "@/lib/cliente/parametros";
import { formatarData, formatarDiaMes } from "@/lib/datas";
import { dinheiro, inteiro, percentual } from "@/lib/formato";
import { nomeDoTipo, PLATAFORMAS, SEM_CLASSIFICACAO } from "@/lib/midia";
import type { Periodo } from "@/lib/periodo";
import { fimComDados, type Entrada, type LinhaPlataforma } from "@/lib/visao-geral/calcular";

import { CartaoComparado, CartoesDeAnuncio, CartoesDeConversao, GradeDeCartoes } from "./comum";
import { DiaEscolhido } from "./navegacao";
import { TabelaCampanhas } from "./tabela-campanhas";

export type PropsDeAba = {
  clienteId: string;
  periodo: Periodo;
  estado: EstadoCliente;
  entrada: Entrada;
  linhas: LinhaPlataforma[];
  podeConfigurar: boolean;
};

const doFiltro = <T extends { plataforma: string }>(itens: T[], plataforma: string | null) =>
  plataforma ? itens.filter((i) => i.plataforma === plataforma) : itens;

const descreverGrafico = (periodo: Periodo) =>
  `${formatarData(periodo.inicio)} a ${formatarData(periodo.fim)}, comparado a ${formatarData(
    periodo.comparacaoInicio,
  )} a ${formatarData(periodo.comparacaoFim)}.`;

async function dadosDoGrafico({ clienteId, periodo, estado, entrada }: PropsDeAba) {
  const { atual, anterior } = intervalos(periodo);
  const [diasAtuais, diasAnteriores] = await Promise.all([
    consultarDiario(clienteId, atual, estado.plataforma),
    consultarDiario(clienteId, anterior, estado.plataforma),
  ]);
  const fim = fimComDados(entrada.frescor, (f) => (estado.plataforma ? f === estado.plataforma : f in PLATAFORMAS));
  return {
    pontos: serieDiaria(periodo, diasAtuais, diasAnteriores, fim),
    tipos: tiposDoGrafico(diasAtuais),
  };
}

function CartaoDaPlataforma({ linha, clienteId, podeConfigurar }: { linha: LinhaPlataforma; clienteId: string; podeConfigurar: boolean }) {
  const meta = (nome: React.ReactNode, valor: React.ReactNode) => (
    <div className="flex items-start justify-between gap-4 border-t py-2">
      <dt className="text-muted-foreground text-xs">{nome}</dt>
      <dd className="text-right text-sm">{valor}</dd>
    </div>
  );
  return (
    <div className="bg-card rounded-xl border p-4">
      <h2 className="mb-2 text-base font-bold">{PLATAFORMAS[linha.plataforma].nome} · verba e metas</h2>
      <div className="mb-3 [&_[role=img]]:mr-auto [&_[role=img]]:ml-0 [&_[role=img]]:max-w-none">
        <CelulaVerba linha={linha} clienteId={clienteId} podeConfigurar={podeConfigurar} />
      </div>
      <dl>
        {meta(<Sigla nome="CPC" />, <CelulaMetrica metrica={linha.cpc} formato={dinheiro} />)}
        {meta(<Sigla nome="CTR" />, <CelulaMetrica metrica={linha.ctr} formato={percentual} />)}
        {linha.conversoes
          .filter((c) => c.tipo !== SEM_CLASSIFICACAO && c.disponivel)
          .map((c) => (
            <div key={c.tipo} className="contents">
              {meta(
                <>
                  <Sigla nome="CPA" /> · {nomeDoTipo(c.tipo).toLowerCase()}
                </>,
                <CelulaMetrica metrica={{ valor: c.cpa, meta: c.cpaMeta, situacao: c.situacaoCpa }} formato={dinheiro} />,
              )}
            </div>
          ))}
      </dl>
    </div>
  );
}

export async function AbaResumo(props: PropsDeAba) {
  const { clienteId, periodo, estado, entrada, linhas, podeConfigurar } = props;
  const { atual, anterior } = intervalos(periodo);

  const [grafico, site, siteAnterior, busca, buscaAnterior] = await Promise.all([
    dadosDoGrafico(props),
    consultarSite(clienteId, atual),
    consultarSite(clienteId, anterior),
    consultarBusca(clienteId, atual),
    consultarBusca(clienteId, anterior),
  ]);

  const midia = doFiltro(entrada.atual, estado.plataforma);
  const midiaAnterior = doFiltro(entrada.anterior, estado.plataforma);
  const totais = totalizar(midia);
  const totaisAnteriores = totalizar(midiaAnterior);
  const s = metricasDoSite(site);
  const sa = metricasDoSite(siteAnterior);
  const b = metricasDaBusca(busca);
  const ba = metricasDaBusca(buscaAnterior);
  const semClassificacao = somar(midia.filter((l) => l.tipo_conversao === SEM_CLASSIFICACAO), (l) => l.campanhas);

  return (
    <div className="space-y-5">
      <GradeDeCartoes rotulo="Indicadores do período">
        <CartaoComparado rotulo="Investimento" atual={totais.investimento} anterior={totaisAnteriores.investimento} formato={dinheiro} sentido="neutro" />
        <CartoesDeConversao conversoes={conversoesPorTipo(midia, midiaAnterior)} />
        <CartaoComparado rotulo="Cliques nos anúncios" atual={totais.cliques} anterior={totaisAnteriores.cliques} formato={inteiro} />
        <CartaoComparado rotulo={<Sigla nome="CTR" />} atual={totais.ctr} anterior={totaisAnteriores.ctr} formato={percentual} />
        <CartaoComparado rotulo="Sessões no site" atual={s.sessoes} anterior={sa.sessoes} formato={inteiro} />
        <CartaoComparado rotulo="Cliques na busca orgânica" atual={b.cliques} anterior={ba.cliques} formato={inteiro} />
      </GradeDeCartoes>
      {estado.plataforma ? (
        <p className="text-muted-foreground text-xs">
          Sessões e busca orgânica são do site todo: o filtro de plataforma não se aplica a elas.
        </p>
      ) : null}

      {podeConfigurar && semClassificacao > 0 ? (
        <p className="bg-warning-soft text-warning rounded-lg px-4 py-2.5 text-sm">
          ▲ {semClassificacao === 1 ? "1 campanha sem" : `${semClassificacao} campanhas sem`} tipo de conversão.{" "}
          <Link href={`/configuracoes/clientes/${encodeURIComponent(clienteId)}`} className="underline underline-offset-2">
            Classificar
          </Link>{" "}
          para separar leads, compras e chamadas.
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {doFiltro(linhas, estado.plataforma).map((linha) => (
          <CartaoDaPlataforma key={linha.plataforma} linha={linha} clienteId={clienteId} podeConfigurar={podeConfigurar} />
        ))}
      </div>

      <GraficoDiario {...grafico} dia={null} descricao={descreverGrafico(periodo)} filtraTabelas={false} />
    </div>
  );
}

export async function AbaPlataforma(props: PropsDeAba) {
  const { clienteId, periodo, estado, entrada } = props;
  const plataforma = estado.plataforma!;
  const { tabelas } = intervalos(periodo, estado.dia);

  const [grafico, campanhas] = await Promise.all([
    dadosDoGrafico(props),
    consultarCampanhas(clienteId, tabelas, plataforma),
  ]);

  const midia = doFiltro(entrada.atual, plataforma);
  const midiaAnterior = doFiltro(entrada.anterior, plataforma);

  return (
    <div className="space-y-5">
      <GradeDeCartoes rotulo={`Indicadores de ${PLATAFORMAS[plataforma].nome}`}>
        <CartoesDeAnuncio atual={totalizar(midia)} anterior={totalizar(midiaAnterior)} />
        <CartoesDeConversao conversoes={conversoesPorTipo(midia, midiaAnterior)} />
      </GradeDeCartoes>
      {plataforma === "meta_ads" ? (
        <p className="text-muted-foreground text-xs">
          O Meta Ads envia apenas leads por enquanto: campanhas de outros tipos aparecem como “—”.
        </p>
      ) : null}

      <GraficoDiario {...grafico} dia={estado.dia} descricao={descreverGrafico(periodo)} filtraTabelas />
      {estado.dia ? <DiaEscolhido rotulo={formatarDiaMes(estado.dia)} /> : null}

      <TabelaCampanhas
        campanhas={montarCampanhas(campanhas)}
        comPlataforma={false}
        nomeDoArquivo={`campanhas-${clienteId}-${plataforma}-${tabelas.inicio}-a-${tabelas.fim}.csv`}
      />
    </div>
  );
}
