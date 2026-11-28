import { GraficoDeLinhas } from "@/components/graficos/linhas";
import {
  conversoesPorTipo,
  metricasDoSite,
  montarFunil,
  somar,
  totalizar,
} from "@/lib/cliente/calcular";
import { consultarDetalhesDoSite, consultarSite, consultarTrafego, intervalos } from "@/lib/cliente/consultar";
import { contarDias, formatarDiaMes, somarDias } from "@/lib/datas";
import { duracao, inteiro, percentual } from "@/lib/formato";
import { nomeDoTipo, PLATAFORMAS } from "@/lib/midia";

import type { PropsDeAba } from "./aba-midia";
import { CartaoComparado, GradeDeCartoes, Secao } from "./comum";
import { Funil } from "./funil";
import { DiaEscolhido } from "./navegacao";
import {
  TabelaCidades,
  TabelaDispositivos,
  TabelaGrupos,
  TabelaOrigens,
  TabelaPaginasDeEntrada,
} from "./tabelas";

export async function AbaSite({ clienteId, periodo, estado, entrada }: PropsDeAba) {
  const { atual, anterior, tabelas } = intervalos(periodo, estado.dia);
  const [site, siteAnterior, trafego, detalhes] = await Promise.all([
    consultarSite(clienteId, atual),
    consultarSite(clienteId, anterior),
    consultarTrafego(clienteId, atual),
    consultarDetalhesDoSite(clienteId, tabelas),
  ]);

  const s = metricasDoSite(site);
  const a = metricasDoSite(siteAnterior);

  const pontos = Array.from({ length: contarDias(atual.inicio, atual.fim) }, (_, i) => {
    const data = somarDias(atual.inicio, i);
    const sessoes = (grupo: string) =>
      somar(trafego.filter((t) => t.data === data && t.grupo === grupo), (t) => t.sessoes);
    return { data, rotulo: formatarDiaMes(data), pago: sessoes("pago"), organico: sessoes("organico"), outros: sessoes("outros") };
  });

  const midia = estado.plataforma ? entrada.atual.filter((l) => l.plataforma === estado.plataforma) : entrada.atual;
  const anuncios = totalizar(midia);
  const sessoesPagas = somar(trafego.filter((t) => t.grupo === "pago"), (t) => t.sessoes);
  const funis = conversoesPorTipo(midia, []).map((c) => ({
    tipo: c.tipo,
    nome: nomeDoTipo(c.tipo),
    etapas: montarFunil(anuncios.impressoes, anuncios.cliques, sessoesPagas, c.quantidade, `Conversões · ${nomeDoTipo(c.tipo)}`),
  }));

  return (
    <div className="space-y-6">
      <GradeDeCartoes rotulo="Indicadores do site">
        <CartaoComparado rotulo="Sessões" atual={s.sessoes} anterior={a.sessoes} formato={inteiro} />
        <CartaoComparado rotulo="Novos usuários" atual={s.novosUsuarios} anterior={a.novosUsuarios} formato={inteiro} />
        <CartaoComparado rotulo="Visualizações" atual={s.visualizacoes} anterior={a.visualizacoes} formato={inteiro} />
        <CartaoComparado rotulo="Taxa de engajamento" atual={s.engajamento} anterior={a.engajamento} formato={percentual} />
        <CartaoComparado rotulo="Duração média" atual={s.duracaoMedia} anterior={a.duracaoMedia} formato={duracao} />
      </GradeDeCartoes>
      <p className="text-muted-foreground text-xs">
        Taxa de engajamento: parte das sessões em que a pessoa interagiu com o site.
      </p>

      <GraficoDeLinhas
        titulo="Tráfego pago × orgânico"
        descricao="Sessões por dia. Pago: anúncios; orgânico: busca sem anúncio; outros: direto, indicações e demais."
        dia={estado.dia}
        medidas={[
          {
            id: "sessoes",
            nome: "Sessões",
            formato: "inteiro",
            pontos,
            series: [
              { id: "pago", nome: "Pago", cor: "--chart-atual", forma: "linha" },
              { id: "organico", nome: "Orgânico", cor: "--chart-linha", forma: "linha" },
              { id: "outros", nome: "Outros", cor: "--chart-eixo", forma: "tracejada" },
            ],
          },
        ]}
      />

      <Secao
        titulo="Funil: do anúncio à conversão"
        descricao={`${estado.plataforma ? PLATAFORMAS[estado.plataforma].nome : "Google Ads e Meta Ads"} no período. As sessões vêm do Google Analytics e incluem todo o tráfego pago.`}
      >
        <Funil funis={funis} />
      </Secao>

      {estado.dia ? <DiaEscolhido rotulo={formatarDiaMes(estado.dia)} /> : null}

      <div className="grid grid-cols-1 gap-6 2xl:grid-cols-2">
        <Secao titulo="Principais origens e mídias" descricao="As 10 com mais sessões.">
          <TabelaOrigens linhas={detalhes.origens} />
        </Secao>
        <Secao titulo="Dispositivos">
          <TabelaDispositivos linhas={detalhes.dispositivos} />
        </Secao>
      </div>

      <Secao titulo="Origens por grupo" descricao="Todas as origens e mídias que aparecem em cada grupo.">
        <TabelaGrupos linhas={detalhes.grupos} />
      </Secao>
      <Secao titulo="Páginas de entrada" descricao="Primeira página de cada sessão (as 50 com mais sessões).">
        <TabelaPaginasDeEntrada linhas={detalhes.paginas} />
      </Secao>
      <Secao titulo="Cidades" descricao="As 30 com mais sessões.">
        <TabelaCidades linhas={detalhes.cidades} />
      </Secao>
    </div>
  );
}
