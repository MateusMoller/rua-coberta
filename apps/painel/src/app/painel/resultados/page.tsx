import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { restauranteDaSessao } from "@/lib/auth/sessao";
import { somarDias } from "@/lib/cardapio/tempo";
import type { Numeros, Resultados, Variacao } from "@/lib/resultados/calculo";
import { variacao, variacaoPontos } from "@/lib/resultados/calculo";
import { resultadosDoBox } from "@/lib/resultados/fonte";
import { descreverComparacao, diaDaSemanaPassada } from "@/lib/resultados/periodo";
import { AtualizarSozinho, FiltroPeriodo } from "./filtro-periodo";
import {
  formatarReais,
  porcentagem,
  reais,
  ROTULO_MOTIVO,
  sentidoDa,
  textoPontos,
  textoVariacao,
  type Sentido,
} from "./formato";
import { GraficoFaturamento } from "./grafico-faturamento";
import { MaisVendidos } from "./mais-vendidos";

export const metadata: Metadata = { title: "Resultados · Rua Coberta" };

export default function PaginaResultados({ searchParams }: PageProps<"/painel/resultados">) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
      <Suspense
        fallback={
          <>
            <h1 className="font-placa text-4xl font-bold leading-none">Resultados</h1>
            <p className="mt-6 text-apagado" role="status">
              Somando os pedidos do seu box…
            </p>
          </>
        }
      >
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ searchParams }: { searchParams: PageProps<"/painel/resultados">["searchParams"] }) {
  const { restaurante } = await restauranteDaSessao();
  const params = await searchParams;
  const { periodo, resultados: r, erro } = await resultadosDoBox(restaurante.id, params);
  const hoje = periodo.escolha.tipo === "hoje";
  const rotuloAnterior = hoje ? diaDaSemanaPassada(periodo.hoje) : "o período anterior";
  const noAnterior = hoje
    ? `${rotuloAnterior.endsWith("passado") ? "no" : "na"} ${rotuloAnterior}`
    : periodo.deslocamentoDias === 7
      ? "na semana anterior"
      : "no período anterior";
  const legendaAnterior = hoje
    ? diaDaSemanaPassada(periodo.hoje).replace(/^./, (c) => c.toUpperCase())
    : periodo.semanasDasBarras === 1
      ? "Semana anterior"
      : `Mesmo dia, ${periodo.semanasDasBarras} semanas antes`;

  return (
    <div key={restaurante.id}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div>
          <h1 className="font-placa text-4xl font-bold leading-none">Resultados</h1>
          <p className="mt-2 text-apagado">{descreverComparacao(periodo)}</p>
          {erro && (
            <p role="alert" className="mt-1 text-sm font-semibold text-alerta">
              {erro} Mostrando os últimos 7 dias.
            </p>
          )}
        </div>
        <FiltroPeriodo
          key={JSON.stringify(periodo.escolha)}
          escolha={periodo.escolha}
          hoje={periodo.hoje}
          inicioPadrao={somarDias(periodo.hoje, -6)}
        />
      </div>
      {hoje && <AtualizarSozinho />}

      <Indicadores atual={r.atual} anterior={r.anterior} noAnterior={noAnterior} />

      <Bloco titulo={hoje ? "Faturamento por hora" : "Faturamento por dia"} className="mt-6">
        {r.atual.pagos === 0 && r.anterior.pagos === 0 ? (
          <p className="text-apagado">Nenhum pedido pago neste período nem no anterior.</p>
        ) : (
          <GraficoFaturamento
            barras={r.barras}
            porHora={hoje}
            legendaAtual={hoje ? "Hoje" : "Este período"}
            legendaAnterior={legendaAnterior}
          />
        )}
      </Bloco>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Bloco titulo="Mais vendidos" className="lg:col-span-2">
          <MaisVendidos itens={r.itens} rotuloAnterior={rotuloAnterior} />
        </Bloco>
        <Recusas r={r} />
      </div>
    </div>
  );
}

