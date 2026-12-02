import { DIAS_SEMANA, diaMes } from "@/lib/cardapio/promos";
import { dataSP, somarDias } from "@/lib/cardapio/tempo";

// Períodos da aba Resultados (docs/10-resultados.md, seção 5).
// Dia operacional: um turno que vai até 02:00 pertence ao dia em que abriu. O dia vira às 05:00 de São Paulo
// (São Paulo é sempre UTC-3, ver lib/cardapio/tempo.ts).

export const HORA_VIRADA = 5;
const HORA_MS = 3_600_000;
const DIA_MS = 24 * HORA_MS;
export const MAX_DIAS_PERIODO = 62;
const DATA = /^\d{4}-\d{2}-\d{2}$/;

export function diaOperacional(instante: number): string {
  return dataSP(instante - HORA_VIRADA * HORA_MS);
}

export function inicioDoDiaOperacional(dia: string): number {
  return Date.parse(`${dia}T${String(HORA_VIRADA).padStart(2, "0")}:00:00-03:00`);
}

// Hora do relógio em São Paulo (0 a 23).
export function horaSP(instante: number): number {
  return new Date(instante - 3 * HORA_MS).getUTCHours();
}

export type EscolhaPeriodo =
  { tipo: "hoje" } | { tipo: "7d" } | { tipo: "30d" } | { tipo: "datas"; de: string; ate: string };

export interface Intervalo {
  inicio: number; // inclusive
  fim: number; // exclusive
}

export interface Periodo {
  escolha: EscolhaPeriodo;
  hoje: string; // dia operacional de agora
  dias: string[]; // dias operacionais do período, em ordem
  atual: Intervalo;
  anterior: Intervalo; // o atual deslocado `deslocamentoDias` para trás
  deslocamentoDias: number;
  // As colunas por dia comparam sempre com o mesmo dia da semana (sábado com sábado):
  // múltiplo de 7 mais perto do deslocamento (30 dias → 4 semanas).
  semanasDasBarras: number;
  inicioDosDados: number; // o mais antigo que a tela precisa ler
  emAndamento: boolean; // o período inclui o dia de hoje e termina agora
}

const ESCOLHA_PADRAO: EscolhaPeriodo = { tipo: "7d" };

// Lê os parâmetros da URL. Nunca confia neles: período inválido volta para "7 dias" com um aviso.
export function lerEscolha(
  params: Record<string, string | string[] | undefined>,
  agora: number,
): { escolha: EscolhaPeriodo; erro?: string } {
  const texto = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : undefined);
  const de = texto("de");
  const ate = texto("ate");
  if (de !== undefined || ate !== undefined) {
    const erro = problemaNasDatas(de, ate, diaOperacional(agora));
    return erro ? { escolha: ESCOLHA_PADRAO, erro } : { escolha: { tipo: "datas", de: de!, ate: ate! } };
  }
  const p = texto("periodo");
  if (p === "hoje" || p === "7d" || p === "30d") return { escolha: { tipo: p } };
  return { escolha: ESCOLHA_PADRAO };
}

function problemaNasDatas(de: string | undefined, ate: string | undefined, hoje: string): string | null {
  const valida = (d: string | undefined): d is string =>
    !!d &&
    DATA.test(d) &&
    !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) &&
    new Date(`${d}T00:00:00Z`).toISOString().startsWith(d);
  if (!valida(de) || !valida(ate)) return "Escolha as duas datas do período.";
  if (de > ate) return "A data de início vem depois da data de fim.";
  if (ate > hoje) return "O período não pode terminar depois de hoje.";
  if (contarDias(de, ate) > MAX_DIAS_PERIODO) return `Escolha um período de até ${MAX_DIAS_PERIODO} dias.`;
  return null;
}

function contarDias(de: string, ate: string): number {
  return Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / DIA_MS) + 1;
}

function diasEntre(de: string, ate: string): string[] {
  return Array.from({ length: contarDias(de, ate) }, (_, i) => somarDias(de, i));
}

export function resolverPeriodo(escolha: EscolhaPeriodo, agora: number): Periodo {
  const hoje = diaOperacional(agora);
  let de: string;
  let ate: string;
  let deslocamentoDias: number;
  switch (escolha.tipo) {
    case "hoje": // compara com o mesmo dia da semana passada, até a mesma hora
      [de, ate, deslocamentoDias] = [hoje, hoje, 7];
      break;
    case "7d":
      [de, ate, deslocamentoDias] = [somarDias(hoje, -6), hoje, 7];
      break;
    case "30d":
      [de, ate, deslocamentoDias] = [somarDias(hoje, -29), hoje, 30];
      break;
    case "datas":
      [de, ate] = [escolha.de, escolha.ate];
      deslocamentoDias = contarDias(de, ate);
      break;
  }
  const inicio = inicioDoDiaOperacional(de);
  const fim = Math.min(inicioDoDiaOperacional(somarDias(ate, 1)), agora);
  const recuo = deslocamentoDias * DIA_MS;
  const semanasDasBarras = Math.max(1, Math.round(deslocamentoDias / 7));
  return {
    escolha,
    hoje,
    dias: diasEntre(de, ate),
    atual: { inicio, fim },
    anterior: { inicio: inicio - recuo, fim: fim - recuo },
    deslocamentoDias,
    semanasDasBarras,
    inicioDosDados: inicio - Math.max(deslocamentoDias, semanasDasBarras * 7) * DIA_MS,
    emAndamento: ate === hoje,
  };
}

const nomeDia = (dia: string) => DIAS_SEMANA[new Date(`${dia}T12:00:00Z`).getUTCDay()]!;

// "quarta passada", "sábado passado"
export function diaDaSemanaPassada(dia: string): string {
  const nome = nomeDia(dia);
  return `${nome} ${nome === "sábado" || nome === "domingo" ? "passado" : "passada"}`;
}

export function rotuloDosDias(dias: readonly string[]): string {
  const primeiro = dias[0]!;
  const ultimo = dias[dias.length - 1]!;
  return primeiro === ultimo ? diaMes(primeiro) : `${diaMes(primeiro)} a ${diaMes(ultimo)}`;
}

// Frase abaixo do título: o que está sendo comparado com o quê.
export function descreverComparacao(p: Periodo): string {
  const anteriores = p.dias.map((d) => somarDias(d, -p.deslocamentoDias));
  if (p.escolha.tipo === "hoje") {
    return `Hoje até agora, comparado com ${diaDaSemanaPassada(p.hoje)} até a mesma hora.`;
  }
  const ate = p.emAndamento ? `${rotuloDosDias(p.dias)} (hoje até agora)` : rotuloDosDias(p.dias);
  return `${ate}, comparado com ${rotuloDosDias(anteriores)}.`;
}
