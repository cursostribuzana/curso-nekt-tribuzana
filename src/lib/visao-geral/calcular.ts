/** Monta a Visão geral a partir das somas do banco. Funções puras, testadas. */
import { contarDias, dataEmSaoPaulo, diasNoMes, formatarDiaMes, menorData, primeiroDiaDoMes, somarDias, type DataISO } from "@/lib/datas";
import { dividir } from "@/lib/formato";
import { ehPlataforma, nomeDoTipo, ordemDoTipo, PLATAFORMAS, SEM_CLASSIFICACAO, type Plataforma } from "@/lib/midia";
import type { Periodo } from "@/lib/periodo";

/** Folga aprovada acima da verba proporcional e piso de subentrega. */
export const LIMITE_ACIMA = 1.05;
export const LIMITE_ABAIXO = 0.8;

export type LinhaResumo = {
  cliente_id: string;
  plataforma: string;
  tipo_conversao: string;
  contagem_disponivel: boolean;
  investimento: number;
  impressoes: number;
  cliques: number;
  conversoes: number;
  campanhas: number;
};

export type LinhaVerba = {
  cliente_id: string;
  plataforma: string;
  verba_periodo: number | null;
  dias_sem_verba: number;
  verba_mensal_final: number | null;
};

export type LinhaMeta = {
  cliente_id: string;
  plataforma: string;
  cpc_meta: number | null;
  ctr_meta: number | null;
};

export type LinhaMetaConversao = {
  cliente_id: string;
  plataforma: string;
  tipo_conversao: string;
  cpa_meta: number | null;
};

export type LinhaFrescor = { cliente_id: string; fonte: string; ultima_carga: string };

export type Entrada = {
  periodo: Periodo;
  hoje: DataISO;
  clientes: { id: string; nome: string; logoUrl: string | null }[];
  contas: { cliente_id: string; plataforma: string }[];
  atual: LinhaResumo[];
  anterior: LinhaResumo[];
  verbas: LinhaVerba[];
  metas: LinhaMeta[];
  metasConversao: LinhaMetaConversao[];
  frescor: LinhaFrescor[];
};

export type Situacao = "bom" | "ruim" | null;

export type Metrica = { valor: number | null; meta: number | null; situacao: Situacao };

export type Verba =
  | { estado: "sem" | "incompleta" | "sem-dados" }
  | {
      estado: "ok" | "acima" | "abaixo";
      alvo: number;
      razao: number | null;
    };

export type Projecao = { valor: number; verbaMensal: number; razao: number | null; acima: boolean; ate: DataISO };

export type Conversao = {
  tipo: string;
  disponivel: boolean;
  quantidade: number | null;
  anterior: number | null;
  cpa: number | null;
  cpaMeta: number | null;
  situacaoCpa: Situacao;
};

export type LinhaPlataforma = {
  plataforma: Plataforma;
  investimento: number;
  verba: Verba;
  projecao: Projecao | null;
  cpc: Metrica;
  ctr: Metrica;
  conversoes: Conversao[];
};

export type Alerta = {
  id: string;
  nivel: "critico" | "atencao";
  titulo: string;
  descricao: string;
  /** leva às configurações quando o alerta se resolve com um cadastro */
  configurar?: boolean;
};

export type LinhaCliente = {
  id: string;
  nome: string;
  logoUrl: string | null;
  plataformas: LinhaPlataforma[];
  total: {
    investimento: number;
    verbaAlvo: number | null;
    razaoVerba: number | null;
    cpc: number | null;
    ctr: number | null;
    /** soma de todas as quantidades; serve só para ordenar, nunca é exibida */
    conversoesParaOrdenar: number;
  };
  alertas: Alerta[];
};

export type CartaoConversao = { tipo: string; quantidade: number; anterior: number; cpa: number | null };

export type VisaoGeral = {
  clientes: LinhaCliente[];
  carteira: {
    investimento: number;
    investimentoAnterior: number;
    conversoes: CartaoConversao[];
    clientesComAlerta: number;
  };
  semDados: boolean;
};

const FONTES_DO_SITE = [
  { fonte: "ga4", nome: "Google Analytics" },
  { fonte: "search_console", nome: "Search Console" },
];

const somar = <T,>(itens: T[], valor: (item: T) => number) => itens.reduce((s, item) => s + valor(item), 0);

function comparar(valor: number | null, meta: number | null, melhor: "menor" | "maior"): Metrica {
  if (valor === null || meta === null) return { valor, meta, situacao: null };
  const ok = melhor === "menor" ? valor <= meta : valor >= meta;
  return { valor, meta, situacao: ok ? "bom" : "ruim" };
}