function Bloco({
  titulo,
  className = "",
  children,
}: {
  titulo: string;
  className?: string;
  children: ReactNode;
}) {
  const id = `bloco-${titulo.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <section
      aria-labelledby={id}
      className={`rounded-xl border-2 border-concreto bg-esmalte p-4 sm:p-5 ${className}`}
    >
      <h2 id={id} className="mb-3 font-placa text-2xl font-bold">
        {titulo}
      </h2>
      {children}
    </section>
  );
}

// Os 4 números do topo. Cor pelo lado bom: faturamento subindo é verde, recusa subindo é vermelho.
function Indicadores({
  atual,
  anterior,
  noAnterior,
}: {
  atual: Numeros;
  anterior: Numeros;
  noAnterior: string;
}) {
  const pp = variacaoPontos(atual.taxaRecusa, anterior.taxaRecusa);
  return (
    <section
      aria-label="Resumo do período"
      className="mt-6 grid grid-cols-2 gap-0.5 overflow-hidden rounded-xl border-2 border-concreto bg-calcada md:grid-cols-[1.5fr_1fr_1fr_1fr]"
    >
      <Numero
        rotulo="Faturamento"
        valor={reais(atual.faturamentoCentavos)}
        destaque
        mudanca={mudancaDe(variacao(atual.faturamentoCentavos, anterior.faturamentoCentavos))}
        antes={`${reais(anterior.faturamentoCentavos)} ${noAnterior}`}
      />
      <Numero
        rotulo="Pedidos"
        valor={atual.pedidos.toLocaleString("pt-BR")}
        mudanca={mudancaDe(variacao(atual.pedidos, anterior.pedidos))}
        antes={`${anterior.pedidos.toLocaleString("pt-BR")} antes`}
      />
      <Numero
        rotulo="Ticket médio"
        valor={atual.ticketMedioCentavos === null ? "–" : formatarReais(atual.ticketMedioCentavos)}
        mudanca={
          atual.ticketMedioCentavos === null || anterior.ticketMedioCentavos === null
            ? null
            : mudancaDe(variacao(atual.ticketMedioCentavos, anterior.ticketMedioCentavos))
        }
        antes={
          anterior.ticketMedioCentavos === null
            ? "sem pedidos antes"
            : `${formatarReais(anterior.ticketMedioCentavos)} antes`
        }
      />
      <Numero
        rotulo="Taxa de recusa"
        largo
        valor={atual.taxaRecusa === null ? "–" : porcentagem(atual.taxaRecusa, 1)}
        mudanca={
          pp === null
            ? null
            : {
                texto: textoPontos(pp),
                sentido: pp > 0 ? "subiu" : pp < 0 ? "caiu" : "igual",
                bomSubir: false,
              }
        }
        antes={`${atual.recusados.toLocaleString("pt-BR")} de ${atual.pagos.toLocaleString("pt-BR")} pagos`}
      />
    </section>
  );
}

interface Mudanca {
  texto: string;
  sentido: Sentido;
  bomSubir: boolean;
}

const mudancaDe = (v: Variacao): Mudanca => ({
  texto: textoVariacao(v),
  sentido: sentidoDa(v),
  bomSubir: true,
});

function Numero({
  rotulo,
  valor,
  mudanca,
  antes,
  destaque = false,
  largo = false,
}: {
  rotulo: string;
  valor: string;
  mudanca: Mudanca | null;
  antes: string;
  destaque?: boolean;
  largo?: boolean; // no celular ocupa a linha inteira
}) {
  const bom = mudanca && (mudanca.sentido === "subiu") === mudanca.bomSubir;
  const cor =
    !mudanca || mudanca.sentido === "igual" || mudanca.sentido === "novo"
      ? "text-apagado"
      : bom
        ? "text-ok"
        : "text-alerta";
  return (
    <div
      className={`min-w-0 p-4 sm:p-5 ${destaque ? "col-span-2 bg-white md:col-span-1" : "bg-esmalte"} ${
        largo ? "col-span-2 md:col-span-1" : ""
      }`}
    >
      <p className="text-sm font-semibold text-apagado">{rotulo}</p>
      <p className={`mt-1 font-placa font-bold leading-none ${destaque ? "text-5xl" : "text-4xl"}`}>
        {valor}
      </p>
      <p className="mt-2 text-sm">
        {mudanca && (
          <span className={`font-semibold ${cor}`}>
            {mudanca.sentido === "subiu" && <span aria-hidden>▲ </span>}
            {mudanca.sentido === "caiu" && <span aria-hidden>▼ </span>}
            {mudanca.texto}
          </span>
        )}
        {mudanca && <span className="text-apagado"> · </span>}
        <span className="text-apagado">{antes}</span>
      </p>
    </div>
  );
}

function Recusas({ r }: { r: Resultados }) {
  const { recusados, pagos, devolvidoCentavos } = r.atual;
  const faltou = r.recusasPorMotivo.find((m) => m.motivo === "item_indisponivel")?.quantidade ?? 0;
  return (
    <Bloco titulo="Recusas">
      {recusados === 0 ? (
        <p className="text-apagado">
          {pagos === 0 ? "Nenhum pedido pago no período." : "Nenhum pedido recusado no período."}
        </p>
      ) : (
        <>
          <p>
            <strong className="font-placa text-3xl font-bold">{recusados.toLocaleString("pt-BR")}</strong>{" "}
            <span className="text-apagado">
              {recusados === 1 ? "pedido recusado" : "pedidos recusados"} de {pagos.toLocaleString("pt-BR")}{" "}
              pagos
            </span>
          </p>
          <p className="mt-1 text-apagado">
            <span className="font-semibold text-asfalto">{formatarReais(devolvidoCentavos)}</span> devolvidos
            aos clientes
          </p>
          <ul className="mt-4 space-y-3">
            {r.recusasPorMotivo.map((m) => (
              <li key={m.motivo}>
                <div className="flex justify-between text-sm">
                  <span className="font-semibold">{ROTULO_MOTIVO[m.motivo]}</span>
                  <span className="tabular-nums text-apagado">{m.quantidade}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-calcada">
                  <div
                    className="h-full rounded-full bg-asfalto"
                    style={{ width: `${(m.quantidade / recusados) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
          {faltou >= 2 && faltou * 2 > recusados && (
            <p className="mt-4 border-t-2 border-calcada pt-3 text-sm text-apagado">
              A maioria foi por item que acabou. Pause o item no{" "}
              <Link href="/painel/cardapio" className="font-semibold text-placa hover:underline">
                Cardápio
              </Link>{" "}
              assim que ele acabar: o cliente nem chega a pedir.
            </p>
          )}
        </>
      )}
    </Bloco>
  );
}
