"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { exigirPerfil } from "@/lib/auth/sessao";
import { dataEmSaoPaulo } from "@/lib/datas";
import { mensagemDoBanco, type EstadoFormulario } from "@/lib/estado-formulario";
import { criarClienteDeServico } from "@/lib/supabase/admin";
import type { Json } from "@/lib/database.types";
import { exigir } from "@/lib/supabase/paginar";
import { criarClienteServidor } from "@/lib/supabase/server";

import { avisosDeAtraso } from "./avisos";
import { coletarEntrada } from "./coletar";
import { lerRelatorio, modeloDaIa, regeracoesUsadas } from "./consultar";
import { montarDados } from "./dados";
import { montarPrompt, pedirTextos } from "./ia";
import { GERACOES_INICIAIS, REGERACOES_POR_TEXTO, TENTATIVAS } from "./limites";
import { periodosDisponiveis } from "./periodos";
import { textosDoRelatorio, type DefinicaoDeTexto, type Textos } from "./textos";
import { montarVariaveis } from "./variaveis";

/* Toda ação confere a permissão de novo: é um endereço que pode ser chamado direto. */

async function usuarioAtual() {
  const perfil = await exigirPerfil();
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims.sub;
  if (!id) redirect("/login");
  return { perfil, id, supabase };
}

const pedidoDeCriacao = z.object({
  clienteId: z.string().min(1).max(100),
  tipo: z.enum(["mensal", "semanal"]),
  inicio: z.string(),
});

/** Calcula os números, guarda a foto e abre a revisão. */
export async function criarRelatorio(_: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  const { perfil, id: usuarioId, supabase } = await usuarioAtual();
  const pedido = pedidoDeCriacao.safeParse(Object.fromEntries(formulario));
  if (!pedido.success) return { erro: "Escolha o tipo e o período." };

  const { clienteId, tipo, inicio } = pedido.data;
  if (perfil.papel === "cliente" && perfil.clienteId !== clienteId) notFound();

  const hoje = dataEmSaoPaulo(new Date());
  const periodo = periodosDisponiveis(tipo, hoje, 24).find((p) => p.inicio === inicio);
  if (!periodo) return { erro: "Escolha um período que já terminou." };

  const entrada = await coletarEntrada(supabase, clienteId, periodo, hoje);
  if (!entrada) return { erro: "Cliente não encontrado." };

  const frescor = exigir(
    await supabase.rpc("frescor_dados", { p_cliente: clienteId }),
    "a atualização dos dados",
  );
  const avisos = avisosDeAtraso(frescor, entrada.plataformas, periodo.fim);
  if (avisos.length > 0 && formulario.get("ciente") !== "on") {
    return { erro: "Há dados atrasados neste período. Marque a confirmação para gerar mesmo assim." };
  }

  // o navegador não pode criar relatórios: a gravação usa a chave de serviço
  const { data, error } = await criarClienteDeServico()
    .from("relatorios")
    .insert({
      cliente_id: clienteId,
      tipo,
      periodo_inicio: periodo.inicio,
      periodo_fim: periodo.fim,
      dados: montarDados(entrada) as unknown as Json,
      criado_por: usuarioId,
      criado_por_nome: perfil.nome,
    })
    .select("id")
    .single();
  if (error) return { erro: mensagemDoBanco(error) };

  revalidatePath(`/clientes/${clienteId}`);
  redirect(`/relatorios/${data.id}`);
}

type Supabase = Awaited<ReturnType<typeof criarClienteServidor>>;

/** Junta as mudanças aos textos atuais e grava com a sessão do usuário. */
async function gravarTextos(supabase: Supabase, id: string, mudancas: Textos): Promise<string | null> {
  const atual = await lerRelatorio(id);
  if (!atual) return "Relatório não encontrado.";
  const { data, error } = await supabase
    .from("relatorios")
    .update({ textos: { ...atual.textos, ...mudancas } })
    .eq("id", id)
    .eq("status", "rascunho")
    .select("id");
  if (error) return mensagemDoBanco(error);
  return data.length ? null : "Este relatório não pode mais ser editado por você.";
}

export async function salvarTextos(id: string, mudancas: Record<string, string>): Promise<{ erro: string | null }> {
  const { supabase } = await usuarioAtual();
  const relatorio = await lerRelatorio(id);
  if (!relatorio) return { erro: "Relatório não encontrado." };

  const permitidas = new Set(textosDoRelatorio(relatorio.dados).map((t) => t.chave));
  const validas = z.record(z.string(), z.string().max(3000)).safeParse(mudancas);
  if (!validas.success || !Object.keys(validas.data).every((c) => permitidas.has(c))) {
    return { erro: "Texto inválido ou grande demais." };
  }
  return { erro: await gravarTextos(supabase, id, validas.data) };
}

export type ResultadoDaGeracao = {
  textos: Textos;
  erro: string | null;
  /** textos que a IA não conseguiu entregar dentro das regras */
  faltando: string[];
  usos: Awaited<ReturnType<typeof regeracoesUsadas>>;
};

/**
 * Pede os textos à IA. Sem "chave", preenche os que estão vazios; com "chave",
 * gera aquele texto de novo.
 */
