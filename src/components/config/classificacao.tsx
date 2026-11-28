"use client";

import { useState, useTransition } from "react";

import { Bloco, Mensagem } from "@/components/formulario";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { salvarClassificacoes } from "@/lib/config/acoes";
import { sugerirTipo } from "@/lib/config/sugestao";
import { formatarData } from "@/lib/datas";
import type { EstadoFormulario } from "@/lib/estado-formulario";
import { dinheiro } from "@/lib/formato";
import { nomeDoTipo, PLATAFORMAS, TIPOS_CONVERSAO, type Plataforma } from "@/lib/midia";
import { nomeDoStatus } from "@/lib/rotulos";

export type CampanhaParaClassificar = {
  campanha_id: string;
  plataforma: string;
  campanha_nome: string;
  campanha_status: string;
  ultima_data: string;
  investimento: number;
  tipo_conversao: string | null;
};

const chaveDe = (c: CampanhaParaClassificar) => `${c.plataforma}:${c.campanha_id}`;
const TIPOS = Object.entries(TIPOS_CONVERSAO).filter(([v]) => v !== "nao_classificado");
const seletor = "border-input bg-card h-9 rounded-md border px-2 text-sm";

export function Classificacao({ clienteId, campanhas }: { clienteId: string; campanhas: CampanhaParaClassificar[] }) {
  /** escolhas ainda não salvas; "" remove a classificação */
  const [escolhas, setEscolhas] = useState<Record<string, string>>({});
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(new Set());
  const [emMassa, setEmMassa] = useState("lead");
  const [busca, setBusca] = useState("");
  const [soPendentes, setSoPendentes] = useState(false);
  const [estado, setEstado] = useState<EstadoFormulario>({});
  const [salvando, iniciar] = useTransition();

  const valorDe = (c: CampanhaParaClassificar) => escolhas[chaveDe(c)] ?? c.tipo_conversao ?? "";
  const alteradas = campanhas.filter((c) => valorDe(c) !== (c.tipo_conversao ?? ""));
  const semTipo = campanhas.filter((c) => !c.tipo_conversao).length;
  const comSugestao = campanhas.filter((c) => !valorDe(c) && sugerirTipo(c.campanha_nome));

  const termo = busca.trim().toLowerCase();
  const visiveis = campanhas.filter(
    (c) => c.campanha_nome.toLowerCase().includes(termo) && (!soPendentes || !c.tipo_conversao),
  );
  const todasMarcadas = visiveis.length > 0 && visiveis.every((c) => marcadas.has(chaveDe(c)));

  function escolher(chaves: string[], tipo: string) {
    setEstado({});
    setEscolhas((atual) => ({ ...atual, ...Object.fromEntries(chaves.map((k) => [k, tipo])) }));
  }

  function marcar(chaves: string[], marcar: boolean) {
    setMarcadas((atual) => {
      const nova = new Set(atual);
      for (const k of chaves) {
        if (marcar) nova.add(k);
        else nova.delete(k);
      }
      return nova;
    });
  }

  function salvar() {
    iniciar(async () => {
      const resposta = await salvarClassificacoes(
        clienteId,
        alteradas.map((c) => ({ plataforma: c.plataforma, campanhaId: c.campanha_id, tipo: valorDe(c) || null })),
      );
      setEstado(resposta);
      if (resposta.ok) {
        setEscolhas({});
        setMarcadas(new Set());
      }
    });
  }

  return (
    <Bloco id="campanhas" titulo="Campanhas" descricao="Diga que tipo de conversão cada campanha busca. Nada é gravado até você salvar.">
      {semTipo > 0 ? (
        <p className="bg-warning-soft text-warning rounded-lg px-3 py-2 text-sm">
          ▲ {semTipo === 1 ? "1 campanha sem classificação." : `${semTipo} campanhas sem classificação.`}
        </p>
      ) : null}

      {campanhas.length === 0 ? (
        <p className="text-muted-foreground text-sm">Nenhuma campanha nos dados deste cliente.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar campanha" aria-label="Buscar campanha" className="h-9 w-full sm:w-64" />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={soPendentes} onChange={(e) => setSoPendentes(e.target.checked)} className="accent-primary size-4" />
              Só sem classificação
            </label>
            <Button
              variant="outline"
              size="sm"
              className="sm:ml-auto"
              disabled={comSugestao.length === 0}
              onClick={() =>
                setEscolhas((atual) => ({
                  ...atual,
                  ...Object.fromEntries(comSugestao.map((c) => [chaveDe(c), sugerirTipo(c.campanha_nome)!])),
                }))
              }
            >
              Preencher com as sugestões ({comSugestao.length})
            </Button>
          </div>

          <div className="bg-muted flex flex-wrap items-center gap-3 rounded-lg px-3 py-2">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={todasMarcadas}
                onChange={(e) => marcar(visiveis.map(chaveDe), e.target.checked)}
                className="accent-primary size-4"
              />
              Selecionar as {visiveis.length} da lista
            </label>
            <span className="text-muted-foreground text-sm">{marcadas.size} selecionada(s)</span>
            <span className="flex items-center gap-2 sm:ml-auto">
              <select aria-label="Tipo para as selecionadas" value={emMassa} onChange={(e) => setEmMassa(e.target.value)} className={seletor}>
                {TIPOS.map(([v, r]) => (
                  <option key={v} value={v}>
                    {r}
                  </option>
                ))}
                <option value="">Sem classificação</option>
              </select>
              <Button variant="outline" size="sm" disabled={marcadas.size === 0} onClick={() => escolher([...marcadas], emMassa)}>
                Aplicar
              </Button>
            </span>
          </div>

          <ul className="divide-y rounded-lg border">
            {visiveis.map((c) => {
              const chave = chaveDe(c);
              const valor = valorDe(c);
              const sugestao = sugerirTipo(c.campanha_nome);
              const semContagem = c.plataforma === "meta_ads" && valor && valor !== "lead" && valor !== "cadastro";
              return (
                <li key={chave} className="flex flex-wrap items-center gap-3 px-3 py-3">
                  <input
                    type="checkbox"
                    checked={marcadas.has(chave)}
                    onChange={(e) => marcar([chave], e.target.checked)}
                    aria-label={`Selecionar ${c.campanha_nome}`}
                    className="accent-primary size-4"
                  />
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="truncate text-sm font-medium" title={c.campanha_nome}>
                      {c.campanha_nome}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {PLATAFORMAS[c.plataforma as Plataforma]?.nome} · {nomeDoStatus(c.campanha_status)} · {dinheiro(c.investimento)} no total · último dia {formatarData(c.ultima_data)}
                    </p>
                    {semContagem ? (
                      <p className="text-warning text-xs">▲ O Meta Ads envia só leads: as conversões desta campanha aparecerão como “—”.</p>
                    ) : null}
                  </div>
                  {sugestao && sugestao !== valor ? (
                    <button type="button" onClick={() => escolher([chave], sugestao)} className="text-ring cursor-pointer text-xs underline underline-offset-2">
                      Sugestão: {nomeDoTipo(sugestao)}
                    </button>
                  ) : null}
                  <select
                    aria-label={`Tipo de conversão de ${c.campanha_nome}`}
                    value={valor}
                    onChange={(e) => escolher([chave], e.target.value)}
                    className={`${seletor} ${valor !== (c.tipo_conversao ?? "") ? "border-ring font-semibold" : ""}`}
                  >
                    <option value="">Sem classificação</option>
                    {TIPOS.map(([v, r]) => (
                      <option key={v} value={v}>
                        {r}
                      </option>
                    ))}
                  </select>
                </li>
              );
            })}
            {visiveis.length === 0 ? <li className="text-muted-foreground px-3 py-6 text-center text-sm">Nenhuma campanha com esses filtros.</li> : null}
          </ul>

          <Mensagem estado={estado} />
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={salvar} disabled={salvando || alteradas.length === 0}>
              {salvando ? "Salvando…" : "Salvar classificação"}
            </Button>
            {alteradas.length > 0 ? (
              <>
                <span role="status" className="text-sm">
                  {alteradas.length} alteração(ões) não salva(s)
                </span>
                <Button variant="ghost" size="sm" onClick={() => setEscolhas({})}>
                  Descartar
                </Button>
              </>
            ) : null}
          </div>
        </>
      )}
    </Bloco>
  );
}
