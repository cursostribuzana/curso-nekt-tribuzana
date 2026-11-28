/**
 * Peças das páginas do relatório. Sem estado e sem acesso a dados: servem à
 * prévia da revisão e à página impressa.
 *
 * Elementos com data-ajustar têm a fonte reduzida até caber (veja ajustar.ts).
 */
import type { CSSProperties, ReactNode } from "react";

import { dinheiro, inteiro, SEM_DADO, variacao, type Sentido, type Variacao } from "@/lib/formato";
import { nomeDoTipo, SEM_CLASSIFICACAO } from "@/lib/midia";
import type { ConversaoDoRelatorio } from "@/lib/relatorios/dados";

import estilos from "./relatorio.module.css";

export type Area = { x: number; y: number; l: number; a: number };

export const area = ({ x, y, l, a }: Area): CSSProperties => ({ left: x, top: y, width: l, height: a });

export function Pagina({ children, rotulo }: { children: ReactNode; rotulo: string }) {
  return (
    <section className={estilos.pagina} data-pagina={rotulo} aria-label={rotulo}>
      {children}
    </section>
  );
}

export function PaginaInterna({
  numero,
  secao,
  titulo,
  complemento,
  subtitulo,
  rodape,
  children,
}: {
  numero: number;
  secao: string;
  /** parte escura do título */
  titulo: string;
  /** parte cinza */
  complemento: string;
  subtitulo: string;
  rodape: string;
  children: ReactNode;
}) {
  const doisDigitos = (n: number) => String(n).padStart(2, "0");
  return (
    <Pagina rotulo={`${titulo} ${complemento}`}>
      <div className={estilos.caixa} style={{ left: 43, top: 30 }}>
        <span className={estilos.capsula}>
          {doisDigitos(numero - 1)} · {secao}
        </span>
      </div>
      <h2 className={estilos.titulo}>
        {titulo} <span>{complemento}</span>
        <i />
      </h2>
      <p className={estilos.subtitulo}>{subtitulo}</p>
      {children}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={estilos.marca} src="/brand/tribuzana-marca-positiva.png" alt="Tribuzana" />
      <p className={estilos.rodape}>{rodape}</p>
      <span className={estilos.numeroDaPagina}>{doisDigitos(numero)}</span>
    </Pagina>
  );
}

export function Seta({ v, legenda }: { v: Variacao; legenda?: string }) {
  return (
    <span className={`${estilos.variacao} ${estilos[v.julgamento]}`}>
      {v.texto}
      {legenda ? <small>{legenda}</small> : null}
    </span>
  );
}

/** Número que encolhe se não couber na largura. */
export function Valor({ children, tamanho }: { children: ReactNode; tamanho: number }) {
  return (
    <div
      className={estilos.valor}
      data-ajustar=""
      data-minimo={Math.round(tamanho * 0.5)}
      style={{ fontSize: tamanho, lineHeight: `${Math.round(tamanho * 1.3)}px`, overflow: "hidden" }}
    >
      {children}
    </div>
  );
}

export function Rotulo({ children, marcador = false }: { children: ReactNode; marcador?: boolean }) {
  return (
    <div className={estilos.rotulo}>
      {marcador ? (
        <span
          style={{ display: "inline-block", width: 6, height: 6, marginRight: 6, background: "var(--turquesa)" }}
        />
      ) : null}
      {children}
    </div>
  );
}

export function Cartao({
  em,
  rotulo,
  valor,
  atual,
  anterior,
  sentido = "maior",
  legenda,
  meta,
  marcador,
  v,
}: {
  em: Area;
  rotulo: string;
  valor: string;
  atual?: number | null;
  anterior?: number | null;
  sentido?: Sentido;
  legenda: string;
  meta?: string | null;
  marcador?: boolean;
  /** variação já calculada (posição no Google) */
  v?: Variacao;
}) {
  return (
    <div className={estilos.cartao} style={area(em)}>
      <Rotulo marcador={marcador}>{rotulo}</Rotulo>
      <Valor tamanho={27}>{valor}</Valor>
      <div>
        <Seta v={v ?? variacao(atual, anterior, sentido)} legenda={legenda} />
      </div>
      {meta ? <p className={estilos.meta}>{meta}</p> : null}
    </div>
  );
}

export const MAXIMO_DE_TIPOS = 3;

/**
 * Cartão de conversões ou de custo por conversão. Com um tipo, igual ao modelo;
 * com mais, lista cada um (nunca soma tipos diferentes).
 */
