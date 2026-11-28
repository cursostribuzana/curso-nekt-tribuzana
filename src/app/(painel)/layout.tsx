import { LogOut } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/marca/logo";
import { AlternarTema } from "@/components/tema/alternar-tema";
import { Button } from "@/components/ui/button";
import { rotaInicial, type Perfil } from "@/lib/auth/acesso";
import { sair } from "@/lib/auth/acoes";
import { exigirPerfil } from "@/lib/auth/sessao";

function itensDoMenu(perfil: Perfil) {
  if (perfil.papel === "cliente") return [{ href: rotaInicial(perfil), rotulo: "Minha empresa" }];

  const itens = [
    { href: "/visao-geral", rotulo: "Visão geral" },
    { href: "/configuracoes", rotulo: "Configurações" },
  ];
  if (perfil.papel === "admin") itens.push({ href: "/admin/usuarios", rotulo: "Usuários" });
  return itens;
}

// Cabeçalho provisório: a navegação definitiva entra na proposta visual (Fase 3).
export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  const perfil = await exigirPerfil();

  return (
    <div className="min-h-dvh">
      <header className="bg-card border-b">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 md:px-6">
          <Link href={rotaInicial(perfil)} aria-label="Início">
            <Logo className="h-7" />
          </Link>
          <nav aria-label="Principal" className="order-last w-full md:order-none md:w-auto">
            <ul className="flex flex-wrap gap-1">
              {itensDoMenu(perfil).map((item) => (
                <li key={item.href}>
                  <Button asChild variant="ghost" size="sm">
                    <Link href={item.href}>{item.rotulo}</Link>
                  </Button>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <span className="text-muted-foreground hidden text-sm sm:inline">{perfil.nome}</span>
            <AlternarTema />
            <form action={sair}>
              <Button type="submit" variant="outline" size="sm">
                <LogOut aria-hidden="true" />
                Sair
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-6">{children}</main>
    </div>
  );
}
