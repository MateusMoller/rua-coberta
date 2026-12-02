import Image from "next/image";
import { Suspense } from "react";
import { Placa } from "@/components/placa";
import { restauranteDaSessao } from "@/lib/auth/sessao";
import { perfilDoBox } from "@/lib/conta/perfil";
import { BotaoSair } from "./botao-sair";
import { LinkConfiguracoes } from "./link-configuracoes";
import { NavPainel } from "./nav-painel";

// Moldura comum das telas do restaurante: uma faixa só, com a placa, o box, as abas, a engrenagem e o Sair.
export default function LayoutPainel({ children }: LayoutProps<"/painel">) {
  return (
    <div className="flex min-h-dvh flex-col bg-calcada">
      <header className="border-b-2 border-concreto bg-esmalte">
        <div className="mx-auto flex max-w-[1800px] flex-wrap items-center gap-x-6 px-4 sm:px-6">
          {/* No celular a faixa fica só com o box e o Sair; a placa volta a partir do sm. */}
          <div className="hidden py-2.5 sm:block">
            <Placa tamanho="pequena" />
          </div>
          <Suspense fallback={<div className="h-10 flex-1" />}>
            <IdentidadeDoBox />
          </Suspense>
          <NavPainel />
        </div>
      </header>
      {children}
    </div>
  );
}

async function IdentidadeDoBox() {
  const { restaurante, email } = await restauranteDaSessao();
  const perfil = await perfilDoBox(restaurante.id);
  return (
    <>
      <p className="flex min-w-0 items-center gap-2.5 py-2.5" title={`Box ${restaurante.box}, ${email}`}>
        {perfil.fotoUrl ? (
          <Image
            src={perfil.fotoUrl}
            alt=""
            width={32}
            height={32}
            unoptimized
            className="size-8 shrink-0 rounded object-cover"
          />
        ) : (
          <span
            className="grid size-8 shrink-0 place-items-center rounded bg-asfalto font-placa text-xl font-bold text-esmalte"
            aria-label={`Box ${restaurante.box}`}
          >
            {restaurante.box}
          </span>
        )}
        <span className="truncate font-placa text-2xl font-bold leading-none">{perfil.nome}</span>
      </p>
      <div className="ml-auto flex items-center gap-1 py-2.5 md:order-last">
        <LinkConfiguracoes />
        <BotaoSair />
      </div>
    </>
  );
}
