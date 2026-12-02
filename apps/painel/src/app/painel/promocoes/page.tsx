import type { Metadata } from "next";
import { Suspense } from "react";
import { restauranteDaSessao } from "@/lib/auth/sessao";
import { cardapioDoBox } from "@/lib/cardapio/armazem";
import { EditorPromocoes } from "./editor-promocoes";

export const metadata: Metadata = { title: "Promoções · Rua Coberta" };

export default function PaginaPromocoes() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  );
}

async function Conteudo() {
  const { restaurante } = await restauranteDaSessao();
  const { cardapio, geradoEm } = await cardapioDoBox(restaurante.id);
  return <EditorPromocoes key={restaurante.id} inicial={cardapio} geradoEm={geradoEm} />;
}

function Carregando() {
  return (
    <div className="flex flex-1 items-center justify-center text-apagado" role="status">
      Abrindo as promoções do seu box…
    </div>
  );
}
