import { z } from "zod";

const esquema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
});

// As variáveis públicas precisam ser citadas uma a uma para o Next incluí-las no navegador.
const resultado = esquema.safeParse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
});

if (!resultado.success) {
  const faltando = resultado.error.issues.map((i) => i.path.join(".")).join(", ");
  throw new Error(`Variáveis de ambiente ausentes ou inválidas: ${faltando}. Veja o .env.example.`);
}

export const env = resultado.data;
