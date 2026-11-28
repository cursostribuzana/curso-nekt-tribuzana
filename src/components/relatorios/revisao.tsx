"use client";

/** Revisão: prévia página por página, textos editáveis e finalização. */
import { ChevronLeft, ChevronRight, Download, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { NOMES_DAS_PAGINAS, paginasDoRelatorio } from "@/components/relatorio/paginas";
import { Button } from "@/components/ui/button";
import { gerarTextos, salvarTextos } from "@/lib/relatorios/acoes";
import type { DadosDoRelatorio } from "@/lib/relatorios/dados";
import { REGERACOES_POR_TEXTO } from "@/lib/relatorios/limites";
import {
  descreverFormato,
  pendencias,
  problemaDoTexto,
  textosDoRelatorio,
  type DefinicaoDeTexto,
  type Textos,
} from "@/lib/relatorios/textos";
import { cn } from "@/lib/utils";

import { Previa } from "./previa";

type Usos = { porChave: Record<string, number>; inicialDisponivel: boolean };

type Props = {
  id: string;
  dados: DadosDoRelatorio;
  textosSalvos: Textos;
  logo: string | null;
  final: boolean;
  download: string | null;
  /** pode editar, gerar e finalizar este rascunho */
  podeEditar: boolean;
  /** o usuário cliente tem limite de uso da IA */
  comLimite: boolean;
  usosIniciais: Usos;
  iaConfigurada: boolean;
};

export function Revisao({
  id,
  dados,
  textosSalvos,
  logo,
  final,
  download,
  podeEditar,
  comLimite,
  usosIniciais,
  iaConfigurada,
}: Props) {
  const router = useRouter();
  const [textos, setTextos] = useState(textosSalvos);
  const [gravados, setGravados] = useState(textosSalvos);
  const [usos, setUsos] = useState(usosIniciais);
  const [pagina, setPagina] = useState(1);
  /** "todos", a chave de um texto, ou "pdf" */
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [salvamento, setSalvamento] = useState<"salvando" | "salvo" | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [semCaber, setSemCaber] = useState(0);
  const aoAjustar = useCallback((n: number) => setSemCaber(n), []);

  const paginas = paginasDoRelatorio(dados, textos, logo);
  const definicoes = textosDoRelatorio(dados);
  const daPagina = definicoes.filter((d) => d.pagina === pagina);
  const faltas = pendencias(dados, textos);
  const algumVazio = definicoes.some((d) => !textos[d.chave]?.trim());
  const editavel = podeEditar && !final;
  const podeGerarTodos = editavel && algumVazio && (!comLimite || usos.inicialDisponivel);

  /** Grava o que mudou; devolve false se não conseguiu. */
  async function salvar(atuais: Textos) {
    const mudancas = Object.fromEntries(
      Object.entries(atuais).filter(([c, v]) => v !== (gravados[c] ?? "")),
    );
    if (Object.keys(mudancas).length === 0) return true;
    setSalvamento("salvando");
    const resposta = await salvarTextos(id, mudancas).catch(() => ({
      erro: "Sem conexão: o texto não foi salvo.",
    }));
    if (resposta.erro) {
      setSalvamento(null);
      setErro(resposta.erro);
      return false;
    }
    setGravados((g) => ({ ...g, ...mudancas }));
    setSalvamento("salvo");
    return true;
  }

  async function gerar(chave?: string) {
    setErro(null);
    setAviso(null);
    setConfirmando(false);
    setOcupado(chave ?? "todos");
    try {
      if (!(await salvar(textos))) return;
      const resultado = await gerarTextos(id, chave);
      setTextos((t) => ({ ...t, ...resultado.textos }));
      setGravados((g) => ({ ...g, ...resultado.textos }));
      setUsos(resultado.usos);
      setErro(resultado.erro);
      if (!resultado.erro && resultado.faltando.length > 0) {
        setAviso(
          `A IA não entregou dentro das regras: ${resultado.faltando.join(", ")}. Gere de novo ou escreva à mão.`,
        );
      }
    } catch {
      setErro("Não foi possível gerar agora. Tente de novo.");
    } finally {
      setOcupado(null);
    }
  }

  async function finalizar() {
    setErro(null);
    setOcupado("pdf");
    try {
      if (!(await salvar(textos))) return;
      const resposta = await fetch(`/api/relatorios/${id}/pdf`, { method: "POST" });
      // com a sessão vencida a resposta é um desvio para o login, não um "ok"
      const corpo = (await resposta.json().catch(() => null)) as { ok?: boolean; erro?: string } | null;
      if (!corpo?.ok) {
        setErro(corpo?.erro ?? "Não foi possível gerar o PDF. Tente de novo.");
        return;
      }
      router.refresh();
    } catch {
      setErro("Sem conexão: o PDF não foi gerado.");
    } finally {
      setOcupado(null);
      setConfirmando(false);
    }
  }

  const comPendencia = new Set(editavel ? faltas.map((f) => f.definicao.pagina) : []);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {final ? (
          download ? (
            <Button asChild>
              <a href={download}>
                <Download aria-hidden="true" />
                Baixar PDF
              </a>
            </Button>
          ) : (
            <p className="text-destructive text-sm">O arquivo não está disponível. Atualize a página.</p>
          )
        ) : null}
        {podeGerarTodos ? (
          <Button onClick={() => gerar()} disabled={ocupado !== null || !iaConfigurada}>
            <Sparkles aria-hidden="true" />
            {ocupado === "todos" ? "Escrevendo… pode levar um minuto" : "Gerar textos com IA"}
          </Button>
        ) : null}
        {editavel ? (
          confirmando ? (
            <>
              <Button onClick={finalizar} disabled={ocupado !== null}>
                {ocupado === "pdf" ? "Gerando o PDF…" : "Confirmar e gerar PDF"}
              </Button>
              <Button variant="ghost" onClick={() => setConfirmando(false)} disabled={ocupado !== null}>
                Cancelar
              </Button>
              <span className="text-muted-foreground text-sm">Depois de finalizado, o texto não muda mais.</span>
            </>
          ) : (
            <Button
              variant={podeGerarTodos ? "outline" : "default"}
              onClick={() => setConfirmando(true)}
              disabled={ocupado !== null || faltas.length > 0 || semCaber > 0}
            >
              Finalizar
            </Button>
          )
        ) : null}
        <span aria-live="polite" className="text-muted-foreground ml-auto text-sm">
          {salvamento === "salvando" ? "Salvando…" : salvamento === "salvo" ? "✓ Rascunho salvo" : ""}
        </span>
      </div>

      {editavel && !iaConfigurada ? (
        <p className="bg-warning-soft text-warning rounded-md p-3 text-sm">
          A IA ainda não está configurada (falta o modelo ou a chave). Você pode escrever os textos à mão.
        </p>
      ) : null}
      <div aria-live="polite" className="space-y-2 empty:hidden">
        {erro ? <p className="bg-destructive-soft text-destructive rounded-md p-3 text-sm">{erro}</p> : null}
        {aviso ? <p className="bg-warning-soft text-warning rounded-md p-3 text-sm">{aviso}</p> : null}
      </div>
      {editavel && faltas.length > 0 ? (
        <p className="text-muted-foreground text-sm">
          Para finalizar, faltam {faltas.length} texto(s):{" "}
          {faltas.map((f, i) => (
            <span key={f.definicao.chave}>
              {i > 0 ? ", " : ""}
              <button type="button" className="text-ring cursor-pointer underline underline-offset-2" onClick={() => setPagina(f.definicao.pagina)}>
                {f.definicao.rotulo}
              </button>
            </span>
          ))}
          .
        </p>
      ) : null}

      <div className={cn("grid grid-cols-1 gap-4", editavel && "xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]")}>
        <div className="min-w-0 space-y-3">
          <Previa key={pagina} aoAjustar={aoAjustar}>
            {paginas[pagina - 1]}
          </Previa>
          {semCaber > 0 ? (
            <p className="text-destructive text-sm">Há texto que não cabe nesta página. Encurte antes de finalizar.</p>
          ) : null}
          <nav aria-label="Páginas do relatório" className="flex flex-wrap items-center justify-center gap-1.5">
            <Button variant="outline" size="icon" aria-label="Página anterior" disabled={pagina === 1} onClick={() => setPagina(pagina - 1)}>
              <ChevronLeft aria-hidden="true" />
            </Button>
            {paginas.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPagina(i + 1)}
                aria-current={pagina === i + 1 ? "page" : undefined}
                aria-label={`Página ${i + 1}: ${NOMES_DAS_PAGINAS[dados.tipo][i]}${comPendencia.has(i + 1) ? " (com texto pendente)" : ""}`}
                title={NOMES_DAS_PAGINAS[dados.tipo][i]}
                className={cn(
                  "relative size-9 cursor-pointer rounded-md border text-sm font-medium",
                  pagina === i + 1 ? "bg-primary text-primary-foreground border-primary" : "bg-card hover:bg-muted",
                )}
              >
                {i + 1}
                {comPendencia.has(i + 1) ? (
                  <span aria-hidden="true" className="bg-warning absolute top-1 right-1 size-1.5 rounded-full" />
                ) : null}
              </button>
            ))}
            <Button variant="outline" size="icon" aria-label="Próxima página" disabled={pagina === paginas.length} onClick={() => setPagina(pagina + 1)}>
              <ChevronRight aria-hidden="true" />
            </Button>
          </nav>
        </div>

        {editavel ? (
          <section aria-label="Textos desta página" className="min-w-0 space-y-3">
            {daPagina.length === 0 ? (
              <p className="bg-card text-muted-foreground rounded-xl border p-4 text-sm">
                Esta página não tem textos para revisar.
              </p>
            ) : (
              daPagina.map((definicao) => (
                <Editor
                  key={definicao.chave}
                  definicao={definicao}
                  valor={textos[definicao.chave] ?? ""}
                  aoMudar={(v) => {
                    setTextos((t) => ({ ...t, [definicao.chave]: v }));
                    setSalvamento(null);
                    setConfirmando(false);
                  }}
                  aoSair={() => salvar(textos)}
                  bloqueado={ocupado === "todos" || ocupado === "pdf" || ocupado === definicao.chave}
                  gerando={ocupado === definicao.chave}
                  podeGerar={iaConfigurada && ocupado === null}
                  restam={comLimite ? Math.max(0, REGERACOES_POR_TEXTO - (usos.porChave[definicao.chave] ?? 0)) : null}
                  aoGerar={() => gerar(definicao.chave)}
                />
              ))
            )}
          </section>
        ) : null}
      </div>
    </div>
  );
}

