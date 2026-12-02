"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Painel modal (dialog nativo): foco preso dentro, Esc fecha, fundo escurecido.
// "lateral" ocupa a lateral direita (tela cheia no celular); "central" é uma caixa pequena.
export function Folha({
  aberta,
  onFechar,
  titulo,
  tipo = "lateral",
  children,
}: {
  aberta: boolean;
  onFechar: () => void;
  titulo: string;
  tipo?: "lateral" | "central";
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberta && !d.open) {
      d.showModal();
      // autoFocus do React roda antes do showModal; o dialog então focaria o botão Fechar.
      d.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
    if (!aberta && d.open) d.close();
  }, [aberta]);

  const formato =
    tipo === "lateral"
      ? "m-0 ml-auto h-dvh max-h-none w-full max-w-2xl"
      : "m-auto w-[calc(100%-2rem)] max-w-md rounded-xl";

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onFechar();
      }}
      aria-labelledby="titulo-folha"
      className={`${formato} bg-esmalte p-0 text-asfalto shadow-2xl backdrop:bg-asfalto/50`}
    >
      {aberta && (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-3 border-b-2 border-concreto px-5 py-3">
            <h2 id="titulo-folha" className="font-placa text-2xl font-bold">
              {titulo}
            </h2>
            <button
              type="button"
              onClick={onFechar}
              className="rounded-md px-2 py-1 text-sm font-semibold text-apagado hover:bg-calcada"
            >
              Fechar
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
