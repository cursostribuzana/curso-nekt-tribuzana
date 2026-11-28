/** Formatos em português do Brasil. Sem dado é sempre um traço. */

export const SEM_DADO = "—";

type Numero = number | null | undefined;

const semValor = (v: Numero): v is null | undefined => v === null || v === undefined || !Number.isFinite(v);

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const inteiros = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const umaCasa = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const exatos = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

export const dinheiro = (v: Numero) => (semValor(v) ? SEM_DADO : moeda.format(v));
export const inteiro = (v: Numero) => (semValor(v) ? SEM_DADO : inteiros.format(v));
/** Com até duas casas, para o detalhe de conversões fracionadas. */
export const numeroExato = (v: Numero) => (semValor(v) ? SEM_DADO : exatos.format(v));
/** Recebe fração: 0,433 vira "43,3%". */
export const percentual = (v: Numero) => (semValor(v) ? SEM_DADO : `${umaCasa.format(v * 100)}%`);

/** Posição média no Google, com uma casa. */
export const posicao = (v: Numero) => (semValor(v) ? SEM_DADO : umaCasa.format(v));

/** Segundos em minutos e segundos: 224 vira "03:44". */
export function duracao(v: Numero) {
  if (semValor(v)) return SEM_DADO;
  const total = Math.round(v);
  const dois = (n: number) => String(n).padStart(2, "0");
  return `${dois(Math.floor(total / 60))}:${dois(total % 60)}`;
}

/** Divisão que devolve null quando não há como calcular. */
export function dividir(numerador: Numero, denominador: Numero): number | null {
  if (semValor(numerador) || semValor(denominador) || denominador === 0) return null;
  return numerador / denominador;
}

export type Julgamento = "bom" | "ruim" | "neutro";

/** "maior": subir é bom · "menor": subir é ruim · "neutro": só informa. */
export type Sentido = "maior" | "menor" | "neutro";

export type Variacao = { texto: string; julgamento: Julgamento };

/**
 * Variação da posição no Google: diferença absoluta. Descer é bom,
 * porque a posição 1 é o topo.
 */
export function variacaoDePosicao(atual: Numero, anterior: Numero): Variacao {
  if (semValor(atual) || semValor(anterior)) return { texto: SEM_DADO, julgamento: "neutro" };
  const diferenca = atual - anterior;
  if (Math.abs(diferenca) < 0.05) return { texto: "= 0,0", julgamento: "neutro" };
  return {
    texto: `${diferenca > 0 ? "▲" : "▼"} ${umaCasa.format(Math.abs(diferenca))}`,
    julgamento: diferenca < 0 ? "bom" : "ruim",
  };
}

/** Variação relativa: a seta mostra a direção; o julgamento diz se melhorou. */
export function variacao(atual: Numero, anterior: Numero, sentido: Sentido = "maior"): Variacao {
  if (semValor(atual) || semValor(anterior) || anterior === 0) {
    return { texto: SEM_DADO, julgamento: "neutro" };
  }
  const relativa = (atual / anterior - 1) * 100;
  if (Math.abs(relativa) < 0.05) return { texto: "= 0,0%", julgamento: "neutro" };

  const subiu = relativa > 0;
  const julgamento: Julgamento =
    sentido === "neutro" ? "neutro" : subiu === (sentido === "maior") ? "bom" : "ruim";
  return { texto: `${subiu ? "▲" : "▼"} ${umaCasa.format(Math.abs(relativa))}%`, julgamento };
}
