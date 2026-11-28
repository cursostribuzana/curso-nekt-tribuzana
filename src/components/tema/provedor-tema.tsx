"use client";

import { ThemeProvider } from "next-themes";

// O script do tema só precisa rodar na página vinda do servidor. No navegador,
// marcá-lo como dado evita o alerta do React sobre <script> em componentes.
const propsDoScript = typeof window === "undefined" ? undefined : { type: "application/json" };

export function ProvedorTema({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      scriptProps={propsDoScript}
    >
      {children}
    </ThemeProvider>
  );
}
