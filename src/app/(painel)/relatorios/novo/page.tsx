import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { NovoRelatorio, type OpcaoDePeriodo } from "@/components/relatorios/novo-relatorio";
import { TituloPagina } from "@/components/titulo-pagina";
import { rotaDoCliente } from "@/lib/auth/acesso";
import { exigirPerfil } from "@/lib/auth/sessao";
import { dataEmSaoPaulo } from "@/lib/datas";
import { avisosDeAtraso } from "@/lib/relatorios/avisos";
import { periodoPorExtenso, periodosDisponiveis, type TipoDeRelatorio } from "@/lib/relatorios/periodos";
import { exigir } from "@/lib/supabase/paginar";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Gerar relatório" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function PaginaNovoRelatorio({ searchParams }: Props) {
  const perfil = await exigirPerfil();
  const pedido = (await searchParams).cliente;
  const clienteId = perfil.papel === "cliente" ? perfil.clienteId : typeof pedido === "string" ? pedido : "";
  if (!clienteId) redirect("/visao-geral");
  if (perfil.papel === "cliente" && typeof pedido === "string" && pedido !== clienteId) notFound();

  const supabase = await criarClienteServidor();
  const [respCliente, respContas, respFrescor] = await Promise.all([
    supabase.from("clientes").select("nome_exibicao").eq("cliente_id", clienteId),
    supabase.from("ads_clientes").select("plataforma").eq("cliente_id", clienteId),
    supabase.rpc("frescor_dados", { p_cliente: clienteId }),
  ]);
  // a RLS não devolve clientes que a pessoa não pode ver
  const [cliente] = exigir(respCliente, "o cliente");
  if (!cliente) notFound();
  const plataformas = exigir(respContas, "as contas de anúncio").flatMap((c) =>
    c.plataforma ? [c.plataforma] : [],
  );
  const frescor = exigir(respFrescor, "a atualização dos dados");

  const hoje = dataEmSaoPaulo(new Date());
  const opcoes = (tipo: TipoDeRelatorio): OpcaoDePeriodo[] =>
    periodosDisponiveis(tipo, hoje, 12).map((p) => ({
      inicio: p.inicio,
      rotulo: tipo === "mensal" ? p.rotulo : periodoPorExtenso(p),
      avisos: avisosDeAtraso(frescor, plataformas, p.fim),
    }));

  return (
    <div className="space-y-4">
      <Link href={`${rotaDoCliente(clienteId)}?aba=relatorios`} className="text-ring text-sm underline underline-offset-2">
        ← {cliente.nome_exibicao}
      </Link>
      <TituloPagina principal="Gerar" complemento="relatório" />
      <NovoRelatorio clienteId={clienteId} opcoes={{ mensal: opcoes("mensal"), semanal: opcoes("semanal") }} />
    </div>
  );
}
