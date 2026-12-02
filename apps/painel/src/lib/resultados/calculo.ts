import { somarDias } from "@/lib/cardapio/tempo";
import type { ItemPedido, MotivoRecusa, StatusSubpedido } from "@/lib/pedidos/tipos";
import { diaOperacional, horaSP, HORA_VIRADA, type Intervalo, type Periodo } from "./periodo";

// Indicadores da etapa 1 da aba Resultados (docs/10-resultados.md). Funções puras, dinheiro em centavos inteiros.

// Um subpedido pago, como virá do banco (subpedidos + pedidos.pago_em/metodo + itens_pedido).
export interface SubpedidoHistorico {
  subpedidoId: string;
  restauranteId: string;
  pedidoNumero: number;
  mesa: number;
  clienteNome: string | null;
  pagoEm: string; // ISO 8601, UTC
  pagamento: "pix" | "cartao";
  status: StatusSubpedido;
  motivoRecusa: MotivoRecusa | null;
  totalCentavos: number;
  estornadoCentavos: number;
  itens: ItemPedido[]; // retrato do momento (regra 9)
}

export interface Numeros {
  faturamentoCentavos: number;
  pedidos: number; // pagos e não recusados
  ticketMedioCentavos: number | null;
  pagos: number; // todos os subpedidos pagos, inclusive os recusados
  recusados: number;
  taxaRecusa: number | null; // 0 a 1
  devolvidoCentavos: number; // estornos das recusas
}

export type Variacao = { tipo: "pct"; valor: number } | { tipo: "novo" } | { tipo: "igual" };

export interface Barra {
  chave: string; // dia (AAAA-MM-DD) ou hora ("14")
  atualCentavos: number;
  anteriorCentavos: number;
  emAndamento: boolean; // dia ou hora que ainda não acabou
}

export interface LinhaItem {
  itemId: string;
  nome: string;
  unidades: number;
  faturamentoCentavos: number;
  participacao: number; // parte do faturamento dos itens, 0 a 1
  unidadesAnterior: number;
  variacao: Variacao;
}

export const MOTIVOS: readonly MotivoRecusa[] = ["item_indisponivel", "restaurante_fechado", "outro"];

export interface Resultados {
  atual: Numeros;
  anterior: Numeros;
  granularidade: "hora" | "dia";
  barras: Barra[];
  itens: LinhaItem[];
  recusasPorMotivo: { motivo: MotivoRecusa; quantidade: number }[];
}

const valido = (s: SubpedidoHistorico) => s.status !== "recusado";
const receita = (s: SubpedidoHistorico) => s.totalCentavos - s.estornadoCentavos;

export function noIntervalo(subs: readonly SubpedidoHistorico[], iv: Intervalo): SubpedidoHistorico[] {
  return subs.filter((s) => {
    const t = Date.parse(s.pagoEm);
    return t >= iv.inicio && t < iv.fim;
  });
}

export function calcularNumeros(subs: readonly SubpedidoHistorico[]): Numeros {
  let faturamentoCentavos = 0;
  let pedidos = 0;
  let recusados = 0;
  let devolvidoCentavos = 0;
  for (const s of subs) {
    if (valido(s)) {
      faturamentoCentavos += receita(s);
      pedidos++;
    } else {
      recusados++;
      devolvidoCentavos += s.estornadoCentavos;
    }
  }
  const pagos = subs.length;
  return {
    faturamentoCentavos,
    pedidos,
    ticketMedioCentavos: pedidos ? Math.round(faturamentoCentavos / pedidos) : null,
    pagos,
    recusados,
    taxaRecusa: pagos ? recusados / pagos : null,
    devolvidoCentavos,
  };
}

// Variação em %. Sem base anterior, "novo" em vez de "+∞%".
export function variacao(atual: number, anterior: number): Variacao {
  if (anterior === 0) return atual === 0 ? { tipo: "igual" } : { tipo: "novo" };
  if (atual === anterior) return { tipo: "igual" };
  return { tipo: "pct", valor: (atual - anterior) / anterior };
}

// Taxas variam em pontos percentuais (0,024 → 0,018 = −0,6 pp).
export function variacaoPontos(atual: number | null, anterior: number | null): number | null {
  if (atual === null || anterior === null) return null;
  return Math.round((atual - anterior) * 1000) / 10;
}

function barrasPorDia(subs: readonly SubpedidoHistorico[], p: Periodo): Barra[] {
  const porDia = new Map<string, number>();
  for (const s of subs) {
    if (!valido(s)) continue;
    const d = diaOperacional(Date.parse(s.pagoEm));
    porDia.set(d, (porDia.get(d) ?? 0) + receita(s));
  }
  return p.dias.map((dia) => ({
    chave: dia,
    atualCentavos: porDia.get(dia) ?? 0,
    anteriorCentavos: porDia.get(somarDias(dia, -7 * p.semanasDasBarras)) ?? 0,
    emAndamento: p.emAndamento && dia === p.hoje,
  }));
}

