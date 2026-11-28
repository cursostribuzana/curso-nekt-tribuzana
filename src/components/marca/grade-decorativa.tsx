import { cn } from "@/lib/utils";

const COLUNAS = 10;
const LINHAS = 10;
const LADO = 40;

// [coluna, linha] dos quadrados preenchidos
const SUAVES: [number, number][] = [
  [5, 2], [3, 3], [7, 4], [4, 5], [8, 6], [6, 7], [2, 6], [8, 1],
];
const DESTAQUE: [number, number] = [6, 3];

/** Grade de quadrados que se dissolve nas bordas (elemento da identidade). */
export function GradeDecorativa({ className }: { className?: string }) {
  const largura = COLUNAS * LADO;
  const altura = LINHAS * LADO;

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${largura} ${altura}`}
      className={cn("[mask-image:radial-gradient(closest-side,black_35%,transparent)]", className)}
    >
      <g stroke="#ffffff" strokeOpacity="0.14">
        {Array.from({ length: COLUNAS + 1 }, (_, i) => (
          <line key={`v${i}`} x1={i * LADO} y1={0} x2={i * LADO} y2={altura} />
        ))}
        {Array.from({ length: LINHAS + 1 }, (_, i) => (
          <line key={`h${i}`} x1={0} y1={i * LADO} x2={largura} y2={i * LADO} />
        ))}
      </g>
      {SUAVES.map(([x, y]) => (
        <rect
          key={`${x}-${y}`}
          x={x * LADO}
          y={y * LADO}
          width={LADO}
          height={LADO}
          fill="#ffffff"
          fillOpacity="0.1"
        />
      ))}
      <rect x={DESTAQUE[0] * LADO} y={DESTAQUE[1] * LADO} width={LADO} height={LADO} fill="#00c7cc" />
    </svg>
  );
}
