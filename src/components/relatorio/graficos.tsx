/**
 * Gráficos do relatório em SVG puro: desenham igual no navegador e no PDF.
 * Cores do Guia: barras em azul-marinho, período anterior claro, linhas turquesa.
 */
import { inteiro } from "@/lib/formato";

import estilos from "./relatorio.module.css";

const MARINHO = "#343466";
const ANTERIOR = "#c9c9dd";
const TURQUESA = "#00c7cc";
const EIXO = "#8c8b88";
const GRADE = "#e4e3df";
const FONTE = 8.5;

type Area = { x: number; y: number; largura: number; altura: number };

const posicionar = (a: Area) => ({
  className: estilos.grafico,
  style: { left: a.x, top: a.y },
  width: a.largura,
  height: a.altura,
  viewBox: `0 0 ${a.largura} ${a.altura}`,
});

/** Teto redondo para o eixo: 1, 2, 2,5, 5 ou 10 vezes uma potência de 10. */
export function tetoDoEixo(maximo: number) {
  if (!(maximo > 0)) return 1;
  const base = 10 ** Math.floor(Math.log10(maximo));
  return [1, 2, 2.5, 5, 10].map((m) => m * base).find((t) => t >= maximo)!;
}

const compacto = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });
const curto = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const rotuloDoEixo = (v: number) => (v >= 10000 ? compacto.format(v) : curto.format(v));

function Legenda({ x, itens }: { x: number; itens: { nome: string; cor: string; linha?: boolean }[] }) {
  // largura aproximada de cada item, para não sobrepor
  const larguras = itens.map((i) => 22 + i.nome.length * 4.7);
  return itens.map((item, n) => {
    const inicio = x + larguras.slice(0, n).reduce((s, l) => s + l, 0);
    return (
      <g key={item.nome} transform={`translate(${inicio}, 0)`}>
        {item.linha ? (
          <rect x={0} y={4} width={10} height={2.5} fill={item.cor} />
        ) : (
          <rect x={1} y={1.5} width={8} height={8} rx={2} fill={item.cor} />
        )}
        <text x={14} y={9} fontSize={FONTE} fill={EIXO}>
          {item.nome}
        </text>
      </g>
    );
  });
}

/** Barra com o topo arredondado, apoiada na base. */
function barra(x: number, base: number, largura: number, altura: number) {
  const r = Math.min(3, largura / 2, altura);
  return `M${x},${base}v${-(altura - r)}q0,${-r} ${r},${-r}h${largura - 2 * r}q${r},0 ${r},${r}v${altura - r}z`;
}

