"use client";

import { Building2, LayoutDashboard, SlidersHorizontal, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const ICONES = {
  geral: LayoutDashboard,
  configuracoes: SlidersHorizontal,
  usuarios: Users,
  empresa: Building2,
};

export type ItemMenu = { href: string; rotulo: string; icone: keyof typeof ICONES };

/** Menu principal: lateral no computador, barra inferior no celular. */
export function Menu({ itens, formato }: { itens: ItemMenu[]; formato: "lateral" | "inferior" }) {
  const caminho = usePathname();
  const lateral = formato === "lateral";

  return (
    <ul className={cn("flex", lateral ? "flex-col gap-1" : "w-full")}>
      {itens.map(({ href, rotulo, icone }) => {
        const Icone = ICONES[icone];
        const ativo = caminho === href || caminho.startsWith(`${href}/`);
        return (
          <li key={href} className={cn(!lateral && "flex-1")}>
            <Link
              href={href}
              aria-current={ativo ? "page" : undefined}
              className={cn(
                "text-muted-foreground flex items-center font-medium",
                lateral
                  ? "hover:bg-muted gap-2.5 rounded-lg px-3 py-2 text-sm"
                  : "flex-col gap-1 px-1 py-2.5 text-center text-xs",
                ativo && "bg-muted text-foreground",
              )}
            >
              <Icone className="size-4.5 shrink-0" aria-hidden="true" />
              <span>{rotulo}</span>
              {ativo && lateral ? <span aria-hidden="true" className="bg-turquesa ml-auto size-1.5" /> : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
