"use client";

import { useState, useTransition, type ReactNode } from "react";
import { formatarReais } from "@/lib/pedidos/tipos";
import { centavosParaTexto, reaisParaCentavos } from "@/lib/cardapio/dinheiro";
import {
  agendaValeEm,
  ALCANCE_DIAS,
  DIAS_CURTOS,
  DIAS_SEMANA,
  descreverAgenda,
  descreverDesconto,
  diaDaSemana,
  diaMes,
  ORDEM_SEMANA,
  precoPromocional,
  proximasDatas,
  tituloSugerido,
  type EntradaPromo,
} from "@/lib/cardapio/promos";
import { somarDias } from "@/lib/cardapio/tempo";
import type { AgendaPromo, Cardapio, DescontoPromo, Promo } from "@/lib/cardapio/tipos";
import type { ResultadoCardapio } from "../cardapio/actions";
import { Calendario } from "./calendario";

type Modo = "hoje" | "semanal" | "datas";

// Ponto de partida do formulário: uma promoção existente, uma cópia ou um modelo pronto.
export interface Rascunho {
  id?: string;
  titulo?: string;
  itemIds?: string[];
  desconto?: DescontoPromo;
  agenda?: AgendaPromo;
  modo?: Modo;
  ativo?: boolean;
}

export function rascunhoDe(p: Promo, copia = false): Rascunho {
  return { ...p, id: copia ? undefined : p.id, titulo: copia ? `${p.titulo} (cópia)` : p.titulo };
}

const PERCENTUAIS = [10, 15, 20, 25, 30, 50];

