import type { Metadata } from "next";
import { Suspense } from "react";
import { restauranteDaSessao } from "@/lib/auth/sessao";
import { pedidosDoBox } from "@/lib/pedidos/fonte";
import { FilaPedidos } from "./fila-pedidos";

export const metadata: Metadata = { title: "Pedidos · Rua Coberta" };

export default function PaginaPedidos() {
  return (
    <Suspense fallback={<Carregando />}>
      <Pedidos />
    </Suspense>
  );
}

async function Pedidos() {
  const { restaurante } = await restauranteDaSessao();
  const { pedidos, geradoEm } = await pedidosDoBox(restaurante.id);

  // A key zera o estado da tela quando muda o restaurante (o Next 16 preserva o estado entre navegações).
  return (
    <FilaPedidos
      key={`${restaurante.id}:${geradoEm}`}
      restauranteId={restaurante.id}
      pedidosIniciais={pedidos}
      geradoEm={geradoEm}
    />
  );
}

function Carregando() {
  return (
    <div className="flex flex-1 items-center justify-center text-apagado" role="status">
      Abrindo os pedidos do seu box…
    </div>
  );
}
