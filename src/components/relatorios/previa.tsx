"use client";

/** Uma página do relatório reduzida para caber na tela. */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { ajustarTextos } from "@/components/relatorio/ajustar";

export function Previa({ children, aoAjustar }: { children: ReactNode; aoAjustar?: (semCaber: number) => void }) {
  const moldura = useRef<HTMLDivElement>(null);
  const folha = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(0);
  const [fontesProntas, setFontesProntas] = useState(false);

  useEffect(() => {
    const elemento = moldura.current;
    if (!elemento) return;
    const observador = new ResizeObserver(([e]) => setEscala(e.contentRect.width / 960));
    observador.observe(elemento);
    document.fonts.ready.then(() => setFontesProntas(true));
    return () => observador.disconnect();
  }, []);

  // a cada mudança, reduz o que não couber
  useLayoutEffect(() => {
    if (!folha.current) return;
    const semCaber = ajustarTextos(folha.current);
    if (fontesProntas) aoAjustar?.(semCaber);
  });

  return (
    <div ref={moldura} className="relative aspect-video w-full overflow-hidden rounded-xl border shadow-sm">
      <div
        ref={folha}
        className="absolute top-0 left-0 origin-top-left"
        style={{ width: 960, height: 540, transform: `scale(${escala})` }}
      >
        {children}
      </div>
    </div>
  );
}
