"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { formatarReais } from "@/lib/pedidos/tipos";
import {
  DIAS_CURTOS,
  descreverAgenda,
  descreverDesconto,
  diaDaSemana,
  diaMes,
  precoPromocional,
  promoValeEm,
  proximasDatas,
  situacaoPromo,
} from "@/lib/cardapio/promos";
import { dataSP, somarDias } from "@/lib/cardapio/tempo";
import type { Cardapio, Promo } from "@/lib/cardapio/tipos";
import { Folha } from "../cardapio/folha";
import { Interruptor } from "../cardapio/interruptor";
import type { ResultadoCardapio } from "../cardapio/actions";
import { alternarPromoAcao, excluirPromoAcao, salvarPromoAcao } from "./actions";
import { FormPromo, rascunhoDe, type Rascunho } from "./form-promo";

// Modelos prontos: o restaurante escolhe uma ideia e só completa os itens.
const MODELOS: { titulo: string; texto: string; rascunho: Rascunho }[] = [
  {
    titulo: "Dia da semana",
    texto: "Toda terça, 20% em um prato",
    rascunho: {
      modo: "semanal",
      agenda: { tipo: "semanal", diasSemana: [2], inicio: "", fim: null },
      desconto: { tipo: "percentual", percentual: 20 },
    },
  },
  {
    titulo: "Fim de semana",
    texto: "Sábado e domingo com desconto",
    rascunho: {
      modo: "semanal",
      agenda: { tipo: "semanal", diasSemana: [0, 6], inicio: "", fim: null },
      desconto: { tipo: "percentual", percentual: 15 },
    },
  },
  {
    titulo: "Data especial",
    texto: "Natal, Dia dos Pais, dia de jogo",
    rascunho: { modo: "datas", desconto: { tipo: "percentual", percentual: 10 } },
  },
];