// "Hoje": faturamento por hora, com o mesmo dia da semana passada inteiro em segundo plano
// (mostra o que ainda costuma vir no resto do dia).
function barrasPorHora(subs: readonly SubpedidoHistorico[], p: Periodo, agora: number): Barra[] {
  const ordem = (h: number) => (h - HORA_VIRADA + 24) % 24; // 05h primeiro, 04h por último
  const atual = new Array<number>(24).fill(0);
  const anterior = new Array<number>(24).fill(0);
  const diaAnterior = somarDias(p.hoje, -7);
  for (const s of subs) {
    if (!valido(s)) continue;
    const t = Date.parse(s.pagoEm);
    const dia = diaOperacional(t);
    if (dia === p.hoje) atual[ordem(horaSP(t))]! += receita(s);
    else if (dia === diaAnterior) anterior[ordem(horaSP(t))]! += receita(s);
  }
  const horaAgora = ordem(horaSP(agora));
  // Só as horas em que houve venda em algum dos dois dias (e até agora), para não desenhar a madrugada vazia.
  const usadas = [...Array(24).keys()].filter((i) => atual[i]! > 0 || anterior[i]! > 0 || i === horaAgora);
  const de = Math.min(...usadas);
  const ate = Math.max(...usadas);
  const barras: Barra[] = [];
  for (let i = de; i <= ate; i++) {
    barras.push({
      chave: String((i + HORA_VIRADA) % 24).padStart(2, "0"),
      atualCentavos: atual[i]!,
      anteriorCentavos: anterior[i]!,
      emAndamento: i === horaAgora,
    });
  }
  return barras;
}

function maisVendidos(
  atual: readonly SubpedidoHistorico[],
  anterior: readonly SubpedidoHistorico[],
): LinhaItem[] {
  const linhas = new Map<string, Omit<LinhaItem, "participacao" | "variacao"> & { visto: number }>();
  for (const s of atual) {
    if (!valido(s)) continue;
    const t = Date.parse(s.pagoEm);
    for (const i of s.itens) {
      const l = linhas.get(i.itemId) ?? {
        itemId: i.itemId,
        nome: i.nome,
        unidades: 0,
        faturamentoCentavos: 0,
        unidadesAnterior: 0,
        visto: t,
      };
      l.unidades += i.qtd;
      l.faturamentoCentavos += i.precoUnitarioCentavos * i.qtd;
      if (t >= l.visto) [l.nome, l.visto] = [i.nome, t]; // nome mais recente do retrato
      linhas.set(i.itemId, l);
    }
  }
  for (const s of anterior) {
    if (!valido(s)) continue;
    for (const i of s.itens) {
      const l = linhas.get(i.itemId);
      if (l) l.unidadesAnterior += i.qtd;
    }
  }
  const total = [...linhas.values()].reduce((s, l) => s + l.faturamentoCentavos, 0);
  return [...linhas.values()]
    .map((l) => ({
      itemId: l.itemId,
      nome: l.nome,
      unidades: l.unidades,
      faturamentoCentavos: l.faturamentoCentavos,
      unidadesAnterior: l.unidadesAnterior,
      participacao: total ? l.faturamentoCentavos / total : 0,
      variacao: variacao(l.unidades, l.unidadesAnterior),
    }))
    .sort(
      (a, b) =>
        b.faturamentoCentavos - a.faturamentoCentavos ||
        b.unidades - a.unidades ||
        a.nome.localeCompare(b.nome),
    );
}

// Tudo o que a aba mostra, só com os subpedidos do restaurante da sessão (CLAUDE.md, regra 7).
export function calcularResultados(
  todos: readonly SubpedidoHistorico[],
  restauranteId: string,
  p: Periodo,
  agora: number,
): Resultados {
  const doBox = todos.filter((s) => s.restauranteId === restauranteId);
  const atual = noIntervalo(doBox, p.atual);
  const anterior = noIntervalo(doBox, p.anterior);

  const recusas = new Map<MotivoRecusa, number>();
  for (const s of atual) {
    if (s.status === "recusado")
      recusas.set(s.motivoRecusa ?? "outro", (recusas.get(s.motivoRecusa ?? "outro") ?? 0) + 1);
  }

  const porHora = p.escolha.tipo === "hoje";
  // As colunas comparam com dias anteriores inteiros (o de hoje vai até o fim daquele dia, que já passou).
  const paraBarras = noIntervalo(doBox, { inicio: p.inicioDosDados, fim: p.atual.fim });
  return {
    atual: calcularNumeros(atual),
    anterior: calcularNumeros(anterior),
    granularidade: porHora ? "hora" : "dia",
    barras: porHora ? barrasPorHora(paraBarras, p, agora) : barrasPorDia(paraBarras, p),
    itens: maisVendidos(atual, anterior),
    recusasPorMotivo: MOTIVOS.map((motivo) => ({ motivo, quantidade: recusas.get(motivo) ?? 0 })).filter(
      (r) => r.quantidade > 0,
    ),
  };
}
