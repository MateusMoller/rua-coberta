"use client";

import { useState } from "react";
import { DIAS_CURTOS, diaDaSemana, diaMes } from "@/lib/cardapio/promos";

const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

function somarMes(mes: string, n: number): string {
  const [a, m] = mes.split("-").map(Number) as [number, number];
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

function diasNoMes(mes: string): number {
  const [a, m] = mes.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(a, m, 0)).getUTCDate();
}

// Calendário de um mês em que cada clique marca ou desmarca o dia.
export function Calendario({
  selecionadas,
  onAlternar,
  hoje,
  ultimo,
}: {
  selecionadas: string[];
  onAlternar: (data: string) => void;
  hoje: string;
  ultimo: string;
}) {
  const [mes, setMes] = useState(() => (selecionadas.find((d) => d >= hoje) ?? hoje).slice(0, 7));
  const vazios = diaDaSemana(`${mes}-01`);
  const total = diasNoMes(mes);
  const [ano, numMes] = mes.split("-").map(Number) as [number, number];
  const marcadas = new Set(selecionadas);

  return (
    <div className="w-full max-w-sm rounded-lg border-2 border-concreto bg-white p-3">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setMes(somarMes(mes, -1))}
          disabled={mes <= hoje.slice(0, 7)}
          aria-label="Mês anterior"
          className="rounded px-2.5 py-1 text-lg font-bold hover:bg-calcada disabled:opacity-30"
        >
          ‹
        </button>
        <p className="font-placa text-lg font-bold capitalize" aria-live="polite">
          {MESES[numMes - 1]} {ano}
        </p>
        <button
          type="button"
          onClick={() => setMes(somarMes(mes, 1))}
          disabled={mes >= ultimo.slice(0, 7)}
          aria-label="Próximo mês"
          className="rounded px-2.5 py-1 text-lg font-bold hover:bg-calcada disabled:opacity-30"
        >
          ›
        </button>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1 text-center" role="group" aria-label="Dias do mês">
        {DIAS_CURTOS.map((d) => (
          <span key={d} className="pb-1 text-xs font-semibold text-apagado" aria-hidden>
            {d}
          </span>
        ))}
        {Array.from({ length: vazios }, (_, i) => (
          <span key={`v${i}`} />
        ))}
        {Array.from({ length: total }, (_, i) => {
          const data = `${mes}-${String(i + 1).padStart(2, "0")}`;
          const fora = data < hoje || data > ultimo;
          const marcada = marcadas.has(data);
          return (
            <button
              key={data}
              type="button"
              disabled={fora}
              aria-pressed={marcada}
              aria-label={`${DIAS_CURTOS[diaDaSemana(data)]} ${diaMes(data)}${data === hoje ? ", hoje" : ""}`}
              onClick={() => onAlternar(data)}
              className={`aspect-square rounded-md text-sm font-semibold tabular-nums transition-colors ${
                marcada
                  ? "bg-sinal text-asfalto ring-2 ring-sinal-escuro"
                  : fora
                    ? "text-concreto"
                    : "hover:bg-calcada"
              } ${data === hoje && !marcada ? "ring-2 ring-placa" : ""}`}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
