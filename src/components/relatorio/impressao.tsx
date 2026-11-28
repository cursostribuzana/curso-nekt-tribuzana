"use client";

import { useEffect, useRef } from "react";

import type { DadosDoRelatorio } from "@/lib/relatorios/dados";
import type { Textos } from "@/lib/relatorios/textos";

import { ajustarTextos } from "./ajustar";
import { paginasDoRelatorio } from "./paginas";

/** Sem margens e uma página do relatório por folha. */
const CSS = `
@page { size: 960px 540px; margin: 0; }
html, body { margin: 0 !important; padding: 0 !important; background: #faf9f7 !important; min-height: 0 !important; }
[data-pagina] { break-after: page; }
[data-pagina]:last-child { break-after: auto; }
nextjs-portal { display: none !important; }
`;

const carregada = (imagem: HTMLImageElement) =>
  imagem.complete
    ? Promise.resolve()
    : new Promise<void>((pronto) => {
        imagem.addEventListener("load", () => pronto(), { once: true });
        imagem.addEventListener("error", () => pronto(), { once: true });
      });

export function Impressao({ dados, textos, logo }: { dados: DadosDoRelatorio; textos: Textos; logo: string | null }) {
  const raiz = useRef<HTMLDivElement>(null);

  // avisa o gerador de PDF quando fontes, imagens e textos estiverem no lugar
  useEffect(() => {
    const elemento = raiz.current;
    if (!elemento) return;
    let ativo = true;
    const documento = document.documentElement.dataset;

    (async () => {
      await document.fonts.ready;
      const imagens = [...elemento.querySelectorAll("img")];
      await Promise.all(imagens.map(carregada));
      if (!ativo) return;

      const semCaber = [...elemento.querySelectorAll("[data-pagina]")].flatMap((p, i) =>
        ajustarTextos(p) > 0 ? [i + 1] : [],
      );
      if (semCaber.length) documento.semCaber = semCaber.join(", ");
      else delete documento.semCaber;
      if (imagens.some((i) => i.naturalWidth === 0)) documento.imagemFalhou = "1";
      documento.relatorioPronto = "1";
    })();

    return () => {
      ativo = false;
      delete documento.relatorioPronto;
    };
  }, [dados, textos, logo]);

  return (
    <>
      <style>{CSS}</style>
      <div ref={raiz}>{paginasDoRelatorio(dados, textos, logo)}</div>
    </>
  );
}
