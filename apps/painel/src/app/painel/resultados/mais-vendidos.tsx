"use client";

import { useState } from "react";
import type { LinhaItem } from "@/lib/resultados/calculo";
import { formatarReais, porcentagem, sentidoDa, textoVariacao } from "./formato";

const VISIVEIS = 8;

export function MaisVendidos({
  itens,
  rotuloAnterior,
}: {
  itens: readonly LinhaItem[];
  rotuloAnterior: string;
}) {
  const [todos, setTodos] = useState(false);
  if (itens.length === 0) return <p className="text-apagado">Nenhum item vendido no período.</p>;
  const lista = todos ? itens : itens.slice(0, VISIVEIS);
  const maior = itens[0]!.participacao;

  return (
    <>
      <table className="w-full text-left">
        <thead>
          <tr className="border-b-2 border-calcada text-sm text-apagado">
            <th className="py-2 pr-3 font-semibold">Item</th>
            <th className="py-2 pr-3 text-right font-semibold">Unid.</th>
            <th className="py-2 pr-3 text-right font-semibold">Faturamento</th>
            <th className="hidden py-2 pr-3 font-semibold sm:table-cell">
              <span className="sr-only">Parte do faturamento</span>
            </th>
            <th className="py-2 text-right font-semibold" title={`Unidades, comparado com ${rotuloAnterior}`}>
              Unid. vs antes
            </th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {lista.map((l) => {
            const sentido = sentidoDa(l.variacao);
            return (
              <tr key={l.itemId} className="border-b border-calcada last:border-0">
                <td className="py-2.5 pr-3 font-semibold">{l.nome}</td>
                <td className="py-2.5 pr-3 text-right">{l.unidades.toLocaleString("pt-BR")}</td>
                <td className="whitespace-nowrap py-2.5 pr-3 text-right">
                  {formatarReais(l.faturamentoCentavos)}
                </td>
                <td className="hidden w-32 py-2.5 pr-3 sm:table-cell">
                  <span className="flex items-center gap-2 text-sm text-apagado">
                    <span className="h-2 flex-1 rounded-full bg-calcada">
                      <span
                        className="block h-full rounded-full bg-placa"
                        style={{ width: `${(l.participacao / maior) * 100}%` }}
                      />
                    </span>
                    <span className="w-9 text-right">{porcentagem(l.participacao)}</span>
                  </span>
                </td>
                <td
                  className={`whitespace-nowrap py-2.5 text-right text-sm font-semibold ${
                    sentido === "subiu" ? "text-ok" : sentido === "caiu" ? "text-alerta" : "text-apagado"
                  }`}
                >
                  {sentido === "subiu" && <span aria-hidden>▲ </span>}
                  {sentido === "caiu" && <span aria-hidden>▼ </span>}
                  {textoVariacao(l.variacao)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {itens.length > VISIVEIS && (
        <button
          type="button"
          onClick={() => setTodos((t) => !t)}
          aria-expanded={todos}
          className="mt-3 text-sm font-semibold text-placa hover:underline"
        >
          {todos ? "Mostrar só os principais" : `Ver todos os ${itens.length} itens`}
        </button>
      )}
    </>
  );
}
