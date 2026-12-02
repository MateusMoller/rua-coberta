import type { Metadata } from "next";
import { Suspense } from "react";
import { restauranteDaSessao } from "@/lib/auth/sessao";
import { cardapioDoBox } from "@/lib/cardapio/armazem";
import { EditorCardapio } from "./editor-cardapio";

export const metadata: Metadata = { title: "Cardápio · Rua Coberta" };

export default function PaginaCardapio() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  );
}

async function Conteudo() {
  const { restaurante } = await restauranteDaSessao();
  const { cardapio, geradoEm } = await cardapioDoBox(restaurante.id);
  return <EditorCardapio key={restaurante.id} inicial={cardapio} geradoEm={geradoEm} />;
}

function Carregando() {
  return (
    <div className="flex flex-1 items-center justify-center text-apagado" role="status">
      Abrindo o cardápio do seu box…
    </div>
  );
}
