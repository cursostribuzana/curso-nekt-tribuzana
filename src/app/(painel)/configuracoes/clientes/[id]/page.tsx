import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Classificacao } from "@/components/config/classificacao";
import { DadosDoCliente, LogoDoCliente } from "@/components/config/dados";
import { MetasDeCliques, MetasDeConversao, Verbas } from "@/components/config/verbas-metas";
import { TituloPagina } from "@/components/titulo-pagina";
import { exigirPerfil } from "@/lib/auth/sessao";
import { dataEmSaoPaulo } from "@/lib/datas";
import { exigir, todasAsLinhas } from "@/lib/supabase/paginar";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Configurações do cliente" };

const SECOES = [
  ["dados", "Dados"],
  ["logo", "Logo"],
  ["verbas", "Verbas"],
  ["metas", "CPC e CTR"],
  ["metas-conversao", "Metas de conversão"],
  ["campanhas", "Campanhas"],
];

export default async function PaginaConfiguracaoDoCliente({ params }: { params: Promise<{ id: string }> }) {
  const perfil = await exigirPerfil(["admin", "agencia"]);
  const id = decodeURIComponent((await params).id);
  const supabase = await criarClienteServidor();

  const { data: cliente, error } = await supabase
    .from("clientes")
    .select("nome_exibicao, logo_path, ativo")
    .eq("cliente_id", id)
    .maybeSingle();
  if (error) throw new Error(`Não foi possível carregar o cliente: ${error.message}`);
  if (!cliente) notFound();

  const historico = { ascending: false } as const;
  const [verbas, metas, metasConversao, campanhas, logo] = await Promise.all([
    supabase.from("clientes_verbas").select("*").eq("cliente_id", id).order("vigente_desde", historico).order("plataforma"),
    supabase.from("clientes_metas").select("*").eq("cliente_id", id).order("vigente_desde", historico).order("plataforma"),
    supabase.from("clientes_metas_conversao").select("*").eq("cliente_id", id).order("vigente_desde", historico).order("plataforma").order("tipo_conversao"),
    todasAsLinhas(
      (de, ate) => supabase.rpc("campanhas_para_classificar", { p_cliente: id }).range(de, ate),
      "as campanhas",
    ),
    cliente.logo_path ? supabase.storage.from("logos").createSignedUrl(cliente.logo_path, 3600) : null,
  ]);

  const hoje = dataEmSaoPaulo(new Date());
  const comuns = { clienteId: id, mes: hoje.slice(0, 7), hoje };

  return (
    <div className="space-y-5">
      <Link href="/configuracoes" className="text-ring text-sm underline underline-offset-2">
        ← Configurações
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <TituloPagina principal={cliente.nome_exibicao} complemento="configurações" />
        <Link href={`/clientes/${encodeURIComponent(id)}`} className="text-ring text-sm underline underline-offset-2">
          Ver a página do cliente
        </Link>
      </div>
      <nav aria-label="Seções da configuração">
        <ul className="flex flex-wrap gap-2">
          {SECOES.map(([ancora, rotulo]) => (
            <li key={ancora}>
              <a href={`#${ancora}`} className="bg-card hover:bg-muted inline-block rounded-full border px-3 py-1.5 text-sm">
                {rotulo}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <DadosDoCliente clienteId={id} nome={cliente.nome_exibicao} ativo={cliente.ativo} podeAtivar={perfil.papel === "admin"} />
      <LogoDoCliente clienteId={id} url={logo?.data?.signedUrl ?? null} />
      <Verbas {...comuns} linhas={exigir(verbas, "as verbas")} />
      <MetasDeCliques {...comuns} linhas={exigir(metas, "as metas")} />
      <MetasDeConversao {...comuns} linhas={exigir(metasConversao, "as metas de conversão")} />
      <Classificacao clienteId={id} campanhas={campanhas} />
    </div>
  );
}
