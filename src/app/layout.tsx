import type { Metadata } from "next";
import { Inter } from "next/font/google";

import { ProvedorTema } from "@/components/tema/provedor-tema";

import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Dashboard Tribuzana", template: "%s · Tribuzana" },
  description: "Painel de mídia paga da agência Tribuzana.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={inter.variable} suppressHydrationWarning>
      <body>
        <ProvedorTema>{children}</ProvedorTema>
      </body>
    </html>
  );
}