/** Último dia com dados: a véspera da última carga (os dados são sempre D-1). */
export function fimComDados(frescor: LinhaFrescor[], fonte: (f: string) => boolean): DataISO | null {
  const cargas = frescor.filter((f) => fonte(f.fonte)).map((f) => f.ultima_carga);
  if (cargas.length === 0) return null;
  const ultima = cargas.map(dataEmSaoPaulo).sort().at(-1)!;
  return somarDias(ultima, -1);
}

/** Fim usado na verba proporcional: não cobra dias que ainda não chegaram. */
export function fimDaVerba(periodo: Periodo, frescor: LinhaFrescor[]): DataISO {
  const comDados = fimComDados(frescor, ehPlataforma);
  return comDados ? menorData(periodo.fim, comDados) : periodo.fim;
}

function conversoesDaPlataforma(
  atual: LinhaResumo[],
  anterior: LinhaResumo[],
  metas: LinhaMetaConversao[],
): Conversao[] {
  const tipos = [...new Set([...atual, ...anterior].map((l) => l.tipo_conversao))];

  return tipos
    .sort((a, b) => ordemDoTipo(a) - ordemDoTipo(b))
    .map((tipo) => {
      const agora = atual.filter((l) => l.tipo_conversao === tipo);
      const antes = anterior.filter((l) => l.tipo_conversao === tipo);
      const disponivel = [...agora, ...antes].every((l) => l.contagem_disponivel);
      const quantidade = disponivel ? somar(agora, (l) => l.conversoes) : null;
      const classificado = tipo !== SEM_CLASSIFICACAO;
      // sem classificação não há CPA: misturaria tipos diferentes
      const cpa = classificado ? dividir(somar(agora, (l) => l.investimento), quantidade) : null;
      const cpaMeta = metas.find((m) => m.tipo_conversao === tipo)?.cpa_meta ?? null;

      return {
        tipo,
        disponivel,
        quantidade,
        anterior: disponivel ? somar(antes, (l) => l.conversoes) : null,
        cpa,
        cpaMeta,
        situacaoCpa: comparar(cpa, cpaMeta, "menor").situacao,
      };
    });
}

function situacaoDaVerba(linha: LinhaVerba | undefined, investimento: number, dias: number): Verba {
  if (dias <= 0) return { estado: "sem-dados" };
  if (!linha || linha.verba_periodo === null || linha.dias_sem_verba >= dias) return { estado: "sem" };
  if (linha.dias_sem_verba > 0) return { estado: "incompleta" };

  const alvo = linha.verba_periodo;
  const razao = dividir(investimento, alvo);
  if (razao === null) return { estado: investimento > 0 ? "acima" : "ok", alvo, razao };
  const estado = razao > LIMITE_ACIMA ? "acima" : razao < LIMITE_ABAIXO ? "abaixo" : "ok";
  return { estado, alvo, razao };
}

function alertasDaPlataforma(linha: LinhaPlataforma): Alerta[] {
  const { plataforma, verba, projecao } = linha;
  const { curto } = PLATAFORMAS[plataforma];
  const alertas: Alerta[] = [];
  const novo = (id: string, nivel: Alerta["nivel"], titulo: string, descricao: string) =>
    alertas.push({ id: `${id}-${plataforma}`, nivel, titulo, descricao });

  if (verba.estado === "acima") {
    novo("verba", "critico", `Verba ${curto}`, "Investimento acima de 105% da verba proporcional ao período.");
  }
  if (verba.estado === "abaixo") {
    novo("subentrega", "atencao", `Subentrega ${curto}`, "Investimento abaixo de 80% da verba proporcional ao período.");
  }
  if (projecao?.acima) {
    novo("projecao", "critico", `Projeção ${curto}`, "No ritmo atual, o gasto do mês passa da verba em mais de 5%.");
  }
  if (linha.cpc.situacao === "ruim") novo("cpc", "critico", `CPC ${curto}`, "Custo por clique acima da meta.");
  if (linha.ctr.situacao === "ruim") novo("ctr", "critico", `CTR ${curto}`, "Taxa de cliques abaixo da meta.");
  for (const c of linha.conversoes) {
    if (c.situacaoCpa === "ruim") {
      novo(`cpa-${c.tipo}`, "critico", `CPA ${curto} · ${nomeDoTipo(c.tipo)}`, "Custo por conversão acima da meta.");
    }
  }
  return alertas;
}

