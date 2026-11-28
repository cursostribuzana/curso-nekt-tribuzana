/**
 * Garante que nada vaze: reduz a fonte de cada caixa marcada com data-ajustar
 * até o conteúdo caber. Roda no navegador, na prévia e antes de gerar o PDF.
 */
// na largura não há folga: um pixel a mais já corta com reticências
const sobra = (e: HTMLElement) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth;

/** Devolve quantas caixas continuaram sem caber no tamanho mínimo. */
export function ajustarTextos(raiz: ParentNode): number {
  let semCaber = 0;
  for (const caixa of raiz.querySelectorAll<HTMLElement>("[data-ajustar]")) {
    // volta ao tamanho original antes de medir de novo
    caixa.dataset.original ??= caixa.style.fontSize;
    caixa.style.fontSize = caixa.dataset.original;

    const minimo = Number(caixa.dataset.minimo ?? 8);
    let tamanho = parseFloat(getComputedStyle(caixa).fontSize);
    while (sobra(caixa) && tamanho > minimo) {
      tamanho = Math.max(minimo, tamanho - 0.5);
      caixa.style.fontSize = `${tamanho}px`;
    }
    if (sobra(caixa)) semCaber++;
  }
  return semCaber;
}
