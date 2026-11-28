"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";

import { Cartao, Sigla, Variacao } from "@/components/metricas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { rotaDoCliente } from "@/lib/auth/acesso";
import { dinheiro, inteiro, percentual, variacao } from "@/lib/formato";
import { nomeDoTipo, PLATAFORMAS, SEM_CLASSIFICACAO } from "@/lib/midia";
import { cn } from "@/lib/utils";
import {
  filtrarClientes,
  ordenarClientes,
  type LinhaCliente,
  type Ordem,
  type VisaoGeral,
} from "@/lib/visao-geral/calcular";

import { CelulaConversoes, CelulaMetrica, CelulaVerba, Selos } from "./celulas";

const ORDENS: Record<Ordem, string> = {
  nome: "Nome",
  investimento: "Investimento",
  verba: "Uso da verba",
  cpc: "CPC",
  ctr: "CTR",
  conversoes: "Quantidade de conversões",
  alertas: "Alertas",
};

export function PainelVisaoGeral({ dados, consulta }: { dados: VisaoGeral; consulta: string }) {
  const [busca, setBusca] = useState("");
  const [soAlertas, setSoAlertas] = useState(false);
  const [ordem, setOrdem] = useState<Ordem>("nome");
  const [crescente, setCrescente] = useState(true);
  const idOrdem = useId();

  const visiveis = ordenarClientes(filtrarClientes(dados.clientes, busca, soAlertas), ordem, crescente);

  function ordenar(nova: Ordem) {
    if (nova === ordem) return setCrescente(!crescente);
    setOrdem(nova);
    // nomes começam de A a Z; números, do maior para o menor
    setCrescente(nova === "nome");
  }

  const { carteira } = dados;
  const cabecalho = { ordem, crescente, ordenar };

  // sem nenhuma linha no período, zeros dariam a entender que não houve investimento
  if (dados.semDados) {
    return (
      <p role="status" className="bg-card text-muted-foreground rounded-xl border p-10 text-center text-sm">
        Sem dados neste período.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <section aria-label="Totais da carteira" className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">
        <Cartao rotulo="Investimento total" valor={dinheiro(carteira.investimento)}>
          <Variacao dados={variacao(carteira.investimento, carteira.investimentoAnterior, "neutro")} />
          <span>antes {dinheiro(carteira.investimentoAnterior)}</span>
        </Cartao>
        {carteira.conversoes.map((c) => (
          <Cartao key={c.tipo} rotulo={nomeDoTipo(c.tipo)} valor={inteiro(c.quantidade)}>
            <Variacao dados={variacao(c.quantidade, c.anterior)} />
            <span>
              <Sigla nome="CPA" /> {c.tipo === SEM_CLASSIFICACAO ? "após classificar" : dinheiro(c.cpa)}
            </span>
          </Cartao>
        ))}
        <Cartao
          rotulo="Clientes com alerta"
          valor={
            <>
              {carteira.clientesComAlerta}{" "}
              <span className="text-muted-foreground text-sm font-normal">de {dados.clientes.length}</span>
            </>
          }
        >
          {carteira.clientesComAlerta > 0 ? (
            <button
              type="button"
              className="text-ring cursor-pointer underline underline-offset-2"
              onClick={() => setSoAlertas(!soAlertas)}
            >
              {soAlertas ? "ver todos" : "ver só eles"}
            </button>
          ) : null}
        </Cartao>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar cliente pelo nome"
          aria-label="Buscar cliente pelo nome"
          className="w-full sm:w-64"
        />
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={soAlertas}
            onChange={(e) => setSoAlertas(e.target.checked)}
            className="accent-primary size-4"
          />
          Só com alertas
        </label>
        <div className="flex items-center gap-2 sm:ml-auto">
          <label htmlFor={idOrdem} className="text-muted-foreground text-sm">
            Ordenar por
          </label>
          <select
            id={idOrdem}
            value={ordem}
            onChange={(e) => ordenar(e.target.value as Ordem)}
            className="border-input bg-card h-9 rounded-md border px-2 text-sm"
          >
            {Object.entries(ORDENS).map(([valor, rotulo]) => (
              <option key={valor} value={valor}>
                {rotulo}
              </option>
            ))}
          </select>
          <Button
            variant="outline"
            size="icon"
            aria-label={crescente ? "Ordem crescente. Inverter" : "Ordem decrescente. Inverter"}
            onClick={() => setCrescente(!crescente)}
          >
            {crescente ? <ArrowUp aria-hidden="true" /> : <ArrowDown aria-hidden="true" />}
          </Button>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {visiveis.length} cliente(s) na lista.
      </p>

      {visiveis.length === 0 ? (
        <p className="bg-card text-muted-foreground rounded-xl border p-10 text-center text-sm">
          {dados.clientes.length === 0 ? "Nenhum cliente ativo configurado." : "Nenhum cliente encontrado."}
        </p>
      ) : (
        <div className="@container">
          <Tabela clientes={visiveis} consulta={consulta} {...cabecalho} />
          <Cartoes clientes={visiveis} consulta={consulta} />
        </div>
      )}
    </div>
  );
}

type Cabecalho = { ordem: Ordem; crescente: boolean; ordenar: (o: Ordem) => void };

function BotaoOrdenar({ campo, rotulo, ordem, crescente, ordenar }: Cabecalho & { campo: Ordem; rotulo?: string }) {
  const ativo = ordem === campo;
  const Icone = !ativo ? ArrowUpDown : crescente ? ArrowUp : ArrowDown;
  return (
    <button
      type="button"
      onClick={() => ordenar(campo)}
      aria-label={`Ordenar por ${ORDENS[campo]}`}
      className={cn("inline-flex cursor-pointer items-center gap-1", ativo && "text-foreground")}
    >
      {rotulo}
      <Icone className="size-3.5" aria-hidden="true" />
    </button>
  );
}

const ariaSort = (cabecalho: Cabecalho, campos: Ordem[]) =>
  campos.includes(cabecalho.ordem) ? (cabecalho.crescente ? "ascending" : "descending") : undefined;

function Identidade({ cliente, consulta }: { cliente: LinhaCliente; consulta: string }) {
  return (
    <div className="flex items-center gap-2.5">
      {cliente.logoUrl ? (
        <Image
          src={cliente.logoUrl}
          alt=""
          width={36}
          height={36}
          unoptimized
          className="size-9 shrink-0 rounded-lg bg-white object-contain p-0.5"
        />
      ) : (
        <span aria-hidden="true" className="bg-muted grid size-9 shrink-0 place-items-center rounded-lg text-sm font-bold">
          {cliente.nome.slice(0, 2).toUpperCase()}
        </span>
      )}
      <Link
        href={`${rotaDoCliente(cliente.id)}${consulta}`}
        title={cliente.nome}
        className="line-clamp-2 font-bold break-words underline-offset-2 hover:underline"
      >
        {cliente.nome}
      </Link>
    </div>
  );
}

function Tabela({
  clientes,
  consulta,
  ...cabecalho
}: Cabecalho & { clientes: LinhaCliente[]; consulta: string }) {
  const th = "text-muted-foreground border-b px-3 py-2.5 text-right text-xs font-semibold whitespace-nowrap";
  const td = "border-b px-3 py-3 text-right align-top";

  return (
    <div className="bg-card hidden overflow-x-auto rounded-xl border @4xl:block">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">Clientes no período, com uma linha por plataforma e o total</caption>
        <thead>
          <tr>
            <th scope="col" className={cn(th, "text-left")} aria-sort={ariaSort(cabecalho, ["nome", "alertas"])}>
              <span className="inline-flex items-center gap-3">
                <BotaoOrdenar campo="nome" rotulo="Cliente" {...cabecalho} />
                <BotaoOrdenar campo="alertas" rotulo="Alertas" {...cabecalho} />
              </span>
            </th>
            <th scope="col" className={cn(th, "text-left")}>
              Plataforma
            </th>
            <th scope="col" className={th} aria-sort={ariaSort(cabecalho, ["investimento", "verba"])}>
              <span className="inline-flex items-center gap-3">
                <BotaoOrdenar campo="investimento" rotulo="Investimento" {...cabecalho} />
                <BotaoOrdenar campo="verba" rotulo="Verba" {...cabecalho} />
              </span>
            </th>
            <th scope="col" className={th} aria-sort={ariaSort(cabecalho, ["cpc"])}>
              <span className="inline-flex items-center gap-1">
                <Sigla nome="CPC" /> × meta <BotaoOrdenar campo="cpc" {...cabecalho} />
              </span>
            </th>
            <th scope="col" className={th} aria-sort={ariaSort(cabecalho, ["ctr"])}>
              <span className="inline-flex items-center gap-1">
                <Sigla nome="CTR" /> × meta <BotaoOrdenar campo="ctr" {...cabecalho} />
              </span>
            </th>
            <th scope="col" className={th} aria-sort={ariaSort(cabecalho, ["conversoes"])}>
              <BotaoOrdenar campo="conversoes" rotulo="Conversões" {...cabecalho} />
            </th>
          </tr>
        </thead>
        {clientes.map((cliente) => (
          <tbody key={cliente.id} className="border-background border-b-6 last:border-b-0">
            {cliente.plataformas.map((linha, i) => (
              <tr key={linha.plataforma}>
                {i === 0 ? (
                  <th
                    scope="rowgroup"
                    rowSpan={cliente.plataformas.length + 1}
                    className="w-56 border-r border-b px-3 py-3 text-left align-top font-normal"
                  >
                    <div className="space-y-2.5">
                      <Identidade cliente={cliente} consulta={consulta} />
                      <Selos cliente={cliente} />
                    </div>
                  </th>
                ) : null}
                <th scope="row" className={cn(td, "text-left font-semibold whitespace-nowrap")}>
                  {PLATAFORMAS[linha.plataforma].nome}
                </th>
                <td className={td}>
                  <CelulaVerba linha={linha} clienteId={cliente.id} />
                </td>
                <td className={td}>
                  <CelulaMetrica metrica={linha.cpc} formato={dinheiro} />
                </td>
                <td className={td}>
                  <CelulaMetrica metrica={linha.ctr} formato={percentual} />
                </td>
                <td className={td}>
                  <CelulaConversoes linha={linha} />
                </td>
              </tr>
            ))}
            <tr className="bg-muted font-semibold">
              {cliente.plataformas.length === 0 ? (
                <th scope="rowgroup" className="w-56 border-b px-3 py-3 text-left align-top font-normal">
                  <div className="space-y-2.5">
                    <Identidade cliente={cliente} consulta={consulta} />
                    <Selos cliente={cliente} />
                  </div>
                </th>
              ) : null}
              <th scope="row" className={cn(td, "text-left")}>
                Total
              </th>
              <td className={td}>
                <div>{dinheiro(cliente.total.investimento)}</div>
                {cliente.total.verbaAlvo !== null ? (
                  <div className="text-muted-foreground text-xs font-normal">
                    {percentual(cliente.total.razaoVerba)} de {dinheiro(cliente.total.verbaAlvo)}
                  </div>
                ) : null}
              </td>
              <td className={td}>{dinheiro(cliente.total.cpc)}</td>
              <td className={td}>{percentual(cliente.total.ctr)}</td>
              <td className={cn(td, "text-muted-foreground text-xs font-normal")}>separadas por tipo</td>
            </tr>
          </tbody>
        ))}
      </table>
    </div>
  );
}

function Item({ rotulo, children }: { rotulo: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-2">
      <dt className="text-muted-foreground shrink-0 text-xs">{rotulo}</dt>
      <dd className="min-w-0 text-right text-sm">{children}</dd>
    </div>
  );
}

/** Mesma informação da tabela, para telas estreitas. */
function Cartoes({ clientes, consulta }: { clientes: LinhaCliente[]; consulta: string }) {
  return (
    <ul className="space-y-4 @4xl:hidden">
      {clientes.map((cliente) => (
        <li key={cliente.id} className="bg-card overflow-hidden rounded-xl border">
          <div className="space-y-2.5 border-b p-4">
            <Identidade cliente={cliente} consulta={consulta} />
            <Selos cliente={cliente} />
          </div>
          {cliente.plataformas.map((linha) => (
            <section key={linha.plataforma} aria-label={PLATAFORMAS[linha.plataforma].nome}>
              <h2 className="bg-muted px-4 py-2 text-sm font-bold">{PLATAFORMAS[linha.plataforma].nome}</h2>
              <dl className="py-1">
                <Item rotulo="Investimento × verba">
                  <CelulaVerba linha={linha} clienteId={cliente.id} />
                </Item>
                <Item rotulo={<Sigla nome="CPC" />}>
                  <CelulaMetrica metrica={linha.cpc} formato={dinheiro} />
                </Item>
                <Item rotulo={<Sigla nome="CTR" />}>
                  <CelulaMetrica metrica={linha.ctr} formato={percentual} />
                </Item>
                <Item rotulo="Conversões">
                  <CelulaConversoes linha={linha} />
                </Item>
              </dl>
            </section>
          ))}
          <dl className="border-t py-1 font-semibold">
            <Item rotulo="Total investido">
              {dinheiro(cliente.total.investimento)}
              {cliente.total.verbaAlvo !== null ? (
                <div className="text-muted-foreground text-xs font-normal">
                  {percentual(cliente.total.razaoVerba)} de {dinheiro(cliente.total.verbaAlvo)}
                </div>
              ) : null}
            </Item>
          </dl>
        </li>
      ))}
    </ul>
  );
}
