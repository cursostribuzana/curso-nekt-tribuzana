"use client";

import { Popover } from "radix-ui";
import { useRef, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * Explicação curta de um item. Abre com o mouse, com o toque e pelo teclado.
 */
export function Dica({
  texto,
  children,
  className,
}: {
  texto: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [aberta, setAberta] = useState(false);
  const porMouse = useRef(false);

  return (
    <Popover.Root
      open={aberta}
      onOpenChange={(nova) => {
        porMouse.current = false;
        setAberta(nova);
      }}
    >
      <Popover.Trigger
        className={cn("cursor-help", className)}
        onPointerEnter={(e) => {
          if (e.pointerType !== "mouse") return;
          porMouse.current = true;
          setAberta(true);
        }}
        onPointerLeave={() => {
          if (porMouse.current) setAberta(false);
        }}
        // quem já abriu com o mouse não fecha ao clicar
        onClick={(e) => {
          if (porMouse.current) e.preventDefault();
        }}
      >
        {children}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          sideOffset={6}
          collisionPadding={8}
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="bg-popover text-popover-foreground z-50 max-w-64 rounded-md border px-3 py-2 text-xs leading-relaxed font-normal shadow-lg"
        >
          {texto}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
