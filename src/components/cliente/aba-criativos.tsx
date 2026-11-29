/** Aba Criativos: anúncios do Meta com miniatura, métricas e desempenho. */
import Link from "next/link";

import { DesempenhoDosCriativos } from "@/components/criativos/desempenho";
import { GaleriaDeCriativos } from "@/components/criativos/galeria";
import { conversoesPorTipo, totalizar } from "@/lib/cliente/calcular";
import { intervalos } from "@/lib/cliente/consultar";
import { montarCriativos } from "@/lib/criativos/analise";
import { consultarDesempenho, consultarFichas, consultarMiniaturas } from "@/lib/criativos/consultar";
import { SEM_CLASSIFICACAO } from "@/lib/midia";

import type { PropsDeAba } from "./aba-midia";
import { CartoesDeAnuncio, CartoesDeConversao, GradeDeCartoes, SemDados } from "./comum";
import { VisaoDosCriativos } from "./navegacao";

export async function AbaCriativos({ clienteId, periodo, estado, podeConfigurar }: PropsDeAba) {
  const { atual, anterior } = intervalos(periodo);
  const [fichas, linhas, linhasAnteriores, imagens] = await Promise.all([
    consultarFichas(clienteId),
    consultarDesempenho(clienteId, atual),
    consultarDesempenho(clienteId, anterior),
    consultarMiniaturas(clienteId),
  ]);

  const montados = montarCriativos(fichas, linhas, linhasAnteriores, imagens);
  if (montados.length === 0) return <SemDados />;
  // recomendações são de gestão: não vão para o navegador do usuário cliente
  const criativos = podeConfigurar ? montados : montados.map((c) => ({ ...c, acoes: [] }));

  const semClassificacao = new Set(
    linhas.filter((l) => l.tipo_conversao === SEM_CLASSIFICACAO).map((l) => l.campanha_id),
  ).size;

  return (
    <div className="space-y-5">
      <p className="text-muted-foreground text-xs">
        Anúncios do Meta Ads. Os criativos do Google Ads não são sincronizados.
      </p>

      <GradeDeCartoes rotulo="Indicadores dos criativos">
        <CartoesDeAnuncio atual={totalizar(linhas)} anterior={totalizar(linhasAnteriores)} />
        <CartoesDeConversao conversoes={conversoesPorTipo(linhas, linhasAnteriores)} />
      </GradeDeCartoes>

      {podeConfigurar && semClassificacao > 0 ? (
        <p className="bg-warning-soft text-warning rounded-lg px-4 py-2.5 text-sm">
          ▲ {semClassificacao === 1 ? "1 campanha sem" : `${semClassificacao} campanhas sem`} tipo de conversão: os
          criativos dela{semClassificacao === 1 ? "" : "s"} ficam sem CPA.{" "}
          <Link href={`/configuracoes/clientes/${encodeURIComponent(clienteId)}`} className="underline underline-offset-2">
            Classificar
          </Link>
        </p>
      ) : null}

      <VisaoDosCriativos ativa={estado.visao} />

      {/* a chave zera os filtros ao trocar de período */}
      {estado.visao === "desempenho" ? (
        <DesempenhoDosCriativos key={`${periodo.inicio}-${periodo.fim}`} criativos={criativos} comAcoes={podeConfigurar} />
      ) : (
        <GaleriaDeCriativos key={`${periodo.inicio}-${periodo.fim}`} criativos={criativos} />
      )}
    </div>
  );
}
