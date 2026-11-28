"use client";

/** Escolha do tipo e do período, com aviso quando alguma fonte está atrasada. */
import { useState } from "react";

import { Mensagem, Selecao, useFormulario } from "@/components/formulario";
import { Button } from "@/components/ui/button";
import { criarRelatorio } from "@/lib/relatorios/acoes";
import { NOME_DO_TIPO, type TipoDeRelatorio } from "@/lib/relatorios/periodos";
import { cn } from "@/lib/utils";

export type OpcaoDePeriodo = { inicio: string; rotulo: string; avisos: string[] };

export function NovoRelatorio({
  clienteId,
  opcoes,
}: {
  clienteId: string;
  opcoes: Record<TipoDeRelatorio, OpcaoDePeriodo[]>;
}) {
  const [estado, acao, enviando] = useFormulario(criarRelatorio);
  const [tipo, setTipo] = useState<TipoDeRelatorio>("mensal");
  const [inicio, setInicio] = useState(opcoes.mensal[0].inicio);
  const [ciente, setCiente] = useState(false);
  const escolhida = opcoes[tipo].find((o) => o.inicio === inicio) ?? opcoes[tipo][0];

  const trocar = (novoTipo: TipoDeRelatorio, novoInicio: string) => {
    setTipo(novoTipo);
    setInicio(novoInicio);
    setCiente(false);
  };

  return (
    <form action={acao} className="bg-card max-w-xl space-y-5 rounded-xl border p-4 md:p-5">
      <input type="hidden" name="clienteId" value={clienteId} />

      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">Tipo de relatório</legend>
        <div className="flex gap-2">
          {(["mensal", "semanal"] as const).map((t) => (
            <label
              key={t}
              className={cn(
                "focus-within:ring-ring cursor-pointer rounded-md border px-4 py-2 text-sm font-medium focus-within:ring-2",
                tipo === t ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted",
              )}
            >
              <input
                type="radio"
                name="tipo"
                value={t}
                checked={tipo === t}
                onChange={() => trocar(t, opcoes[t][0].inicio)}
                className="sr-only"
              />
              {NOME_DO_TIPO[t]}
            </label>
          ))}
        </div>
      </fieldset>

      <Selecao
        rotulo={tipo === "mensal" ? "Mês" : "Semana (segunda a domingo)"}
        name="inicio"
        value={escolhida.inicio}
        onChange={(e) => trocar(tipo, e.target.value)}
        dica="Só aparecem períodos que já terminaram."
      >
        {opcoes[tipo].map((o) => (
          <option key={o.inicio} value={o.inicio}>
            {o.rotulo}
          </option>
        ))}
      </Selecao>

      {escolhida.avisos.length > 0 ? (
        <div className="bg-warning-soft text-warning space-y-2 rounded-md p-3 text-sm" role="status">
          <p className="font-semibold">Atenção: há dados incompletos neste período</p>
          <ul className="list-disc pl-5">
            {escolhida.avisos.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          <label className="flex items-start gap-2 font-medium">
            <input
              type="checkbox"
              name="ciente"
              checked={ciente}
              onChange={(e) => setCiente(e.target.checked)}
              className="mt-1"
            />
            Gerar mesmo assim, com os dados que existem
          </label>
        </div>
      ) : null}

      <Mensagem estado={estado} />
      <Button type="submit" disabled={enviando || (escolhida.avisos.length > 0 && !ciente)}>
        {enviando ? "Calculando os números…" : "Criar rascunho"}
      </Button>
      <p className="text-muted-foreground text-xs">
        Os números são calculados agora e ficam guardados no relatório. Em seguida você revisa os textos.
      </p>
    </form>
  );
}
