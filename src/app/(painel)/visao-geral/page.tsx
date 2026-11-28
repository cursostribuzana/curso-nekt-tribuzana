import type { Metadata } from "next";

import { SeletorPeriodo } from "@/components/periodo/seletor-periodo";
import { TituloPagina } from "@/components/titulo-pagina";
import { PainelVisaoGeral } from "@/components/visao-geral/painel";
import { exigirPerfil } from "@/lib/auth/sessao";
import { dataEmSaoPaulo, formatarData, horaEmSaoPaulo, somarDias } from "@/lib/datas";
import { consultaDoPeriodo, resolverPeriodo } from "@/lib/periodo";
import { montarVisaoGeral } from "@/lib/visao-geral/calcular";
import { consultarVisaoGeral } from "@/lib/visao-geral/consultar";

export const metadata: Metadata = { title: "Visão geral" };

function descreverCarga(carga: string | null, hoje: string) {
  if (!carga) return "sem carga de dados";
  const data = dataEmSaoPaulo(carga);
  return `última carga ${data === hoje ? "hoje" : `em ${formatarData(data)}`} às ${horaEmSaoPaulo(carga)}`;
}

export default async function PaginaVisaoGeral({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await exigirPerfil(["admin", "agencia"]);

  const hoje = dataEmSaoPaulo(new Date());
  const periodo = resolverPeriodo(await searchParams, hoje);
  const { entrada, ultimaCarga } = await consultarVisaoGeral(periodo, hoje);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <TituloPagina principal="Visão geral" complemento="dos clientes" />
          <p className="text-muted-foreground text-sm">
            Comparado a {formatarData(periodo.comparacaoInicio)} a {formatarData(periodo.comparacaoFim)} ·{" "}
            {descreverCarga(ultimaCarga, hoje)}
          </p>
        </div>
        <SeletorPeriodo
          key={`${periodo.inicio}-${periodo.fim}`}
          periodo={periodo}
          hoje={hoje}
          ontem={somarDias(hoje, -1)}
        />
      </div>
      <PainelVisaoGeral
        dados={montarVisaoGeral(entrada)}
        consulta={consultaDoPeriodo(periodo.inicio, periodo.fim, periodo.preset)}
      />
    </div>
  );
}
