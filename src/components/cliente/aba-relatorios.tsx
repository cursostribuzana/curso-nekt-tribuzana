import { consultarRelatorios } from "@/lib/cliente/consultar";
import { dataEmSaoPaulo, formatarData } from "@/lib/datas";

import { Secao } from "./comum";
import { TabelaRelatorios } from "./tabelas";

export async function AbaRelatorios({ clienteId }: { clienteId: string }) {
  const relatorios = await consultarRelatorios(clienteId);

  return (
    <Secao titulo="Histórico de relatórios" descricao="Os PDFs ficam guardados aqui para download. O período escolhido no topo não filtra esta lista.">
      <TabelaRelatorios
        linhas={relatorios.map((r) => ({ ...r, criadoEm: formatarData(dataEmSaoPaulo(r.criado_em)) }))}
      />
    </Secao>
  );
}