function alertasDeAtraso(id: string, plataformas: Plataforma[], e: Entrada): Alerta[] {
  const fontes = [
    ...plataformas.map((p) => ({ fonte: p as string, nome: PLATAFORMAS[p].nome })),
    ...FONTES_DO_SITE,
  ];

  return fontes.flatMap(({ fonte, nome }): Alerta[] => {
    const linha = e.frescor.find((f) => f.cliente_id === id && f.fonte === fonte);
    if (!linha) {
      return [{
        id: `atraso-${fonte}`,
        nivel: "atencao",
        titulo: `${nome} sem dados`,
        descricao: "A carga mais recente não trouxe dados desta fonte.",
      }];
    }
    const carga = dataEmSaoPaulo(linha.ultima_carga);
    const ate = somarDias(carga, -1);
    // atrasado: a carga não rodou hoje e o período pede dias que não chegaram
    if (carga >= e.hoje || ate >= e.periodo.fim) return [];
    return [{
      id: `atraso-${fonte}`,
      nivel: "atencao",
      titulo: `${nome} até ${formatarDiaMes(ate)}`,
      descricao: `Dados atrasados: a última carga foi em ${formatarDiaMes(carga)}.`,
    }];
  });
}

export function montarVisaoGeral(e: Entrada): VisaoGeral {
  const fimVerba = fimDaVerba(e.periodo, e.frescor);
  const diasVerba = fimVerba >= e.periodo.inicio ? contarDias(e.periodo.inicio, fimVerba) : 0;
  const mesCorrente =
    e.periodo.inicio === primeiroDiaDoMes(e.hoje) && e.periodo.fim.slice(0, 7) === e.hoje.slice(0, 7);

  const clientes = e.clientes.map((cliente): LinhaCliente => {
    const doCliente = <T extends { cliente_id: string }>(lista: T[]) =>
      lista.filter((l) => l.cliente_id === cliente.id);
    const atual = doCliente(e.atual);
    const anterior = doCliente(e.anterior);
    const verbas = doCliente(e.verbas);
    const metas = doCliente(e.metas);
    const metasConversao = doCliente(e.metasConversao);

    const nomes = [...doCliente(e.contas), ...atual, ...verbas].map((l) => l.plataforma);
    const plataformas = (Object.keys(PLATAFORMAS) as Plataforma[]).filter((p) => nomes.includes(p));

    const linhas = plataformas.map((plataforma): LinhaPlataforma => {
      const da = <T extends { plataforma: string }>(lista: T[]) => lista.filter((l) => l.plataforma === plataforma);
      const agora = da(atual);
      const investimento = somar(agora, (l) => l.investimento);
      const impressoes = somar(agora, (l) => l.impressoes);
      const cliques = somar(agora, (l) => l.cliques);
      const linhaVerba = da(verbas)[0];
      const meta = da(metas)[0];

      let projecao: Projecao | null = null;
      if (mesCorrente && diasVerba > 0 && linhaVerba?.verba_mensal_final != null) {
        const verbaMensal = linhaVerba.verba_mensal_final;
        const valor = (investimento / diasVerba) * diasNoMes(e.hoje);
        projecao = {
          valor,
          verbaMensal,
          razao: dividir(valor, verbaMensal),
          acima: valor > verbaMensal * LIMITE_ACIMA,
          ate: `${e.hoje.slice(0, 7)}-${diasNoMes(e.hoje)}`,
        };
      }

      return {
        plataforma,
        investimento,
        verba: situacaoDaVerba(linhaVerba, investimento, diasVerba),
        projecao,
        cpc: comparar(dividir(investimento, cliques), meta?.cpc_meta ?? null, "menor"),
        ctr: comparar(dividir(cliques, impressoes), meta?.ctr_meta ?? null, "maior"),
        conversoes: conversoesDaPlataforma(agora, da(anterior), da(metasConversao)),
      };
    });

    const alertas = [...linhas.flatMap(alertasDaPlataforma), ...alertasDeAtraso(cliente.id, plataformas, e)];

    const nomesDe = (lista: LinhaPlataforma[]) => lista.map((l) => PLATAFORMAS[l.plataforma].nome).join(" e ");
    const semVerba = linhas.filter((l) => l.verba.estado === "sem" || l.verba.estado === "incompleta");
    if (semVerba.length > 0) {
      alertas.push({
        id: "sem-verba",
        nivel: "atencao",
        titulo: "Sem verba",
        descricao: `Falta verba cadastrada para ${nomesDe(semVerba)} em todo o período ou em parte dele.`,
        configurar: true,
      });
    }
    const semMeta = linhas.filter(
      (l) => l.cpc.meta === null && l.ctr.meta === null && !metasConversao.some((m) => m.plataforma === l.plataforma),
    );
    if (semMeta.length > 0) {
      alertas.push({
        id: "sem-meta",
        nivel: "atencao",
        titulo: "Sem meta",
        descricao: `Nenhuma meta cadastrada para ${nomesDe(semMeta)}.`,
        configurar: true,
      });
    }
    const semClasse = somar(atual.filter((l) => l.tipo_conversao === SEM_CLASSIFICACAO), (l) => l.campanhas);
    if (semClasse > 0) {
      alertas.push({
        id: "sem-classificacao",
        nivel: "atencao",
        titulo: "Sem classificação",
        descricao:
          semClasse === 1
            ? "1 campanha do período está sem tipo de conversão."
            : `${semClasse} campanhas do período estão sem tipo de conversão.`,
        configurar: true,
      });
    }
    alertas.sort((a, b) => Number(b.nivel === "critico") - Number(a.nivel === "critico"));

    const investimento = somar(linhas, (l) => l.investimento);
    // o total só compara com a verba quando todas as plataformas têm verba completa
    const alvos = linhas.map((l) => ("alvo" in l.verba ? l.verba.alvo : null));
    const verbaAlvo =
      alvos.length > 0 && alvos.every((a) => a !== null) ? somar(alvos as number[], (a) => a) : null;

    return {
      ...cliente,
      plataformas: linhas,
      total: {
        investimento,
        verbaAlvo,
        razaoVerba: dividir(investimento, verbaAlvo),
        cpc: dividir(investimento, somar(atual, (l) => l.cliques)),
        ctr: dividir(somar(atual, (l) => l.cliques), somar(atual, (l) => l.impressoes)),
        conversoesParaOrdenar: somar(linhas.flatMap((l) => l.conversoes), (c) => c.quantidade ?? 0),
      },
      alertas,
    };
  });

  // a carteira soma só os clientes listados
  const listados = new Set(clientes.map((c) => c.id));
  const atual = e.atual.filter((l) => listados.has(l.cliente_id));
  const anterior = e.anterior.filter((l) => listados.has(l.cliente_id));
  const disponiveis = [...atual, ...anterior].filter((l) => l.contagem_disponivel);

  const conversoes = [...new Set(disponiveis.map((l) => l.tipo_conversao))]
    .sort((a, b) => ordemDoTipo(a) - ordemDoTipo(b))
    .map((tipo): CartaoConversao => {
      const agora = atual.filter((l) => l.tipo_conversao === tipo && l.contagem_disponivel);
      const quantidade = somar(agora, (l) => l.conversoes);
      return {
        tipo,
        quantidade,
        anterior: somar(
          anterior.filter((l) => l.tipo_conversao === tipo && l.contagem_disponivel),
          (l) => l.conversoes,
        ),
        cpa: tipo === SEM_CLASSIFICACAO ? null : dividir(somar(agora, (l) => l.investimento), quantidade),
      };
    });

  return {
    clientes,
    carteira: {
      investimento: somar(atual, (l) => l.investimento),
      investimentoAnterior: somar(anterior, (l) => l.investimento),
      conversoes,
      clientesComAlerta: clientes.filter((c) => c.alertas.length > 0).length,
    },
    semDados: atual.length === 0,
  };
}

