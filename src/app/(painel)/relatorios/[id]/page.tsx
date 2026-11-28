import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Revisao } from "@/components/relatorios/revisao";
import { TituloPagina } from "@/components/titulo-pagina";
import { rotaDoCliente } from "@/lib/auth/acesso";
import { exigirPerfil } from "@/lib/auth/sessao";
import { dataEmSaoPaulo, formatarData } from "@/lib/datas";
import { nomeDoDownload } from "@/lib/relatorios/arquivo";
import { consultarRelatorio, modeloDaIa, regeracoesUsadas } from "@/lib/relatorios/consultar";
import { periodoPorExtenso } from "@/lib/relatorios/periodos";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Relatório" };
// os textos são gerados por ações desta página
export const maxDuration = 60;

export default async function PaginaRelatorio({ params }: { params: Promise<{ id: string }> }) {
  const perfil = await exigirPerfil();
  const { id } = await params;
  const relatorio = await consultarRelatorio(id);
  if (!relatorio) notFound();
  const { linha, dados, textos, logo } = relatorio;

  const supabase = await criarClienteServidor();
  const { data: usuario } = await supabase.auth.getClaims();
  const final = linha.status === "final";
  const podeEditar = !final && (perfil.papel !== "cliente" || linha.criado_por === usuario?.claims.sub);

  // endereço de download que vale por 5 minutos
  const arquivo =
    final && linha.pdf_path
      ? await supabase.storage
          .from("relatorios")
          .createSignedUrl(linha.pdf_path, 300, { download: nomeDoDownload(linha.pdf_path) })
      : null;

  const [usos, modelo] = podeEditar
    ? await Promise.all([regeracoesUsadas(id), modeloDaIa()])
    : [{ porChave: {}, inicialDisponivel: false }, null];

  return (
    <div className="space-y-4">
      <Link
        href={`${rotaDoCliente(linha.cliente_id)}?aba=relatorios`}
        className="text-ring text-sm underline underline-offset-2"
      >
        ← {dados.cliente.nome}
      </Link>
      <div className="space-y-1.5">
        <TituloPagina principal={`Relatório ${dados.tipo}`} complemento={dados.periodo.rotulo} />
        <p className="text-muted-foreground text-sm">
          {final ? "Finalizado" : "Rascunho"} · {periodoPorExtenso(dados.periodo)} · criado por{" "}
          {linha.criado_por_nome} em {formatarData(dataEmSaoPaulo(linha.criado_em))}
        </p>
      </div>
      {podeEditar && dados.campanhasSemClassificacao > 0 ? (
        <p className="bg-warning-soft text-warning rounded-md p-3 text-sm">
          {dados.campanhasSemClassificacao} campanha(s) sem tipo de conversão: aparecem como “Não classificadas” e sem
          custo por conversão.{" "}
          {perfil.papel === "cliente" ? null : (
            <>
              <Link href={`/configuracoes/clientes/${encodeURIComponent(linha.cliente_id)}`} className="font-semibold underline">
                Classifique
              </Link>{" "}
              e crie um novo relatório.
            </>
          )}
        </p>
      ) : null}
      <Revisao
        key={linha.status}
        id={id}
        dados={dados}
        textosSalvos={textos}
        logo={logo}
        final={final}
        download={arquivo?.data?.signedUrl ?? null}
        podeEditar={podeEditar}
        comLimite={perfil.papel === "cliente"}
        usosIniciais={usos}
        iaConfigurada={Boolean(modelo && process.env.OPENROUTER_API_KEY)}
      />
    </div>
  );
}
