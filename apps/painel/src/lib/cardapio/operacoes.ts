import { reaisParaCentavos } from "./dinheiro";
import { partesDaUrlFoto } from "./foto";
import type { Cardapio, Categoria, GrupoOpcao, ItemCardapio, Opcao } from "./tipos";

// Regras do cardápio. Funções puras: recebem o cardápio atual e devolvem um novo.
// Tudo que vem do navegador é tratado como desconhecido e validado aqui.

export class ErroCardapio extends Error {}

export type GerarId = () => string;

// ---------- entrada do formulário de item ----------
export interface EntradaOpcao {
  id?: string;
  nome: string;
  precoExtra: string; // texto em reais
  ativo: boolean;
}
export interface EntradaGrupo {
  id?: string;
  nome: string;
  min: number;
  max: number;
  opcoes: EntradaOpcao[];
}
export interface EntradaItem {
  id?: string;
  categoriaId: string | null;
  nome: string;
  descricao: string;
  preco: string; // texto em reais
  fotoUrl: string | null;
  tags: string[];
  ativo: boolean;
  grupos: EntradaGrupo[];
}

const texto = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const inteiro = (v: unknown) => (typeof v === "number" && Number.isInteger(v) ? v : NaN);
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const registro = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" ? (v as Record<string, unknown>) : {};

export function normalizarTag(tag: string): string {
  return tag
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30);
}

// Texto da regra de um grupo, para o restaurante entender o que o cliente vai poder escolher.
export function regraDoGrupo(min: number, max: number): string {
  if (min === 0) return max === 1 ? "opcional, até 1" : `opcional, até ${max}`;
  if (min === max) return `obrigatório, escolher ${min}`;
  return `obrigatório, de ${min} a ${max}`;
}

// Valida a entrada do formulário e monta o item. Devolve a lista de problemas, em português, se houver.
export function montarItem(
  bruto: unknown,
  cardapio: Cardapio,
  gerarId: GerarId,
): { item: ItemCardapio } | { erros: string[] } {
  const e = registro(bruto);
  const erros: string[] = [];
  const existente = typeof e.id === "string" ? cardapio.itens.find((i) => i.id === e.id) : undefined;
  if (typeof e.id === "string" && !existente)
    throw new ErroCardapio("Esse item não existe mais no seu cardápio.");

  const nome = texto(e.nome);
  if (!nome) erros.push("Dê um nome ao item.");
  else if (nome.length > 80) erros.push("O nome do item pode ter até 80 caracteres.");

  const descricao = texto(e.descricao);
  if (descricao.length > 300) erros.push("A descrição pode ter até 300 caracteres.");

  const preco = reaisParaCentavos(texto(e.preco));
  if (preco === null) erros.push("Preço: use um valor como 52,00.");
  else if (preco === 0) erros.push("O preço precisa ser maior que zero.");

  // A foto precisa ser uma foto enviada por ESTE restaurante (o endereço leva o id do dono).
  let fotoUrl: string | null = null;
  if (typeof e.fotoUrl === "string" && e.fotoUrl) {
    if (partesDaUrlFoto(e.fotoUrl)?.restauranteId !== cardapio.restauranteId)
      erros.push("Foto inválida. Envie a foto de novo.");
    else fotoUrl = e.fotoUrl;
  }

  let categoriaId: string | null = null;
  if (typeof e.categoriaId === "string" && e.categoriaId) {
    if (!cardapio.categorias.some((c) => c.id === e.categoriaId))
      erros.push("Escolha uma categoria do seu cardápio.");
    else categoriaId = e.categoriaId;
  }

  const tags = [
    ...new Set(
      lista(e.tags)
        .map((t) => normalizarTag(texto(t)))
        .filter(Boolean),
    ),
  ];
  if (tags.length > 10) erros.push("Use no máximo 10 etiquetas.");

  const gruposBrutos = lista(e.grupos);
  if (gruposBrutos.length > 10) erros.push("Use no máximo 10 grupos de opção por item.");

  const grupos: GrupoOpcao[] = gruposBrutos.map((gb, gi) => {
    const g = registro(gb);
    const anterior = existente?.grupos.find((x) => x.id === g.id);
    const nomeGrupo = texto(g.nome);
    const rotulo = nomeGrupo || `Grupo ${gi + 1}`;
    if (!nomeGrupo) erros.push(`Grupo ${gi + 1}: dê um nome, como Tamanho ou Borda.`);

    const opcoes: Opcao[] = lista(g.opcoes).map((ob, oi) => {
      const o = registro(ob);
      const nomeOpcao = texto(o.nome);
      if (!nomeOpcao) erros.push(`${rotulo}: a opção ${oi + 1} está sem nome.`);
      const extra = texto(o.precoExtra) === "" ? 0 : reaisParaCentavos(texto(o.precoExtra));
      if (extra === null)
        erros.push(`${rotulo}: preço extra de "${nomeOpcao || oi + 1}" inválido (use 8,00 ou deixe vazio).`);
      const anteriorOpcao = anterior?.opcoes.find((x) => x.id === o.id);
      return {
        id: anteriorOpcao?.id ?? gerarId(),
        nome: nomeOpcao.slice(0, 60),
        precoExtraCentavos: extra ?? 0,
        ativo: o.ativo !== false,
      };
    });

    const min = inteiro(g.min);
    const max = inteiro(g.max);
    const ativas = opcoes.filter((o) => o.ativo).length;
    if (opcoes.length === 0) erros.push(`${rotulo}: adicione pelo menos uma opção.`);
    if (Number.isNaN(min) || Number.isNaN(max) || min < 0 || max < 1) {
      erros.push(`${rotulo}: mínimo deve ser 0 ou mais e máximo 1 ou mais.`);
    } else {
      if (min > max) erros.push(`${rotulo}: o mínimo não pode ser maior que o máximo.`);
      if (opcoes.length > 0 && max > opcoes.length) {
        erros.push(`${rotulo}: o máximo (${max}) é maior que o número de opções (${opcoes.length}).`);
      }
      if (min > ativas)
        erros.push(`${rotulo}: é obrigatório escolher ${min}, mas só há ${ativas} opção(ões) à venda.`);
    }

    return { id: anterior?.id ?? gerarId(), nome: nomeGrupo.slice(0, 40), min, max, opcoes };
  });

  if (erros.length > 0) return { erros };
  return {
    item: {
      id: existente?.id ?? gerarId(),
      categoriaId,
      nome,
      descricao: descricao || null,
      precoCentavos: preco!,
      fotoUrl,
      tags,
      ativo: e.ativo !== false,
      pausadoAte: existente?.pausadoAte ?? null,
      grupos,
    },
  };
}

