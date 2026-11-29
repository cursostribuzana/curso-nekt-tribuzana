import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AbaBusca } from "@/components/cliente/aba-busca";
import { AbaCampanhas } from "@/components/cliente/aba-campanhas";
import { AbaCriativos } from "@/components/cliente/aba-criativos";
import { AbaPlataforma, AbaResumo, type PropsDeAba } from "@/components/cliente/aba-midia";
import { AbaRelatorios } from "@/components/cliente/aba-relatorios";
import { AbaSite } from "@/components/cliente/aba-site";
import { Abas, FiltroPlataforma } from "@/components/cliente/navegacao";
import { SeletorPeriodo } from "@/components/periodo/seletor-periodo";
import { TituloPagina } from "@/components/titulo-pagina";
import { Button } from "@/components/ui/button";
import { Selos } from "@/components/visao-geral/celulas";
import { exigirPerfil } from "@/lib/auth/sessao";
import { lerEstado, type EstadoCliente } from "@/lib/cliente/parametros";
import { dataEmSaoPaulo, formatarData, somarDias } from "@/lib/datas";
import { consultaDoPeriodo, resolverPeriodo } from "@/lib/periodo";
import { montarVisaoGeral } from "@/lib/visao-geral/calcular";
import { consultarVisaoGeral } from "@/lib/visao-geral/consultar";

export const metadata: Metadata = { title: "Cliente" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function Conteudo({ estado, ...props }: PropsDeAba & { estado: EstadoCliente }) {
  const completas = { ...props, estado };
  switch (estado.aba) {
    case "resumo":
      return <AbaResumo {...completas} />;
    case "google":
    case "meta":
      return <AbaPlataforma {...completas} />;
    case "campanhas":
      return <AbaCampanhas {...completas} />;
    case "criativos":
      return <AbaCriativos {...completas} />;
    case "site":
      return <AbaSite {...completas} />;
    case "busca":
      return <AbaBusca {...completas} />;
    case "relatorios":
      return <AbaRelatorios clienteId={props.clienteId} />;
  }
}

function Esqueleto() {
  const bloco = "bg-muted animate-pulse rounded-xl motion-reduce:animate-none";
  return (
    <div role="status" aria-label="Carregando" className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className={`${bloco} h-24`} />
        ))}
      </div>
      <div className={`${bloco} h-80`} />
    </div>
  );
}

export default async function PaginaCliente({ params, searchParams }: Props) {
  const perfil = await exigirPerfil();
  const id = decodeURIComponent((await params).id);
  if (perfil.papel === "cliente" && perfil.clienteId !== id) notFound();

  const parametros = await searchParams;
  const hoje = dataEmSaoPaulo(new Date());
  const periodo = resolverPeriodo(parametros, hoje);
  const estado = lerEstado(parametros, periodo);

  const { entrada } = await consultarVisaoGeral(periodo, hoje, id);
  // a RLS não devolve clientes que a pessoa não pode ver
  const [cliente] = montarVisaoGeral(entrada).clientes;
  if (!cliente) notFound();

  const equipe = perfil.papel !== "cliente";
  // o usuário cliente vê só os avisos de dados atrasados; os demais são de gestão
  const alertas = equipe ? cliente.alertas : cliente.alertas.filter((a) => a.id.startsWith("atraso-"));
  const mostraPlataforma = ["resumo", "campanhas", "site"].includes(estado.aba);

  return (
    <div className="space-y-4">
      {equipe ? (
        <Link
          href={`/visao-geral${consultaDoPeriodo(periodo.inicio, periodo.fim, periodo.preset)}`}
          className="text-ring text-sm underline underline-offset-2"
        >
          ← Visão geral
        </Link>
      ) : null}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          {cliente.logoUrl ? (
            <Image src={cliente.logoUrl} alt="" width={48} height={48} unoptimized className="size-12 shrink-0 rounded-xl bg-white object-contain p-1" />
          ) : (
            <span aria-hidden="true" className="bg-muted grid size-12 shrink-0 place-items-center rounded-xl font-bold">
              {cliente.nome.slice(0, 2).toUpperCase()}
            </span>
          )}
          <div className="min-w-0 space-y-1.5">
            <TituloPagina principal={cliente.nome} />
            <p className="text-muted-foreground text-sm">
              Comparado a {formatarData(periodo.comparacaoInicio)} a {formatarData(periodo.comparacaoFim)}
            </p>
            {alertas.length > 0 ? <Selos cliente={{ ...cliente, alertas }} /> : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SeletorPeriodo
            key={`${periodo.inicio}-${periodo.fim}`}
            periodo={periodo}
            hoje={hoje}
            ontem={somarDias(hoje, -1)}
          />
          {mostraPlataforma ? <FiltroPlataforma ativa={estado.plataforma} /> : null}
          <Button asChild>
            <Link href={`/relatorios/novo?cliente=${encodeURIComponent(id)}`}>Gerar relatório</Link>
          </Button>
        </div>
      </div>

      <Abas ativa={estado.aba} />

      {/* a chave faz o esqueleto aparecer a cada troca de aba ou período */}
      <Suspense
        key={`${estado.aba}-${estado.visao}-${periodo.inicio}-${periodo.fim}-${estado.plataforma}`}
        fallback={<Esqueleto />}
      >
        <Conteudo
          clienteId={id}
          periodo={periodo}
          estado={estado}
          entrada={entrada}
          linhas={cliente.plataformas}
          podeConfigurar={equipe}
        />
      </Suspense>
    </div>
  );
}
