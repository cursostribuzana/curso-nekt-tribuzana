/** Formato do link de convite. Sem dependências, para ser testado. */

export const TIPOS_DE_LINK = ["invite", "recovery"] as const;
export type TipoDeLink = (typeof TIPOS_DE_LINK)[number];

/**
 * O código vai depois do "#": essa parte não é enviada ao servidor nem fica nos
 * registros de acesso.
 */
export function montarLink(origem: string, codigo: string, tipo: TipoDeLink) {
  return `${origem}/convite#${new URLSearchParams({ codigo, tipo })}`;
}

export function lerLink(trecho: string): { codigo: string; tipo: TipoDeLink } | null {
  const dados = new URLSearchParams(trecho.replace(/^#/, ""));
  const codigo = dados.get("codigo") ?? "";
  const tipo = TIPOS_DE_LINK.find((t) => t === dados.get("tipo"));
  return /^[A-Za-z0-9_-]{10,200}$/.test(codigo) && tipo ? { codigo, tipo } : null;
}

/** Quem ainda não criou a senha pelo link. */
export const convitePendente = (metadados: Record<string, unknown> | undefined) =>
  metadados?.convite_pendente === true;
