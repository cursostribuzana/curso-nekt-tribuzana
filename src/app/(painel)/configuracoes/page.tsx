import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ClientesSemConfiguracao, ModeloDaIA } from "@/components/config/lista";
import { Bloco } from "@/components/formulario";
import { TituloPagina } from "@/components/titulo-pagina";
import { exigirPerfil } from "@/lib/auth/sessao";
import { dataEmSaoPaulo, primeiroDiaDoMes } from "@/lib/datas";
import { exigir } from "@/lib/supabase/paginar";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Configurações" };

function Situacao({ ok, texto }: { ok: boolean; texto: string }) {
  return (
    <span
      className={
        ok
          ? "bg-success-soft text-success rounded-full px-2.5 py-0.5 text-xs font-semibold"
          : "bg-warning-soft text-warning rounded-full px-2.5 py-0.5 text-xs font-semibold"
      }
    >
      <span aria-hidden="true">{ok ? "✓ " : "▲ "}</span>
      {texto}
    </span>
  );
}

export default async function PaginaConfiguracoes() {
  const perfil = await exigirPerfil(["admin", "agencia"]);
  const supabase = await criarClienteServidor();
  const mes = primeiroDiaDoMes(dataEmSaoPaulo(new Date()));

  const [clientes, contas, verbas, metas, metasConversao, resumo, modelo] = await Promise.all([
    supabase.from("clientes").select("cliente_id, nome_exibicao, ativo").order("nome_exibicao"),
    supabase.from("ads_clientes").select("cliente_id, cliente_nome, plataforma"),
    supabase.from("clientes_verbas").select("cliente_id, plataforma").lte("vigente_desde", mes),
    supabase.from("clientes_metas").select("cliente_id"),
    supabase.from("clientes_metas_conversao").select("cliente_id"),
    // todas as campanhas já vistas, com o tipo de cada uma
    supabase.rpc("ads_resumo", { p_inicio: "2000-01-01", p_fim: dataEmSaoPaulo(new Date()) }),
    perfil.papel === "admin"
      ? supabase.from("configuracoes").select("valor").eq("chave", "openrouter_model").maybeSingle()
      : null,
  ]);

  const lista = exigir(clientes, "os clientes");
  const contasDeAnuncio = exigir(contas, "as contas de anúncio");
  const comVerba = exigir(verbas, "as verbas");
  const comMeta = new Set(
    [...exigir(metas, "as metas"), ...exigir(metasConversao, "as metas de conversão")].map((m) => m.cliente_id),
  );
  const linhas = exigir(resumo, "as campanhas");

  const configurados = new Set(lista.map((c) => c.cliente_id));
  const pendentes = new Map(
    contasDeAnuncio.flatMap((c) =>
      c.cliente_id && !configurados.has(c.cliente_id) ? [[c.cliente_id, c.cliente_nome || c.cliente_id] as const] : [],
    ),
  );

  return (
    <div className="space-y-5">
      <TituloPagina principal="Configurações" complemento="dos clientes" />

      <Bloco titulo="Clientes" descricao="Escolha um cliente para cadastrar logo, verbas, metas e classificar campanhas.">
        {lista.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nenhum cliente ativado ainda.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {lista.map((c) => {
              const plataformas = contasDeAnuncio.filter((a) => a.cliente_id === c.cliente_id).map((a) => a.plataforma);
              const faltamVerbas = plataformas.some(
                (p) => !comVerba.some((v) => v.cliente_id === c.cliente_id && v.plataforma === p),
              );
              const semTipo = linhas
                .filter((l) => l.cliente_id === c.cliente_id && l.tipo_conversao === "nao_classificado")
                .reduce((s, l) => s + l.campanhas, 0);
              return (
                <li key={c.cliente_id}>
                  <Link
                    href={`/configuracoes/clientes/${encodeURIComponent(c.cliente_id)}`}
                    className="hover:bg-muted flex flex-wrap items-center gap-3 px-3 py-3"
                  >
                    <span className="min-w-0 flex-1 basis-40 font-semibold break-words">
                      {c.nome_exibicao}
                      {c.ativo ? null : <span className="text-muted-foreground font-normal"> (inativo)</span>}
                    </span>
                    <Situacao ok={!faltamVerbas} texto={faltamVerbas ? "Falta verba" : "Verbas em dia"} />
                    <Situacao ok={comMeta.has(c.cliente_id)} texto={comMeta.has(c.cliente_id) ? "Com metas" : "Sem metas"} />
                    <Situacao
                      ok={semTipo === 0}
                      texto={semTipo === 0 ? "Campanhas classificadas" : `${semTipo} sem classificação`}
                    />
                    <ChevronRight className="text-muted-foreground size-4" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Bloco>

      {perfil.papel === "admin" ? (
        <>
          <ClientesSemConfiguracao clientes={[...pendentes].map(([id, nome]) => ({ id, nome }))} />
          <ModeloDaIA
            atual={modelo ? (exigir(modelo, "as configurações")?.valor ?? "") : ""}
            padrao={process.env.OPENROUTER_MODEL ?? ""}
          />
        </>
      ) : null}
    </div>
  );
}
