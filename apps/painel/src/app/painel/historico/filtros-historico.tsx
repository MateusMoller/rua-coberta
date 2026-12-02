"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { somarDias } from "@/lib/cardapio/tempo";
import { urlDoHistorico, type FiltrosHistorico, type Situacao } from "@/lib/historico/filtros";

const SITUACOES: { valor: Situacao; rotulo: string }[] = [
  { valor: "todos", rotulo: "Todos" },
  { valor: "entregues", rotulo: "Entregues" },
  { valor: "recusados", rotulo: "Recusados" },
];

const SETA =
  "grid size-11 shrink-0 place-items-center rounded-md border-2 border-concreto bg-white font-placa text-2xl font-bold hover:border-placa aria-disabled:pointer-events-none aria-disabled:opacity-40";

export function FiltrosDoHistorico({
  filtros,
  hoje,
  primeiro,
}: {
  filtros: FiltrosHistorico;
  hoje: string;
  primeiro: string;
}) {
  const router = useRouter();
  const ir = (f: Partial<FiltrosHistorico>) => urlDoHistorico({ ...filtros, ...f }, hoje);
  const anterior = somarDias(filtros.dia, -1);
  const seguinte = somarDias(filtros.dia, 1);
  const buscando = filtros.busca !== "";

  return (
    <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
      {/* busca: número do pedido, mesa, cliente ou item, em todos os dias */}
      <form action="/painel/historico" role="search" className="flex min-w-0 gap-2 lg:order-last lg:ml-auto">
        {filtros.situacao !== "todos" && <input type="hidden" name="situacao" value={filtros.situacao} />}
        <input
          type="search"
          name="busca"
          defaultValue={filtros.busca}
          placeholder="Nº do pedido, mesa, cliente ou item"
          aria-label="Buscar pedido"
          enterKeyHint="search"
          className="h-11 min-w-0 flex-1 rounded-md border-2 border-concreto bg-white px-3 text-base focus:border-placa focus:outline-none lg:w-80"
        />
        <button
          type="submit"
          className="h-11 shrink-0 rounded-md bg-placa px-4 font-placa text-lg font-semibold text-esmalte hover:bg-placa-escura"
        >
          Buscar
        </button>
      </form>

      {!buscando && (
        <div className="flex items-center gap-2">
          <Link
            href={ir({ dia: anterior })}
            aria-label="Dia anterior"
            aria-disabled={anterior < primeiro || undefined}
            className={SETA}
          >
            ‹
          </Link>
          <input
            type="date"
            value={filtros.dia}
            min={primeiro}
            max={hoje}
            aria-label="Dia"
            onChange={(e) => e.target.value && router.push(ir({ dia: e.target.value }))}
            className="h-11 min-w-0 flex-1 rounded-md border-2 border-concreto bg-white px-2 text-base focus:border-placa focus:outline-none sm:flex-none"
          />
          <Link
            href={ir({ dia: seguinte })}
            aria-label="Dia seguinte"
            aria-disabled={seguinte > hoje || undefined}
            className={SETA}
          >
            ›
          </Link>
          {filtros.dia !== hoje && (
            <Link href={ir({ dia: hoje })} className="ml-1 shrink-0 font-semibold text-placa hover:underline">
              Hoje
            </Link>
          )}
        </div>
      )}

      <nav
        aria-label="Situação"
        className="flex gap-1 self-start rounded-lg border-2 border-concreto bg-white p-1"
      >
        {SITUACOES.map((s) => (
          <Link
            key={s.valor}
            href={ir({ situacao: s.valor })}
            aria-current={filtros.situacao === s.valor ? "page" : undefined}
            className={`rounded-md px-3 py-1.5 font-placa text-lg font-semibold ${
              filtros.situacao === s.valor
                ? "bg-placa text-esmalte"
                : "text-apagado hover:bg-calcada hover:text-asfalto"
            }`}
          >
            {s.rotulo}
          </Link>
        ))}
      </nav>
    </div>
  );
}
