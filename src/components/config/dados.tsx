"use client";

import { useEffect, useState } from "react";

import { Bloco, BotaoComConfirmacao, Campo, Mensagem, useFormulario } from "@/components/formulario";
import { Button } from "@/components/ui/button";
import { removerLogo, salvarDados, salvarLogo } from "@/lib/config/acoes";
import { TAMANHO_MAXIMO } from "@/lib/config/logo";

export function DadosDoCliente({
  clienteId,
  nome,
  ativo,
  podeAtivar,
}: {
  clienteId: string;
  nome: string;
  ativo: boolean;
  podeAtivar: boolean;
}) {
  const [estado, acao, salvando] = useFormulario(salvarDados);

  return (
    <Bloco id="dados" titulo="Dados">
      <form action={acao} noValidate className="space-y-4">
        <input type="hidden" name="clienteId" value={clienteId} />
        <Campo
          rotulo="Nome de exibição"
          name="nome"
          key={nome}
          defaultValue={estado.valores?.nome ?? nome}
          maxLength={80}
          erro={estado.campos?.nome}
          className="max-w-md"
        />
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            name="ativo"
            key={String(ativo)}
            defaultChecked={ativo}
            disabled={!podeAtivar}
            className="accent-primary mt-0.5 size-4"
          />
          <span>
            Cliente ativo
            <span className="text-muted-foreground block text-xs">
              {podeAtivar
                ? "Inativo, sai da Visão geral e os usuários dessa empresa perdem o acesso."
                : "Somente o admin ativa ou desativa clientes."}
            </span>
          </span>
        </label>
        <Mensagem estado={estado} />
        <Button type="submit" disabled={salvando}>
          {salvando ? "Salvando…" : "Salvar dados"}
        </Button>
      </form>
    </Bloco>
  );
}

function Previa({ url }: { url: string | null }) {
  const quadro = (fundo: string, rotulo: string, texto: string) => (
    <figure className="space-y-1">
      <div className={`grid h-28 w-48 place-items-center rounded-lg border p-3 ${fundo}`}>
        {url ? (
          // prévia de arquivo local ou de endereço temporário
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={`Logo em fundo ${rotulo.toLowerCase()}`} className="max-h-full max-w-full object-contain" />
        ) : (
          <span className={`text-xs ${texto}`}>Sem logo</span>
        )}
      </div>
      <figcaption className="text-muted-foreground text-xs">Fundo {rotulo.toLowerCase()}</figcaption>
    </figure>
  );
  return (
    <div className="flex flex-wrap gap-4">
      {quadro("bg-white", "Claro", "text-neutral-600")}
      {quadro("bg-marinho", "Escuro", "text-white")}
    </div>
  );
}

export function LogoDoCliente({ clienteId, url }: { clienteId: string; url: string | null }) {
  const [estado, acao, enviando] = useFormulario(salvarLogo);
  const [estadoRemocao, remover] = useFormulario(removerLogo);
  const [previa, setPrevia] = useState<string | null>(null);
  const [erroLocal, setErroLocal] = useState<string>();

  // libera a prévia anterior da memória
  useEffect(() => () => void (previa && URL.revokeObjectURL(previa)), [previa]);

  function escolher(arquivo: File | undefined) {
    setErroLocal(undefined);
    if (!arquivo) return setPrevia(null);
    if (arquivo.size > TAMANHO_MAXIMO) {
      setPrevia(null);
      return setErroLocal("O arquivo passa de 2 MB.");
    }
    setPrevia(URL.createObjectURL(arquivo));
  }

  return (
    <Bloco id="logo" titulo="Logo" descricao="PNG ou SVG, até 2 MB. Aparece no painel e na capa dos relatórios.">
      <Previa url={previa ?? url} />
      <form
        action={(formulario) => {
          setPrevia(null);
          acao(formulario);
        }}
        className="flex flex-wrap items-end gap-3"
      >
        <input type="hidden" name="clienteId" value={clienteId} />
        <label className="space-y-1.5 text-sm font-medium">
          <span className="block">Arquivo</span>
          <input
            type="file"
            name="logo"
            accept="image/png,image/svg+xml,.png,.svg"
            required
            onChange={(e) => escolher(e.target.files?.[0])}
            className="file:bg-muted file:text-foreground max-w-full text-sm file:mr-3 file:rounded-md file:border-0 file:px-3 file:py-2"
          />
        </label>
        <Button type="submit" disabled={enviando || !previa}>
          {enviando ? "Enviando…" : "Salvar logo"}
        </Button>
      </form>
      {erroLocal ? <p className="text-destructive text-sm">{erroLocal}</p> : null}
      <Mensagem estado={estado} />
      {url ? (
        <form action={remover}>
          <input type="hidden" name="clienteId" value={clienteId} />
          <BotaoComConfirmacao rotulo="Remover logo" confirmacao="Confirmar remoção" descricao="Remover a logo atual" />
        </form>
      ) : null}
      <Mensagem estado={estadoRemocao} />
    </Bloco>
  );
}
