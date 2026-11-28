/** Validação dos formulários de configuração. */
import { z } from "zod";

import { lerNumero } from "@/lib/numero-br";

const texto = z.string().trim();

/** Número em formato brasileiro, com limites. */
function numero({ minimo, maximo, positivo }: { minimo?: number; maximo: number; positivo?: boolean }) {
  return texto.transform((v, ctx) => {
    const n = lerNumero(v);
    const falhar = (mensagem: string) => {
      ctx.addIssue({ code: "custom", message: mensagem });
      return z.NEVER;
    };
    if (n === null) return falhar("Use números no formato 1.234,56.");
    if (positivo && n <= 0) return falhar("Informe um valor maior que zero.");
    if (minimo !== undefined && n < minimo) return falhar("Informe um valor válido.");
    if (n > maximo) return falhar("Valor alto demais.");
    return n;
  });
}

/** Campo que pode ficar em branco (vira null). Preserva a mensagem do erro. */
const opcional = <T>(esquema: z.ZodType<T, string>) =>
  texto.transform((v, ctx): T | null => {
    if (v === "") return null;
    const resultado = esquema.safeParse(v);
    if (resultado.success) return resultado.data;
    for (const problema of resultado.error.issues) {
      ctx.addIssue({ code: "custom", message: problema.message });
    }
    return z.NEVER;
  });

/** "AAAA-MM" do campo de mês vira o primeiro dia do mês. */
const mes = texto
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Escolha o mês.")
  .transform((v) => `${v}-01`);

const plataforma = z.enum(["google_ads", "meta_ads"], "Escolha a plataforma.");

export const tipoDeConversao = z.enum(
  ["lead", "compra", "chamada", "mensagem", "cadastro", "outro"],
  "Escolha o tipo de conversão.",
);

export const esquemaVerba = z.object({
  plataforma,
  mes,
  valor: numero({ minimo: 0, maximo: 99_999_999 }),
});

export const esquemaMeta = z.object({
  plataforma,
  mes,
  cpc: opcional(numero({ positivo: true, maximo: 1_000_000 })),
  // digitado como percentual, guardado como fração
  ctr: opcional(numero({ positivo: true, maximo: 100 }).transform((v) => v / 100)),
});

export const esquemaMetaConversao = z.object({
  plataforma,
  mes,
  tipo: tipoDeConversao,
  cpa: opcional(numero({ positivo: true, maximo: 10_000_000 })),
  conversoes: opcional(numero({ minimo: 0, maximo: 10_000_000 })),
});

export const esquemaClassificacao = z
  .array(
    z.object({
      plataforma,
      campanhaId: texto.min(1),
      /** null remove a classificação */
      tipo: tipoDeConversao.nullable(),
    }),
  )
  .min(1, "Nada para salvar.")
  .max(500);

export const esquemaNome = texto.min(1, "Informe o nome.").max(80, "Use no máximo 80 caracteres.");

export const esquemaModelo = texto
  .max(200)
  .regex(/^[\w.-]+\/[\w.:-]+$/, "Use o formato fornecedor/modelo, como na OpenRouter.");

export const esquemaUsuario = z
  .object({
    nome: texto.min(1, "Informe o nome.").max(120),
    papel: z.enum(["admin", "agencia", "cliente"], "Escolha o papel."),
    clienteId: texto,
  })
  .refine((u) => u.papel !== "cliente" || u.clienteId !== "", {
    path: ["clienteId"],
    message: "Escolha a empresa do usuário.",
  })
  // só o usuário cliente tem empresa
  .transform((u) => ({ ...u, clienteId: u.papel === "cliente" ? u.clienteId : null }));

export const esquemaEmail = texto.toLowerCase().pipe(z.email("Informe um e-mail válido."));

export const esquemaSenha = z
  .object({
    senha: z.string().min(8, "Use pelo menos 8 caracteres.").max(72, "Use no máximo 72 caracteres."),
    confirmacao: z.string(),
  })
  .refine((v) => v.senha === v.confirmacao, { path: ["confirmacao"], message: "As senhas não são iguais." });

/** Primeiro erro de cada campo, para mostrar junto dele. */
export function errosPorCampo(erro: z.ZodError) {
  const campos: Record<string, string> = {};
  for (const problema of erro.issues) {
    const campo = String(problema.path[0] ?? "geral");
    campos[campo] ??= problema.message;
  }
  return campos;
}
