/** Nomes em português para códigos que vêm do Google. */

const DISPOSITIVOS: Record<string, string> = {
  desktop: "Computador",
  mobile: "Celular",
  tablet: "Tablet",
  "smart tv": "TV",
};

export const nomeDoDispositivo = (codigo: string | null) =>
  DISPOSITIVOS[(codigo ?? "").toLowerCase()] ?? (codigo || "Não informado");

// o Search Console usa códigos de três letras
const PAISES: Record<string, string> = {
  bra: "BR", usa: "US", prt: "PT", arg: "AR", ury: "UY", pry: "PY", chl: "CL", col: "CO", per: "PE",
  bol: "BO", ven: "VE", ecu: "EC", mex: "MX", can: "CA", esp: "ES", fra: "FR", deu: "DE", ita: "IT",
  gbr: "GB", irl: "IE", nld: "NL", bel: "BE", che: "CH", aut: "AT", pol: "PL", swe: "SE", nor: "NO",
  dnk: "DK", fin: "FI", rus: "RU", ukr: "UA", tur: "TR", ind: "IN", chn: "CN", jpn: "JP", kor: "KR",
  idn: "ID", phl: "PH", vnm: "VN", tha: "TH", mys: "MY", sgp: "SG", hkg: "HK", twn: "TW", aus: "AU",
  nzl: "NZ", zaf: "ZA", ago: "AO", moz: "MZ", cpv: "CV", egy: "EG", nga: "NG", mar: "MA", isr: "IL",
  are: "AE", sau: "SA", pak: "PK", bgd: "BD", cze: "CZ", rou: "RO", hun: "HU", grc: "GR", dom: "DO",
  cri: "CR", pan: "PA", gtm: "GT", cub: "CU", pri: "PR",
};

const regioes = new Intl.DisplayNames(["pt-BR"], { type: "region" });

export function nomeDoPais(codigo: string | null) {
  const duas = PAISES[(codigo ?? "").toLowerCase()];
  return duas ? (regioes.of(duas) ?? duas) : (codigo?.toUpperCase() ?? "Não informado");
}

const STATUS: Record<string, string> = {
  ATIVA: "Ativa",
  PAUSADA: "Pausada",
  REMOVIDA: "Removida",
  OUTRO: "Outro",
};

export const nomeDoStatus = (status: string | null) => STATUS[status ?? ""] ?? "Outro";

export const DIAS_DA_SEMANA = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