export type Ordem = "nome" | "investimento" | "verba" | "cpc" | "ctr" | "conversoes" | "alertas";

/** Ordena sem alterar a lista original; sem valor fica sempre no fim. */
export function ordenarClientes(lista: LinhaCliente[], ordem: Ordem, crescente: boolean) {
  const valor: Record<Exclude<Ordem, "nome">, (c: LinhaCliente) => number | null> = {
    investimento: (c) => c.total.investimento,
    verba: (c) => c.total.razaoVerba,
    cpc: (c) => c.total.cpc,
    ctr: (c) => c.total.ctr,
    conversoes: (c) => c.total.conversoesParaOrdenar,
    alertas: (c) => c.alertas.length,
  };
  const sinal = crescente ? 1 : -1;
  const porNome = (a: LinhaCliente, b: LinhaCliente) => a.nome.localeCompare(b.nome, "pt-BR");

  return [...lista].sort((a, b) => {
    if (ordem === "nome") return sinal * porNome(a, b);
    const x = valor[ordem](a);
    const y = valor[ordem](b);
    if (x === null || y === null) return x === y ? porNome(a, b) : x === null ? 1 : -1;
    return sinal * (x - y) || porNome(a, b);
  });
}

const simplificar = (texto: string) => texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export function filtrarClientes(lista: LinhaCliente[], busca: string, soComAlertas: boolean) {
  const termo = simplificar(busca);
  return lista.filter(
    (c) => simplificar(c.nome).includes(termo) && (!soComAlertas || c.alertas.length > 0),
  );
}
