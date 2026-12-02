import type { ItemCardapio } from "./tipos";

// Horários do cardápio: gravados em UTC, pensados no fuso de São Paulo (CLAUDE.md, convenções).
// O Brasil não tem horário de verão desde 2019, então São Paulo é sempre UTC-3.
const FUSO = "America/Sao_Paulo";
const OFFSET_SP = "-03:00";
const DIA_MS = 86_400_000;

const formatoData = new Intl.DateTimeFormat("en-CA", {
  timeZone: FUSO,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// Data (AAAA-MM-DD) de um instante no fuso de São Paulo.
export function dataSP(instante: number): string {
  return formatoData.format(instante);
}

export function somarDias(data: string, dias: number): string {
  return new Date(Date.parse(`${data}T00:00:00Z`) + dias * DIA_MS).toISOString().slice(0, 10);
}

// Primeiro instante do dia seguinte em São Paulo, em ISO UTC (o "fim" do dia).
export function fimDoDiaSP(data: string): string {
  return new Date(Date.parse(`${data}T00:00:00${OFFSET_SP}`) + DIA_MS).toISOString();
}

export type OpcaoPausa = "hoje" | "amanha" | "data";

// Calcula até quando um item fica pausado. Para "data", pausa até o fim do dia escolhido (inclusive).
export function calcularPausa(opcao: OpcaoPausa, agora: number, data?: string): string | { erro: string } {
  const hoje = dataSP(agora);
  if (opcao === "hoje") return fimDoDiaSP(hoje);
  if (opcao === "amanha") return fimDoDiaSP(somarDias(hoje, 1));
  if (!data || !/^\d{4}-\d{2}-\d{2}$/.test(data) || Number.isNaN(Date.parse(`${data}T00:00:00Z`))) {
    return { erro: "Escolha uma data válida para pausar." };
  }
  if (data < hoje) return { erro: "Essa data já passou. Escolha hoje ou um dia futuro." };
  if (data > somarDias(hoje, 60))
    return { erro: "Pausa de no máximo 60 dias. Para tirar do cardápio, desligue o item." };
  return fimDoDiaSP(data);
}

export function estaPausado(item: Pick<ItemCardapio, "pausadoAte">, agora: number): boolean {
  return item.pausadoAte !== null && Date.parse(item.pausadoAte) > agora;
}

// Disponível para o cliente agora: ativo e não pausado (o horário do restaurante entra depois).
export function itemDisponivel(item: Pick<ItemCardapio, "ativo" | "pausadoAte">, agora: number): boolean {
  return item.ativo && !estaPausado(item, agora);
}

const formatoDiaMes = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit" });
const formatoHora = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });

// "até o fim de hoje", "até o fim de amanhã", "até o fim de 10/12" ou "até 10/12 às 18:30".
export function descreverPausa(pausadoAte: string, agora: number): string {
  const fim = Date.parse(pausadoAte);
  const meiaNoite = formatoHora.format(fim) === "00:00";
  if (!meiaNoite) return `até ${formatoDiaMes.format(fim)} às ${formatoHora.format(fim)}`;
  const ultimoDia = dataSP(fim - 1);
  const hoje = dataSP(agora);
  if (ultimoDia === hoje) return "até o fim de hoje";
  if (ultimoDia === somarDias(hoje, 1)) return "até o fim de amanhã";
  return `até o fim de ${formatoDiaMes.format(fim - 1)}`;
}
