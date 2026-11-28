import { LogOut } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/marca/logo";
import { Menu, type ItemMenu } from "@/components/navegacao/menu";
import { AlternarTema } from "@/components/tema/alternar-tema";
import { Button } from "@/components/ui/button";
import { rotaInicial, type Perfil } from "@/lib/auth/acesso";
import { sair } from "@/lib/auth/acoes";
import { exigirPerfil } from "@/lib/auth/sessao";

const PAPEIS = { admin: "Admin", agencia: "Agência", cliente: "Cliente" } as const;

function itensDoMenu(perfil: Perfil): ItemMenu[] {
  if (perfil.papel === "cliente") {
    return [{ href: rotaInicial(perfil), rotulo: "Minha empresa", icone: "empresa" }];
  }
  const itens: ItemMenu[] = [
    { href: "/visao-geral", rotulo: "Visão geral", icone: "geral" },
    { href: "/configuracoes", rotulo: "Configurações", icone: "configuracoes" },
  ];
  if (perfil.papel === "admin") itens.push({ href: "/admin/usuarios", rotulo: "Usuários", icone: "usuarios" });
  return itens;
}

function BotaoSair({ compacto }: { compacto?: boolean }) {
  return (
    <form action={sair}>
      <Button type="submit" variant="outline" size={compacto ? "icon" : "sm"} aria-label="Sair">
        <LogOut aria-hidden="true" />
        {compacto ? null : "Sair"}
      </Button>
    </form>
  );
}

export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  const perfil = await exigirPerfil();
  const itens = itensDoMenu(perfil);
  const inicio = rotaInicial(perfil);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[14rem_minmax(0,1fr)]">
      <a href="#conteudo" className="bg-card sr-only rounded-md px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50">
        Pular para o conteúdo
      </a>

      <aside className="bg-card sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto border-r px-3 py-5 lg:flex">
        <Link href={inicio} aria-label="Início" className="px-2">
          <Logo className="h-7" />
        </Link>
        <nav aria-label="Principal">
          <Menu itens={itens} formato="lateral" />
        </nav>
        <div className="mt-auto space-y-3 border-t px-2 pt-4">
          <p className="text-sm leading-tight">
            <span className="block truncate font-medium" title={perfil.nome}>
              {perfil.nome}
            </span>
            <span className="text-muted-foreground text-xs">{PAPEIS[perfil.papel]}</span>
          </p>
          <AlternarTema />
          <BotaoSair />
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        <header className="bg-card flex items-center justify-between gap-3 border-b px-4 py-2.5 lg:hidden">
          <Link href={inicio} aria-label="Início">
            <Logo className="h-6" />
          </Link>
          <div className="flex items-center gap-2">
            <AlternarTema />
            <BotaoSair compacto />
          </div>
        </header>

        <main id="conteudo" className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 lg:px-7 lg:py-7">
          {children}
        </main>

        <nav aria-label="Principal" className="bg-card sticky bottom-0 z-30 border-t lg:hidden">
          <Menu itens={itens} formato="inferior" />
        </nav>
      </div>
    </div>
  );
}
