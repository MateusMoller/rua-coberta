"use client";

import { useEffect, useMemo, useState } from "react";
import {
  filaFIFO,
  somenteDoRestaurante,
  type StatusSubpedido,
  type SubpedidoPainel,
} from "@/lib/pedidos/tipos";
import { CardPedido } from "./card-pedido";
import { ETAPAS, type Etapa } from "./etapas";

const NOME_DESTINO: Partial<Record<StatusSubpedido, string>> = {
  aceito: "foi para Em preparo",
  pronto: "está pronto",
  entregue: "foi entregue na mesa",
  recusado: "foi recusado",
};

export function FilaPedidos({
  restauranteId,
  pedidosIniciais,
  geradoEm,
}: {
  restauranteId: string;
  pedidosIniciais: SubpedidoPainel[];
  geradoEm: number;
}) {
  const [pedidos, setPedidos] = useState(pedidosIniciais);
  const [agora, setAgora] = useState(geradoEm);
  const [aba, setAba] = useState<Etapa>("enviado"); // etapa visível no celular
  const [destacado, setDestacado] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  // Atualiza os tempos de cada cartão a cada 30 s.
  useEffect(() => {
    const atualizar = () => setAgora(Date.now());
    atualizar();
    const id = setInterval(atualizar, 30_000);
    return () => clearInterval(id);
  }, []);

  // O aviso de mudança de etapa some sozinho.
  useEffect(() => {
    if (!aviso) return;
    const id = setTimeout(() => setAviso(null), 3500);
    return () => clearTimeout(id);
  }, [aviso]);

  // Segunda barreira: mesmo que o estado da tela fique velho, só renderiza o que é deste restaurante.
  const doBox = useMemo(() => somenteDoRestaurante(pedidos, restauranteId), [pedidos, restauranteId]);
  const fila = useMemo(() => filaFIFO(doBox), [doBox]);
  const porEtapa = useMemo(
    () =>
      Object.fromEntries(ETAPAS.map((e) => [e.status, fila.filter((p) => p.status === e.status)])) as Record<
        Etapa,
        (SubpedidoPainel & { status: Etapa })[]
      >,
    [fila],
  );
  const entregues = doBox.filter((p) => p.status === "entregue").length;
  const recusados = doBox.filter((p) => p.status === "recusado").length;

  // Por enquanto só muda o estado na tela. Na Fase 8 chama o mesmo fluxo do POST /api/pdv/status
  // (o motivo da recusa vai junto no envio real).
  function mudarStatus(id: string, status: StatusSubpedido) {
    const pedido = doBox.find((p) => p.subpedidoId === id);
    const desde = new Date().toISOString();
    setPedidos((atual) => atual.map((p) => (p.subpedidoId === id ? { ...p, status, etapaDesde: desde } : p)));
    setDestacado(id);
    if (pedido) setAviso(`Mesa ${pedido.mesa}, pedido ${pedido.pedidoNumero} ${NOME_DESTINO[status] ?? ""}`);
  }

  return (
    <main className="mx-auto w-full max-w-[1800px] flex-1 px-4 py-5 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h1 className="font-placa text-4xl font-bold leading-none">Pedidos</h1>
        <p className="text-sm text-apagado">
          Hoje: {entregues} {entregues === 1 ? "entregue" : "entregues"}, {recusados}{" "}
          {recusados === 1 ? "recusado" : "recusados"}
        </p>
      </div>

      {/* Celular: uma etapa por vez, escolhida nas abas */}
      <div role="tablist" aria-label="Etapas" className="mt-4 grid grid-cols-3 gap-1.5 lg:hidden">
        {ETAPAS.map((e) => {
          const ativa = aba === e.status;
          return (
            <button
              key={e.status}
              role="tab"
              type="button"
              aria-selected={ativa}
              aria-controls={`coluna-${e.status}`}
              onClick={() => setAba(e.status)}
              style={{ borderColor: ativa ? e.corVar : undefined }}
              className={`flex flex-col items-center border-b-4 px-1 py-1.5 ${ativa ? "bg-esmalte" : "border-transparent"}`}
            >
              <span className={`font-placa text-2xl font-bold leading-none ${ativa ? e.texto : ""}`}>
                {porEtapa[e.status].length}
              </span>
              <span className="text-xs font-semibold">{e.titulo}</span>
            </button>
          );
        })}
      </div>

      {/* Computador: as três etapas lado a lado */}
      <div className="mt-4 grid gap-4 lg:mt-5 lg:grid-cols-3">
        {ETAPAS.map((e) => {
          const lista = porEtapa[e.status];
          return (
            <section
              key={e.status}
              id={`coluna-${e.status}`}
              role="tabpanel"
              aria-labelledby={`titulo-${e.status}`}
              className={`${aba === e.status ? "flex" : "hidden"} flex-col lg:flex`}
            >
              <header
                className="mb-3 hidden items-baseline justify-between gap-3 border-t-4 pt-2 lg:flex"
                style={{ borderColor: e.corVar }}
              >
                <h2
                  id={`titulo-${e.status}`}
                  className={`font-placa text-2xl font-bold leading-none ${e.texto}`}
                >
                  {e.titulo}
                </h2>
                <span
                  className="font-placa text-2xl font-bold leading-none text-apagado"
                  aria-label={`${lista.length} pedidos`}
                >
                  {lista.length}
                </span>
              </header>

              {lista.length === 0 ? (
                <p className="py-8 text-center text-sm text-apagado">{e.vazio}</p>
              ) : (
                <ol className="flex flex-col gap-3" aria-label={e.titulo}>
                  {lista.map((p, i) => (
                    <li key={p.subpedidoId}>
                      <CardPedido
                        pedido={p}
                        posicao={i + 1}
                        agora={agora}
                        destacado={destacado === p.subpedidoId}
                        onMudarStatus={mudarStatus}
                      />
                    </li>
                  ))}
                </ol>
              )}
            </section>
          );
        })}
      </div>

      {/* Aviso de mudança de etapa (também lido por leitor de tela) */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 flex justify-center px-4"
      >
        {aviso && (
          <p className="rounded-md bg-asfalto px-4 py-2.5 text-sm font-medium text-esmalte shadow-lg">
            {aviso}
          </p>
        )}
      </div>
    </main>
  );
}