// ---------- operações ----------
const tocar = (c: Cardapio, mudancas: Partial<Cardapio>): Cardapio => ({
  ...c,
  ...mudancas,
  atualizadoEm: new Date().toISOString(),
});

function acharItem(c: Cardapio, itemId: unknown): ItemCardapio {
  const item = c.itens.find((i) => i.id === itemId);
  if (!item) throw new ErroCardapio("Esse item não existe mais no seu cardápio.");
  return item;
}

function nomeCategoria(c: Cardapio, nomeBruto: unknown, ignorarId?: string): string {
  const nome = texto(nomeBruto);
  if (!nome) throw new ErroCardapio("Dê um nome à categoria, como Pizzas ou Bebidas.");
  if (nome.length > 40) throw new ErroCardapio("O nome da categoria pode ter até 40 caracteres.");
  const repetida = c.categorias.some(
    (k) => k.id !== ignorarId && k.nome.localeCompare(nome, "pt-BR", { sensitivity: "base" }) === 0,
  );
  if (repetida) throw new ErroCardapio(`Já existe a categoria ${nome}.`);
  return nome;
}

export function criarCategoria(c: Cardapio, nome: unknown, gerarId: GerarId): Cardapio {
  if (c.categorias.length >= 30) throw new ErroCardapio("Limite de 30 categorias.");
  const nova: Categoria = { id: gerarId(), nome: nomeCategoria(c, nome) };
  return tocar(c, { categorias: [...c.categorias, nova] });
}

export function renomearCategoria(c: Cardapio, id: unknown, nome: unknown): Cardapio {
  const cat = c.categorias.find((k) => k.id === id);
  if (!cat) throw new ErroCardapio("Essa categoria não existe mais.");
  const novoNome = nomeCategoria(c, nome, cat.id);
  return tocar(c, { categorias: c.categorias.map((k) => (k.id === cat.id ? { ...k, nome: novoNome } : k)) });
}

export function moverCategoria(c: Cardapio, id: unknown, direcao: unknown): Cardapio {
  const i = c.categorias.findIndex((k) => k.id === id);
  if (i < 0) throw new ErroCardapio("Essa categoria não existe mais.");
  const j = direcao === "acima" ? i - 1 : direcao === "abaixo" ? i + 1 : -1;
  if (j < 0 || j >= c.categorias.length) return c;
  const categorias = [...c.categorias];
  [categorias[i], categorias[j]] = [categorias[j]!, categorias[i]!];
  return tocar(c, { categorias });
}

export function excluirCategoria(c: Cardapio, id: unknown): Cardapio {
  const cat = c.categorias.find((k) => k.id === id);
  if (!cat) throw new ErroCardapio("Essa categoria não existe mais.");
  const qtd = c.itens.filter((i) => i.categoriaId === cat.id).length;
  if (qtd > 0)
    throw new ErroCardapio(`${cat.nome} ainda tem ${qtd} item(ns). Mova ou exclua os itens antes.`);
  return tocar(c, { categorias: c.categorias.filter((k) => k.id !== cat.id) });
}

export function salvarItem(c: Cardapio, entrada: unknown, gerarId: GerarId): Cardapio {
  const r = montarItem(entrada, c, gerarId);
  if ("erros" in r) throw new ErroCardapio(r.erros.join("\n"));
  const existe = c.itens.some((i) => i.id === r.item.id);
  if (!existe && c.itens.length >= 300) throw new ErroCardapio("Limite de 300 itens no cardápio.");
  const itens = existe ? c.itens.map((i) => (i.id === r.item.id ? r.item : i)) : [...c.itens, r.item];
  return tocar(c, { itens });
}

export function alternarAtivo(c: Cardapio, itemId: unknown, ativo: unknown): Cardapio {
  const item = acharItem(c, itemId);
  if (typeof ativo !== "boolean") throw new ErroCardapio("Pedido inválido.");
  return tocar(c, { itens: c.itens.map((i) => (i.id === item.id ? { ...i, ativo } : i)) });
}

export function definirPausa(c: Cardapio, itemId: unknown, pausadoAte: string | null): Cardapio {
  const item = acharItem(c, itemId);
  return tocar(c, { itens: c.itens.map((i) => (i.id === item.id ? { ...i, pausadoAte } : i)) });
}

export function excluirItem(c: Cardapio, itemId: unknown): Cardapio {
  const item = acharItem(c, itemId);
  // O item sai também das promoções (no banco: item_id on delete).
  return tocar(c, {
    itens: c.itens.filter((i) => i.id !== item.id),
    promos: c.promos.map((p) => ({ ...p, itemIds: p.itemIds.filter((id) => id !== item.id) })),
  });
}