export function EditorPromocoes({ inicial, geradoEm }: { inicial: Cardapio; geradoEm: number }) {
  const [cardapio, setCardapio] = useState(inicial);
  const [agora, setAgora] = useState(geradoEm);
  const [rascunho, setRascunho] = useState<Rascunho | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();

  useEffect(() => {
    const atualizar = () => setAgora(Date.now());
    atualizar();
    const id = setInterval(atualizar, 60_000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!aviso) return;
    const id = setTimeout(() => setAviso(null), 3500);
    return () => clearTimeout(id);
  }, [aviso]);

  const hoje = dataSP(agora);

  // Salva no servidor e, se deu certo, fecha o formulário.
  async function aplicar(
    acao: () => Promise<ResultadoCardapio>,
    sucesso: string,
  ): Promise<ResultadoCardapio> {
    const r = await acao();
    if (r.ok) {
      setCardapio(r.cardapio);
      setRascunho(null);
      setErro(null);
      setAviso(sucesso);
    }
    return r;
  }

  function alternar(p: Promo, ativo: boolean) {
    iniciar(async () => {
      const r = await alternarPromoAcao(p.id, ativo);
      if (r.ok) {
        setCardapio(r.cardapio);
        setAviso(ativo ? `${p.titulo} ligada` : `${p.titulo} desligada`);
      } else setErro(r.erro);
    });
  }

  function abrirModelo(m: Rascunho) {
    // O início da semana é sempre hoje; o modelo não sabe a data.
    const agenda = m.agenda?.tipo === "semanal" ? { ...m.agenda, inicio: hoje } : m.agenda;
    setRascunho({ ...m, agenda });
  }

  const porSituacao = (s: ReturnType<typeof situacaoPromo>[]) =>
    cardapio.promos.filter((p) => s.includes(situacaoPromo(p, hoje)));
  const valendo = porSituacao(["hoje"]);
  const programadas = porSituacao(["programada"]);
  const paradas = porSituacao(["desligada", "encerrada"]);
  const emEdicao = rascunho?.id ? cardapio.promos.find((p) => p.id === rascunho.id) : undefined;

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-placa text-4xl font-bold leading-none">Promoções</h1>
          <p className="mt-1.5 text-apagado">Descontos programados por dia da semana ou por data.</p>
        </div>
        {cardapio.itens.length > 0 && (
          <button
            type="button"
            onClick={() => setRascunho({})}
            className="rounded-md bg-placa px-4 py-2 font-placa text-lg font-semibold tracking-wide text-esmalte hover:bg-placa-escura"
          >
            Nova promoção
          </button>
        )}
      </div>

      {erro && (
        <p role="alert" className="mt-4 border-l-4 border-alerta pl-3 text-sm text-alerta">
          {erro}
        </p>
      )}

      {cardapio.itens.length === 0 ? (
        <div className="mt-12 text-center">
          <p className="font-placa text-2xl font-bold">Primeiro, o cardápio</p>
          <p className="mt-1 text-apagado">
            A promoção é feita sobre itens do cardápio. Cadastre os itens e volte aqui.
          </p>
          <Link
            href="/painel/cardapio"
            className="mt-5 inline-block rounded-md bg-placa px-4 py-2 font-placa text-lg font-semibold text-esmalte hover:bg-placa-escura"
          >
            Ir para o cardápio
          </Link>
        </div>
      ) : (
        <>
          <Semana promos={cardapio.promos} hoje={hoje} />

          {cardapio.promos.length === 0 ? (
            <section className="mt-10">
              <h2 className="font-placa text-2xl font-bold">Comece por uma ideia</h2>
              <p className="text-apagado">Escolha um modelo e complete com os seus itens.</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {MODELOS.map((m) => (
                  <button
                    key={m.titulo}
                    type="button"
                    onClick={() => abrirModelo(m.rascunho)}
                    className="rounded-lg border-2 border-concreto bg-white p-4 text-left hover:border-placa"
                  >
                    <span className="block font-placa text-xl font-bold">{m.titulo}</span>
                    <span className="block text-sm text-apagado">{m.texto}</span>
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <>
              {lista(valendo, "Valendo hoje")}
              {lista(programadas, "Programadas")}
              {paradas.length > 0 && (
                <details className="group mt-10">
                  <summary className="cursor-pointer list-none font-placa text-xl font-bold text-apagado hover:text-asfalto">
                    <span
                      className="mr-1.5 inline-block transition-transform group-open:rotate-90"
                      aria-hidden
                    >
                      ›
                    </span>
                    Desligadas e encerradas ({paradas.length})
                  </summary>
                  {lista(paradas, undefined, true)}
                </details>
              )}
            </>
          )}
        </>
      )}

      <Folha
        aberta={rascunho !== null}
        onFechar={() => setRascunho(null)}
        titulo={emEdicao ? "Editar promoção" : "Nova promoção"}
      >
        {rascunho && (
          <FormPromo
            key={rascunho.id ?? JSON.stringify(rascunho)}
            rascunho={rascunho}
            cardapio={cardapio}
            hoje={hoje}
            onCancelar={() => setRascunho(null)}
            onSalvar={(entrada) =>
              aplicar(() => salvarPromoAcao(entrada), emEdicao ? "Promoção salva" : "Promoção criada")
            }
            onDuplicar={emEdicao ? () => setRascunho(rascunhoDe(emEdicao, true)) : undefined}
            onExcluir={
              emEdicao ? () => aplicar(() => excluirPromoAcao(emEdicao.id), "Promoção excluída") : undefined
            }
          />
        )}
      </Folha>

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-10 flex justify-center px-4"
      >
        {aviso && (
          <p className="rounded-md bg-asfalto px-4 py-2.5 text-sm font-medium text-esmalte shadow-lg">
            {aviso}
          </p>
        )}
      </div>
    </main>
  );

  function lista(promos: Promo[], titulo?: string, apagadas = false) {
    if (promos.length === 0) return null;
    return (
      <section className={titulo ? "mt-10" : "mt-3"}>
        {titulo && <h2 className="font-placa text-2xl font-bold">{titulo}</h2>}
        <ul
          className={`mt-2 divide-y-2 divide-calcada rounded-xl border-2 border-concreto bg-esmalte ${apagadas ? "opacity-75" : ""}`}
        >
          {promos.map((p) => (
            <LinhaPromo
              key={p.id}
              promo={p}
              cardapio={cardapio}
              hoje={hoje}
              ocupado={ocupado}
              onEditar={() => setRascunho(rascunhoDe(p))}
              onAtivo={(v) => alternar(p, v)}
            />
          ))}
        </ul>
      </section>
    );
  }
}

// Faixa dos próximos 7 dias: o dia de hoje marcado e, em cada dia, o nome das promoções.
function Semana({ promos, hoje }: { promos: Promo[]; hoje: string }) {
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(hoje, i));
  return (
    <section aria-label="Próximos 7 dias" className="mt-6 overflow-x-auto">
      <ol className="grid min-w-[40rem] grid-cols-7 divide-x-2 divide-calcada rounded-xl border-2 border-concreto bg-esmalte">
        {dias.map((d, i) => {
          const doDia = promos.filter((p) => promoValeEm(p, d));
          return (
            <li
              key={d}
              className={`min-h-24 px-2.5 py-2 ${i === 0 ? "bg-white shadow-[inset_0_3px_0_var(--placa)]" : ""}`}
            >
              <p className="flex items-baseline justify-between gap-1">
                <span className={`font-placa text-lg font-bold ${i === 0 ? "text-placa" : ""}`}>
                  {i === 0 ? "Hoje" : DIAS_CURTOS[diaDaSemana(d)]}
                </span>
                <span className="text-xs tabular-nums text-apagado">{diaMes(d)}</span>
              </p>
              <ul className="mt-1 space-y-1">
                {doDia.map((p) => (
                  <li
                    key={p.id}
                    className="border-l-[3px] border-sinal pl-1.5 text-xs font-medium leading-snug"
                  >
                    {p.titulo}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function LinhaPromo({
  promo,
  cardapio,
  hoje,
  ocupado,
  onEditar,
  onAtivo,
}: {
  promo: Promo;
  cardapio: Cardapio;
  hoje: string;
  ocupado: boolean;
  onEditar: () => void;
  onAtivo: (v: boolean) => void;
}) {
  const itens = cardapio.itens.filter((i) => promo.itemIds.includes(i.id));
  const proxima =
    situacaoPromo(promo, hoje) === "programada" ? proximasDatas(promo.agenda, hoje, 1)[0] : undefined;

  return (
    <li className="px-4 py-4">
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="font-placa text-xl font-bold leading-tight">{promo.titulo}</h3>
          <p className="text-sm">
            {descreverDesconto(promo.desconto)}, {descreverAgenda(promo.agenda, hoje)}
            {proxima && (
              <span className="text-apagado">
                {" "}
                (próxima: {DIAS_CURTOS[diaDaSemana(proxima)].toLowerCase()} {diaMes(proxima)})
              </span>
            )}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <Interruptor
            ligado={promo.ativo}
            desabilitado={ocupado}
            rotulo={`${promo.titulo} ligada`}
            mostrarTexto={false}
            onMudar={onAtivo}
          />
          <button
            type="button"
            onClick={onEditar}
            className="rounded-md border-2 border-concreto px-3 py-1 text-sm font-semibold hover:border-asfalto"
          >
            Editar
          </button>
        </div>
      </div>
      <ul className="mt-2 max-w-md space-y-0.5 text-sm text-apagado">
        {itens.length === 0 && (
          <li className="text-alerta">Os itens desta promoção foram excluídos do cardápio.</li>
        )}
        {itens.slice(0, 3).map((i) => (
          <li key={i.id} className="flex justify-between gap-3">
            <span className="truncate">{i.nome}</span>
            <span className="shrink-0 tabular-nums">
              <s>{formatarReais(i.precoCentavos)}</s>{" "}
              <span className="font-semibold text-asfalto">
                {formatarReais(precoPromocional(i.precoCentavos, promo.desconto))}
              </span>
            </span>
          </li>
        ))}
        {itens.length > 3 && <li>e mais {itens.length - 3}</li>}
      </ul>
    </li>
  );
}
