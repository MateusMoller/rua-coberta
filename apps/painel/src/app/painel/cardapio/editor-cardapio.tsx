"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, useTransition } from "react";
import { formatarReais } from "@/lib/pedidos/tipos";
import { regraDoGrupo } from "@/lib/cardapio/operacoes";
import { melhorPromo } from "@/lib/cardapio/promos";
import { dataSP, descreverPausa, estaPausado, type OpcaoPausa } from "@/lib/cardapio/tempo";
import type { Cardapio, Categoria, ItemCardapio, Promo } from "@/lib/cardapio/tipos";
import {
  alternarAtivoAcao,
  criarCategoriaAcao,
  excluirCategoriaAcao,
  moverCategoriaAcao,
  pausarItemAcao,
  renomearCategoriaAcao,
  salvarItemAcao,
  excluirItemAcao,
  type ResultadoCardapio,
} from "./actions";
import { Folha } from "./folha";
import { FormItem } from "./form-item";
import { Interruptor } from "./interruptor";

type Edicao = { item: ItemCardapio | null; categoriaId: string | null };

export function EditorCardapio({ inicial, geradoEm }: { inicial: Cardapio; geradoEm: number }) {
  const [cardapio, setCardapio] = useState(inicial);
  const [agora, setAgora] = useState(geradoEm);
  const [edicao, setEdicao] = useState<Edicao | null>(null);
  const [categoriaEmEdicao, setCategoriaEmEdicao] = useState<Categoria | "nova" | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();

  // Relógio para saber quando uma pausa terminou.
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

  function rodar(acao: () => Promise<ResultadoCardapio>, sucesso?: string) {
    iniciar(async () => {
      const r = await acao();
      if (r.ok) {
        setCardapio(r.cardapio);
        setErro(null);
        if (sucesso) setAviso(sucesso);
      } else {
        setErro(r.erro);
      }
    });
  }

  const secoes = useMemo(() => {
    const s = cardapio.categorias.map((cat) => ({
      categoria: cat as Categoria | null,
      itens: cardapio.itens.filter((i) => i.categoriaId === cat.id),
    }));
    const semCategoria = cardapio.itens.filter((i) => i.categoriaId === null);
    if (semCategoria.length > 0) s.push({ categoria: null, itens: semCategoria });
    return s;
  }, [cardapio]);

  const total = cardapio.itens.length;
  const pausados = cardapio.itens.filter((i) => i.ativo && estaPausado(i, agora)).length;
  const foraDoCardapio = cardapio.itens.filter((i) => !i.ativo).length;
  const aVenda = total - pausados - foraDoCardapio;

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-placa text-4xl font-bold leading-none">Cardápio</h1>
          <p className="mt-1.5 text-apagado">
            {total === 0
              ? "O que a atendente do WhatsApp pode oferecer."
              : [
                  `${aVenda} à venda`,
                  pausados > 0 && `${pausados} ${pausados === 1 ? "pausado" : "pausados"}`,
                  foraDoCardapio > 0 && `${foraDoCardapio} fora do cardápio`,
                ]
                  .filter(Boolean)
                  .join(", ")}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setCategoriaEmEdicao("nova")}
            className="rounded-md px-3 py-2 text-sm font-semibold hover:bg-esmalte"
          >
            Nova categoria
          </button>
          <button
            type="button"
            onClick={() => setEdicao({ item: null, categoriaId: cardapio.categorias[0]?.id ?? null })}
            className="rounded-md bg-placa px-4 py-2 font-placa text-lg font-semibold tracking-wide text-esmalte hover:bg-placa-escura"
          >
            Novo item
          </button>
        </div>
      </div>

      {erro && (
        <div
          role="alert"
          className="mt-4 flex items-start justify-between gap-3 border-l-4 border-alerta bg-alerta/5 px-3 py-2"
        >
          <p className="whitespace-pre-line text-sm text-alerta">{erro}</p>
          <button type="button" onClick={() => setErro(null)} className="text-sm font-semibold text-alerta">
            Ok
          </button>
        </div>
      )}

      {cardapio.categorias.length === 0 && total === 0 ? (
        <div className="mt-10 rounded-xl border-2 border-dashed border-concreto bg-esmalte px-6 py-12 text-center">
          <p className="font-placa text-2xl font-bold">Seu cardápio está vazio</p>
          <p className="mx-auto mt-1 max-w-md text-apagado">
            Comece criando uma categoria, como Pizzas, Lanches ou Bebidas. Depois adicione os itens dentro
            dela.
          </p>
          <button
            type="button"
            onClick={() => setCategoriaEmEdicao("nova")}
            className="mt-5 rounded-md bg-placa px-4 py-2 font-placa text-lg font-semibold text-esmalte hover:bg-placa-escura"
          >
            Criar a primeira categoria
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {secoes.map(({ categoria, itens }, indice) => (
            <section
              key={categoria?.id ?? "sem-categoria"}
              aria-labelledby={`cat-${categoria?.id ?? "sem"}`}
              className="rounded-xl border-2 border-concreto bg-esmalte"
            >
              <header className="flex items-center justify-between gap-2 border-b-2 border-calcada px-4 py-3">
                <div className="flex items-baseline gap-3">
                  <h2 id={`cat-${categoria?.id ?? "sem"}`} className="font-placa text-2xl font-bold">
                    {categoria?.nome ?? "Sem categoria"}
                  </h2>
                  <span className="text-sm text-apagado">
                    {itens.length} {itens.length === 1 ? "item" : "itens"}
                  </span>
                </div>
                {categoria && (
                  <MenuCategoria
                    categoria={categoria}
                    podeSubir={indice > 0}
                    podeDescer={indice < cardapio.categorias.length - 1}
                    temItens={itens.length > 0}
                    ocupado={ocupado}
                    onMover={(d) => rodar(() => moverCategoriaAcao(categoria.id, d))}
                    onRenomear={() => setCategoriaEmEdicao(categoria)}
                    onExcluir={() =>
                      rodar(() => excluirCategoriaAcao(categoria.id), `${categoria.nome} excluída`)
                    }
                  />
                )}
              </header>

              {itens.length === 0 ? (
                <p className="px-4 py-5 text-sm text-apagado">Nenhum item nesta categoria ainda.</p>
              ) : (
                <ul className="divide-y-2 divide-calcada">
                  {itens.map((item) => (
                    <LinhaItem
                      key={item.id}
                      item={item}
                      promos={cardapio.promos}
                      agora={agora}
                      ocupado={ocupado}
                      onEditar={() => setEdicao({ item, categoriaId: item.categoriaId })}
                      onAtivo={(ativo) =>
                        rodar(
                          () => alternarAtivoAcao(item.id, ativo),
                          ativo ? `${item.nome} voltou ao cardápio` : `${item.nome} saiu do cardápio`,
                        )
                      }
                      onPausa={(opcao, data) =>
                        rodar(
                          () => pausarItemAcao(item.id, opcao, data),
                          opcao === "voltar" ? `${item.nome} voltou a ser vendido` : `${item.nome} pausado`,
                        )
                      }
                    />
                  ))}
                </ul>
              )}

              {categoria && (
                <div className="border-t-2 border-calcada px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => setEdicao({ item: null, categoriaId: categoria.id })}
                    className="text-sm font-semibold text-placa hover:underline"
                  >
                    + Adicionar item em {categoria.nome}
                  </button>
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      <Folha
        aberta={edicao !== null}
        onFechar={() => setEdicao(null)}
        titulo={edicao?.item ? `Editar ${edicao.item.nome}` : "Novo item"}
      >
        {edicao && (
          <FormItem
            key={edicao.item?.id ?? "novo"}
            item={edicao.item}
            categoriaInicial={edicao.categoriaId}
            categorias={cardapio.categorias}
            onCancelar={() => setEdicao(null)}
            onSalvar={async (entrada) => {
              const r = await salvarItemAcao(entrada);
              if (r.ok) {
                setCardapio(r.cardapio);
                setEdicao(null);
                setAviso(edicao.item ? "Item salvo" : "Item adicionado ao cardápio");
              }
              return r;
            }}
            onExcluir={
              edicao.item
                ? async () => {
                    const r = await excluirItemAcao(edicao.item!.id);
                    if (r.ok) {
                      setCardapio(r.cardapio);
                      setEdicao(null);
                      setAviso("Item excluído");
                    }
                    return r;
                  }
                : undefined
            }
          />
        )}
      </Folha>

      <DialogoCategoria
        alvo={categoriaEmEdicao}
        onFechar={() => setCategoriaEmEdicao(null)}
        onSalvar={async (nome) => {
          const alvo = categoriaEmEdicao;
          const r =
            alvo === "nova" ? await criarCategoriaAcao(nome) : await renomearCategoriaAcao(alvo!.id, nome);
          if (r.ok) {
            setCardapio(r.cardapio);
            setCategoriaEmEdicao(null);
            setAviso(alvo === "nova" ? `Categoria ${nome.trim()} criada` : "Categoria renomeada");
          }
          return r;
        }}
      />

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
}

function BotaoPequeno({
  rotulo,
  descricao,
  desabilitado,
  onClick,
}: {
  rotulo: string;
  descricao?: string;
  desabilitado?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={desabilitado}
      onClick={onClick}
      aria-label={descricao}
      className="rounded-md px-2 py-1 text-sm font-semibold text-apagado hover:bg-calcada hover:text-asfalto disabled:opacity-40 disabled:hover:bg-transparent"
    >
      {rotulo}
    </button>
  );
}

// Ações da categoria guardadas num menu: a lista fica limpa e as ações aparecem quando precisa.
function MenuCategoria({
  categoria,
  podeSubir,
  podeDescer,
  temItens,
  ocupado,
  onMover,
  onRenomear,
  onExcluir,
}: {
  categoria: Categoria;
  podeSubir: boolean;
  podeDescer: boolean;
  temItens: boolean;
  ocupado: boolean;
  onMover: (d: "acima" | "abaixo") => void;
  onRenomear: () => void;
  onExcluir: () => void;
}) {
  const [aberto, setAberto] = useState(false);
  const item =
    "block w-full rounded px-3 py-1.5 text-left text-sm font-semibold hover:bg-calcada disabled:opacity-40 disabled:hover:bg-transparent";
  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={aberto}
        aria-label={`Organizar ${categoria.nome}`}
        onClick={() => setAberto((v) => !v)}
        className="rounded-md px-2.5 py-1 text-sm font-semibold text-apagado hover:bg-calcada hover:text-asfalto"
      >
        Organizar
      </button>
      {aberto && (
        <div
          className="absolute right-0 z-20 mt-1 w-52 rounded-lg border-2 border-concreto bg-white p-1.5 shadow-xl"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("[data-fecha]")) setAberto(false);
          }}
        >
          <button
            type="button"
            data-fecha
            disabled={!podeSubir || ocupado}
            onClick={() => onMover("acima")}
            className={item}
          >
            Subir
          </button>
          <button
            type="button"
            data-fecha
            disabled={!podeDescer || ocupado}
            onClick={() => onMover("abaixo")}
            className={item}
          >
            Descer
          </button>
          <button type="button" data-fecha onClick={onRenomear} className={item}>
            Renomear
          </button>
          <div className="mt-1 border-t-2 border-calcada pt-1">
            <BotaoExcluirCategoria categoria={categoria} temItens={temItens} onExcluir={onExcluir} />
          </div>
        </div>
      )}
    </div>
  );
}

function BotaoExcluirCategoria({
  categoria,
  temItens,
  onExcluir,
}: {
  categoria: Categoria;
  temItens: boolean;
  onExcluir: () => void;
}) {
  const [confirmando, setConfirmando] = useState(false);
  if (temItens) {
    return (
      <span
        className="px-2 py-1 text-sm text-apagado/70"
        title="Mova ou exclua os itens antes de excluir a categoria"
      >
        Excluir
      </span>
    );
  }
  return confirmando ? (
    <span className="flex items-center gap-1">
      <button
        type="button"
        onClick={onExcluir}
        className="rounded-md bg-alerta px-2 py-1 text-sm font-semibold text-white"
        aria-label={`Confirmar exclusão de ${categoria.nome}`}
      >
        Excluir mesmo
      </button>
      <BotaoPequeno rotulo="Não" onClick={() => setConfirmando(false)} />
    </span>
  ) : (
    <button
      type="button"
      onClick={() => setConfirmando(true)}
      className="rounded-md px-2 py-1 text-sm font-semibold text-alerta hover:bg-alerta/5"
    >
      Excluir
    </button>
  );
}

// ---------- linha de item ----------
function LinhaItem({
  item,
  promos,
  agora,
  ocupado,
  onEditar,
  onAtivo,
  onPausa,
}: {
  item: ItemCardapio;
  promos: Promo[];
  agora: number;
  ocupado: boolean;
  onEditar: () => void;
  onAtivo: (ativo: boolean) => void;
  onPausa: (opcao: OpcaoPausa | "voltar", data?: string) => void;
}) {
  const pausado = estaPausado(item, agora);
  const promo = melhorPromo(item, promos, dataSP(agora));
  const estado = !item.ativo ? "fora" : pausado ? "pausado" : "venda";

  return (
    <li className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start">
      <div className={`flex min-w-0 flex-1 gap-4 ${estado === "fora" ? "opacity-55" : ""}`}>
        {item.fotoUrl && (
          <div className="relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-md sm:w-24">
            <Image
              src={item.fotoUrl}
              alt={`Foto de ${item.nome}`}
              fill
              sizes="96px"
              unoptimized
              className="object-cover"
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="text-lg font-semibold leading-tight">{item.nome}</span>
            {promo ? (
              <span className="tabular-nums" title={`Promoção: ${promo.promo.titulo}`}>
                <s className="text-apagado">{formatarReais(item.precoCentavos)}</s>{" "}
                <span className="font-placa text-xl font-bold text-ok">
                  {formatarReais(promo.precoCentavos)}
                </span>{" "}
                <span className="text-xs font-semibold text-ok">promo hoje</span>
              </span>
            ) : (
              <span className="font-placa text-xl font-bold tabular-nums">
                {formatarReais(item.precoCentavos)}
              </span>
            )}
          </p>
          {item.descricao && <p className="mt-0.5 text-sm text-apagado">{item.descricao}</p>}
          {item.grupos.length > 0 && (
            <p
              className="mt-0.5 text-sm text-apagado"
              title={item.grupos.map((g) => `${g.nome} (${regraDoGrupo(g.min, g.max)})`).join("; ")}
            >
              Opções: {item.grupos.map((g) => g.nome).join(", ")}
            </p>
          )}
          {estado === "pausado" && (
            <p className="mt-1.5 text-sm">
              <span className="font-semibold text-sinal-escuro">
                Pausado {descreverPausa(item.pausadoAte!, agora)}.
              </span>{" "}
              <button
                type="button"
                disabled={ocupado}
                onClick={() => onPausa("voltar")}
                className="font-semibold text-ok underline-offset-2 hover:underline"
              >
                Voltar a vender
              </button>
            </p>
          )}
          {estado === "fora" && <p className="mt-1.5 text-sm font-semibold text-apagado">Fora do cardápio</p>}
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2">
        {estado === "venda" && <MenuPausa agora={agora} ocupado={ocupado} onPausa={onPausa} />}
        <Interruptor
          ligado={item.ativo}
          desabilitado={ocupado}
          rotulo={`${item.nome} à venda`}
          mostrarTexto={false}
          onMudar={(v) => onAtivo(v)}
        />
        <button
          type="button"
          onClick={onEditar}
          className="rounded-md border-2 border-concreto px-3 py-1 text-sm font-semibold hover:border-asfalto"
        >
          Editar
        </button>
      </div>
    </li>
  );
}

function MenuPausa({
  agora,
  ocupado,
  onPausa,
}: {
  agora: number;
  ocupado: boolean;
  onPausa: (opcao: OpcaoPausa, data?: string) => void;
}) {
  const [aberto, setAberto] = useState(false);
  const [data, setData] = useState("");
  const hoje = dataSP(agora);

  function escolher(opcao: OpcaoPausa, d?: string) {
    onPausa(opcao, d);
    setAberto(false);
  }

  return (
    <div className="relative">
      <button
        type="button"
        disabled={ocupado}
        aria-expanded={aberto}
        onClick={() => setAberto((v) => !v)}
        className="rounded-md px-2.5 py-1 text-sm font-semibold text-apagado hover:bg-calcada hover:text-asfalto"
      >
        Pausar
      </button>
      {aberto && (
        <div className="absolute right-0 z-20 mt-1 w-64 rounded-lg border-2 border-concreto bg-white p-2 shadow-xl">
          <p className="px-2 pb-1 text-xs text-apagado">O item some do WhatsApp até:</p>
          <button
            type="button"
            onClick={() => escolher("hoje")}
            className="block w-full rounded px-2 py-1.5 text-left text-sm font-semibold hover:bg-calcada"
          >
            O fim de hoje
          </button>
          <button
            type="button"
            onClick={() => escolher("amanha")}
            className="block w-full rounded px-2 py-1.5 text-left text-sm font-semibold hover:bg-calcada"
          >
            O fim de amanhã
          </button>
          <div className="mt-1 border-t-2 border-calcada px-2 pt-2">
            <label className="text-xs font-semibold text-apagado" htmlFor="pausa-data">
              O fim de um dia
            </label>
            <div className="mt-1 flex gap-1.5">
              <input
                id="pausa-data"
                type="date"
                min={hoje}
                value={data}
                onChange={(e) => setData(e.target.value)}
                className="min-w-0 flex-1 rounded border-2 border-concreto px-1.5 py-1 text-sm"
              />
              <button
                type="button"
                disabled={!data}
                onClick={() => escolher("data", data)}
                className="rounded bg-sinal px-2 text-sm font-semibold text-asfalto disabled:opacity-50"
              >
                Pausar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- categoria ----------
function DialogoCategoria({
  alvo,
  onFechar,
  onSalvar,
}: {
  alvo: Categoria | "nova" | null;
  onFechar: () => void;
  onSalvar: (nome: string) => Promise<ResultadoCardapio>;
}) {
  return (
    <Folha
      aberta={alvo !== null}
      onFechar={onFechar}
      titulo={alvo === "nova" ? "Nova categoria" : "Renomear categoria"}
      tipo="central"
    >
      {alvo !== null && (
        <FormCategoria
          key={alvo === "nova" ? "nova" : alvo.id}
          nomeInicial={alvo === "nova" ? "" : alvo.nome}
          onSalvar={onSalvar}
          onFechar={onFechar}
        />
      )}
    </Folha>
  );
}

function FormCategoria({
  nomeInicial,
  onSalvar,
  onFechar,
}: {
  nomeInicial: string;
  onSalvar: (nome: string) => Promise<ResultadoCardapio>;
  onFechar: () => void;
}) {
  const [nome, setNome] = useState(nomeInicial);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();

  return (
    <form
      className="space-y-4 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        iniciar(async () => {
          const r = await onSalvar(nome);
          if (!r.ok) setErro(r.erro);
        });
      }}
    >
      <div>
        <label htmlFor="nome-categoria" className="block text-sm font-semibold">
          Nome da categoria
        </label>
        <input
          id="nome-categoria"
          data-autofocus
          value={nome}
          maxLength={40}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Pizzas, Lanches, Bebidas…"
          className="mt-1.5 block w-full rounded-md border-2 border-concreto bg-white px-3 py-2 focus:border-placa focus:outline-none"
        />
      </div>
      {erro && (
        <p role="alert" className="text-sm text-alerta">
          {erro}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onFechar}
          className="rounded-md px-3 py-2 text-sm font-semibold hover:bg-calcada"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={salvando}
          className="rounded-md bg-placa px-4 py-2 text-sm font-semibold text-esmalte disabled:opacity-60"
        >
          {salvando ? "Salvando…" : nomeInicial ? "Salvar nome" : "Criar categoria"}
        </button>
      </div>
    </form>
  );
}