function Editor({
  definicao,
  valor,
  aoMudar,
  aoSair,
  bloqueado,
  gerando,
  podeGerar,
  restam,
  aoGerar,
}: {
  definicao: DefinicaoDeTexto;
  valor: string;
  aoMudar: (valor: string) => void;
  aoSair: () => void;
  bloqueado: boolean;
  gerando: boolean;
  podeGerar: boolean;
  /** gerações restantes; null quando não há limite */
  restam: number | null;
  aoGerar: () => void;
}) {
  const problema = problemaDoTexto(definicao, valor);
  const passou = valor.trim().length > definicao.limite;
  const id = `texto-${definicao.chave}`;
  const linhas = definicao.limite <= 40 ? 1 : Math.min(10, Math.ceil(definicao.limite / 55) + 1);

  return (
    <div className="bg-card space-y-2 rounded-xl border p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-bold">
          {definicao.rotulo}
        </label>
        <span className={cn("text-xs tabular-nums", passou ? "text-destructive font-semibold" : "text-muted-foreground")}>
          {valor.trim().length}/{definicao.limite}
        </span>
      </div>
      <textarea
        id={id}
        value={valor}
        rows={linhas}
        disabled={bloqueado}
        onChange={(e) => aoMudar(e.target.value)}
        onBlur={aoSair}
        aria-invalid={Boolean(valor && problema)}
        aria-describedby={`${id}-ajuda`}
        className="border-input bg-card w-full resize-y rounded-md border px-3 py-2 text-sm disabled:opacity-60"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={`${id}-ajuda`} className={cn("text-xs", valor && problema ? "text-destructive" : "text-muted-foreground")}>
          {valor && problema ? problema : descreverFormato(definicao)}
        </p>
        <Button variant="outline" size="sm" disabled={!podeGerar || restam === 0} onClick={aoGerar}>
          <Sparkles aria-hidden="true" />
          {gerando ? "Escrevendo…" : valor.trim() ? "Gerar novamente" : "Gerar"}
          {restam === null ? null : <span className="text-muted-foreground">({restam})</span>}
        </Button>
      </div>
    </div>
  );
}
