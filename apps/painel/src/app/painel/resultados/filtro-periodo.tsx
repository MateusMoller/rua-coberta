"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { EscolhaPeriodo } from "@/lib/resultados/periodo";

const OPCOES = [
  { tipo: "hoje", rotulo: "Hoje", href: "/painel/resultados?periodo=hoje" },
  { tipo: "7d", rotulo: "7 dias", href: "/painel/resultados" },
  { tipo: "30d", rotulo: "30 dias", href: "/painel/resultados?periodo=30d" },
] as const;

const BOTAO = "rounded-md px-3 py-1.5 font-placa text-lg font-semibold";
const ATIVO = "bg-placa text-esmalte";
const INATIVO = "text-apagado hover:bg-calcada hover:text-asfalto";

export function FiltroPeriodo({
  escolha,
  hoje,
  inicioPadrao,
}: {
  escolha: EscolhaPeriodo;
  hoje: string;
  inicioPadrao: string;
}) {
  const [aberto, setAberto] = useState(escolha.tipo === "datas");
  const de = escolha.tipo === "datas" ? escolha.de : inicioPadrao;
  const ate = escolha.tipo === "datas" ? escolha.ate : hoje;

  return (
    <div className="flex flex-col items-start gap-3 sm:items-end">
      <nav
        aria-label="Período"
        className="flex flex-wrap gap-1 rounded-lg border-2 border-concreto bg-white p-1"
      >
        {OPCOES.map((o) => (
          <Link
            key={o.tipo}
            href={o.href}
            aria-current={escolha.tipo === o.tipo ? "page" : undefined}
            onClick={() => setAberto(false)}
            className={`${BOTAO} ${escolha.tipo === o.tipo ? ATIVO : INATIVO}`}
          >
            {o.rotulo}
          </Link>
        ))}
        <button
          type="button"
          aria-expanded={aberto}
          aria-controls="escolher-periodo"
          onClick={() => setAberto((a) => !a)}
          className={`${BOTAO} ${escolha.tipo === "datas" ? ATIVO : INATIVO}`}
        >
          Período
        </button>
      </nav>

      {aberto && (
        <form
          id="escolher-periodo"
          action="/painel/resultados"
          className="flex flex-wrap items-end gap-2 rounded-lg border-2 border-concreto bg-white p-3"
        >
          <label className="text-sm font-semibold">
            De
            <input
              type="date"
              name="de"
              defaultValue={de}
              max={hoje}
              required
              className="mt-1 block rounded-md border-2 border-concreto px-2 py-1 font-normal focus:border-placa focus:outline-none"
            />
          </label>
          <label className="text-sm font-semibold">
            Até
            <input
              type="date"
              name="ate"
              defaultValue={ate}
              max={hoje}
              required
              className="mt-1 block rounded-md border-2 border-concreto px-2 py-1 font-normal focus:border-placa focus:outline-none"
            />
          </label>
          <button
            type="submit"
            className="rounded-md bg-placa px-4 py-1.5 font-placa text-lg font-semibold text-esmalte hover:bg-placa-escura"
          >
            Ver período
          </button>
        </form>
      )}
    </div>
  );
}

// "Hoje" muda a cada pedido pago: recarrega os números a cada minuto.
export function AtualizarSozinho() {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => router.refresh(), 60_000);
    return () => clearInterval(id);
  }, [router]);
  return null;
}
