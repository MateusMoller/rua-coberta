"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const ABAS = [
  { href: "/painel", rotulo: "Pedidos" },
  { href: "/painel/historico", rotulo: "Histórico" },
  { href: "/painel/cardapio", rotulo: "Cardápio" },
  { href: "/painel/promocoes", rotulo: "Promoções" },
  { href: "/painel/resultados", rotulo: "Resultados" },
] as const;

// No celular as 5 abas não cabem lado a lado: a faixa rola para o lado e a aba aberta fica sempre à vista.
export function NavPainel() {
  const caminho = usePathname();
  const ativaRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    ativaRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [caminho]);

  return (
    <nav
      aria-label="Seções do painel"
      className="order-last -mx-4 flex w-[calc(100%+2rem)] gap-1 self-stretch overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:w-full sm:px-0 md:order-none md:w-auto md:items-end md:overflow-visible"
    >
      {ABAS.map((a) => {
        const ativa = a.href === "/painel" ? caminho === "/painel" : caminho.startsWith(a.href);
        return (
          <Link
            key={a.href}
            ref={ativa ? ativaRef : undefined}
            href={a.href}
            aria-current={ativa ? "page" : undefined}
            className={`shrink-0 border-b-[3px] px-2 pb-2.5 pt-1 font-placa text-lg font-semibold sm:px-3 sm:text-xl md:-mb-[2px] ${
              ativa ? "border-placa text-placa" : "border-transparent text-apagado hover:text-asfalto"
            }`}
          >
            {a.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
