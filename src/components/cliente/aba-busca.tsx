import { GraficoDeLinhas, type Medida } from "@/components/graficos/linhas";
import { Cartao, Sigla, Variacao } from "@/components/metricas";
import { metricasDaBusca } from "@/lib/cliente/calcular";
import {
  consultarBusca,
  consultarBuscaDiaria,
  consultarDetalhesDaBusca,
  intervalos,
} from "@/lib/cliente/consultar";
import { contarDias, formatarDiaMes, somarDias } from "@/lib/datas";
import { inteiro, percentual, posicao, variacaoDePosicao } from "@/lib/formato";

import type { PropsDeAba } from "./aba-midia";
import { CartaoComparado, GradeDeCartoes, Secao } from "./comum";
import { FiltroDeTexto } from "./filtro-texto";
import { DiaEscolhido } from "./navegacao";
import { TabelaConsultas, TabelaDispositivosDaBusca, TabelaPaginasDaBusca, TabelaPaises } from "./tabelas";

export async function AbaBusca({ clienteId, periodo, estado }: PropsDeAba) {
  const { atual, anterior, tabelas } = intervalos(periodo, estado.dia);
  const [busca, buscaAnterior, dias, diasAnteriores, detalhes] = await Promise.all([
    consultarBusca(clienteId, atual),
    consultarBusca(clienteId, anterior),
    consultarBuscaDiaria(clienteId, atual),
    consultarBuscaDiaria(clienteId, anterior),
    consultarDetalhesDaBusca(clienteId, tabelas, { consulta: estado.filtroConsulta, pagina: estado.filtroPagina }),
  ]);

  const b = metricasDaBusca(busca);
  const a = metricasDaBusca(buscaAnterior);

  const medidas = (
    [
      ["cliques", "Cliques", "inteiro", false],
      ["impressoes", "Impressões", "inteiro", false],
      ["ctr", "CTR", "percentual", false],
      ["posicao", "Posição média", "posicao", true],
    ] as const
  ).map(([id, nome, formato, inverter]): Medida => ({
    id,
    nome,
    formato,
    inverter,
    series: [
      { id: "atual", nome, cor: "--chart-linha", forma: "linha" },
      { id: "anterior", nome: `${nome} (anterior)`, cor: "--chart-eixo", forma: "tracejada" },
    ],
    pontos: Array.from({ length: contarDias(atual.inicio, atual.fim) }, (_, i) => {
      const data = somarDias(atual.inicio, i);
      const dataAnterior = somarDias(anterior.inicio, i);
      const doDia = dias.find((d) => d.data === data);
      const doAnterior = dataAnterior <= anterior.fim ? diasAnteriores.find((d) => d.data === dataAnterior) : undefined;
      return {
        data,
        rotulo: formatarDiaMes(data),
        atual: doDia ? metricasDaBusca(doDia)[id] : null,
        anterior: doAnterior ? metricasDaBusca(doAnterior)[id] : null,
      };
    }),
  }));

  return (
    <div className="space-y-6">
      <GradeDeCartoes rotulo="Indicadores da busca orgânica">
        <CartaoComparado rotulo="Cliques" atual={b.cliques} anterior={a.cliques} formato={inteiro} />
        <CartaoComparado rotulo="Impressões" atual={b.impressoes} anterior={a.impressoes} formato={inteiro} />
        <CartaoComparado rotulo={<Sigla nome="CTR" />} atual={b.ctr} anterior={a.ctr} formato={percentual} />
        <Cartao rotulo="Posição média" valor={posicao(b.posicao)}>
          <Variacao dados={variacaoDePosicao(b.posicao, a.posicao)} />
          <span>antes {posicao(a.posicao)}</span>
        </Cartao>
      </GradeDeCartoes>
      <p className="text-muted-foreground text-xs">
        Posição média: lugar do site nos resultados do Google. Quanto menor, melhor.
      </p>

      <GraficoDeLinhas titulo="Evolução diária" descricao="Busca orgânica por dia, comparada ao período anterior." medidas={medidas} dia={estado.dia} />

      {estado.dia ? <DiaEscolhido rotulo={formatarDiaMes(estado.dia)} /> : null}

      <Secao titulo="Principais buscas" descricao="O que as pessoas digitaram no Google (até 100 resultados).">
        <FiltroDeTexto parametro="busca" valor={estado.filtroConsulta} rotulo="Filtrar buscas pelo texto" />
        <TabelaConsultas key={`${estado.filtroConsulta}-${tabelas.inicio}`} linhas={detalhes.consultas} />
      </Secao>
      <Secao titulo="Principais páginas" descricao="Páginas do site que apareceram no Google (até 100 resultados).">
        <FiltroDeTexto parametro="pagina" valor={estado.filtroPagina} rotulo="Filtrar páginas pelo endereço" />
        <TabelaPaginasDaBusca key={`${estado.filtroPagina}-${tabelas.inicio}`} linhas={detalhes.paginas} />
      </Secao>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Secao titulo="Dispositivos">
          <TabelaDispositivosDaBusca linhas={detalhes.dispositivos} />
        </Secao>
        <Secao titulo="Países">
          <TabelaPaises linhas={detalhes.paises} />
        </Secao>
      </div>
    </div>
  );
}
