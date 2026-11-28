"use client";

import { Bloco, BotaoComConfirmacao, Campo, Mensagem, Selecao, useFormulario } from "@/components/formulario";
import { Button } from "@/components/ui/button";
import { excluirDoHistorico, salvarMeta, salvarMetaConversao, salvarVerba } from "@/lib/config/acoes";
import { dinheiro, numeroExato, percentual } from "@/lib/formato";
import { nomeDoTipo, PLATAFORMAS, TIPOS_CONVERSAO, type Plataforma } from "@/lib/midia";

type Registro = { id: string; plataforma: string; vigente_desde: string };
export type Verba = Registro & { verba_mensal: number };
export type Meta = Registro & { cpc_meta: number | null; ctr_meta: number | null };
export type MetaConversao = Registro & {
  tipo_conversao: string;
  cpa_meta: number | null;
  conversoes_meta: number | null;
};

const nomeDaPlataforma = (p: string) => PLATAFORMAS[p as Plataforma]?.nome ?? p;
const mesPorExtenso = (data: string) => `${data.slice(5, 7)}/${data.slice(0, 4)}`;

const OpcoesDePlataforma = () =>
  Object.entries(PLATAFORMAS).map(([valor, p]) => (
    <option key={valor} value={valor}>
      {p.nome}
    </option>
  ));

function CamposComuns({ erros, valores, mes }: { erros?: Record<string, string>; valores?: Record<string, string>; mes: string }) {
  return (
    <>
      <Selecao rotulo="Plataforma" name="plataforma" defaultValue={valores?.plataforma ?? "google_ads"} erro={erros?.plataforma}>
        <OpcoesDePlataforma />
      </Selecao>
      <Campo rotulo="A partir do mês" type="month" name="mes" defaultValue={valores?.mes ?? mes} erro={erros?.mes} />
    </>
  );
}

function Historico<T extends Registro>({
  tabela,
  clienteId,
  linhas,
  colunas,
  hoje,
  chaveDaSerie,
}: {
  tabela: string;
  clienteId: string;
  linhas: T[];
  colunas: { titulo: string; valor: (l: T) => string }[];
  hoje: string;
  /** registros com a mesma chave se substituem ao longo do tempo */
  chaveDaSerie: (l: T) => string;
}) {
  const [estado, excluir, excluindo] = useFormulario(excluirDoHistorico);

  if (linhas.length === 0) return <p className="text-muted-foreground text-sm">Nada cadastrado ainda.</p>;

  // o vigente de cada série é o mais recente que já começou
  const vigentes = new Set<string>();
  const vistas = new Set<string>();
  for (const l of [...linhas].sort((a, b) => b.vigente_desde.localeCompare(a.vigente_desde))) {
    if (l.vigente_desde <= hoje && !vistas.has(chaveDaSerie(l))) {
      vistas.add(chaveDaSerie(l));
      vigentes.add(l.id);
    }
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">Histórico</h3>
      <ul className="divide-y rounded-lg border">
        {linhas.map((l) => (
          <li key={l.id} className="flex flex-wrap items-center gap-x-5 gap-y-1 px-3 py-2.5 text-sm">
            <span className="font-medium">{nomeDaPlataforma(l.plataforma)}</span>
            <span>desde {mesPorExtenso(l.vigente_desde)}</span>
            {colunas.map((c) => (
              <span key={c.titulo}>
                <span className="text-muted-foreground text-xs">{c.titulo}: </span>
                {c.valor(l)}
              </span>
            ))}
            {vigentes.has(l.id) ? (
              <span className="bg-success-soft text-success rounded-full px-2 py-0.5 text-xs font-semibold">Em vigor</span>
            ) : l.vigente_desde > hoje ? (
              <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs font-semibold">Futuro</span>
            ) : null}
            <form action={excluir} className="ml-auto">
              <input type="hidden" name="clienteId" value={clienteId} />
              <input type="hidden" name="tabela" value={tabela} />
              <input type="hidden" name="id" value={l.id} />
              <BotaoComConfirmacao
                rotulo="Excluir"
                confirmacao="Confirmar exclusão"
                descricao={`Excluir registro de ${nomeDaPlataforma(l.plataforma)} desde ${mesPorExtenso(l.vigente_desde)}`}
                desativado={excluindo}
              />
            </form>
          </li>
        ))}
      </ul>
      <Mensagem estado={estado} />
    </div>
  );
}

const grade = "grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]";