export function CartaoDeConversoes({
  em,
  medida,
  conversoes,
  legenda,
}: {
  em: Area;
  medida: "quantidade" | "cpa";
  conversoes: ConversaoDoRelatorio[];
  legenda: string;
}) {
  const ehCpa = medida === "cpa";
  const titulo = ehCpa ? "Custo por conversão" : "Conversões";
  const valor = (c: ConversaoDoRelatorio) => (ehCpa ? dinheiro(c.cpa) : inteiro(c.quantidade));
  const seta = (c: ConversaoDoRelatorio) =>
    ehCpa ? variacao(c.cpa, c.cpaAnterior, "menor") : variacao(c.quantidade, c.anterior);

  if (conversoes.length <= 1) {
    const [unico] = conversoes;
    const comTipo = !ehCpa && unico ? `${titulo} · ${nomeDoTipo(unico.tipo)}` : titulo;
    return (
      <div className={estilos.cartao} style={area(em)}>
        <Rotulo>{comTipo}</Rotulo>
        <Valor tamanho={27}>{unico ? valor(unico) : SEM_DADO}</Valor>
        <div>
          <Seta v={unico ? seta(unico) : variacao(null, null)} legenda={legenda} />
        </div>
        {ehCpa && unico?.tipo === SEM_CLASSIFICACAO ? (
          <p className={estilos.meta}>Campanhas sem tipo definido</p>
        ) : null}
      </div>
    );
  }

  const ocultos = conversoes.length - MAXIMO_DE_TIPOS;
  return (
    <div className={estilos.cartao} style={area(em)}>
      <Rotulo>{titulo}</Rotulo>
      <div data-ajustar="" data-minimo="7" style={{ height: em.a - 40, overflow: "hidden", fontSize: 11 }}>
        {conversoes.slice(0, MAXIMO_DE_TIPOS).map((c) => (
          <div key={c.tipo} style={{ marginTop: 3 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 6, whiteSpace: "nowrap" }}>
              <span style={{ color: "var(--cinza)" }}>{nomeDoTipo(c.tipo)}</span>
              <span>
                <strong style={{ fontSize: "1.2em" }}>{valor(c)}</strong>{" "}
                <span className={estilos[seta(c).julgamento]} style={{ fontSize: "0.85em", fontWeight: 600 }}>
                  {seta(c).texto}
                </span>
              </span>
            </div>
          </div>
        ))}
        {ocultos > 0 ? <div className={estilos.meta}>+ {ocultos} outro(s) tipo(s)</div> : null}
      </div>
    </div>
  );
}

export type FormatoDaCaixa = "texto" | "lista";

/** Caixa de tamanho fixo com um texto da IA. */
export function Analise({
  em,
  valor,
  lista = false,
  tamanho = 12,
  negrito = false,
}: {
  em: Area;
  valor: string | undefined;
  lista?: boolean;
  tamanho?: number;
  negrito?: boolean;
}) {
  const texto = valor?.trim();
  const classe = !texto ? estilos.vazio : lista ? estilos.lista : estilos.analise;
  return (
    <div
      className={`${estilos.caixa} ${classe}`}
      style={{ ...area(em), fontSize: tamanho, fontWeight: negrito ? 700 : undefined }}
      data-ajustar=""
      data-minimo="8"
    >
      {!texto
        ? "Texto ainda não preenchido."
        : lista
          ? texto
              .split("\n")
              .filter((l) => l.trim())
              .map((linha, i) => (
                <p key={i} className={linha.trim().startsWith("•") ? estilos.marcador : undefined}>
                  {linha.trim()}
                </p>
              ))
          : texto}
    </div>
  );
}

/** Cartão com uma etiqueta e um texto da IA. */
export function CartaoDeTexto({
  em,
  etiqueta,
  destaque = false,
  ...analise
}: {
  em: Area;
  etiqueta: string;
  destaque?: boolean;
  valor: string | undefined;
  lista?: boolean;
  tamanho?: number;
}) {
  return (
    <>
      <div className={destaque ? estilos.cartaoDestaque : estilos.cartao} style={area(em)} />
      <div className={estilos.caixa} style={{ left: em.x + 18, top: em.y + 14 }}>
        <span className={estilos.etiqueta} style={destaque ? { background: "#fff" } : undefined}>
          {etiqueta}
        </span>
      </div>
      <Analise em={{ x: em.x + 20, y: em.y + 45, l: em.l - 40, a: em.a - 55 }} {...analise} />
    </>
  );
}

export function SemDados({ em, children }: { em: Area; children: ReactNode }) {
  return (
    <div className={estilos.semDados} style={area(em)}>
      {children}
    </div>
  );
}
