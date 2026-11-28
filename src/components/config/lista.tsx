"use client";

import { Bloco, Campo, Mensagem, useFormulario } from "@/components/formulario";
import { Button } from "@/components/ui/button";
import { ativarCliente, salvarModelo } from "@/lib/config/acoes";

export function ClientesSemConfiguracao({ clientes }: { clientes: { id: string; nome: string }[] }) {
  const [estado, acao, ativando] = useFormulario(ativarCliente);
  return (
    <Bloco titulo="Clientes sem configuração" descricao="Chegaram nos dados de anúncios e ainda não foram ativados no painel.">
      {clientes.length === 0 ? (
        <p className="text-muted-foreground text-sm">Nenhum cliente pendente.</p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {clientes.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-3">
              <span className="text-sm">
                <strong>{c.nome}</strong> <span className="text-muted-foreground">({c.id})</span>
              </span>
              <form action={acao}>
                <input type="hidden" name="clienteId" value={c.id} />
                <Button type="submit" size="sm" disabled={ativando} aria-label={`Ativar ${c.nome}`}>
                  Ativar
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}
      <Mensagem estado={estado} />
    </Bloco>
  );
}

export function ModeloDaIA({ atual, padrao }: { atual: string; padrao: string }) {
  const [estado, acao, salvando] = useFormulario(salvarModelo);
  return (
    <Bloco titulo="Modelo da inteligência artificial" descricao="Usado nos textos de análise dos relatórios (OpenRouter).">
      <form action={acao} noValidate className="space-y-3">
        <Campo
          rotulo="Nome do modelo"
          name="modelo"
          key={atual}
          defaultValue={estado.valores?.modelo ?? atual}
          placeholder={padrao || "fornecedor/modelo"}
          dica={
            atual
              ? "Você pode trocar quando quiser."
              : padrao
                ? `Sem nome salvo, vale o padrão do servidor: ${padrao}.`
                : "Copie o nome exatamente como aparece na OpenRouter."
          }
          erro={estado.campos?.modelo}
          spellCheck={false}
          autoComplete="off"
          className="max-w-md"
        />
        <Mensagem estado={estado} />
        <Button type="submit" disabled={salvando}>
          {salvando ? "Salvando…" : "Salvar modelo"}
        </Button>
      </form>
    </Bloco>
  );
}
