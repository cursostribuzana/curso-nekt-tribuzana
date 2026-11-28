/** Regras de acesso às rotas. Sem dependências, para poderem ser testadas. */

export type Papel = "admin" | "agencia" | "cliente";

export type Perfil =
  | { nome: string; papel: "admin" | "agencia"; clienteId: null }
  | { nome: string; papel: "cliente"; clienteId: string };

export type Sessao =
  | { estado: "anonimo" }
  /** Logado, mas sem perfil, desativado ou de uma empresa inativa. */
  | { estado: "sem_acesso" }
  | { estado: "ativo"; perfil: Perfil };

export type Decisao =
  | { tipo: "permitir" }
  | { tipo: "redirecionar"; para: string }
  | { tipo: "nao_encontrado" };

const permitir: Decisao = { tipo: "permitir" };
const naoEncontrado: Decisao = { tipo: "nao_encontrado" };
const redirecionar = (para: string): Decisao => ({ tipo: "redirecionar", para });

export function rotaDoCliente(clienteId: string) {
  return `/clientes/${encodeURIComponent(clienteId)}`;
}

export function rotaInicial(perfil: Perfil) {
  return perfil.papel === "cliente" ? rotaDoCliente(perfil.clienteId) : "/visao-geral";
}

function comecaCom(caminho: string, prefixo: string) {
  return caminho === prefixo || caminho.startsWith(`${prefixo}/`);
}

function decodificar(trecho: string) {
  try {
    return decodeURIComponent(trecho);
  } catch {
    return null;
  }
}

export function decidirAcesso(caminho: string, sessao: Sessao): Decisao {
  // O Next trata maiúsculas e barras repetidas de formas variadas; compara normalizado.
  const rota = caminho.toLowerCase().replace(/\/{2,}/g, "/").replace(/(.)\/$/, "$1");

  // quem abre um convite pode estar deslogado ou com outra conta
  if (rota === "/convite") return permitir;

  if (sessao.estado === "anonimo") {
    return rota === "/login" ? permitir : redirecionar("/login");
  }

  // criar a primeira senha vale mesmo se a empresa estiver inativa
  if (rota === "/convite/senha") return permitir;

  if (sessao.estado === "sem_acesso") {
    return rota === "/sem-acesso" ? permitir : redirecionar("/sem-acesso");
  }

  const { perfil } = sessao;

  if (rota === "/" || rota === "/login" || rota === "/sem-acesso") {
    return redirecionar(rotaInicial(perfil));
  }

  if (comecaCom(rota, "/admin")) {
    return perfil.papel === "admin" ? permitir : naoEncontrado;
  }

  if (comecaCom(rota, "/configuracoes")) {
    return perfil.papel === "cliente" ? naoEncontrado : permitir;
  }

  if (perfil.papel === "cliente") {
    if (comecaCom(rota, "/visao-geral")) return redirecionar(rotaInicial(perfil));

    if (comecaCom(rota, "/clientes")) {
      // usa o caminho original: o identificador diferencia maiúsculas
      const pedido = decodificar(caminho.split("/").filter(Boolean)[1] ?? "");
      return pedido === perfil.clienteId ? permitir : naoEncontrado;
    }
  }

  return permitir;
}