export async function gerarTextos(id: string, chave?: string): Promise<ResultadoDaGeracao> {
  const { perfil, id: usuarioId, supabase } = await usuarioAtual();
  const semResultado = async (erro: string): Promise<ResultadoDaGeracao> => ({
    textos: {},
    erro,
    faltando: [],
    usos: await regeracoesUsadas(id),
  });

  const relatorio = await lerRelatorio(id);
  if (!relatorio) notFound();
  const { linha, dados, textos } = relatorio;
  if (linha.status !== "rascunho") return semResultado("Este relatório já foi finalizado.");
  if (perfil.papel === "cliente" && linha.criado_por !== usuarioId) {
    return semResultado("Só quem criou o rascunho pode gerar textos.");
  }

  const definicoes = textosDoRelatorio(dados);
  let pedidos: DefinicaoDeTexto[] = chave
    ? definicoes.filter((d) => d.chave === chave)
    : definicoes.filter((d) => !textos[d.chave]?.trim());
  if (pedidos.length === 0) return semResultado(chave ? "Texto desconhecido." : "Todos os textos já estão preenchidos.");

  const chaveDaApi = process.env.OPENROUTER_API_KEY;
  if (!chaveDaApi) return semResultado("Falta a chave da OpenRouter no servidor.");
  const modelo = await modeloDaIa();
  if (!modelo) {
    return semResultado("Nenhum modelo de IA definido. O administrador precisa preencher em Configurações.");
  }

  const tipo = chave ? "regeracao" : "inicial";
  const servico = criarClienteDeServico();
  const registro = {
    relatorio_id: id,
    cliente_id: linha.cliente_id,
    tipo,
    chave: chave ?? null,
    modelo,
    criado_por: usuarioId,
  };

  // reserva a vez antes de chamar, para pedidos simultâneos não passarem do limite
  const { data: reserva, error: falhaNaReserva } = await servico
    .from("ia_geracoes")
    .insert({ ...registro, tentativa: 1, sucesso: false })
    .select("id")
    .single();
  if (falhaNaReserva) return semResultado(mensagemDoBanco(falhaNaReserva));
  if (perfil.papel === "cliente") {
    let consulta = servico
      .from("ia_geracoes")
      .select("id, tentativa, sucesso")
      .eq("relatorio_id", id)
      .eq("tipo", tipo);
    if (chave) consulta = consulta.eq("chave", chave);
    const linhas = exigir(await consulta.order("criado_em").order("id"), "o limite de gerações");
    const posicao = linhas.filter((l) => l.tentativa === 1).findIndex((l) => l.id === reserva.id);
    const passou = chave
      ? posicao >= REGERACOES_POR_TEXTO
      : posicao >= GERACOES_INICIAIS || linhas.some((l) => l.sucesso);
    if (passou) {
      await servico.from("ia_geracoes").delete().eq("id", reserva.id);
      return semResultado(
        chave
          ? `Este texto já foi gerado de novo ${REGERACOES_POR_TEXTO} vezes. Você ainda pode editá-lo.`
          : "O conjunto de textos já foi pedido. Use “Gerar” no texto que faltar.",
      );
    }
  }

  const variaveis = montarVariaveis(dados);
  const aceitos: Textos = {};
  let recusados: Record<string, string> = {};
  let erro: string | null = null;
  const comecou = Date.now();

  for (let tentativa = 1; tentativa <= TENTATIVAS && pedidos.length > 0; tentativa++) {
    // a função na Vercel tem tempo limitado
    const resta = 55_000 - (Date.now() - comecou);
    if (tentativa > 1 && resta < 15_000) break;

    const geracao = await pedirTextos({
      chave: chaveDaApi,
      modelo,
      prompt: montarPrompt(dados, variaveis, pedidos, recusados),
      pedidos,
      espera: Math.min(50_000, resta),
    });
    erro = geracao.erro;
    Object.assign(aceitos, geracao.aceitos);
    recusados = geracao.recusados;

    const resultado = {
      // entregou pelo menos um texto aproveitável
      sucesso: Object.keys(geracao.aceitos).length > 0,
      modelo: geracao.modelo,
      tokens_entrada: geracao.tokensEntrada,
      tokens_saida: geracao.tokensSaida,
      custo_usd: geracao.custoUsd,
    };
    // chamada recusada de cara não custa nada e não gasta a vez de ninguém
    const gravacao =
      tentativa === 1
        ? geracao.cobravel
          ? await servico.from("ia_geracoes").update(resultado).eq("id", reserva.id)
          : await servico.from("ia_geracoes").delete().eq("id", reserva.id)
        : geracao.cobravel
          ? await servico.from("ia_geracoes").insert({ ...registro, tentativa, ...resultado })
          : null;
    if (gravacao?.error) console.error("Falha ao registrar a geração de texto:", gravacao.error.message);

    if (erro) break;
    pedidos = pedidos.filter((p) => !(p.chave in aceitos));
  }

  if (Object.keys(aceitos).length > 0) {
    const falha = await gravarTextos(supabase, id, aceitos);
    if (falha) return semResultado(falha);
  }

  return {
    textos: aceitos,
    erro,
    faltando: pedidos.map((p) => p.rotulo),
    usos: await regeracoesUsadas(id),
  };
}
