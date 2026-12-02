"use client";

import { useState, useTransition } from "react";
import { formatarReais } from "@/lib/pedidos/tipos";
import { centavosParaTexto, reaisParaCentavos } from "@/lib/cardapio/dinheiro";
import { normalizarTag, regraDoGrupo, type EntradaItem } from "@/lib/cardapio/operacoes";
import { TAGS_SUGERIDAS, type Categoria, type ItemCardapio } from "@/lib/cardapio/tipos";
import type { ResultadoCardapio } from "./actions";
import { CampoFoto } from "./campo-foto";
import { Interruptor } from "./interruptor";

// Linhas do formulário levam uma "chave" só para o React; ela não vai para o servidor.
type OpcaoForm = { chave: string; id?: string; nome: string; precoExtra: string; ativo: boolean };
type GrupoForm = { chave: string; id?: string; nome: string; min: number; max: number; opcoes: OpcaoForm[] };

const novaChave = () => crypto.randomUUID();

function gruposDoItem(item: ItemCardapio | null): GrupoForm[] {
  return (item?.grupos ?? []).map((g) => ({
    chave: g.id,
    id: g.id,
    nome: g.nome,
    min: g.min,
    max: g.max,
    opcoes: g.opcoes.map((o) => ({
      chave: o.id,
      id: o.id,
      nome: o.nome,
      precoExtra: o.precoExtraCentavos ? centavosParaTexto(o.precoExtraCentavos) : "",
      ativo: o.ativo,
    })),
  }));
}

const campo =
  "mt-1.5 block w-full rounded-md border-2 border-concreto bg-white px-3 py-2 focus:border-placa focus:outline-none";
const rotulo = "block text-sm font-semibold";

