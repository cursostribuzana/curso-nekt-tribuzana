import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

import { obterSessao } from "@/lib/auth/sessao";
import { caminhoDoPdf } from "@/lib/relatorios/arquivo";
import { consultarRelatorio } from "@/lib/relatorios/consultar";
import { ErroDoPdf, gerarPdf } from "@/lib/relatorios/pdf";
import { pendencias } from "@/lib/relatorios/textos";
import { criarClienteDeServico } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const recusar = (status: number, erro: string) => NextResponse.json({ erro }, { status });

/** Finaliza o relatório: gera o PDF, guarda no bucket privado e marca como final. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // só o próprio site pode pedir (proteção contra pedidos forjados por outras páginas)
  const origem = request.headers.get("origin");
  const doProprioSite = origem && URL.canParse(origem) && new URL(origem).host === request.headers.get("host");
  if (!doProprioSite) return recusar(403, "Pedido recusado.");

  const sessao = await obterSessao();
  if (sessao.estado !== "ativo") return recusar(401, "Entre de novo para continuar.");

  const { id } = await params;
  const relatorio = await consultarRelatorio(id);
  if (!relatorio) return recusar(404, "Relatório não encontrado.");
  const { linha, dados, textos } = relatorio;
  if (linha.status !== "rascunho") return recusar(409, "Este relatório já foi finalizado.");

  const supabase = await criarClienteServidor();
  const { data: usuario } = await supabase.auth.getClaims();
  if (sessao.perfil.papel === "cliente" && linha.criado_por !== usuario?.claims.sub) {
    return recusar(403, "Só quem criou o rascunho pode finalizá-lo.");
  }
  if (pendencias(dados, textos).length > 0) {
    return recusar(422, "Há textos vazios ou fora do limite. Revise antes de finalizar.");
  }

  const deSessao = (await cookies()).getAll().filter((c) => c.name.startsWith("sb-"));
  let pdf: Buffer;
  try {
    pdf = await gerarPdf(new URL(`/relatorios/${id}/imprimir`, request.nextUrl.origin).href, deSessao);
  } catch (e) {
    console.error("Falha ao gerar o PDF:", e);
    return recusar(500, e instanceof ErroDoPdf ? e.message : "Não foi possível gerar o PDF. Tente de novo.");
  }

  // o bucket e a situação do relatório só o servidor altera
  const servico = criarClienteDeServico();
  const caminho = caminhoDoPdf(id, dados);
  const envio = await servico.storage
    .from("relatorios")
    .upload(caminho, pdf, { contentType: "application/pdf", upsert: true });
  if (envio.error) {
    console.error("Falha ao guardar o PDF:", envio.error.message);
    return recusar(500, "Não foi possível guardar o PDF. Tente de novo.");
  }

  const gravacao = await servico
    .from("relatorios")
    .update({ status: "final", pdf_path: caminho })
    .eq("id", id)
    .eq("status", "rascunho")
    .select("id");
  if (gravacao.error || !gravacao.data.length) {
    return recusar(500, "O PDF foi gerado, mas o relatório não pôde ser finalizado. Atualize a página.");
  }

  revalidatePath(`/clientes/${linha.cliente_id}`);
  revalidatePath(`/relatorios/${id}`);
  return NextResponse.json({ ok: true });
}
