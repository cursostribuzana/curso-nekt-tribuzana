/** As 10 páginas do relatório mensal. */
import { dinheiro, duracao, inteiro, percentual, posicao, variacao, variacaoDePosicao, type Sentido } from "@/lib/formato";
import { nomeDoTipo, PLATAFORMAS, type Plataforma } from "@/lib/midia";
import type { BlocoDeMidia, ChaveDePlataforma, Comparado, DadosDoRelatorio } from "@/lib/relatorios/dados";
import type { Textos } from "@/lib/relatorios/textos";

import { Capa } from "./capa";
import { BarrasELinha, BarrasPorPlataforma } from "./graficos";
import {
  Analise,
  area,
  Cartao,
  CartaoDeConversoes,
  CartaoDeTexto,
  MAXIMO_DE_TIPOS,
  PaginaInterna,
  Rotulo,
  SemDados,
  Seta,
  Valor,
} from "./pecas";
import estilos from "./relatorio.module.css";

const LEGENDA = "vs. mês anterior";

/** x e largura de n cartões lado a lado na área útil (43 a 917). */
export function colunas(n: number, inicio = 43, total = 874, vao = 14) {
  const l = (total - vao * (n - 1)) / n;
  return Array.from({ length: n }, (_, i) => ({ x: inicio + i * (l + vao), l }));
}

function Celula({
  c,
  formatar,
  sentido,
  meta,
}: {
  c: Comparado;
  formatar: (v: number | null) => string;
  sentido: Sentido;
  meta?: string | null;
}) {
  return (
    <td>
      <div style={{ fontWeight: 600 }}>{formatar(c.atual)}</div>
      <div>
        <Seta v={variacao(c.atual, c.anterior, sentido)} />
      </div>
      {meta ? (
        <div className={estilos.meta} data-ajustar="" data-minimo="7">
          {meta}
        </div>
      ) : null}
    </td>
  );
}

function CelulaDeConversoes({ bloco, medida }: { bloco: BlocoDeMidia; medida: "quantidade" | "cpa" }) {
  const ehCpa = medida === "cpa";
  const lista = bloco.conversoes.slice(0, MAXIMO_DE_TIPOS);
  const formatar = ehCpa ? dinheiro : inteiro;
  const meta = (c: (typeof lista)[number]) => {
    const alvo = ehCpa ? c.metaCpa : c.metaQuantidade;
    return alvo === null ? null : `meta ${formatar(alvo)}`;
  };

  if (lista.length <= 1) {
    const [c] = lista;
    return (
      <Celula
        c={{
          atual: c ? c[medida] : null,
          anterior: c ? (ehCpa ? c.cpaAnterior : c.anterior) : null,
        }}
        formatar={formatar}
        sentido={ehCpa ? "menor" : "maior"}
        meta={c ? (meta(c) ?? (ehCpa ? null : nomeDoTipo(c.tipo).toLowerCase())) : null}
      />
    );
  }

  return (
    <td>
      {lista.map((c) => {
        const v = variacao(c[medida], ehCpa ? c.cpaAnterior : c.anterior, ehCpa ? "menor" : "maior");
        return (
          <div
            key={c.tipo}
            data-ajustar=""
            data-minimo="7"
            style={{ fontSize: 9.5, lineHeight: "14px", overflow: "hidden" }}
          >
            <span style={{ color: "var(--cinza)" }}>{nomeDoTipo(c.tipo)} </span>
            <strong>{formatar(c[medida])}</strong>{" "}
            <span style={{ fontSize: "0.9em" }}>
              <span className={estilos[v.julgamento]}>{v.texto}</span>
              {meta(c) ? <span style={{ color: "var(--cinza)" }}> · {meta(c)}</span> : null}
            </span>
          </div>
        );
      })}
    </td>
  );
}

