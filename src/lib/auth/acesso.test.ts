import { describe, expect, it } from "vitest";

import { decidirAcesso, rotaInicial, type Sessao } from "./acesso";

const anonimo: Sessao = { estado: "anonimo" };
const semAcesso: Sessao = { estado: "sem_acesso" };
const admin: Sessao = { estado: "ativo", perfil: { nome: "A", papel: "admin", clienteId: null } };
const agencia: Sessao = { estado: "ativo", perfil: { nome: "B", papel: "agencia", clienteId: null } };
const cliente: Sessao = {
  estado: "ativo",
  perfil: { nome: "C", papel: "cliente", clienteId: "conexorama" },
};

const permitir = { tipo: "permitir" };
const naoEncontrado = { tipo: "nao_encontrado" };
const para = (destino: string) => ({ tipo: "redirecionar", para: destino });

describe("sem login", () => {
  it("só abre a tela de login", () => {
    expect(decidirAcesso("/login", anonimo)).toEqual(permitir);
  });

  it.each(["/", "/visao-geral", "/admin/usuarios", "/clientes/conexorama", "/sem-acesso"])(
    "manda %s para o login",
    (caminho) => {
      expect(decidirAcesso(caminho, anonimo)).toEqual(para("/login"));
    },
  );
});

describe("convite", () => {
  it.each([anonimo, semAcesso, admin, cliente])("abre a página do link para %o", (sessao) => {
    expect(decidirAcesso("/convite", sessao)).toEqual(permitir);
  });

  it("só deixa criar senha quem tem sessão", () => {
    expect(decidirAcesso("/convite/senha", anonimo)).toEqual(para("/login"));
    expect(decidirAcesso("/convite/senha", semAcesso)).toEqual(permitir);
    expect(decidirAcesso("/convite/senha", cliente)).toEqual(permitir);
  });

  it("não libera endereços parecidos", () => {
    expect(decidirAcesso("/convites", anonimo)).toEqual(para("/login"));
    expect(decidirAcesso("/convite/outra", anonimo)).toEqual(para("/login"));
  });
});

describe("usuário sem acesso", () => {
  it.each(["/", "/login", "/visao-geral", "/clientes/conexorama"])(
    "manda %s para o aviso",
    (caminho) => {
      expect(decidirAcesso(caminho, semAcesso)).toEqual(para("/sem-acesso"));
    },
  );

  it("abre o aviso", () => {
    expect(decidirAcesso("/sem-acesso", semAcesso)).toEqual(permitir);
  });
});

describe("admin", () => {
  it.each(["/visao-geral", "/admin/usuarios", "/configuracoes", "/clientes/tribuzana"])(
    "abre %s",
    (caminho) => {
      expect(decidirAcesso(caminho, admin)).toEqual(permitir);
    },
  );

  it("sai do login para a visão geral", () => {
    expect(decidirAcesso("/login", admin)).toEqual(para("/visao-geral"));
  });
});

describe("agência", () => {
  it.each(["/visao-geral", "/configuracoes/clientes/conexorama", "/clientes/tribuzana"])(
    "abre %s",
    (caminho) => {
      expect(decidirAcesso(caminho, agencia)).toEqual(permitir);
    },
  );

  it.each(["/admin", "/admin/usuarios", "/ADMIN/usuarios", "//admin/usuarios", "/admin/"])(
    "não encontra %s",
    (caminho) => {
      expect(decidirAcesso(caminho, agencia)).toEqual(naoEncontrado);
    },
  );
});

describe("cliente", () => {
  it("começa na página da própria empresa", () => {
    expect(decidirAcesso("/", cliente)).toEqual(para("/clientes/conexorama"));
    expect(decidirAcesso("/visao-geral", cliente)).toEqual(para("/clientes/conexorama"));
  });

  it.each(["/clientes/conexorama", "/clientes/conexorama/", "/clientes/conexorama/relatorios"])(
    "abre %s",
    (caminho) => {
      expect(decidirAcesso(caminho, cliente)).toEqual(permitir);
    },
  );

  it.each([
    "/clientes/tribuzana",
    "/clientes",
    "/clientes/Conexorama",
    "/clientes/%E0%A4%A",
    "/Clientes/tribuzana",
    "/configuracoes",
    "/configuracoes/clientes/conexorama",
    "/admin/usuarios",
  ])("não encontra %s", (caminho) => {
    expect(decidirAcesso(caminho, cliente)).toEqual(naoEncontrado);
  });

  it("codifica o identificador na rota", () => {
    expect(rotaInicial({ nome: "D", papel: "cliente", clienteId: "a b" })).toBe("/clientes/a%20b");
  });
});
