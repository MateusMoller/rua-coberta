import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { restauranteDaSessao } from "@/lib/auth/sessao";
import { DIAS_SEMANA, diaMes } from "@/lib/cardapio/promos";
import { historicoDoBox } from "@/lib/historico/fonte";
import {
  DIAS_DO_HISTORICO,
  MAX_RESULTADOS_BUSCA,
  primeiroDia,
  urlDoHistorico,
} from "@/lib/historico/filtros";
import { formatarReais } from "@/lib/pedidos/tipos";
import type { SubpedidoHistorico } from "@/lib/resultados/calculo";
import { AtualizarSozinho } from "../resultados/filtro-periodo";
import { ROTULO_MOTIVO } from "../resultados/formato";
import { FiltrosDoHistorico } from "./filtros-historico";

export const metadata: Metadata = { title: "Histórico · Rua Coberta" };

const FUSO = "America/Sao_Paulo";
const hora = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });
const dataCurta = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit" });

export default function PaginaHistorico({ searchParams }: PageProps<"/painel/historico">) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
      <Suspense
        fallback={
          <>
            <h1 className="font-placa text-4xl font-bold leading-none">Histórico</h1>
            <p className="mt-6 text-apagado" role="status">
              Abrindo os pedidos do seu box…
            </p>
          </>
        }
      >
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

function nomeDoDia(dia: string, hoje: string): string {
  if (dia === hoje) return "Hoje";
  const semana = DIAS_SEMANA[new Date(`${dia}T12:00:00Z`).getUTCDay()]!;
  return `${semana.replace(/^./, (c) => c.toUpperCase())}, ${diaMes(dia)}`;
}