function TabelaDeMidias({ dados }: { dados: DadosDoRelatorio }) {
  const linhas: [string, ChaveDePlataforma][] = [
    [PLATAFORMAS.google_ads.nome, "google_ads"],
    [PLATAFORMAS.meta_ads.nome, "meta_ads"],
    ["Total", "total"],
  ];
  const largura = [84, 110, 80, 78, 64, 66, 202, 190];
  const nomes = ["Plataforma", "Investimento", "Participação", "Impressões", "Cliques", "CTR", "Conversões", "CPA"];

  return (
    <table className={estilos.tabela} style={{ left: 43, top: 134, width: 874 }}>
      <colgroup>
        {largura.map((l, i) => (
          <col key={i} style={{ width: l }} />
        ))}
      </colgroup>
      <thead>
        <tr style={{ height: 26 }}>
          {nomes.map((n) => (
            <th key={n}>{n}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {linhas.map(([nome, chave]) => {
          const m = dados.midia[chave];
          return (
            <tr key={chave} className={chave === "total" ? estilos.linhaFinal : undefined} style={{ height: 52 }}>
              <td>{nome}</td>
              <Celula
                c={m.investimento}
                formatar={dinheiro}
                sentido="neutro"
                meta={m.verba === null ? null : `verba ${dinheiro(m.verba)}`}
              />
              <td>{chave === "total" ? (m.investimento.atual ? "100%" : "—") : percentual(m.participacao)}</td>
              <Celula c={m.impressoes} formatar={inteiro} sentido="maior" />
              <Celula c={m.cliques} formatar={inteiro} sentido="maior" />
              <Celula
                c={m.ctr}
                formatar={percentual}
                sentido="maior"
                meta={m.metaCtr === null ? null : `meta ${percentual(m.metaCtr)}`}
              />
              <CelulaDeConversoes bloco={m} medida="quantidade" />
              <CelulaDeConversoes bloco={m} medida="cpa" />
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function PaginaDaPlataforma({
  dados,
  textos,
  plataforma,
  numero,
  rodape,
}: {
  dados: DadosDoRelatorio;
  textos: Textos;
  plataforma: Plataforma;
  numero: number;
  rodape: string;
}) {
  const nome = PLATAFORMAS[plataforma].nome;
  const m = dados.midia[plataforma];
  const serie = dados.diario[plataforma];
  const grandes = colunas(4);
  const caixa = (i: number) => ({ x: grandes[i].x, y: 136, l: grandes[i].l, a: 108 });
  const pequenos: { rotulo: string; c: Comparado; formatar: (v: number | null) => string; sentido: Sentido; meta: string | null }[] = [
    { rotulo: "Impressões", c: m.impressoes, formatar: inteiro, sentido: "maior", meta: null },
    { rotulo: "CTR", c: m.ctr, formatar: percentual, sentido: "maior", meta: m.metaCtr === null ? null : `meta ${percentual(m.metaCtr)}` },
    { rotulo: "CPC", c: m.cpc, formatar: dinheiro, sentido: "menor", meta: m.metaCpc === null ? null : `meta ${dinheiro(m.metaCpc)}` },
    { rotulo: "CPM", c: m.cpm, formatar: dinheiro, sentido: "menor", meta: null },
  ];

  return (
    <PaginaInterna
      numero={numero}
      secao={nome}
      titulo={nome}
      complemento="· desempenho do mês"
      subtitulo={
        m.participacao === null
          ? dados.periodo.rotulo
          : `${dados.periodo.rotulo} · ${percentual(m.participacao)} do investimento total em mídia`
      }
      rodape={rodape}
    >
      <Cartao
        em={caixa(0)}
        rotulo="Investimento"
        valor={dinheiro(m.investimento.atual)}
        {...m.investimento}
        sentido="neutro"
        legenda={LEGENDA}
        meta={m.verba === null ? null : `verba do mês ${dinheiro(m.verba)}`}
        marcador
      />
      <Cartao em={caixa(1)} rotulo="Cliques" valor={inteiro(m.cliques.atual)} {...m.cliques} legenda={LEGENDA} />
      <CartaoDeConversoes em={caixa(2)} medida="quantidade" conversoes={m.conversoes} legenda={LEGENDA} />
      <CartaoDeConversoes em={caixa(3)} medida="cpa" conversoes={m.conversoes} legenda={LEGENDA} />

      {pequenos.map((p, i) => (
        <div key={p.rotulo} className={estilos.cartaoCinza} style={area({ x: grandes[i].x, y: 253, l: grandes[i].l, a: 60 })}>
          <Rotulo>
            {p.rotulo}
            {p.meta ? ` · ${p.meta}` : ""}
          </Rotulo>
          <Valor tamanho={17}>
            {p.formatar(p.c.atual)}{" "}
            <Seta v={variacao(p.c.atual, p.c.anterior, p.sentido)} />
          </Valor>
        </div>
      ))}

      {serie && m.investimento.atual !== null ? (
        <BarrasELinha
          area={{ x: 43, y: 326, largura: 520, altura: 156 }}
          pontos={serie.pontos}
          nomeDaLinha={serie.tipo ? `${nomeDoTipo(serie.tipo)} por dia` : null}
          rotulosNoMaximo={11}
        />
      ) : (
        <SemDados em={{ x: 43, y: 326, l: 520, a: 156 }}>Sem dados de {nome} neste período.</SemDados>
      )}
      <CartaoDeTexto
        em={{ x: 579, y: 324, l: 338, a: 160 }}
        etiqueta="Leitura"
        valor={textos[`ia_analise_${plataforma}`]}
      />
    </PaginaInterna>
  );
}

export function paginasDoMensal(dados: DadosDoRelatorio, textos: Textos, logoDoCliente: string | null) {
  const { periodo, midia, site, organico } = dados;
  const rodape = `${dados.cliente.nome} · Relatório mensal · ${periodo.rotulo}`;
  const comum = { dados, textos, rodape };
  const quatro = colunas(4);
  const cinco = colunas(5, 43, 874, 12);
  const alto = (c: { x: number; l: number }) => ({ ...c, y: 136, a: 108 });
  const total = midia.total;

  return [
    <Capa key="capa" dados={dados} logoDoCliente={logoDoCliente} />,

    <PaginaInterna
      key="resumo"
      numero={2}
      secao="Resumo executivo"
      titulo="Resumo"
      complemento="executivo"
      subtitulo={`${periodo.rotulo} · variações comparadas a ${periodo.rotuloAnterior}`}
      rodape={rodape}
    >
      <Cartao
        em={alto(quatro[0])}
        rotulo="Investimento total"
        valor={dinheiro(total.investimento.atual)}
        {...total.investimento}
        sentido="neutro"
        legenda={LEGENDA}
        marcador
      />
      <CartaoDeConversoes em={alto(quatro[1])} medida="quantidade" conversoes={total.conversoes} legenda={LEGENDA} />
      <CartaoDeConversoes em={alto(quatro[2])} medida="cpa" conversoes={total.conversoes} legenda={LEGENDA} />
      <Cartao
        em={alto(quatro[3])}
        rotulo="Sessões no site"
        valor={inteiro(site.sessoes.atual)}
        {...site.sessoes}
        legenda={LEGENDA}
      />
      <CartaoDeTexto
        em={{ x: 43, y: 262, l: 874, a: 220 }}
        etiqueta="Resumo do mês"
        valor={textos.ia_resumo_executivo}
        tamanho={15}
      />
    </PaginaInterna>,

    <PaginaInterna
      key="midias"
      numero={3}
      secao="Mídias"
      titulo="Mídias"
      complemento={dados.temCadastros ? "contra as metas" : "no mês"}
      subtitulo={`${periodo.rotulo} · variação em relação a ${periodo.rotuloAnterior} abaixo de cada número`}
      rodape={rodape}
    >
      <TabelaDeMidias dados={dados} />
      {total.investimento.atual !== null || total.investimento.anterior !== null ? (
        <BarrasPorPlataforma
          area={{ x: 43, y: 334, largura: 462, altura: 150 }}
          itens={(["google_ads", "meta_ads"] as const).map((p) => ({
            nome: PLATAFORMAS[p].nome,
            ...midia[p].investimento,
          }))}
          rotulos={{ anterior: periodo.rotuloAnterior, atual: periodo.rotulo }}
          formatar={dinheiro}
        />
      ) : (
        <SemDados em={{ x: 43, y: 334, l: 462, a: 150 }}>Sem investimento nos dois períodos.</SemDados>
      )}
      <CartaoDeTexto em={{ x: 521, y: 326, l: 396, a: 158 }} etiqueta="Leitura" valor={textos.ia_analise_midias} />
    </PaginaInterna>,

    <PaginaDaPlataforma key="google" {...comum} plataforma="google_ads" numero={4} />,
    <PaginaDaPlataforma key="meta" {...comum} plataforma="meta_ads" numero={5} />,

    <PaginaInterna
      key="site"
      numero={6}
      secao="Site"
      titulo="Site"
      complemento="· Google Analytics 4"
      subtitulo={`${periodo.rotulo} · variações em relação a ${periodo.rotuloAnterior}`}
      rodape={rodape}
    >
      {(
        [
          ["Sessões", site.sessoes, inteiro],
          ["Novos usuários", site.novosUsuarios, inteiro],
          ["Visualizações", site.visualizacoes, inteiro],
          ["Taxa de engajamento", site.engajamento, percentual],
          ["Duração média", site.duracaoMedia, duracao],
        ] as const
      ).map(([rotulo, c, formatar], i) => (
        <Cartao
          key={rotulo}
          em={alto(cinco[i])}
          rotulo={rotulo}
          valor={formatar(c.atual)}
          {...c}
          legenda={LEGENDA}
          marcador={i === 0}
        />
      ))}
      {dados.canais.length ? (
        <table className={estilos.tabela} style={{ left: 43, top: 260, width: 498 }}>
          <colgroup>
            <col style={{ width: 298 }} />
            <col style={{ width: 90 }} />
            <col style={{ width: 110 }} />
          </colgroup>
          <thead>
            <tr style={{ height: 30 }}>
              <th>Principais origens / mídias</th>
              <th>Sessões</th>
              <th>Engajamento</th>
            </tr>
          </thead>
          <tbody>
            {dados.canais.map((c) => (
              <tr key={c.nome} style={{ height: 36 }}>
                <td>
                  <div className={estilos.nomeLongo}>{c.nome}</div>
                </td>
                <td>{inteiro(c.sessoes)}</td>
                <td>{percentual(c.engajamento)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <SemDados em={{ x: 43, y: 260, l: 498, a: 222 }}>Sem dados do site neste período.</SemDados>
      )}
      <CartaoDeTexto em={{ x: 557, y: 260, l: 360, a: 224 }} etiqueta="Leitura" valor={textos.ia_analise_site} />
    </PaginaInterna>,

    <PaginaInterna
      key="organico"
      numero={7}
      secao="Busca orgânica"
      titulo="Busca orgânica"
      complemento="· Google Search Console"
      subtitulo={`${periodo.rotulo} · na posição média, ▼ significa que o site subiu no Google`}
      rodape={rodape}
    >
      <Cartao
        em={alto(quatro[0])}
        rotulo="Cliques orgânicos"
        valor={inteiro(organico.cliques.atual)}
        {...organico.cliques}
        legenda={LEGENDA}
        marcador
      />
      <Cartao
        em={alto(quatro[1])}
        rotulo="Impressões"
        valor={inteiro(organico.impressoes.atual)}
        {...organico.impressoes}
        legenda={LEGENDA}
      />
      <Cartao
        em={alto(quatro[2])}
        rotulo="CTR orgânico"
        valor={percentual(organico.ctr.atual)}
        {...organico.ctr}
        legenda={LEGENDA}
      />
      <Cartao
        em={alto(quatro[3])}
        rotulo="Posição média"
        valor={posicao(organico.posicao.atual)}
        v={variacaoDePosicao(organico.posicao.atual, organico.posicao.anterior)}
        legenda={LEGENDA}
      />
      {dados.consultas.length ? (
        <table className={estilos.tabela} style={{ left: 43, top: 260, width: 498 }}>
          <colgroup>
            <col style={{ width: 248 }} />
            <col style={{ width: 76 }} />
            <col style={{ width: 96 }} />
            <col style={{ width: 78 }} />
          </colgroup>
          <thead>
            <tr style={{ height: 30 }}>
              <th>Principais buscas</th>
              <th>Cliques</th>
              <th>Impressões</th>
              <th>Posição</th>
            </tr>
          </thead>
          <tbody>
            {dados.consultas.map((c) => (
              <tr key={c.termo} style={{ height: 36 }}>
                <td>
                  <div className={estilos.nomeLongo}>{c.termo}</div>
                </td>
                <td>{inteiro(c.cliques)}</td>
                <td>{inteiro(c.impressoes)}</td>
                <td>{posicao(c.posicao)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <SemDados em={{ x: 43, y: 260, l: 498, a: 222 }}>Sem buscas registradas neste período.</SemDados>
      )}
      <CartaoDeTexto em={{ x: 557, y: 260, l: 360, a: 224 }} etiqueta="Leitura" valor={textos.ia_analise_organico} />
    </PaginaInterna>,

    <PaginaInterna
      key="campanhas"
      numero={8}
      secao="Campanhas"
      titulo="Campanhas"
      complemento="em destaque"
      subtitulo={
        dados.campanhas.length === 1
          ? `A campanha com mais conversões em ${periodo.rotulo}`
          : `As campanhas com mais conversões em ${periodo.rotulo}`
      }
      rodape={rodape}
    >
      {dados.campanhas.length === 0 ? (
        <SemDados em={{ x: 43, y: 136, l: 874, a: 346 }}>Nenhuma campanha com investimento neste período.</SemDados>
      ) : null}
      {dados.campanhas.map((c, i) => {
        const { x, l } = colunas(3)[i];
        const metricas = [
          ["Investimento", dinheiro(c.investimento)],
          [nomeDoTipo(c.tipo), inteiro(c.conversoes)],
          ["CPA", dinheiro(c.cpa)],
          ["CTR", percentual(c.ctr)],
        ];
        return (
          <div key={`${c.nome}-${i}`}>
            <div className={estilos.cartao} style={area({ x, y: 136, l, a: 346 })} />
            <div
              className={estilos.caixa}
              style={{ left: x + 18, top: 148, fontSize: 25, fontWeight: 700, color: "var(--turquesa-texto)" }}
            >
              {String(i + 1).padStart(2, "0")}
            </div>
            <div className={estilos.caixa} style={{ left: x + l - 118, top: 156, width: 100, textAlign: "right" }}>
              <span className={estilos.capsula}>{PLATAFORMAS[c.plataforma].nome}</span>
            </div>
            <div className={estilos.caixa} style={{ left: x + 18, top: 194, width: l - 36, height: 54 }}>
              <div className={estilos.nomeDaCampanha}>{c.nome}</div>
            </div>
            {metricas.map(([rotulo, valor], n) => (
              <div
                key={rotulo}
                className={estilos.cartaoCinza}
                style={area({
                  x: x + 14 + (n % 2) * ((l - 36) / 2 + 8),
                  y: 258 + Math.floor(n / 2) * 52,
                  l: (l - 36) / 2,
                  a: 46,
                })}
              >
                <Rotulo>{rotulo}</Rotulo>
                <Valor tamanho={14}>{valor}</Valor>
              </div>
            ))}
            <div className={estilos.tituloDaSecao} style={{ left: x + 18, top: 366 }}>
              Por que se destacou
            </div>
            <Analise
              em={{ x: x + 18, y: 388, l: l - 36, a: 84 }}
              valor={textos[`ia_campanha_${i + 1}_comentario`]}
              tamanho={11.5}
            />
          </div>
        );
      })}
    </PaginaInterna>,

    <PaginaInterna
      key="diagnostico"
      numero={9}
      secao="Diagnóstico"
      titulo="Problemas"
      complemento="e sugestões"
      subtitulo="O que travou os resultados e o que recomendamos"
      rodape={rodape}
    >
      <CartaoDeTexto
        em={{ x: 43, y: 140, l: 430, a: 342 }}
        etiqueta="Problemas identificados"
        valor={textos.ia_problemas}
        lista
        tamanho={13.5}
      />
      <CartaoDeTexto
        em={{ x: 487, y: 140, l: 430, a: 342 }}
        etiqueta="Sugestões"
        valor={textos.ia_sugestoes}
        lista
        destaque
        tamanho={13.5}
      />
    </PaginaInterna>,

    <PaginaInterna
      key="proximos"
      numero={10}
      secao="Próximos passos"
      titulo="Próximos"
      complemento="passos"
      subtitulo="O que vamos fazer no próximo mês"
      rodape={rodape}
    >
      <div className={estilos.painel}>
        <h3>
          Plano para <span>o próximo mês</span>
        </h3>
        <p>Dúvidas ou ajustes? Fale com o time Tribuzana.</p>
      </div>
      <CartaoDeTexto
        em={{ x: 339, y: 142, l: 578, a: 340 }}
        etiqueta="Plano de ação"
        valor={textos.ia_proximos_passos}
        lista
        tamanho={14}
      />
    </PaginaInterna>,
  ];
}
