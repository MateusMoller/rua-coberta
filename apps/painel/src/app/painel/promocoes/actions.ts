"use server";

import { randomUUID } from "node:crypto";
import { executar } from "@/lib/cardapio/acao";
import { alternarPromo, excluirPromo, salvarPromo } from "@/lib/cardapio/promos";
import { dataSP } from "@/lib/cardapio/tempo";

// "Hoje" é sempre o do servidor, no fuso de São Paulo.
export async function salvarPromoAcao(entrada: unknown) {
  return executar((c, agora) => salvarPromo(c, entrada, randomUUID, dataSP(agora)));
}

export async function alternarPromoAcao(id: string, ativo: boolean) {
  return executar((c) => alternarPromo(c, id, ativo));
}

export async function excluirPromoAcao(id: string) {
  return executar((c) => excluirPromo(c, id));
}
