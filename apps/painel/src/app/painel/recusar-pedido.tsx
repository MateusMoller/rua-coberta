"use client";

import { useEffect, useRef, useState } from "react";
import { formatarReais, type MotivoRecusa, type SubpedidoPainel } from "@/lib/pedidos/tipos";

const MOTIVOS: { valor: MotivoRecusa; rotulo: string; detalhe: string }[] = [
  { valor: "item_indisponivel", rotulo: "Item acabou", detalhe: "Falta algum item deste pedido" },
  { valor: "restaurante_fechado", rotulo: "Cozinha fechada", detalhe: "Não dá para preparar agora" },
  { valor: "outro", rotulo: "Outro motivo", detalhe: "Qualquer outro problema" },
];

// Recusa em tela cheia no celular (caixa central a partir do sm): o motivo é escolhido com toque
// grande, e o botão de recusar fica embaixo, onde o polegar alcança.
// Nenhum motivo vem marcado: quem recusa escolhe, e a aba Resultados conta os motivos certos.
export function RecusarPedido({
  pedido: p,
  onRecusar,
  onVoltar,
}: {
  pedido: SubpedidoPainel;
  onRecusar: (motivo: MotivoRecusa) => void;
  onVoltar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [motivo, setMotivo] = useState<MotivoRecusa | null>(null);
  const titulo = `titulo-recusa-${p.subpedidoId}`;

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titulo}
      onCancel={(e) => {
        e.preventDefault();
        onVoltar();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-esmalte p-0 text-asfalto backdrop:bg-asfalto/60 sm:m-auto sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:max-w-lg sm:rounded-xl sm:shadow-2xl"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-start gap-3 border-b-2 border-concreto px-4 py-3 sm:px-5">
          <div className="min-w-0 flex-1">
            <h2 id={titulo} className="font-placa text-3xl font-bold leading-tight text-alerta">
              Recusar pedido
            </h2>
            <p className="truncate text-base text-apagado">
              <span className="font-placa text-xl font-bold text-asfalto">Pedido {p.pedidoNumero}</span>, mesa{" "}
              {p.mesa}, {p.clienteNome ?? "cliente sem nome"}
            </p>
          </div>
          <button
            type="button"
            onClick={onVoltar}
            className="min-h-12 rounded-md px-3 font-placa text-xl font-semibold text-apagado hover:bg-calcada"
          >
            Fechar
          </button>
        </header>

        <fieldset className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-4 sm:px-5">
          <legend className="sr-only">Por que recusar?</legend>
          <p className="font-placa text-3xl font-bold" aria-hidden>
            Por que recusar?
          </p>
          <div className="mt-3 flex flex-1 flex-col gap-3 sm:flex-none">
            {MOTIVOS.map((m) => (
              <label
                key={m.valor}
                className="flex max-h-44 min-h-24 flex-1 cursor-pointer items-center gap-4 rounded-xl border-[3px] sm:flex-none border-concreto bg-white px-4 py-3 active:bg-calcada has-checked:border-alerta has-checked:bg-alerta/5 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-sinal"
              >
                <input
                  type="radio"
                  name={`motivo-${p.subpedidoId}`}
                  value={m.valor}
                  checked={motivo === m.valor}
                  onChange={() => setMotivo(m.valor)}
                  className="peer sr-only"
                />
                <span
                  className="grid size-10 shrink-0 place-items-center rounded-full border-[3px] border-concreto peer-checked:border-alerta peer-checked:[&>span]:block"
                  aria-hidden
                >
                  <span className="hidden size-5 rounded-full bg-alerta" />
                </span>
                <span className="min-w-0">
                  <span className="block font-placa text-3xl font-bold leading-tight">{m.rotulo}</span>
                  <span className="block text-lg text-apagado">{m.detalhe}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-4 text-lg text-apagado">
            O cliente recebe de volta{" "}
            <strong className="font-semibold text-asfalto">{formatarReais(p.totalCentavos)}</strong>.
          </p>
        </fieldset>

        <footer className="flex gap-3 border-t-2 border-concreto px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5">
          <button
            type="button"
            onClick={onVoltar}
            className="min-h-16 rounded-lg border-2 border-concreto bg-white px-5 font-placa text-2xl font-semibold"
          >
            Voltar
          </button>
          <button
            type="button"
            disabled={!motivo}
            onClick={() => motivo && onRecusar(motivo)}
            className="min-h-16 flex-1 rounded-lg bg-alerta px-4 font-placa text-2xl font-semibold tracking-wide text-white disabled:bg-alerta/35"
          >
            {motivo ? "Recusar pedido" : "Escolha o motivo"}
          </button>
        </footer>
      </div>
    </dialog>
  );
}
