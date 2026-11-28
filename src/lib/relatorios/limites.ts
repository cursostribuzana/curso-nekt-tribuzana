/** Limites de uso da IA para o usuário cliente (a equipe não tem limite). */
export const REGERACOES_POR_TEXTO = 3;
/** pedidos do conjunto de textos que podem falhar por inteiro antes de encerrar */
export const GERACOES_INICIAIS = 3;
export const TENTATIVAS = 3;

/**
 * O cliente gera o conjunto de textos uma vez. Pedidos que não entregaram nada
 * não contam como essa vez, mas também têm um teto.
 */
export function inicialDisponivel(linhas: { tentativa: number; sucesso: boolean }[]) {
  const pedidos = linhas.filter((l) => l.tentativa === 1).length;
  return !linhas.some((l) => l.sucesso) && pedidos < GERACOES_INICIAIS;
}