async function Conteudo({ searchParams }: { searchParams: PageProps<"/painel/historico">["searchParams"] }) {
  const { restaurante } = await restauranteDaSessao();
  const { filtros, hoje, erro, historico: h } = await historicoDoBox(restaurante.id, await searchParams);
  const buscando = filtros.busca !== "";
  const r = h.resumoDoDia;

  return (
    <div key={restaurante.id}>
      <h1 className="font-placa text-4xl font-bold leading-none">Histórico</h1>
      <p className="mt-2 text-apagado">Pedidos pagos dos últimos {DIAS_DO_HISTORICO} dias.</p>
      {erro && (
        <p role="alert" className="mt-1 text-sm font-semibold text-alerta">
          {erro}
        </p>
      )}

      <FiltrosDoHistorico
        key={JSON.stringify(filtros)}
        filtros={filtros}
        hoje={hoje}
        primeiro={primeiroDia(hoje)}
      />
      {!buscando && filtros.dia === hoje && <AtualizarSozinho />}

      <section aria-labelledby="titulo-lista" className="mt-5 rounded-xl border-2 border-concreto bg-esmalte">
        <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b-2 border-calcada px-4 py-3 sm:px-5">
          <h2 id="titulo-lista" className="font-placa text-2xl font-bold">
            {buscando ? `Busca: “${filtros.busca}”` : nomeDoDia(filtros.dia, hoje)}
          </h2>
          {buscando ? (
            <p className="text-apagado">
              {h.encontrados === 0
                ? "nenhum pedido"
                : h.encontrados === 1
                  ? "1 pedido"
                  : `${h.encontrados} pedidos`}{" "}
              nos últimos {DIAS_DO_HISTORICO} dias
              {h.encontrados > MAX_RESULTADOS_BUSCA && `, mostrando os ${MAX_RESULTADOS_BUSCA} mais recentes`}
              {" · "}
              <Link
                href={urlDoHistorico({ situacao: filtros.situacao }, hoje)}
                className="font-semibold text-placa hover:underline"
              >
                Limpar busca
              </Link>
            </p>
          ) : (
            r && (
              <p className="text-apagado">
                <span className="font-semibold text-asfalto">
                  {r.pedidos} {r.pedidos === 1 ? "pedido" : "pedidos"}
                </span>
                {" · "}
                <span className="font-semibold text-asfalto">{formatarReais(r.faturamentoCentavos)}</span>
                {r.recusados > 0 && ` · ${r.recusados} ${r.recusados === 1 ? "recusado" : "recusados"}`}
              </p>
            )
          )}
        </header>

        {h.pedidos.length === 0 ? (
          <p className="px-4 py-10 text-center text-apagado sm:px-5">
            {buscando
              ? "Nenhum pedido encontrado. Confira o número ou busque pela mesa, pelo nome do cliente ou por um item."
              : filtros.situacao !== "todos"
                ? "Nenhum pedido com essa situação neste dia."
                : "Nenhum pedido pago neste dia."}
          </p>
        ) : (
          <>
            <div
              aria-hidden
              className="hidden grid-cols-[5.5rem_9rem_minmax(0,1fr)_7rem_7.5rem] gap-x-4 border-b-2 border-calcada px-5 py-2 text-sm font-semibold text-apagado md:grid"
            >
              <span>{buscando ? "Data" : "Hora"}</span>
              <span>Pedido</span>
              <span>Mesa e itens</span>
              <span className="text-right">Total</span>
              <span>Situação</span>
            </div>
            <ol className="divide-y-2 divide-calcada">
              {h.pedidos.map((p) => (
                <li key={p.subpedidoId}>
                  <LinhaPedido p={p} comData={buscando} />
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </div>
  );
}

function Situacao({ p }: { p: SubpedidoHistorico }) {
  if (p.status === "recusado") {
    return (
      <span className="rounded bg-alerta/10 px-2 py-0.5 text-sm font-semibold text-alerta">Recusado</span>
    );
  }
  if (p.status === "entregue") {
    return <span className="rounded bg-ok-claro px-2 py-0.5 text-sm font-semibold text-ok">Entregue</span>;
  }
  return (
    <span className="rounded bg-sinal-claro px-2 py-0.5 text-sm font-semibold text-sinal-escuro">
      Na cozinha
    </span>
  );
}

const resumoDosItens = (p: SubpedidoHistorico) => p.itens.map((i) => `${i.qtd}× ${i.nome}`).join(", ");

// Uma linha por pedido; tocar abre os detalhes (itens, opções, observações, pagamento).
function LinhaPedido({ p, comData }: { p: SubpedidoHistorico; comData: boolean }) {
  const pago = Date.parse(p.pagoEm);
  return (
    <details className="group">
      <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-calcada/60 sm:px-5 md:grid-cols-[5.5rem_9rem_minmax(0,1fr)_7rem_7.5rem] [&::-webkit-details-marker]:hidden">
        <span className="flex items-baseline gap-2 md:block">
          <span className="font-placa text-2xl font-bold leading-none md:hidden">
            Pedido {p.pedidoNumero}
          </span>
          <span className="text-sm text-apagado md:text-base md:text-asfalto">
            {comData && (
              <span className="md:block md:text-sm md:text-apagado">{dataCurta.format(pago)} </span>
            )}
            {hora.format(pago)}
          </span>
        </span>
        <span className="justify-self-end md:order-last md:justify-self-start">
          <Situacao p={p} />
        </span>
        <span className="hidden font-placa text-2xl font-bold leading-none md:block">{p.pedidoNumero}</span>
        <span className="col-span-2 min-w-0 md:col-span-1">
          <span className="block truncate font-semibold">
            Mesa {p.mesa}
            {p.clienteNome && <span className="font-normal text-apagado">, {p.clienteNome}</span>}
          </span>
          <span className="block truncate text-sm text-apagado">{resumoDosItens(p)}</span>
        </span>
        <span className="col-span-2 flex items-center justify-between md:col-span-1 md:justify-end">
          <span className="text-sm text-apagado md:hidden">{p.pagamento === "pix" ? "Pix" : "Cartão"}</span>
          <span className="font-placa text-xl font-bold tabular-nums">{formatarReais(p.totalCentavos)}</span>
        </span>
      </summary>

      <div className="border-t-2 border-calcada bg-white px-4 py-4 sm:px-5 md:pl-[calc(5.5rem+9rem+2rem+1.25rem)]">
        <ul className="space-y-2.5">
          {p.itens.map((i) => (
            <li key={i.itemId} className="flex justify-between gap-4">
              <span className="min-w-0">
                <span className="font-placa text-lg font-bold">{i.qtd}×</span>{" "}
                <span className="font-semibold">{i.nome}</span>
                {i.opcoes.length > 0 && (
                  <span className="block pl-6 text-sm text-apagado">
                    {i.opcoes.map((o) => o.nome).join(", ")}
                  </span>
                )}
                {i.obs && (
                  <span className="ml-6 mt-1 block border-l-4 border-sinal pl-2 text-sm font-medium">
                    {i.obs}
                  </span>
                )}
              </span>
              <span className="shrink-0 tabular-nums">{formatarReais(i.precoUnitarioCentavos * i.qtd)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 border-t-2 border-calcada pt-3 text-sm text-apagado">
          {p.pagamento === "pix" ? "Pago no Pix" : "Pago no cartão"} às {hora.format(pago)}
          {p.status === "recusado" && (
            <>
              {" · "}
              <span className="font-semibold text-alerta">
                Recusado: {ROTULO_MOTIVO[p.motivoRecusa ?? "outro"].toLowerCase()}
              </span>
              {` · ${formatarReais(p.estornadoCentavos)} devolvidos ao cliente`}
            </>
          )}
        </p>
      </div>
    </details>
  );
}
