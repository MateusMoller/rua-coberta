import { formatarReais } from "@/lib/pedidos/tipos";
import { reaisParaCentavos } from "./dinheiro";
import { ErroCardapio, type GerarId } from "./operacoes";
import { somarDias } from "./tempo";
import type { AgendaPromo, Cardapio, DescontoPromo, ItemCardapio, Promo } from "./tipos";

// Promoções programadas. Funções puras; datas em AAAA-MM-DD no fuso de São Paulo.
// Regra de preço: o desconto vale sobre o preço base do item; se duas promoções valem no mesmo dia
// para o mesmo item, vale a de MENOR preço (a melhor para o cliente). O preço é sempre calculado aqui,
// nunca digitado no item, e na Fase 5 é o que adicionar_item grava como retrato no pedido.

export const DIAS_SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"] as const;
export const DIAS_CURTOS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;
export const ORDEM_SEMANA = [1, 2, 3, 4, 5, 6, 0] as const; // segunda primeiro, como se fala
export const ALCANCE_DIAS = 366; // programar até um ano à frente
const MAX_DATAS = 60;
const MAX_PROMOS = 100;

const DATA = /^\d{4}-\d{2}-\d{2}$/;
export function dataValida(d: unknown): d is string {
  if (typeof d !== "string" || !DATA.test(d)) return false;
  const t = Date.parse(`${d}T12:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === d; // recusa 2026-13-01 e 2027-02-29
}

export function diaDaSemana(data: string): number {
  return new Date(`${data}T12:00:00Z`).getUTCDay();
}

export const diaMes = (data: string) => `${data.slice(8, 10)}/${data.slice(5, 7)}`;

// ---------- quando vale ----------
export function agendaValeEm(a: AgendaPromo, data: string): boolean {
  if (a.tipo === "datas") return a.datas.includes(data);
  return data >= a.inicio && (a.fim === null || data <= a.fim) && a.diasSemana.includes(diaDaSemana(data));
}

export function promoValeEm(p: Promo, data: string): boolean {
  return p.ativo && p.itemIds.length > 0 && agendaValeEm(p.agenda, data);
}

// Próximos dias (a partir de "desde", inclusive) em que a agenda vale.
export function proximasDatas(a: AgendaPromo, desde: string, quantas = 5): string[] {
  if (a.tipo === "datas")
    return [...a.datas]
      .filter((d) => d >= desde)
      .sort()
      .slice(0, quantas);
  const r: string[] = [];
  let d = a.inicio > desde ? a.inicio : desde;
  const limite = somarDias(desde, ALCANCE_DIAS);
  while (r.length < quantas && d <= limite && (a.fim === null || d <= a.fim)) {
    if (a.diasSemana.includes(diaDaSemana(d))) r.push(d);
    d = somarDias(d, 1);
  }
  return r;
}

export type SituacaoPromo = "hoje" | "programada" | "encerrada" | "desligada";
export function situacaoPromo(p: Promo, hoje: string): SituacaoPromo {
  if (!p.ativo) return "desligada";
  if (agendaValeEm(p.agenda, hoje)) return "hoje";
  return proximasDatas(p.agenda, hoje, 1).length > 0 ? "programada" : "encerrada";
}

// ---------- preço ----------
export function precoPromocional(precoBase: number, d: DescontoPromo): number {
  if (d.tipo === "percentual") return Math.round((precoBase * (100 - d.percentual)) / 100); // inteiros: sem float acumulado
  return Math.min(d.precoCentavos, precoBase);
}

// Melhor promoção de um item num dia (null se nenhuma vale).
export function melhorPromo(
  item: Pick<ItemCardapio, "id" | "precoCentavos">,
  promos: Promo[],
  data: string,
): { promo: Promo; precoCentavos: number } | null {
  let melhor: { promo: Promo; precoCentavos: number } | null = null;
  for (const p of promos) {
    if (!p.itemIds.includes(item.id) || !promoValeEm(p, data)) continue;
    const preco = precoPromocional(item.precoCentavos, p.desconto);
    if (!melhor || preco < melhor.precoCentavos) melhor = { promo: p, precoCentavos: preco };
  }
  return melhor;
}

// Promoções de um dia com o preço de cada item (base para a ferramenta promos_do_dia da IA).
export function promosDoDia(c: Cardapio, data: string) {
  return c.promos
    .filter((p) => promoValeEm(p, data))
    .map((p) => ({
      promo: p,
      itens: c.itens
        .filter((i) => p.itemIds.includes(i.id))
        .map((i) => ({ item: i, precoPromoCentavos: precoPromocional(i.precoCentavos, p.desconto) })),
    }));
}

// ---------- textos ----------
export function descreverDesconto(d: DescontoPromo): string {
  return d.tipo === "percentual" ? `${d.percentual}% de desconto` : `por ${formatarReais(d.precoCentavos)}`;
}

function listar(partes: string[]): string {
  return partes.length <= 1 ? (partes[0] ?? "") : `${partes.slice(0, -1).join(", ")} e ${partes.at(-1)}`;
}

export function descreverDias(dias: number[]): string {
  const set = new Set(dias);
  if (set.size === 7) return "todos os dias";
  if (set.size === 5 && [1, 2, 3, 4, 5].every((d) => set.has(d))) return "de segunda a sexta";
  if (set.size === 2 && set.has(0) && set.has(6)) return "nos fins de semana";
  const ordem = ORDEM_SEMANA.filter((d) => set.has(d));
  const primeiro = ordem[0];
  if (primeiro === undefined) return "nenhum dia";
  const artigo = primeiro === 0 || primeiro === 6 ? "todo" : "toda";
  return `${artigo} ${listar(ordem.map((d) => DIAS_SEMANA[d]!))}`;
}

export function descreverAgenda(a: AgendaPromo, hoje: string): string {
  if (a.tipo === "semanal") {
    let t = descreverDias(a.diasSemana);
    if (a.inicio > hoje) t += `, a partir de ${diaMes(a.inicio)}`;
    if (a.fim) t += `, até ${diaMes(a.fim)}`;
    return t;
  }
  const datas = [...a.datas].sort();
  if (datas.length === 1) return datas[0] === hoje ? "só hoje" : `só em ${diaMes(datas[0]!)}`;
  if (datas.length <= 4) return `em ${listar(datas.map(diaMes))}`;
  return `em ${datas.length} datas, de ${diaMes(datas[0]!)} a ${diaMes(datas.at(-1)!)}`;
}

// Título sugerido quando o restaurante não escreve um.
export function tituloSugerido(c: Cardapio, itemIds: string[], d: DescontoPromo): string {
  const itens = c.itens.filter((i) => itemIds.includes(i.id));
  const cat = itens[0]?.categoriaId;
  const categoriaInteira =
    cat &&
    itens.every((i) => i.categoriaId === cat) &&
    c.itens.filter((i) => i.categoriaId === cat).length === itens.length
      ? c.categorias.find((k) => k.id === cat)?.nome
      : undefined;
  const alvo = categoriaInteira ?? (itens.length === 1 ? itens[0]!.nome : `${itens.length} itens`);
  if (!alvo || itens.length === 0) return "Promoção";
  return d.tipo === "percentual"
    ? `${d.percentual}% em ${alvo}`
    : `${alvo} por ${formatarReais(d.precoCentavos)}`;
}

// ---------- formulário ----------
export interface EntradaPromo {
  id?: string;
  titulo: string;
  itemIds: string[];
  desconto: { tipo: "percentual"; percentual: number } | { tipo: "preco"; preco: string };
  agenda: AgendaPromo;
  ativo: boolean;
}

const registro = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" ? (v as Record<string, unknown>) : {};
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

export function montarPromo(
  bruto: unknown,
  c: Cardapio,
  gerarId: GerarId,
  hoje: string,
): { promo: Promo } | { erros: string[] } {
  const e = registro(bruto);
  const erros: string[] = [];
  const existente = typeof e.id === "string" ? c.promos.find((p) => p.id === e.id) : undefined;
  if (typeof e.id === "string" && !existente) throw new ErroCardapio("Essa promoção não existe mais.");

  // O que entra
  const ids = [...new Set(lista(e.itemIds).filter((x): x is string => typeof x === "string"))];
  const itens = ids.map((id) => c.itens.find((i) => i.id === id));
  if (ids.length === 0) erros.push("Escolha pelo menos um item.");
  else if (itens.some((i) => !i)) erros.push("Um dos itens escolhidos não existe mais no cardápio.");
  if (ids.length > 50) erros.push("Use no máximo 50 itens por promoção.");

  // Desconto
  const d = registro(e.desconto);
  let desconto: DescontoPromo | null = null;
  if (d.tipo === "percentual") {
    const p = d.percentual;
    if (typeof p !== "number" || !Number.isInteger(p) || p < 1 || p > 90) {
      erros.push("Desconto: use um número inteiro de 1% a 90%.");
    } else desconto = { tipo: "percentual", percentual: p };
  } else if (d.tipo === "preco") {
    const preco = reaisParaCentavos(typeof d.preco === "string" ? d.preco.trim() : "");
    if (preco === null || preco === 0) erros.push("Preço promocional: use um valor como 39,90.");
    else {
      desconto = { tipo: "preco", precoCentavos: preco };
      for (const i of itens) {
        if (i && preco >= i.precoCentavos) {
          erros.push(
            `O preço promocional (${formatarReais(preco)}) precisa ser menor que o preço de ${i.nome} (${formatarReais(i.precoCentavos)}).`,
          );
        }
      }
    }
  } else erros.push("Escolha o tipo de desconto.");

  // Quando
  const a = registro(e.agenda);
  let agenda: AgendaPromo | null = null;
  const limite = somarDias(hoje, ALCANCE_DIAS);
  if (a.tipo === "semanal") {
    const dias = [...new Set(lista(a.diasSemana))].filter(
      (x): x is number => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= 6,
    );
    const fim = a.fim === null || a.fim === "" || a.fim === undefined ? null : a.fim;
    if (dias.length === 0) erros.push("Escolha pelo menos um dia da semana.");
    if (!dataValida(a.inicio)) erros.push("Escolha a data de início.");
    else if (fim !== null && !dataValida(fim)) erros.push("Data de término inválida.");
    else if (fim !== null && fim < a.inicio) erros.push("A data de término não pode ser antes do início.");
    else if (a.inicio > limite) erros.push("O início pode ser no máximo um ano à frente.");
    else if (dias.length > 0) {
      agenda = { tipo: "semanal", diasSemana: [...dias].sort(), inicio: a.inicio, fim: fim as string | null };
      if (proximasDatas(agenda, hoje, 1).length === 0) {
        erros.push(
          fim !== null && fim < hoje
            ? "Essa promoção já terminou. Mude a data de término."
            : "Nenhum dos dias escolhidos cai entre o início e o término.",
        );
      }
    }
  } else if (a.tipo === "datas") {
    const datas = [...new Set(lista(a.datas))];
    if (datas.some((x) => !dataValida(x))) erros.push("Uma das datas é inválida.");
    else if (datas.length === 0) erros.push("Escolha pelo menos uma data no calendário.");
    else if (datas.length > MAX_DATAS) erros.push(`Escolha no máximo ${MAX_DATAS} datas.`);
    else if ((datas as string[]).some((x) => x > limite))
      erros.push("As datas podem ser no máximo um ano à frente.");
    else if (!(datas as string[]).some((x) => x >= hoje))
      erros.push("Todas as datas já passaram. Escolha hoje ou um dia futuro.");
    else agenda = { tipo: "datas", datas: (datas as string[]).sort() };
  } else erros.push("Escolha quando a promoção vale.");

  const tituloBruto = typeof e.titulo === "string" ? e.titulo.trim() : "";
  if (tituloBruto.length > 60) erros.push("O nome da promoção pode ter até 60 caracteres.");

  if (erros.length > 0 || !desconto || !agenda) return { erros };
  return {
    promo: {
      id: existente?.id ?? gerarId(),
      titulo: tituloBruto || tituloSugerido(c, ids, desconto),
      itemIds: ids,
      desconto,
      agenda,
      ativo: e.ativo !== false,
    },
  };
}

// ---------- operações ----------
const tocar = (c: Cardapio, promos: Promo[]): Cardapio => ({
  ...c,
  promos,
  atualizadoEm: new Date().toISOString(),
});

export function salvarPromo(c: Cardapio, entrada: unknown, gerarId: GerarId, hoje: string): Cardapio {
  const r = montarPromo(entrada, c, gerarId, hoje);
  if ("erros" in r) throw new ErroCardapio(r.erros.join("\n"));
  const existe = c.promos.some((p) => p.id === r.promo.id);
  if (!existe && c.promos.length >= MAX_PROMOS) throw new ErroCardapio(`Limite de ${MAX_PROMOS} promoções.`);
  return tocar(c, existe ? c.promos.map((p) => (p.id === r.promo.id ? r.promo : p)) : [...c.promos, r.promo]);
}

function acharPromo(c: Cardapio, id: unknown): Promo {
  const p = c.promos.find((x) => x.id === id);
  if (!p) throw new ErroCardapio("Essa promoção não existe mais.");
  return p;
}

export function alternarPromo(c: Cardapio, id: unknown, ativo: unknown): Cardapio {
  const p = acharPromo(c, id);
  if (typeof ativo !== "boolean") throw new ErroCardapio("Pedido inválido.");
  return tocar(
    c,
    c.promos.map((x) => (x.id === p.id ? { ...x, ativo } : x)),
  );
}

export function excluirPromo(c: Cardapio, id: unknown): Cardapio {
  const p = acharPromo(c, id);
  return tocar(
    c,
    c.promos.filter((x) => x.id !== p.id),
  );
}
