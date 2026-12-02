import { formatarReais } from "@/lib/pedidos/tipos";
import type { Variacao } from "@/lib/resultados/calculo";
import type { MotivoRecusa } from "@/lib/pedidos/tipos";

// Formatação da aba Resultados. Dinheiro chega em centavos; reais só aqui, na tela (regra 1).

const SEM_CENTAVOS = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});
const MENOS = "−";

export { formatarReais };

// Valores grandes sem centavos (R$ 18.420); abaixo de R$ 1.000 com centavos.
export function reais(centavos: number): string {
  return centavos >= 100_000 ? SEM_CENTAVOS.format(Math.round(centavos / 100)) : formatarReais(centavos);
}

export function porcentagem(fracao: number, casas = 0): string {
  return `${(fracao * 100).toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })}%`;
}

export type Sentido = "subiu" | "caiu" | "igual" | "novo";

export function sentidoDa(v: Variacao): Sentido {
  if (v.tipo !== "pct") return v.tipo;
  if (Math.round(v.valor * 100) === 0) return "igual";
  return v.valor > 0 ? "subiu" : "caiu";
}

export function textoVariacao(v: Variacao): string {
  if (v.tipo === "novo") return "novo";
  if (v.tipo === "igual" || sentidoDa(v) === "igual") return "igual";
  const n = Math.round(Math.abs(v.valor) * 100);
  return `${v.valor > 0 ? "+" : MENOS}${n.toLocaleString("pt-BR")}%`;
}

export function textoPontos(pp: number): string {
  if (pp === 0) return "igual";
  return `${pp > 0 ? "+" : MENOS}${Math.abs(pp).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} pp`;
}

export const ROTULO_MOTIVO: Record<MotivoRecusa, string> = {
  item_indisponivel: "Item acabou",
  restaurante_fechado: "Cozinha fechada",
  outro: "Outro motivo",
};

// Marcas do eixo: de 0 até o primeiro múltiplo "redondo" acima do maior valor, em no máximo 4 degraus
// (1, 2, 2,5 ou 5 vezes uma potência de 10).
export function escalaDoEixo(maxCentavos: number): number[] {
  const max = Math.max(maxCentavos, 100);
  const pot = 10 ** Math.floor(Math.log10(max / 4));
  const passo = [1, 2, 2.5, 5, 10].map((m) => m * pot).find((p) => Math.ceil(max / p) <= 4)!;
  return Array.from({ length: Math.ceil(max / passo) + 1 }, (_, i) => i * passo);
}

// "R$ 2 mil", "R$ 500"
export function reaisDoEixo(centavos: number): string {
  const r = centavos / 100;
  if (r >= 1000) return `R$ ${(r / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
  return `R$ ${r.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`;
}
