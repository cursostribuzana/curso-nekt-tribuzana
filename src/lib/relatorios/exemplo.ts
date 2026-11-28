/** Dados fictícios usados nos testes dos relatórios. */
import { somarDias } from "@/lib/datas";

import type { EntradaDoRelatorio, LinhaDeAnuncio } from "./dados";
import { periodoDoRelatorio } from "./periodos";

const anuncio = (
  plataforma: string,
  tipo_conversao: string,
  investimento: number,
  conversoes: number,
): LinhaDeAnuncio => ({
  plataforma,
  tipo_conversao,
  contagem_disponivel: true,
  investimento,
  impressoes: investimento * 40,
  cliques: investimento,
  conversoes,
  campanhas: 1,
});

function entrada(tipo: "mensal" | "semanal", inicio: string): EntradaDoRelatorio {
  const periodo = periodoDoRelatorio(tipo, inicio);
  const dias = Array.from({ length: 63 }, (_, i) => somarDias(periodo.fim, -i));
  const campanha = (nome: string, plataforma: string, tipo_conversao: string, investimento: number, conversoes: number) => ({
    ...anuncio(plataforma, tipo_conversao, investimento, conversoes),
    campanha_nome: nome,
  });
  const site = { sessoes: 5000, novos_usuarios: 3000, visualizacoes: 9000, sessoes_engajadas: 2000, duracao_total_seg: 600000 };
  const busca = { cliques: 400, impressoes: 90000, posicao_x_impressoes: 1_100_000 };

  return {
    periodo,
    hoje: "2026-11-28",
    cliente: { id: "exemplo", nome: "Cliente Exemplo", logoPath: null },
    plataformas: ["google_ads", "meta_ads"],
    atual: [anuncio("google_ads", "cadastro", 1000, 80), anuncio("meta_ads", "lead", 1500, 420)],
    anterior: [anuncio("google_ads", "cadastro", 900, 70), anuncio("meta_ads", "lead", 1600, 400)],
    verbas: [
      { plataforma: "google_ads", verba_periodo: 1100, dias_sem_verba: 0 },
      { plataforma: "meta_ads", verba_periodo: 1500, dias_sem_verba: 0 },
    ],
    metas: [{ plataforma: "google_ads", cpc_meta: 1.2, ctr_meta: 0.02 }],
    metasConversao: [{ plataforma: "meta_ads", tipo_conversao: "lead", cpa_meta: 4, conversoes_meta_periodo: 400 }],
    site: { atual: site, anterior: { ...site, sessoes: 4000 } },
    organico: { atual: busca, anterior: { ...busca, cliques: 350 } },
    canais: [
      { origem_midia: "google / cpc", sessoes: 2000, sessoes_engajadas: 1000 },
      { origem_midia: "(direct) / (none)", sessoes: 1500, sessoes_engajadas: 300 },
    ],
    consultas: [{ consulta: "exemplo de busca", cliques: 50, impressoes: 900, posicao_x_impressoes: 4500 }],
    campanhas: [
      campanha("Campanha de cadastro", "google_ads", "cadastro", 1000, 80),
      campanha("Campanha principal de leads", "meta_ads", "lead", 1200, 300),
      campanha("Campanha secundária de leads", "meta_ads", "lead", 300, 120),
      campanha("Campanha sem gasto", "meta_ads", "lead", 0, 999),
    ],
    dias: dias.flatMap((data) => [
      { ...anuncio("google_ads", "cadastro", 32, 3), data },
      { ...anuncio("meta_ads", "lead", 48, 14), data },
    ]),
    diasDoSite: dias.map((data) => ({ data, sessoes: 160 })),
    diasDaBusca: dias.map((data) => ({ data, cliques: 13 })),
  };
}

export const EXEMPLO = {
  mensal: entrada("mensal", "2026-10-01"),
  semanal: entrada("semanal", "2026-11-16"),
};
