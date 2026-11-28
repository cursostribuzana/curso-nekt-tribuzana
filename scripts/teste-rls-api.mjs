// Teste de isolamento chamando a API do Supabase direto, como o navegador faria.
// Uso: pnpm teste:rls-api   (lê o .env.local)
// Sem usuários de teste no .env.local, confere apenas o acesso sem login.
// Só faz leituras; nada é gravado.
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !chave) {
  console.error("Preencha NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY no .env.local.");
  process.exit(1);
}

const TABELAS = [
  "ads_clientes", "ads_campanhas_diario",
  "ga4_visao_geral", "ga4_origem_trafego", "ga4_campanhas", "ga4_landing_pages", "ga4_paginas",
  "ga4_eventos", "ga4_dispositivos", "ga4_localizacao", "ga4_cliques_saida",
  "gsc_diario", "gsc_consultas", "gsc_paginas", "gsc_dispositivos", "gsc_paises",
];
const DO_PAINEL = [
  "clientes", "perfis", "clientes_verbas", "clientes_metas", "clientes_metas_conversao",
  "campanhas_config", "relatorios", "ia_geracoes", "configuracoes",
];

let falhas = 0;
function conferir(condicao, descricao) {
  console.log(`${condicao ? "  ok    " : "  FALHOU"} ${descricao}`);
  if (!condicao) falhas++;
}

const novoCliente = () => createClient(url, chave, { auth: { persistSession: false } });
const periodo = { p_inicio: "2026-10-01", p_fim: "2026-10-31" };

console.log("Sem login");
{
  const anonimo = novoCliente();
  for (const tabela of [...TABELAS, ...DO_PAINEL]) {
    const { data, error } = await anonimo.from(tabela).select("*").limit(1);
    conferir(Boolean(error) || data.length === 0, `não lê ${tabela}`);
  }
  const { data, error } = await anonimo.rpc("ads_resumo", periodo);
  conferir(Boolean(error) && !data, "não chama ads_resumo");
}

async function comoUsuario(nome, prefixo, verificar) {
  const email = process.env[`${prefixo}_EMAIL`];
  const senha = process.env[`${prefixo}_SENHA`];
  console.log(`\n${nome}`);
  if (!email || !senha) {
    console.log("  pulado: usuário de teste não informado no .env.local");
    return;
  }
  const cliente = novoCliente();
  const { data, error } = await cliente.auth.signInWithPassword({ email, password: senha });
  if (error) {
    conferir(false, `login (${error.code ?? error.message})`);
    return;
  }
  const perfil = await cliente
    .from("perfis").select("papel, cliente_id").eq("user_id", data.user.id).maybeSingle();
  if (!perfil.data) {
    conferir(false, "usuário tem perfil");
    return;
  }
  await verificar(cliente, perfil.data);
  await cliente.auth.signOut({ scope: "local" });
}

async function verTodos(cliente) {
  const { data } = await cliente.from("ads_clientes").select("cliente_id");
  conferir(new Set(data?.map((l) => l.cliente_id)).size >= 2, "vê todos os clientes");
}

await comoUsuario("Admin", "TESTE_ADMIN", async (cliente, perfil) => {
  conferir(perfil.papel === "admin", "papel admin");
  await verTodos(cliente);
});

await comoUsuario("Agência", "TESTE_AGENCIA", async (cliente, perfil) => {
  conferir(perfil.papel === "agencia", "papel agência");
  await verTodos(cliente);
  const perfis = await cliente.from("perfis").select("user_id");
  conferir(perfis.data?.length === 1, "vê só o próprio perfil");
  const custos = await cliente.from("ia_geracoes").select("id");
  conferir(custos.data?.length === 0, "não vê custos da IA");
});

await comoUsuario("Cliente", "TESTE_CLIENTE", async (cliente, perfil) => {
  conferir(perfil.papel === "cliente", "papel cliente");
  const propria = perfil.cliente_id;

  for (const tabela of TABELAS) {
    const outras = await cliente.from(tabela).select("cliente_id").neq("cliente_id", propria).limit(1);
    conferir(!outras.error && outras.data.length === 0, `não lê outra empresa em ${tabela}`);
  }
  const empresas = await cliente.from("clientes").select("cliente_id");
  conferir(empresas.data?.length === 1, "vê só a própria empresa");

  const todas = await cliente.rpc("ads_resumo", periodo);
  conferir(
    !todas.error && todas.data.every((l) => l.cliente_id === propria),
    "ads_resumo devolve só a própria empresa",
  );
});

console.log(falhas === 0 ? "\nTudo certo." : `\n${falhas} verificação(ões) falharam.`);
process.exit(falhas === 0 ? 0 : 1);