export function FormPromo({
  rascunho,
  cardapio,
  hoje,
  onSalvar,
  onCancelar,
  onDuplicar,
  onExcluir,
}: {
  rascunho: Rascunho;
  cardapio: Cardapio;
  hoje: string;
  onSalvar: (e: EntradaPromo) => Promise<ResultadoCardapio>;
  onCancelar: () => void;
  onDuplicar?: () => void;
  onExcluir?: () => Promise<ResultadoCardapio>;
}) {
  const ag = rascunho.agenda;
  const [itemIds, setItemIds] = useState<string[]>(rascunho.itemIds ?? []);
  const [tipoDesconto, setTipoDesconto] = useState<DescontoPromo["tipo"]>(
    rascunho.desconto?.tipo ?? "percentual",
  );
  const [percentual, setPercentual] = useState(
    rascunho.desconto?.tipo === "percentual" ? rascunho.desconto.percentual : 20,
  );
  const [preco, setPreco] = useState(
    rascunho.desconto?.tipo === "preco" ? centavosParaTexto(rascunho.desconto.precoCentavos) : "",
  );
  const [modo, setModo] = useState<Modo>(
    rascunho.modo ??
      (ag?.tipo === "semanal"
        ? "semanal"
        : ag?.tipo === "datas" && !(ag.datas.length === 1 && ag.datas[0] === hoje)
          ? "datas"
          : "hoje"),
  );
  const [dias, setDias] = useState<number[]>(ag?.tipo === "semanal" ? ag.diasSemana : [diaDaSemana(hoje)]);
  const [inicio, setInicio] = useState(ag?.tipo === "semanal" ? ag.inicio : hoje);
  const [temFim, setTemFim] = useState(ag?.tipo === "semanal" && ag.fim !== null);
  const [fim, setFim] = useState(ag?.tipo === "semanal" && ag.fim ? ag.fim : somarDias(hoje, 30));
  const [datas, setDatas] = useState<string[]>(ag?.tipo === "datas" ? ag.datas : []);
  const [titulo, setTitulo] = useState(rascunho.titulo ?? "");
  const ativo = rascunho.ativo ?? true; // ligar e desligar fica na lista
  const [erros, setErros] = useState<string[]>([]);
  const [salvando, iniciar] = useTransition();
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);

  const ultimoDia = somarDias(hoje, ALCANCE_DIAS);
  const selecionados = cardapio.itens.filter((i) => itemIds.includes(i.id));

  // Desconto e agenda montados a partir do que está na tela (para o resumo ao vivo).
  const precoCentavos = reaisParaCentavos(preco);
  const desconto: DescontoPromo | null =
    tipoDesconto === "percentual"
      ? percentual >= 1 && percentual <= 90
        ? { tipo: "percentual", percentual }
        : null
      : precoCentavos
        ? { tipo: "preco", precoCentavos }
        : null;
  const agenda: AgendaPromo =
    modo === "hoje"
      ? { tipo: "datas", datas: [hoje] }
      : modo === "datas"
        ? { tipo: "datas", datas: [...datas].sort() }
        : { tipo: "semanal", diasSemana: [...dias].sort(), inicio, fim: temFim ? fim : null };
  const proximas = proximasDatas(agenda, hoje, 6);

  // Outras promoções que pegam os mesmos itens nos mesmos dias.
  const datasDestas = proximasDatas(agenda, hoje, 60);
  const sobreposicoes = cardapio.promos
    .filter((p) => p.id !== rascunho.id && p.ativo && p.itemIds.some((id) => itemIds.includes(id)))
    .map((p) => ({ promo: p, datas: datasDestas.filter((d) => agendaValeEm(p.agenda, d)) }))
    .filter((s) => s.datas.length > 0);

  function alternarItem(id: string) {
    setItemIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }
  function alternarCategoria(ids: string[], marcar: boolean) {
    setItemIds((atual) =>
      marcar ? [...new Set([...atual, ...ids])] : atual.filter((x) => !ids.includes(x)),
    );
  }

  function enviar() {
    const entrada: EntradaPromo = {
      id: rascunho.id,
      titulo,
      itemIds,
      desconto: tipoDesconto === "percentual" ? { tipo: "percentual", percentual } : { tipo: "preco", preco },
      agenda,
      ativo,
    };
    iniciar(async () => {
      const r = await onSalvar(entrada);
      if (!r.ok) setErros(r.erro.split("\n"));
    });
  }

  // Itens agrupados por categoria, na ordem do cardápio.
  const grupos = [
    ...cardapio.categorias.map((c) => ({
      id: c.id,
      nome: c.nome,
      itens: cardapio.itens.filter((i) => i.categoriaId === c.id),
    })),
    { id: "sem", nome: "Sem categoria", itens: cardapio.itens.filter((i) => i.categoriaId === null) },
  ].filter((g) => g.itens.length > 0);

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        enviar();
      }}
    >
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5">
        {erros.length > 0 && (
          <div role="alert" className="border-l-4 border-alerta bg-alerta/5 px-3 py-2 text-sm text-alerta">
            <p className="font-semibold">Confira antes de salvar:</p>
            <ul className="mt-1 list-disc pl-5">
              {erros.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}

        {/* 1. O que entra */}
        <Passo numero={1} titulo="O que entra na promoção?" detalhe={`${selecionados.length} escolhido(s)`}>
          <div className="max-h-72 space-y-3 overflow-y-auto rounded-lg border-2 border-calcada bg-white p-3">
            {grupos.map((g) => {
              const ids = g.itens.map((i) => i.id);
              const todos = ids.every((id) => itemIds.includes(id));
              return (
                <fieldset key={g.id}>
                  <div className="flex items-center justify-between gap-2">
                    <legend className="font-placa text-lg font-bold">{g.nome}</legend>
                    <button
                      type="button"
                      onClick={() => alternarCategoria(ids, !todos)}
                      className="text-xs font-semibold text-placa hover:underline"
                    >
                      {todos ? "Tirar todos" : `Todos de ${g.nome}`}
                    </button>
                  </div>
                  <ul className="mt-1">
                    {g.itens.map((i) => (
                      <li key={i.id}>
                        <label className="flex cursor-pointer items-center gap-2.5 rounded px-1.5 py-1 hover:bg-calcada">
                          <input
                            type="checkbox"
                            checked={itemIds.includes(i.id)}
                            onChange={() => alternarItem(i.id)}
                            className="size-4 accent-placa"
                          />
                          <span className={`flex-1 ${i.ativo ? "" : "text-apagado"}`}>
                            {i.nome}
                            {!i.ativo && <span className="text-xs"> (fora do cardápio)</span>}
                          </span>
                          <span className="text-sm tabular-nums text-apagado">
                            {formatarReais(i.precoCentavos)}
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </fieldset>
              );
            })}
          </div>
        </Passo>

        {/* 2. Desconto */}
        <Passo numero={2} titulo="Qual o desconto?">
          <div
            className="inline-flex rounded-lg border-2 border-concreto bg-white p-1"
            role="radiogroup"
            aria-label="Tipo de desconto"
          >
            <Segmento ativo={tipoDesconto === "percentual"} onClick={() => setTipoDesconto("percentual")}>
              % de desconto
            </Segmento>
            <Segmento ativo={tipoDesconto === "preco"} onClick={() => setTipoDesconto("preco")}>
              Preço promocional
            </Segmento>
          </div>

          {tipoDesconto === "percentual" ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {PERCENTUAIS.map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={percentual === p}
                  onClick={() => setPercentual(p)}
                  className={`rounded-full border-2 px-3 py-1 font-semibold tabular-nums ${
                    percentual === p
                      ? "border-placa bg-placa text-esmalte"
                      : "border-concreto bg-white hover:border-asfalto"
                  }`}
                >
                  {p}%
                </button>
              ))}
              <label className="ml-1 flex items-center gap-1.5 text-sm">
                outro:
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={percentual}
                  onChange={(e) => setPercentual(Math.trunc(Number(e.target.value)))}
                  className="w-16 rounded-md border-2 border-concreto px-2 py-1 text-center tabular-nums focus:border-placa focus:outline-none"
                />
                %
              </label>
            </div>
          ) : (
            <div className="mt-3">
              <label htmlFor="promo-preco" className="text-sm font-semibold">
                Cada item sai por
              </label>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-apagado">R$</span>
                <input
                  id="promo-preco"
                  inputMode="decimal"
                  value={preco}
                  onChange={(e) => setPreco(e.target.value)}
                  placeholder="39,90"
                  className="w-32 rounded-md border-2 border-concreto bg-white px-3 py-2 text-right font-semibold tabular-nums focus:border-placa focus:outline-none"
                />
              </div>
            </div>
          )}

          {selecionados.length > 0 && desconto && (
            <ul className="mt-3 max-w-md space-y-1 text-sm" aria-label="Como fica o preço">
              {selecionados.map((i) => {
                const novo = precoPromocional(i.precoCentavos, desconto);
                const invalido = desconto.tipo === "preco" && desconto.precoCentavos >= i.precoCentavos;
                return (
                  <li key={i.id} className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate">{i.nome}</span>
                    {invalido ? (
                      <span className="text-alerta">
                        precisa ser menor que {formatarReais(i.precoCentavos)}
                      </span>
                    ) : (
                      <span className="shrink-0 tabular-nums">
                        <s className="text-apagado">{formatarReais(i.precoCentavos)}</s>{" "}
                        <b className="text-ok">{formatarReais(novo)}</b>
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-2 text-xs text-apagado">Adicionais, como borda, mantêm o preço.</p>
        </Passo>

        {/* 3. Quando */}
        <Passo numero={3} titulo="Quando vale?">
          <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Quando a promoção vale">
            <CartaoModo
              ativo={modo === "hoje"}
              onClick={() => setModo("hoje")}
              titulo="Só hoje"
              texto={`${DIAS_CURTOS[diaDaSemana(hoje)]} ${diaMes(hoje)}`}
            />
            <CartaoModo
              ativo={modo === "semanal"}
              onClick={() => setModo("semanal")}
              titulo="Toda semana"
              texto="Nos dias da semana que escolher"
            />
            <CartaoModo
              ativo={modo === "datas"}
              onClick={() => setModo("datas")}
              titulo="Datas especiais"
              texto="Escolha os dias no calendário"
            />
          </div>

          {modo === "semanal" && (
            <div className="mt-4 space-y-4">
              <div>
                <p className="text-sm font-semibold">Dias da semana</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label="Dias da semana">
                  {ORDEM_SEMANA.map((d) => {
                    const marcado = dias.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        aria-pressed={marcado}
                        aria-label={DIAS_SEMANA[d]}
                        onClick={() => setDias((ds) => (marcado ? ds.filter((x) => x !== d) : [...ds, d]))}
                        className={`w-12 rounded-md border-2 py-1.5 text-sm font-bold ${
                          marcado
                            ? "border-sinal-escuro bg-sinal text-asfalto"
                            : "border-concreto bg-white hover:border-asfalto"
                        }`}
                      >
                        {DIAS_CURTOS[d]}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold text-placa">
                  <button type="button" className="hover:underline" onClick={() => setDias([1, 2, 3, 4, 5])}>
                    Seg a sex
                  </button>
                  <button type="button" className="hover:underline" onClick={() => setDias([0, 6])}>
                    Fim de semana
                  </button>
                  <button
                    type="button"
                    className="hover:underline"
                    onClick={() => setDias([0, 1, 2, 3, 4, 5, 6])}
                  >
                    Todos os dias
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-end gap-4">
                <label className="text-sm font-semibold">
                  Começa em
                  <input
                    type="date"
                    value={inicio}
                    max={ultimoDia}
                    onChange={(e) => setInicio(e.target.value)}
                    className="mt-1 block rounded-md border-2 border-concreto bg-white px-2 py-1.5 font-normal"
                  />
                </label>
                <label className="flex items-center gap-2 pb-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={temFim}
                    onChange={(e) => setTemFim(e.target.checked)}
                    className="size-4 accent-placa"
                  />
                  Tem data para acabar
                </label>
                {temFim && (
                  <label className="text-sm font-semibold">
                    Termina em
                    <input
                      type="date"
                      value={fim}
                      min={inicio}
                      max={ultimoDia}
                      onChange={(e) => setFim(e.target.value)}
                      className="mt-1 block rounded-md border-2 border-concreto bg-white px-2 py-1.5 font-normal"
                    />
                  </label>
                )}
              </div>
            </div>
          )}

          {modo === "datas" && (
            <div className="mt-4 flex flex-wrap items-start gap-4">
              <Calendario
                selecionadas={datas}
                hoje={hoje}
                ultimo={ultimoDia}
                onAlternar={(d) =>
                  setDatas((ds) => (ds.includes(d) ? ds.filter((x) => x !== d) : [...ds, d]))
                }
              />
              <div className="min-w-40 flex-1 text-sm">
                <p className="font-semibold">
                  {datas.length === 0 ? "Clique nos dias do calendário" : `${datas.length} data(s)`}
                </p>
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {[...datas].sort().map((d) => (
                    <li key={d}>
                      <button
                        type="button"
                        onClick={() => setDatas((ds) => ds.filter((x) => x !== d))}
                        aria-label={`Tirar ${diaMes(d)}`}
                        className="rounded-full bg-sinal-claro px-2.5 py-0.5 font-semibold text-sinal-escuro hover:bg-sinal"
                      >
                        {DIAS_CURTOS[diaDaSemana(d)]} {diaMes(d)} ×
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </Passo>

        {/* 4. Nome */}
        <Passo numero={4} titulo="Nome da promoção" detalhe="opcional">
          <input
            aria-label="Nome da promoção"
            value={titulo}
            maxLength={60}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder={
              desconto && itemIds.length ? tituloSugerido(cardapio, itemIds, desconto) : "Terça da pizza"
            }
            className="block w-full rounded-md border-2 border-concreto bg-white px-3 py-2 focus:border-placa focus:outline-none"
          />
        </Passo>

        {/* Resumo */}
        <section aria-label="Resumo" className="rounded-lg bg-calcada/70 p-4">
          <p className="font-placa text-lg font-bold">Resumo</p>
          {selecionados.length === 0 || !desconto ? (
            <p className="mt-1 text-sm text-apagado">Escolha os itens e o desconto para ver como fica.</p>
          ) : (
            <>
              <p className="mt-1">
                <b>{selecionados.length === 1 ? selecionados[0]!.nome : `${selecionados.length} itens`}</b>{" "}
                {desconto.tipo === "percentual" ? "com " : ""}
                {descreverDesconto(desconto)}, <b>{descreverAgenda(agenda, hoje)}</b>.
              </p>
              <p className="mt-1 text-sm">
                {proximas.length === 0 ? (
                  <span className="font-semibold text-alerta">
                    Nenhuma data pela frente com essa escolha.
                  </span>
                ) : (
                  <>
                    <span className="text-apagado">Próximas datas: </span>
                    {proximas
                      .map(
                        (d) =>
                          `${DIAS_CURTOS[diaDaSemana(d)].toLowerCase()} ${diaMes(d)}${d === hoje ? " (hoje)" : ""}`,
                      )
                      .join(", ")}
                  </>
                )}
              </p>
            </>
          )}
          {sobreposicoes.length > 0 && (
            <ul className="mt-2 space-y-1 border-t-2 border-concreto/60 pt-2 text-sm">
              {sobreposicoes.map((s) => (
                <li key={s.promo.id}>
                  Em {s.datas.slice(0, 3).map(diaMes).join(", ")}
                  {s.datas.length > 3 ? "…" : ""} também vale <b>{s.promo.titulo}</b> para algum destes itens.
                  Nesse caso o cliente paga o menor preço.
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t-2 border-concreto bg-esmalte px-5 py-3">
        {confirmandoExclusao ? (
          <span className="flex items-center gap-1">
            <button
              type="button"
              disabled={salvando}
              onClick={() =>
                iniciar(async () => {
                  const r = await onExcluir!();
                  if (!r.ok) setErros([r.erro]);
                })
              }
              className="rounded-md bg-alerta px-3 py-2 text-sm font-semibold text-white"
            >
              Excluir de vez
            </button>
            <button
              type="button"
              onClick={() => setConfirmandoExclusao(false)}
              className="rounded-md px-2 py-2 text-sm font-semibold hover:bg-calcada"
            >
              Não
            </button>
          </span>
        ) : (
          <>
            {onExcluir && (
              <button
                type="button"
                onClick={() => setConfirmandoExclusao(true)}
                className="rounded-md px-2 py-2 text-sm font-semibold text-alerta hover:bg-alerta/5"
              >
                Excluir
              </button>
            )}
            {onDuplicar && (
              <button
                type="button"
                onClick={onDuplicar}
                className="rounded-md px-2 py-2 text-sm font-semibold hover:bg-calcada"
              >
                Duplicar
              </button>
            )}
          </>
        )}
        <span className="flex-1" />
        <button
          type="button"
          onClick={onCancelar}
          className="rounded-md px-3 py-2 text-sm font-semibold hover:bg-calcada"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={salvando}
          className="rounded-md bg-placa px-5 py-2 font-placa text-lg font-semibold tracking-wide text-esmalte hover:bg-placa-escura disabled:opacity-60"
        >
          {salvando ? "Salvando…" : rascunho.id ? "Salvar promoção" : "Criar promoção"}
        </button>
      </div>
    </form>
  );
}

function Passo({
  numero,
  titulo,
  detalhe,
  children,
}: {
  numero: number;
  titulo: string;
  detalhe?: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={titulo} className={numero > 1 ? "border-t-2 border-calcada pt-6" : ""}>
      <div className="mb-3 flex items-baseline gap-2">
        <span className="font-placa text-xl font-bold text-apagado" aria-hidden>
          {numero}.
        </span>
        <h3 className="font-placa text-xl font-bold">{titulo}</h3>
        {detalhe && <span className="text-sm text-apagado">{detalhe}</span>}
      </div>
      {children}
    </section>
  );
}

function Segmento({
  ativo,
  onClick,
  children,
}: {
  ativo: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={ativo}
      onClick={onClick}
      className={`rounded-md px-3 py-1.5 text-sm font-semibold ${ativo ? "bg-asfalto text-esmalte" : "text-apagado hover:text-asfalto"}`}
    >
      {children}
    </button>
  );
}

function CartaoModo({
  ativo,
  onClick,
  titulo,
  texto,
}: {
  ativo: boolean;
  onClick: () => void;
  titulo: string;
  texto: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={ativo}
      onClick={onClick}
      className={`rounded-lg border-2 p-3 text-left ${ativo ? "border-placa bg-placa-claro/50" : "border-concreto bg-white hover:border-asfalto"}`}
    >
      <span className="block font-placa text-lg font-bold">{titulo}</span>
      <span className="block text-xs text-apagado">{texto}</span>
    </button>
  );
}