export function Verbas({ clienteId, linhas, mes, hoje }: { clienteId: string; linhas: Verba[]; mes: string; hoje: string }) {
  const [estado, acao, salvando] = useFormulario(salvarVerba);
  return (
    <Bloco id="verbas" titulo="Verbas" descricao="Verba mensal por plataforma. Vale a partir do mês escolhido até haver outra.">
      <form action={acao} noValidate className="space-y-3">
        <input type="hidden" name="clienteId" value={clienteId} />
        <div className={grade}>
          <CamposComuns erros={estado.campos} valores={estado.valores} mes={mes} />
          <Campo rotulo="Verba mensal (R$)" name="valor" inputMode="decimal" placeholder="3.000,00" defaultValue={estado.valores?.valor} erro={estado.campos?.valor} />
        </div>
        <Mensagem estado={estado} />
        <Button type="submit" disabled={salvando}>
          {salvando ? "Salvando…" : "Salvar verba"}
        </Button>
      </form>
      <Historico
        tabela="clientes_verbas"
        clienteId={clienteId}
        linhas={linhas}
        hoje={hoje}
        chaveDaSerie={(l) => l.plataforma}
        colunas={[{ titulo: "Verba", valor: (l) => dinheiro(l.verba_mensal) }]}
      />
    </Bloco>
  );
}

export function MetasDeCliques({ clienteId, linhas, mes, hoje }: { clienteId: string; linhas: Meta[]; mes: string; hoje: string }) {
  const [estado, acao, salvando] = useFormulario(salvarMeta);
  return (
    <Bloco id="metas" titulo="Metas de CPC e CTR" descricao="CPC = custo por clique; CTR = cliques ÷ impressões. Campo em branco deixa sem meta a partir do mês.">
      <form action={acao} noValidate className="space-y-3">
        <input type="hidden" name="clienteId" value={clienteId} />
        <div className={grade}>
          <CamposComuns erros={estado.campos} valores={estado.valores} mes={mes} />
          <Campo rotulo="CPC máximo (R$)" name="cpc" inputMode="decimal" placeholder="1,50" defaultValue={estado.valores?.cpc} erro={estado.campos?.cpc} />
          <Campo rotulo="CTR mínimo (%)" name="ctr" inputMode="decimal" placeholder="2,5" defaultValue={estado.valores?.ctr} erro={estado.campos?.ctr} />
        </div>
        <Mensagem estado={estado} />
        <Button type="submit" disabled={salvando}>
          {salvando ? "Salvando…" : "Salvar meta"}
        </Button>
      </form>
      <Historico
        tabela="clientes_metas"
        clienteId={clienteId}
        linhas={linhas}
        hoje={hoje}
        chaveDaSerie={(l) => l.plataforma}
        colunas={[
          { titulo: "CPC", valor: (l) => dinheiro(l.cpc_meta) },
          { titulo: "CTR", valor: (l) => percentual(l.ctr_meta) },
        ]}
      />
    </Bloco>
  );
}

export function MetasDeConversao({ clienteId, linhas, mes, hoje }: { clienteId: string; linhas: MetaConversao[]; mes: string; hoje: string }) {
  const [estado, acao, salvando] = useFormulario(salvarMetaConversao);
  return (
    <Bloco id="metas-conversao" titulo="Metas por tipo de conversão" descricao="CPA = custo por conversão. A quantidade é mensal. Campo em branco deixa sem meta a partir do mês.">
      <form action={acao} noValidate className="space-y-3">
        <input type="hidden" name="clienteId" value={clienteId} />
        <div className={grade}>
          <CamposComuns erros={estado.campos} valores={estado.valores} mes={mes} />
          <Selecao rotulo="Tipo" name="tipo" defaultValue={estado.valores?.tipo ?? "lead"} erro={estado.campos?.tipo}>
            {Object.entries(TIPOS_CONVERSAO)
              .filter(([valor]) => valor !== "nao_classificado")
              .map(([valor, rotulo]) => (
                <option key={valor} value={valor}>
                  {rotulo}
                </option>
              ))}
          </Selecao>
          <Campo rotulo="CPA máximo (R$)" name="cpa" inputMode="decimal" placeholder="15,00" defaultValue={estado.valores?.cpa} erro={estado.campos?.cpa} />
          <Campo rotulo="Conversões no mês" name="conversoes" inputMode="decimal" placeholder="200" defaultValue={estado.valores?.conversoes} erro={estado.campos?.conversoes} />
        </div>
        <Mensagem estado={estado} />
        <Button type="submit" disabled={salvando}>
          {salvando ? "Salvando…" : "Salvar meta"}
        </Button>
      </form>
      <Historico
        tabela="clientes_metas_conversao"
        clienteId={clienteId}
        linhas={linhas}
        hoje={hoje}
        chaveDaSerie={(l) => `${l.plataforma}-${l.tipo_conversao}`}
        colunas={[
          { titulo: "Tipo", valor: (l) => nomeDoTipo(l.tipo_conversao) },
          { titulo: "CPA", valor: (l) => dinheiro(l.cpa_meta) },
          { titulo: "Conversões", valor: (l) => numeroExato(l.conversoes_meta) },
        ]}
      />
    </Bloco>
  );
}