/** Investimento por plataforma: período anterior × atual. */
export function BarrasPorPlataforma({
  area,
  itens,
  rotulos,
  formatar,
}: {
  area: Area;
  itens: { nome: string; anterior: number | null; atual: number | null }[];
  rotulos: { anterior: string; atual: string };
  formatar: (v: number) => string;
}) {
  const topo = 28;
  const base = area.altura - 16;
  const teto = Math.max(1, ...itens.flatMap((i) => [i.anterior ?? 0, i.atual ?? 0])) * 1.05;
  const grupo = area.largura / itens.length;
  const largura = Math.min(52, grupo / 3);

  return (
    <svg {...posicionar(area)} role="img" aria-label="Investimento por plataforma">
      <Legenda
        x={0}
        itens={[
          { nome: `Investimento · ${rotulos.anterior}`, cor: ANTERIOR },
          { nome: `Investimento · ${rotulos.atual}`, cor: MARINHO },
        ]}
      />
      <line x1={0} x2={area.largura} y1={base} y2={base} stroke={GRADE} />
      {itens.map((item, i) => {
        const centro = grupo * (i + 0.5);
        return (
          <g key={item.nome}>
            {[
              { valor: item.anterior, cor: ANTERIOR, x: centro - largura - 1 },
              { valor: item.atual, cor: MARINHO, x: centro + 1 },
            ].map(({ valor, cor, x }, n) => {
              if (!valor) return null;
              const altura = Math.max(1, (valor / teto) * (base - topo));
              return (
                <g key={n}>
                  <path d={barra(x, base, largura, altura)} fill={cor} />
                  <text
                    x={n === 0 ? x + largura : x}
                    y={base - altura - 4}
                    textAnchor={n === 0 ? "end" : "start"}
                    fontSize={FONTE}
                    fill={n === 0 ? EIXO : MARINHO}
                    fontWeight={n === 0 ? 400 : 600}
                  >
                    {formatar(valor)}
                  </text>
                </g>
              );
            })}
            <text x={centro} y={base + 12} textAnchor="middle" fontSize={FONTE + 0.5} fill={EIXO}>
              {item.nome}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Eixo duplo: investimento em barras (esquerda) e conversões em linha (direita). */
export function BarrasELinha({
  area,
  pontos,
  nomeDaLinha,
  rotulosNoMaximo = 8,
}: {
  area: Area;
  pontos: { rotulo: string; investimento: number | null; conversoes: number | null }[];
  nomeDaLinha: string | null;
  rotulosNoMaximo?: number;
}) {
  const esquerda = 34;
  const direita = nomeDaLinha ? 28 : 4;
  const topo = 20;
  const base = area.altura - 16;
  const largura = area.largura - esquerda - direita;
  const passo = largura / Math.max(1, pontos.length);
  const tetoInv = tetoDoEixo(Math.max(0, ...pontos.map((p) => p.investimento ?? 0)));
  const tetoConv = tetoDoEixo(Math.max(0, ...pontos.map((p) => p.conversoes ?? 0)));
  const x = (i: number) => esquerda + passo * (i + 0.5);
  const y = (v: number, teto: number) => base - (v / teto) * (base - topo);
  const salto = Math.max(1, Math.ceil(pontos.length / rotulosNoMaximo));

  // a linha se interrompe onde não há dado
  const caminho = pontos
    .map((p, i) => {
      if (p.conversoes === null) return "";
      const comando = (pontos[i - 1]?.conversoes ?? null) === null ? "M" : "L";
      return `${comando}${x(i)},${y(p.conversoes, tetoConv)}`;
    })
    .join("");

  return (
    <svg {...posicionar(area)} role="img" aria-label="Investimento e conversões no tempo">
      <Legenda
        x={esquerda}
        itens={[
          { nome: "Investimento (R$)", cor: MARINHO },
          ...(nomeDaLinha ? [{ nome: nomeDaLinha, cor: TURQUESA, linha: true }] : []),
        ]}
      />
      {[0, 0.5, 1].map((f) => (
        <g key={f}>
          <line x1={esquerda} x2={area.largura - direita} y1={y(f, 1)} y2={y(f, 1)} stroke={GRADE} />
          <text x={esquerda - 4} y={y(f, 1) + 3} textAnchor="end" fontSize={FONTE} fill={EIXO}>
            {rotuloDoEixo(tetoInv * f)}
          </text>
          {nomeDaLinha ? (
            <text x={area.largura - direita + 4} y={y(f, 1) + 3} fontSize={FONTE} fill={EIXO}>
              {rotuloDoEixo(tetoConv * f)}
            </text>
          ) : null}
        </g>
      ))}
      {pontos.map((p, i) => {
        const w = Math.max(2, Math.min(24, passo - 2));
        const altura = ((p.investimento ?? 0) / tetoInv) * (base - topo);
        return (
          <g key={p.rotulo}>
            {altura > 0 ? <path d={barra(x(i) - w / 2, base, w, Math.max(1, altura))} fill={MARINHO} /> : null}
            {(pontos.length - 1 - i) % salto === 0 ? (
              <text x={x(i)} y={base + 11} textAnchor="middle" fontSize={FONTE} fill={EIXO}>
                {p.rotulo}
              </text>
            ) : null}
          </g>
        );
      })}
      {nomeDaLinha ? (
        <>
          <path d={caminho} fill="none" stroke={TURQUESA} strokeWidth={2} strokeLinejoin="round" />
          {pontos.length <= 12
            ? pontos.map((p, i) =>
                p.conversoes === null ? null : (
                  <circle
                    key={p.rotulo}
                    cx={x(i)}
                    cy={y(p.conversoes, tetoConv)}
                    r={3}
                    fill={TURQUESA}
                    stroke="#faf9f7"
                    strokeWidth={1.5}
                  />
                ),
              )
            : null}
        </>
      ) : null}
    </svg>
  );
}

/** Conversões por semana, com a próxima tracejada (valor central da expectativa). */
export function Tendencia({
  area,
  pontos,
  projecao,
  nome,
}: {
  area: Area;
  pontos: { rotulo: string; valor: number | null }[];
  projecao: number | null;
  nome: string;
}) {
  const topo = 30;
  const base = area.altura - 16;
  const colunas = pontos.length + 1;
  const passo = (area.largura - 16) / colunas;
  const teto = tetoDoEixo(Math.max(0, projecao ?? 0, ...pontos.map((p) => p.valor ?? 0)));
  const x = (i: number) => 8 + passo * (i + 0.5);
  const y = (v: number) => base - (v / teto) * (base - topo);

  const validos = pontos.flatMap((p, i) => (p.valor === null ? [] : [{ i, v: p.valor, rotulo: p.rotulo }]));
  const ultimo = validos.at(-1);

  return (
    <svg {...posicionar(area)} role="img" aria-label="Conversões por semana e expectativa">
      <Legenda
        x={8}
        itens={[
          { nome: `${nome} por semana`, cor: TURQUESA, linha: true },
          { nome: "Expectativa (tracejado)", cor: MARINHO, linha: true },
        ]}
      />
      <line x1={0} x2={area.largura} y1={base} y2={base} stroke={GRADE} />
      <polyline
        points={validos.map((p) => `${x(p.i)},${y(p.v)}`).join(" ")}
        fill="none"
        stroke={TURQUESA}
        strokeWidth={2}
      />
      {validos.map((p) => (
        <g key={p.rotulo}>
          <circle cx={x(p.i)} cy={y(p.v)} r={3} fill={TURQUESA} stroke="#faf9f7" strokeWidth={1.5} />
          <text x={x(p.i)} y={y(p.v) - 7} textAnchor="middle" fontSize={FONTE} fill={MARINHO} fontWeight={600}>
            {inteiro(p.v)}
          </text>
        </g>
      ))}
      {ultimo && projecao !== null ? (
        <g>
          <line
            x1={x(ultimo.i)}
            y1={y(ultimo.v)}
            x2={x(pontos.length)}
            y2={y(projecao)}
            stroke={MARINHO}
            strokeWidth={2}
            strokeDasharray="4 3"
          />
          <circle cx={x(pontos.length)} cy={y(projecao)} r={3.5} fill="#faf9f7" stroke={MARINHO} strokeWidth={2} />
          <text x={x(pontos.length)} y={y(projecao) - 8} textAnchor="middle" fontSize={FONTE} fill={MARINHO}>
            ≈ {inteiro(projecao)}
          </text>
        </g>
      ) : null}
      {pontos.map((p, i) => (
        <text key={p.rotulo} x={x(i)} y={base + 11} textAnchor="middle" fontSize={7.5} fill={EIXO}>
          {p.rotulo.slice(0, 5)}
        </text>
      ))}
      <text x={x(pontos.length)} y={base + 11} textAnchor="middle" fontSize={7.5} fill={MARINHO} fontWeight={600}>
        próxima
      </text>
    </svg>
  );
}
