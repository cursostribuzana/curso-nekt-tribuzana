import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Impressao } from "@/components/relatorio/impressao";
import { exigirPerfil } from "@/lib/auth/sessao";
import { consultarRelatorio } from "@/lib/relatorios/consultar";

type Props = { params: Promise<{ id: string }> };

/** O título vira o nome do documento dentro do PDF. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const relatorio = await consultarRelatorio((await params).id);
  if (!relatorio) return { title: "Impressão do relatório" };
  const { tipo, cliente, periodo } = relatorio.dados;
  return { title: { absolute: `Relatório ${tipo} · ${cliente.nome} · ${periodo.rotulo}` } };
}

/** Só as páginas, sem o painel em volta: é o que o gerador de PDF abre. */
export default async function PaginaDeImpressao({ params }: Props) {
  await exigirPerfil();
  const relatorio = await consultarRelatorio((await params).id);
  if (!relatorio) notFound();

  return <Impressao dados={relatorio.dados} textos={relatorio.textos} logo={relatorio.logo} />;
}
