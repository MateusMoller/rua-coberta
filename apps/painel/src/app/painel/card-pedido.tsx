"use client";

import { useState } from "react";
import {
  formatarReais,
  type MotivoRecusa,
  type StatusSubpedido,
  type SubpedidoPainel,
} from "@/lib/pedidos/tipos";
import { ETAPAS, PROXIMA_ETAPA, type Etapa } from "./etapas";
import { RecusarPedido } from "./recusar-pedido";

export function minutosDesde(iso: string, agora: number): number {
  return Math.max(0, Math.floor((agora - Date.parse(iso)) / 60_000));
}

// Espera total do cliente desde o pagamento: amarelo a partir de 15 min, vermelho a partir de 25.
function corEspera(min: number) {
  if (min >= 25) return "bg-alerta text-white";
  if (min >= 15) return "bg-sinal text-asfalto";
  return "bg-calcada text-asfalto";
}

const horaSP = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

interface Props {
  pedido: SubpedidoPainel & { status: Etapa };
  posicao: number;
  agora: number;
  destacado: boolean;
  onMudarStatus: (id: string, status: StatusSubpedido, motivo?: MotivoRecusa) => void;
}

export function CardPedido({ pedido: p, posicao, agora, destacado, onMudarStatus }: Props) {
  const [recusando, setRecusando] = useState(false);
  const etapa = ETAPAS.find((e) => e.status === p.status)!;
  const proxima = PROXIMA_ETAPA[p.status];
  const espera = minutosDesde(p.pagoEm, agora);
  const nomeCliente = p.clienteNome ?? "Cliente sem nome";

  return (
    <article
      style={{ ["--cor-etapa" as string]: etapa.corVar }}
      className={`flex flex-col overflow-hidden rounded-lg border-2 border-concreto border-l-[6px] bg-white ${etapa.borda} ${destacado ? "chegou-na-etapa" : ""}`}
      aria-label={`${etapa.titulo}: ${posicao}º, mesa ${p.mesa}, pedido ${p.pedidoNumero}`}
    >
      <header className="flex items-start gap-3 px-3 pt-3">
        {/* plaquinha da mesa, no mesmo esmalte da placa da rua */}
        <div className="shrink-0 rounded-md bg-placa p-[3px]">
          <div className="flex min-w-14 flex-col items-center rounded-[4px] border-2 border-esmalte px-1.5 pb-1 pt-0.5 text-esmalte">
            <span className="font-placa text-xs font-medium leading-none">Mesa</span>
            <span className="font-placa text-4xl font-bold leading-none">{p.mesa}</span>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold leading-tight">{nomeCliente}</p>
          {/* número do pedido em destaque, para achar o pedido de relance */}
          <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
            <span className="font-placa text-2xl font-bold leading-none tabular-nums">
              Pedido {p.pedidoNumero}
            </span>
            <span className="text-sm text-apagado">{horaSP.format(new Date(p.pagoEm))}</span>
          </p>
        </div>

        <span
          className={`shrink-0 rounded px-1.5 py-0.5 text-sm font-semibold tabular-nums ${corEspera(espera)}`}
          title="Tempo desde o pagamento"
          aria-label={`Pago há ${espera} minutos`}
        >
          {espera} min
        </span>
      </header>

      <ul className="mt-3 flex-1 space-y-2.5 border-t-2 border-calcada px-3 py-3">
        {p.itens.map((i) => (
          <li key={i.itemId}>
            <p className="text-base">
              <span className="font-placa text-xl font-bold">{i.qtd}×</span>{" "}
              <span className="font-semibold">{i.nome}</span>
            </p>
            {i.opcoes.length > 0 && (
              <p className="pl-7 text-sm text-apagado">{i.opcoes.map((o) => o.nome).join(", ")}</p>
            )}
            {i.obs && <p className="ml-7 mt-1 border-l-4 border-sinal pl-2 text-sm font-medium">{i.obs}</p>}
          </li>
        ))}
      </ul>

      <footer className="border-t-2 border-calcada px-3 py-3">
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-apagado">{p.pagamento === "pix" ? "Pago no Pix" : "Pago no cartão"}</span>
          <span className="font-placa text-xl font-bold tabular-nums">{formatarReais(p.totalCentavos)}</span>
        </div>

        {recusando && (
          <RecusarPedido
            pedido={p}
            onRecusar={(motivo) => onMudarStatus(p.subpedidoId, "recusado", motivo)}
            onVoltar={() => setRecusando(false)}
          />
        )}
        <div className="mt-3 flex gap-2">
          {/* O botão tem a cor da etapa para onde o pedido vai */}
          <button
            type="button"
            onClick={() => onMudarStatus(p.subpedidoId, proxima.status)}
            className={`min-h-12 flex-1 rounded-md px-3 py-2.5 font-placa text-lg font-semibold tracking-wide ${proxima.botao}`}
          >
            {proxima.acao}
          </button>
          {p.status === "enviado" && (
            <button
              type="button"
              onClick={() => setRecusando(true)}
              aria-haspopup="dialog"
              className="min-h-12 rounded-md border-2 border-alerta/40 px-4 py-2.5 font-placa text-lg font-semibold text-alerta hover:bg-alerta/5"
            >
              Recusar
            </button>
          )}
        </div>
      </footer>
    </article>
  );
}