export function FormItem({
  item,
  categoriaInicial,
  categorias,
  onCancelar,
  onSalvar,
  onExcluir,
}: {
  item: ItemCardapio | null;
  categoriaInicial: string | null;
  categorias: Categoria[];
  onCancelar: () => void;
  onSalvar: (entrada: EntradaItem) => Promise<ResultadoCardapio>;
  onExcluir?: () => Promise<ResultadoCardapio>;
}) {
  const [nome, setNome] = useState(item?.nome ?? "");
  const [descricao, setDescricao] = useState(item?.descricao ?? "");
  const [categoriaId, setCategoriaId] = useState(categoriaInicial ?? "");
  const [preco, setPreco] = useState(item ? centavosParaTexto(item.precoCentavos) : "");
  const [fotoUrl, setFotoUrl] = useState(item?.fotoUrl ?? null);
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const [tags, setTags] = useState<string[]>(item?.tags ?? []);
  const [novaTag, setNovaTag] = useState("");
  const [ativo, setAtivo] = useState(item?.ativo ?? true);
  const [grupos, setGrupos] = useState<GrupoForm[]>(() => gruposDoItem(item));
  const [erros, setErros] = useState<string[]>([]);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const [ocupado, iniciar] = useTransition();

  const precoCentavos = reaisParaCentavos(preco);

  function alternarTag(tag: string) {
    setTags((t) => (t.includes(tag) ? t.filter((x) => x !== tag) : [...t, tag]));
  }
  function adicionarTag() {
    const t = normalizarTag(novaTag);
    if (t && !tags.includes(t)) setTags([...tags, t]);
    setNovaTag("");
  }

  function mudarGrupo(chave: string, mudanca: Partial<GrupoForm>) {
    setGrupos((gs) => gs.map((g) => (g.chave === chave ? { ...g, ...mudanca } : g)));
  }
  function mudarOpcao(grupo: string, opcao: string, mudanca: Partial<OpcaoForm>) {
    setGrupos((gs) =>
      gs.map((g) =>
        g.chave === grupo
          ? { ...g, opcoes: g.opcoes.map((o) => (o.chave === opcao ? { ...o, ...mudanca } : o)) }
          : g,
      ),
    );
  }
  function adicionarGrupo() {
    setGrupos((gs) => [
      ...gs,
      {
        chave: novaChave(),
        nome: "",
        min: 1,
        max: 1,
        opcoes: [{ chave: novaChave(), nome: "", precoExtra: "", ativo: true }],
      },
    ]);
  }

  function enviar() {
    const entrada: EntradaItem = {
      id: item?.id,
      categoriaId: categoriaId || null,
      nome,
      descricao,
      preco,
      fotoUrl,
      tags,
      ativo,
      grupos: grupos.map(({ id, nome, min, max, opcoes }) => ({
        id,
        nome,
        min,
        max,
        opcoes: opcoes.map(({ id, nome, precoExtra, ativo }) => ({ id, nome, precoExtra, ativo })),
      })),
    };
    iniciar(async () => {
      const r = await onSalvar(entrada);
      if (!r.ok) setErros(r.erro.split("\n"));
    });
  }

  function excluir() {
    if (!onExcluir) return;
    iniciar(async () => {
      const r = await onExcluir();
      if (!r.ok) setErros([r.erro]);
    });
  }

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

        <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
          <div>
            <label htmlFor="item-nome" className={rotulo}>
              Nome
            </label>
            <input
              id="item-nome"
              data-autofocus={item ? undefined : true}
              value={nome}
              maxLength={80}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Pizza margherita"
              className={campo}
            />
          </div>
          <div>
            <label htmlFor="item-preco" className={rotulo}>
              Preço (R$)
            </label>
            <input
              id="item-preco"
              inputMode="decimal"
              value={preco}
              onChange={(e) => setPreco(e.target.value)}
              placeholder="52,00"
              aria-describedby="item-preco-ajuda"
              className={`${campo} text-right font-semibold tabular-nums`}
            />
            <p id="item-preco-ajuda" className="mt-1 text-right text-xs text-apagado">
              {preco === ""
                ? "Preço base"
                : precoCentavos === null
                  ? "Valor inválido"
                  : formatarReais(precoCentavos)}
            </p>
          </div>
        </div>

        <CampoFoto fotoUrl={fotoUrl} nomeItem={nome} onMudar={setFotoUrl} onEnviando={setEnviandoFoto} />

        <div>
          <label htmlFor="item-descricao" className={rotulo}>
            Descrição{" "}
            <span className="font-normal text-apagado">(a atendente usa para explicar o prato)</span>
          </label>
          <textarea
            id="item-descricao"
            value={descricao}
            maxLength={300}
            rows={2}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Molho de tomate, mussarela, manjericão"
            className={campo}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="item-categoria" className={rotulo}>
              Categoria
            </label>
            <select
              id="item-categoria"
              value={categoriaId}
              onChange={(e) => setCategoriaId(e.target.value)}
              className={campo}
            >
              <option value="">Sem categoria</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <p className={rotulo}>Disponibilidade</p>
            <div className="mt-2.5">
              <Interruptor ligado={ativo} rotulo="Item à venda" onMudar={setAtivo} />
            </div>
          </div>
        </div>

        <fieldset>
          <legend className={rotulo}>Etiquetas</legend>
          <p className="text-xs text-apagado">
            Ajudam a atendente a responder &quot;tem opção vegana?&quot;.
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[...new Set([...TAGS_SUGERIDAS, ...tags])].map((t) => {
              const marcada = tags.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={marcada}
                  onClick={() => alternarTag(t)}
                  className={`rounded-full border-2 px-2.5 py-0.5 text-sm font-medium ${
                    marcada
                      ? "border-placa bg-placa text-esmalte"
                      : "border-concreto bg-white hover:border-asfalto"
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex max-w-xs gap-1.5">
            <input
              aria-label="Nova etiqueta"
              value={novaTag}
              maxLength={30}
              onChange={(e) => setNovaTag(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  adicionarTag();
                }
              }}
              placeholder="outra etiqueta"
              className="min-w-0 flex-1 rounded-md border-2 border-concreto bg-white px-2 py-1 text-sm focus:border-placa focus:outline-none"
            />
            <button
              type="button"
              onClick={adicionarTag}
              className="rounded-md border-2 border-concreto px-2 text-sm font-semibold hover:border-asfalto"
            >
              Adicionar
            </button>
          </div>
        </fieldset>

        <section aria-labelledby="titulo-grupos">
          <div className="flex items-baseline justify-between gap-3">
            <h3 id="titulo-grupos" className="font-placa text-xl font-bold">
              Opções do cliente
            </h3>
            <span className="text-xs text-apagado">Tamanho, borda, ponto da carne, adicionais…</span>
          </div>
          {grupos.length === 0 && (
            <p className="mt-1 text-sm text-apagado">Sem opções: o cliente pede o item como está.</p>
          )}

          <div className="mt-3 space-y-4">
            {grupos.map((g, gi) => (
              <fieldset key={g.chave} className="rounded-lg border-2 border-concreto bg-white p-3">
                <legend className="sr-only">Grupo {gi + 1}</legend>
                <div className="flex flex-wrap items-end gap-3">
                  <div className="min-w-40 flex-1">
                    <label htmlFor={`g-nome-${g.chave}`} className="block text-xs font-semibold text-apagado">
                      Nome do grupo
                    </label>
                    <input
                      id={`g-nome-${g.chave}`}
                      value={g.nome}
                      maxLength={40}
                      onChange={(e) => mudarGrupo(g.chave, { nome: e.target.value })}
                      placeholder="Tamanho"
                      className="mt-1 block w-full rounded-md border-2 border-concreto px-2 py-1.5 font-semibold focus:border-placa focus:outline-none"
                    />
                  </div>
                  <NumeroPequeno
                    id={`g-min-${g.chave}`}
                    rotulo="Mínimo"
                    valor={g.min}
                    min={0}
                    onMudar={(v) => mudarGrupo(g.chave, { min: v })}
                  />
                  <NumeroPequeno
                    id={`g-max-${g.chave}`}
                    rotulo="Máximo"
                    valor={g.max}
                    min={1}
                    onMudar={(v) => mudarGrupo(g.chave, { max: v })}
                  />
                  <button
                    type="button"
                    onClick={() => setGrupos((gs) => gs.filter((x) => x.chave !== g.chave))}
                    className="rounded-md px-2 py-1.5 text-sm font-semibold text-alerta hover:bg-alerta/5"
                  >
                    Remover grupo
                  </button>
                </div>
                <p className="mt-1.5 text-xs font-medium text-placa">
                  {g.max >= 1 && g.min >= 0 && g.min <= g.max
                    ? `Cliente: ${regraDoGrupo(g.min, g.max)}`
                    : "Ajuste mínimo e máximo"}
                </p>

                <ul className="mt-2 space-y-1.5">
                  {g.opcoes.map((o, oi) => (
                    <li key={o.chave} className="flex flex-wrap items-center gap-2">
                      <input
                        aria-label={`Opção ${oi + 1} de ${g.nome || `grupo ${gi + 1}`}`}
                        value={o.nome}
                        maxLength={60}
                        onChange={(e) => mudarOpcao(g.chave, o.chave, { nome: e.target.value })}
                        placeholder={oi === 0 ? "Grande" : "Opção"}
                        className={`min-w-32 flex-1 rounded-md border-2 border-concreto px-2 py-1 text-sm focus:border-placa focus:outline-none ${o.ativo ? "" : "text-apagado line-through"}`}
                      />
                      <div className="flex items-center gap-1">
                        <span className="text-sm text-apagado">+ R$</span>
                        <input
                          aria-label={`Preço extra de ${o.nome || `opção ${oi + 1}`}`}
                          inputMode="decimal"
                          value={o.precoExtra}
                          onChange={(e) => mudarOpcao(g.chave, o.chave, { precoExtra: e.target.value })}
                          placeholder="0,00"
                          className="w-20 rounded-md border-2 border-concreto px-2 py-1 text-right text-sm tabular-nums focus:border-placa focus:outline-none"
                        />
                      </div>
                      <label className="flex items-center gap-1 text-sm">
                        <input
                          type="checkbox"
                          checked={o.ativo}
                          onChange={(e) => mudarOpcao(g.chave, o.chave, { ativo: e.target.checked })}
                          className="size-4 accent-ok"
                        />
                        à venda
                      </label>
                      <button
                        type="button"
                        aria-label={`Remover ${o.nome || `opção ${oi + 1}`}`}
                        onClick={() =>
                          mudarGrupo(g.chave, { opcoes: g.opcoes.filter((x) => x.chave !== o.chave) })
                        }
                        className="rounded px-1.5 text-lg leading-none text-apagado hover:bg-calcada hover:text-alerta"
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() =>
                    mudarGrupo(g.chave, {
                      opcoes: [...g.opcoes, { chave: novaChave(), nome: "", precoExtra: "", ativo: true }],
                    })
                  }
                  className="mt-2 text-sm font-semibold text-placa hover:underline"
                >
                  + Opção
                </button>
              </fieldset>
            ))}
          </div>

          <button
            type="button"
            onClick={adicionarGrupo}
            className="mt-3 rounded-md border-2 border-dashed border-concreto px-3 py-2 text-sm font-semibold hover:border-asfalto"
          >
            + Grupo de opções
          </button>
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-concreto bg-esmalte px-5 py-3">
        <div>
          {onExcluir &&
            (confirmandoExclusao ? (
              <span className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={excluir}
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
              <button
                type="button"
                onClick={() => setConfirmandoExclusao(true)}
                className="rounded-md px-2 py-2 text-sm font-semibold text-alerta hover:bg-alerta/5"
              >
                Excluir item
              </button>
            ))}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onCancelar}
            className="rounded-md px-3 py-2 text-sm font-semibold hover:bg-calcada"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={ocupado || enviandoFoto}
            className="rounded-md bg-placa px-5 py-2 font-placa text-lg font-semibold tracking-wide text-esmalte hover:bg-placa-escura disabled:opacity-60"
          >
            {enviandoFoto
              ? "Enviando foto…"
              : ocupado
                ? "Salvando…"
                : item
                  ? "Salvar item"
                  : "Adicionar ao cardápio"}
          </button>
        </div>
      </div>
    </form>
  );
}

function NumeroPequeno({
  id,
  rotulo: texto,
  valor,
  min,
  onMudar,
}: {
  id: string;
  rotulo: string;
  valor: number;
  min: number;
  onMudar: (v: number) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-apagado">
        {texto}
      </label>
      <input
        id={id}
        type="number"
        min={min}
        max={20}
        value={valor}
        onChange={(e) => onMudar(e.target.value === "" ? min : Math.trunc(Number(e.target.value)))}
        className="mt-1 block w-16 rounded-md border-2 border-concreto px-2 py-1.5 text-center tabular-nums focus:border-placa focus:outline-none"
      />
    </div>
  );
}
