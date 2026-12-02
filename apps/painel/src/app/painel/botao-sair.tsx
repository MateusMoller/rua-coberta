"use client";

import { useTransition } from "react";
import { sair } from "./actions";

export function BotaoSair() {
  const [saindo, iniciar] = useTransition();

  return (
    <button
      type="button"
      disabled={saindo}
      onClick={() =>
        iniciar(async () => {
          await sair();
          // Navegação completa: descarta toda a memória da página (inclusive telas preservadas pelo Next).
          window.location.replace("/login");
        })
      }
      className="rounded-md px-2.5 py-1.5 text-sm font-semibold text-apagado hover:bg-calcada hover:text-asfalto disabled:opacity-60"
    >
      {saindo ? "Saindo…" : "Sair"}
    </button>
  );
}
