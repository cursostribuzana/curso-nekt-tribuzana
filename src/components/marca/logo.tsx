import Image from "next/image";

import { cn } from "@/lib/utils";

// proporção do arquivo (1920 × 478) no maior tamanho em que a logo aparece
const TAMANHO = { width: 193, height: 48 };

/**
 * Logo Tribuzana. "auto" segue o tema; "negativa" é para fundos azul-marinho.
 */
export function Logo({
  className,
  variante = "auto",
}: {
  className?: string;
  variante?: "auto" | "negativa";
}) {
  if (variante === "negativa") {
    return (
      <Image
        {...TAMANHO}
        src="/brand/tribuzana-marca-negativa.png"
        alt="Tribuzana"
        className={cn("h-9 w-auto", className)}
        loading="eager"
      />
    );
  }

  // sem "eager": o navegador só baixa a versão do tema em uso
  return (
    <>
      <Image
        {...TAMANHO}
        src="/brand/tribuzana-marca-positiva.png"
        alt="Tribuzana"
        className={cn("h-9 w-auto dark:hidden", className)}
      />
      <Image
        {...TAMANHO}
        src="/brand/tribuzana-marca-negativa.png"
        alt="Tribuzana"
        className={cn("hidden h-9 w-auto dark:block", className)}
      />
    </>
  );
}
