/** As 6 páginas do relatório semanal. */
import { dinheiro, inteiro, percentual, variacao, type Sentido } from "@/lib/formato";
import { nomeDoTipo, PLATAFORMAS, SEM_CLASSIFICACAO } from "@/lib/midia";
import type { Comparado, DadosDoRelatorio, Semana } from "@/lib/relatorios/dados";
import { valorCentral, type Textos } from "@/lib/relatorios/textos";

import { Capa } from "./capa";
import { BarrasELinha, Tendencia } from "./graficos";
import { colunas } from "./mensal";
import {
  Analise,
  area,
  Cartao,
  CartaoDeConversoes,
  CartaoDeTexto,
  MAXIMO_DE_TIPOS,
  PaginaInterna,
  SemDados,
  Seta,
} from "./pecas";
import estilos from "./relatorio.module.css";

const LEGENDA = "vs. semana anterior";

function QuadroPorPlataforma({ dados }: { dados: DadosDoRelatorio }) {
  return (
    <>
      <div className={estilos.cartao} style={area({ x: 641, y: 136, l: 276, a: 224 })} />
      <div className={estilos.caixa} style={{ left: 657, top: 146 }}>
        <div className={estilos.rotulo}>Por plataforma</div>
      </div>
      {(["google_ads", "meta_ads"] as const).map((p, i) => {
        const m = dados.midia[p];
        const tipos = m.conversoes.slice(0, MAXIMO_DE_TIPOS);
        const topo = 170 + i * 94;
        const titulo = { color: "var(--cinza)", fontSize: 9.5 } as const;
        return (
          <div key={p}>
            <div className={estilos.tituloDaSecao} style={{ left: 657, top: topo }}>
              {PLATAFORMAS[p].nome}
            </div>
            <div
              className={estilos.caixa}
              style={{ ...area({ x: 657, y: topo + 22, l: 248, a: 66 }), overflow: "hidden", fontSize: 11 }}
              data-ajustar=""
              data-minimo="7"
            >
              <div style={{ display: "grid", gridTemplateColumns: "1.15fr 1fr 1fr", columnGap: 6, whiteSpace: "nowrap" }}>
                <div>
                  <div style={titulo}>Investimento</div>
                  <strong>{dinheiro(m.investimento.atual)}</strong>
                  <div>
                    <Seta v={variacao(m.investimento.atual, m.investimento.anterior, "neutro")} />
                  </div>
                </div>
                {(["quantidade", "cpa"] as const).map((medida) => {
                  const ehCpa = medida === "cpa";
                  return (
                    <div key={medida}>
                      <div style={titulo}>{ehCpa ? "CPA" : "Conversões"}</div>
                      {tipos.length === 0 ? <strong>—</strong> : null}
                      {tipos.map((c) => {
                        const v = variacao(c[medida], ehCpa ? c.cpaAnterior : c.anterior, ehCpa ? "menor" : "maior");
                        return (
                          <div key={c.tipo}>
                            <strong>{(ehCpa ? dinheiro : inteiro)(c[medida])}</strong>
                            {tipos.length > 1 ? (
                              <span style={{ ...titulo, fontSize: "0.8em" }}> {nomeDoTipo(c.tipo).toLowerCase()}</span>
                            ) : null}
                            {tipos.length === 1 ? (
                              <div>
                                <Seta v={v} />
                              </div>
                            ) : (
                              <span className={estilos[v.julgamento]} style={{ fontSize: "0.75em" }}>
                                {" "}
                                {v.texto.split(" ")[0]}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

function TabelaDasSemanas({ dados }: { dados: DadosDoRelatorio }) {
  const semanas = dados.semanas.slice(-4);
  // os mesmos tipos em todas as colunas, na ordem do relatório
  const tipos = dados.midia.total.conversoes.slice(0, MAXIMO_DE_TIPOS).map((c) => c.tipo);
  for (const s of semanas) {
    for (const c of s.porTipo) if (!tipos.includes(c.tipo) && tipos.length < MAXIMO_DE_TIPOS) tipos.push(c.tipo);
  }

  const nomeCurto = (tipo: string) => (tipo === SEM_CLASSIFICACAO ? "Sem tipo" : nomeDoTipo(tipo));
  const porTipo = (s: Semana, medida: "quantidade" | "cpa") => {
    if (s.investimento === null || tipos.length === 0) return "—";
    return tipos.map((tipo) => {
      const c = s.porTipo.find((x) => x.tipo === tipo);
      const texto = medida === "cpa" ? dinheiro(c?.cpa) : inteiro(c?.quantidade ?? 0);
      return (
        <div key={tipo} style={{ lineHeight: "14px", fontSize: tipos.length > 1 ? 10 : undefined }}>
          {tipos.length > 1 ? (
            <span style={{ color: "var(--cinza)", fontSize: 8, fontWeight: 400 }}>
              {nomeCurto(tipo)}{" "}
            </span>
          ) : null}
          {texto}
        </div>
      );
    });
  };

  const sufixo = tipos.length === 1 ? ` · ${nomeCurto(tipos[0])}` : "";
  const linhas: [string, (s: Semana) => React.ReactNode][] = [
    ["Investimento", (s) => dinheiro(s.investimento)],
    [`Conversões${sufixo}`, (s) => porTipo(s, "quantidade")],
    ["Custo por conversão", (s) => porTipo(s, "cpa")],
    ["Cliques nos anúncios", (s) => inteiro(s.cliques)],
    ["CTR dos anúncios", (s) => percentual(s.ctr)],
    ["Sessões no site", (s) => inteiro(s.sessoes)],
    ["Cliques orgânicos", (s) => inteiro(s.cliquesOrganicos)],
  ];
  const atual = (i: number) => (i === semanas.length - 1 ? estilos.destaque : undefined);

  return (
    <table className={estilos.tabela} style={{ left: 43, top: 134, width: 546 }}>
      <colgroup>
        <col style={{ width: 150 }} />
        {semanas.map((s) => (
          <col key={s.rotulo} style={{ width: 99 }} />
        ))}
      </colgroup>
      <thead>
        <tr style={{ height: 26 }}>
          <th>Métrica</th>
          {semanas.map((s, i) => (
            <th key={s.rotulo} className={atual(i)}>
              {s.rotulo}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {linhas.map(([nome, valor]) => (
          <tr key={nome} style={{ height: 29 }}>
            <td>{nome}</td>
            {semanas.map((s, i) => (
              <td key={s.rotulo} className={atual(i)}>
                {valor(s)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function paginasDoSemanal(dados: DadosDoRelatorio, textos: Textos, logoDoCliente: string | null) {
  const { periodo, midia, site, organico, semanas, tipoPrincipal } = dados;
  const rodape = `${dados.cliente.nome} · Relatório semanal · ${periodo.rotulo}`;
  const total = midia.total;
  const tres = colunas(3, 43, 584, 12);
  const caixa = (n: number) => ({ x: tres[n % 3].x, l: tres[n % 3].l, y: 136 + Math.floor(n / 3) * 116, a: 108 });
  const principal = tipoPrincipal ? nomeDoTipo(tipoPrincipal) : null;
  const varios = total.conversoes.length > 1;
  const doPrincipal = (rotulo: string) => (varios && principal ? `${rotulo} · ${principal}` : rotulo);

  const cartao = (n: number, rotulo: string, c: Comparado, formatar: (v: number | null) => string, sentido: Sentido = "maior") => (
    <Cartao
      em={caixa(n)}
      rotulo={rotulo}
      valor={formatar(c.atual)}
      {...c}
      sentido={sentido}
      legenda={LEGENDA}
      marcador={n === 0}
    />
  );

  return [
    <Capa key="capa" dados={dados} logoDoCliente={logoDoCliente} />,

    <PaginaInterna
      key="numeros"
      numero={2}
      secao="Semana em números"
      titulo="A semana"
      complemento="em números"
      subtitulo={`${periodo.rotulo} · variações em relação à semana anterior`}
      rodape={rodape}
    >
      {cartao(0, "Investimento", total.investimento, dinheiro, "neutro")}
      <CartaoDeConversoes em={caixa(1)} medida="quantidade" conversoes={total.conversoes} legenda={LEGENDA} />
      <CartaoDeConversoes em={caixa(2)} medida="cpa" conversoes={total.conversoes} legenda={LEGENDA} />
      {cartao(3, "Cliques nos anúncios", total.cliques, inteiro)}
      {cartao(4, "Sessões no site", site.sessoes, inteiro)}
      {cartao(5, "Cliques orgânicos", organico.cliques, inteiro)}
      <QuadroPorPlataforma dados={dados} />
      <div className={estilos.cartao} style={area({ x: 43, y: 372, l: 874, a: 110 })} />
      <div className={estilos.caixa} style={{ left: 61, top: 388 }}>
        <span className={estilos.etiqueta}>Em resumo</span>
      </div>
      <Analise em={{ x: 148, y: 388, l: 748, a: 80 }} valor={textos.ia_semana_resumo} tamanho={17} />
    </PaginaInterna>,

    <PaginaInterna
      key="comparativo"
      numero={3}
      secao="Comparativo"
      titulo="Comparativo"
      complemento="das últimas 4 semanas"
      subtitulo="Semana do relatório em destaque, comparada às 3 semanas anteriores"
      rodape={rodape}
    >
      <TabelaDasSemanas dados={dados} />
      {semanas.some((s) => s.investimento !== null) ? (
        <BarrasELinha
          area={{ x: 604, y: 136, largura: 313, altura: 268 }}
          pontos={semanas.map((s) => ({
            rotulo: s.rotulo.slice(0, 5),
            investimento: s.investimento,
            conversoes: s.conversoes,
          }))}
          nomeDaLinha={principal ? `${principal} (8 semanas)` : null}
        />
      ) : (
        <SemDados em={{ x: 604, y: 136, l: 313, a: 268 }}>Sem dados de anúncios nas últimas 8 semanas.</SemDados>
      )}
      <div className={estilos.cartao} style={area({ x: 43, y: 418, l: 874, a: 66 })} />
      <div className={estilos.caixa} style={{ left: 61, top: 431 }}>
        <span className={estilos.etiqueta}>Leitura</span>
      </div>
      <Analise em={{ x: 130, y: 431, l: 768, a: 44 }} valor={textos.ia_comparativo} tamanho={13} />
    </PaginaInterna>,

    <PaginaInterna
      key="tendencia"
      numero={4}
      secao="Tendência"
      titulo="Próxima semana"
      complemento="· o que esperamos"
      subtitulo="Análise de tendência a partir das últimas semanas. É uma expectativa, não uma garantia."
      rodape={rodape}
    >
      <CartaoDeTexto em={{ x: 43, y: 136, l: 500, a: 348 }} etiqueta="Tendência" valor={textos.ia_tendencia} tamanho={13.5} />
      {(
        [
          ["Investimento", textos.ia_expectativa_investimento],
          [doPrincipal("Conversões"), textos.ia_expectativa_conversoes],
          [doPrincipal("Custo por conversão"), textos.ia_expectativa_cpa],
        ] as const
      ).map(([rotulo, valor], i) => (
        <div key={rotulo}>
          <div
            className={estilos.cartao}
            style={{ ...area({ x: 559, y: 136 + i * 62, l: 358, a: 54 }), borderLeft: "4px solid var(--turquesa)" }}
          />
          <div className={estilos.caixa} style={{ left: 576, top: 143 + i * 62, width: 330 }}>
            <div className={estilos.rotulo}>{rotulo}</div>
          </div>
          <Analise em={{ x: 576, y: 161 + i * 62, l: 330, a: 22 }} valor={valor} tamanho={15} negrito />
        </div>
      ))}
      {semanas.some((s) => s.conversoes !== null) && principal ? (
        <Tendencia
          area={{ x: 559, y: 326, largura: 358, altura: 156 }}
          pontos={semanas.map((s) => ({ rotulo: s.rotulo, valor: s.conversoes }))}
          projecao={valorCentral(textos.ia_expectativa_conversoes ?? "")}
          nome={principal}
        />
      ) : (
        <SemDados em={{ x: 559, y: 326, l: 358, a: 156 }}>Sem conversões para mostrar a tendência.</SemDados>
      )}
    </PaginaInterna>,

    <PaginaInterna
      key="destaques"
      numero={5}
      secao="Destaques"
      titulo="Destaques"
      complemento="e pontos de atenção"
      subtitulo="O que foi bem e o que pede cuidado"
      rodape={rodape}
    >
      <CartaoDeTexto
        em={{ x: 43, y: 140, l: 430, a: 342 }}
        etiqueta="Destaques"
        valor={textos.ia_destaques}
        lista
        destaque
        tamanho={13.5}
      />
      <CartaoDeTexto
        em={{ x: 487, y: 140, l: 430, a: 342 }}
        etiqueta="Pontos de atenção"
        valor={textos.ia_pontos_atencao}
        lista
        tamanho={13.5}
      />
    </PaginaInterna>,

    <PaginaInterna
      key="acoes"
      numero={6}
      secao="Ações"
      titulo="Ações"
      complemento="da semana"
      subtitulo="O que vamos fazer a partir desta segunda-feira"
      rodape={rodape}
    >
      <div className={estilos.painel}>
        <h3>
          Foco desta <span>semana</span>
        </h3>
        <p>Dúvidas ou ajustes? Fale com o time Tribuzana.</p>
      </div>
      <CartaoDeTexto
        em={{ x: 339, y: 142, l: 578, a: 340 }}
        etiqueta="Ações"
        valor={textos.ia_acoes_semana}
        lista
        tamanho={14}
      />
    </PaginaInterna>,
  ];
}
