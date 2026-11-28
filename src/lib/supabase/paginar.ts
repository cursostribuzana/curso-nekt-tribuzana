/** A API devolve no máximo 1.000 linhas por vez; busca em páginas até acabar. */
const TAMANHO = 1000;
const MAXIMO_DE_PAGINAS = 20;

type Resposta<T> = { data: T[] | null; error: { message: string } | null };

export async function todasAsLinhas<T>(
  pagina: (de: number, ate: number) => PromiseLike<Resposta<T>>,
  oQue: string,
): Promise<T[]> {
  const linhas: T[] = [];
  for (let i = 0; i < MAXIMO_DE_PAGINAS; i++) {
    const { data, error } = await pagina(i * TAMANHO, (i + 1) * TAMANHO - 1);
    if (error) throw new Error(`Não foi possível carregar ${oQue}: ${error.message}`);
    linhas.push(...(data ?? []));
    if ((data?.length ?? 0) < TAMANHO) return linhas;
  }
  throw new Error(`Há dados demais em ${oQue}. Escolha um período menor.`);
}

export function exigir<T>(resposta: { data: T | null; error: { message: string } | null }, oQue: string): T {
  if (resposta.error) throw new Error(`Não foi possível carregar ${oQue}: ${resposta.error.message}`);
  return resposta.data as T;
}
