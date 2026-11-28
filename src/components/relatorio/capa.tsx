import { formatarData } from "@/lib/datas";
import type { DadosDoRelatorio } from "@/lib/relatorios/dados";

import { Pagina } from "./pecas";
import estilos from "./relatorio.module.css";

/** Quadrados acesos da grade (coluna, linha); um deles em turquesa. */
const ACESOS: [number, number, string][] = [
  [4, 1, "#43437a"],
  [2, 2, "#43437a"],
  [5, 2, "#00c7cc"],
  [6, 3, "#4a4a80"],
  [3, 4, "#43437a"],
  [7, 5, "#43437a"],
  [5, 6, "#4a4a80"],
];

function Grade() {
  const lado = 40;
  const colunas = 10;
  const linhas = 8;
  return (
    <svg
      className={estilos.grafico}
      style={{ left: 520, top: 50 }}
      width={colunas * lado + 1}
      height={linhas * lado + 1}
      aria-hidden="true"
    >
      {Array.from({ length: colunas * linhas }, (_, i) => {
        const c = i % colunas;
        const l = Math.floor(i / colunas);
        // a grade se dissolve do centro para as bordas
        const distancia = Math.hypot((c - 4.5) / 5.5, (l - 3.5) / 4.5);
        return (
          <rect
            key={i}
            x={c * lado + 0.5}
            y={l * lado + 0.5}
            width={lado}
            height={lado}
            fill="none"
            stroke="#8f8fc4"
            strokeOpacity={Math.max(0, 0.34 * (1 - distancia * 0.85))}
          />
        );
      })}
      {ACESOS.map(([c, l, cor]) => (
        <rect key={`${c}-${l}`} x={c * lado + 1} y={l * lado + 1} width={lado - 1} height={lado - 1} fill={cor} />
      ))}
    </svg>
  );
}

export function Capa({ dados, logoDoCliente }: { dados: DadosDoRelatorio; logoDoCliente: string | null }) {
  const { periodo, cliente, tipo } = dados;
  // nomes longos começam menores; o ajuste automático completa
  const tamanho = cliente.nome.length > 28 ? 32 : 40;

  return (
    <Pagina rotulo="Capa">
      <div className={estilos.caixa} style={{ left: 0, top: 0, width: 960, height: 540, background: "var(--marinho)" }} />
      <div style={{ color: "#fff" }}>
        <Grade />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className={estilos.marca}
          style={{ left: 41, top: 42, width: 182, height: 46 }}
          src="/brand/tribuzana-marca-negativa.png"
          alt="Tribuzana"
        />
        <div className={estilos.caixa} style={{ left: 43, top: 151 }}>
          <span
            className={estilos.capsula}
            style={{ background: "var(--turquesa)", color: "var(--grafite)", fontWeight: 600, fontSize: 11 }}
          >
            Relatório {tipo}
          </span>
        </div>
        <div className={estilos.nomeDoCliente} style={{ fontSize: tamanho }} data-ajustar="" data-minimo="18">
          {cliente.nome}
        </div>
        <div
          className={estilos.caixa}
          style={{ left: 43, top: 313, fontSize: 21, fontWeight: 600, color: "var(--turquesa)" }}
        >
          {tipo === "semanal" ? `Semana de ${periodo.rotulo}` : periodo.rotulo}
        </div>
        <div className={estilos.caixa} style={{ left: 43, top: 452, width: 64, height: 2, background: "var(--turquesa)" }} />
        <div className={estilos.caixa} style={{ left: 43, top: 468, fontSize: 11, color: "#c9c9dd" }}>
          Período: {formatarData(periodo.inicio)} a {formatarData(periodo.fim)}
          {"   ·   "}Gerado em {formatarData(dados.geradoEm)}
        </div>
        {logoDoCliente ? (
          <div className={estilos.logoDoCliente}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoDoCliente} alt={`Logo ${cliente.nome}`} />
          </div>
        ) : null}
      </div>
    </Pagina>
  );
}
