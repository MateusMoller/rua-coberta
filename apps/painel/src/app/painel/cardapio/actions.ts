"use server";

import { randomUUID } from "node:crypto";
import { restauranteDaAcao } from "@/lib/auth/sessao";
import { erroConhecido, executar } from "@/lib/cardapio/acao";
import { apagarFoto, fotoDoRestaurante, salvarFoto } from "@/lib/cardapio/fotos-armazem";
import {
  alternarAtivo,
  criarCategoria,
  definirPausa,
  ErroCardapio,
  excluirCategoria,
  excluirItem,
  moverCategoria,
  renomearCategoria,
  salvarItem,
} from "@/lib/cardapio/operacoes";
import { calcularPausa, type OpcaoPausa } from "@/lib/cardapio/tempo";

export type { ResultadoCardapio } from "@/lib/cardapio/acao";
export type ResultadoFoto = { ok: true; fotoUrl: string } | { ok: false; erro: string };

export async function criarCategoriaAcao(nome: string) {
  return executar((c) => criarCategoria(c, nome, randomUUID));
}

export async function renomearCategoriaAcao(id: string, nome: string) {
  return executar((c) => renomearCategoria(c, id, nome));
}

export async function moverCategoriaAcao(id: string, direcao: "acima" | "abaixo") {
  return executar((c) => moverCategoria(c, id, direcao));
}

export async function excluirCategoriaAcao(id: string) {
  return executar((c) => excluirCategoria(c, id));
}

// Recebe a foto (já reduzida no navegador), confere o formato pelos bytes e grava na pasta do restaurante.
export async function enviarFotoAcao(dados: FormData): Promise<ResultadoFoto> {
  try {
    const restaurante = await restauranteDaAcao();
    const arquivo = dados.get("foto");
    if (!(arquivo instanceof File)) return { ok: false, erro: "Escolha uma foto." };
    const fotoUrl = await salvarFoto(restaurante.id, new Uint8Array(await arquivo.arrayBuffer()));
    return { ok: true, fotoUrl };
  } catch (e) {
    const erro = erroConhecido(e);
    if (erro) return { ok: false, erro };
    throw e;
  }
}

export async function salvarItemAcao(entrada: unknown) {
  const e = (entrada && typeof entrada === "object" ? entrada : {}) as { id?: unknown; fotoUrl?: unknown };
  const fotoNova = typeof e.fotoUrl === "string" && e.fotoUrl ? e.fotoUrl : null;
  let fotoAntiga: string | null = null;

  return executar(
    (c) => {
      fotoAntiga = c.itens.find((i) => i.id === e.id)?.fotoUrl ?? null;
      return salvarItem(c, entrada, randomUUID);
    },
    {
      antes: async (restauranteId) => {
        if (fotoNova && !(await fotoDoRestaurante(restauranteId, fotoNova))) {
          throw new ErroCardapio("A foto não foi encontrada. Envie de novo.");
        }
      },
      // Foto trocada ou removida: apaga o arquivo antigo.
      depois: async (restauranteId) => {
        if (fotoAntiga && fotoAntiga !== fotoNova) await apagarFoto(restauranteId, fotoAntiga);
      },
    },
  );
}

export async function alternarAtivoAcao(itemId: string, ativo: boolean) {
  return executar((c) => alternarAtivo(c, itemId, ativo));
}

export async function pausarItemAcao(itemId: string, opcao: OpcaoPausa | "voltar", data?: string) {
  return executar((c, agora) => {
    if (opcao === "voltar") return definirPausa(c, itemId, null);
    if (opcao !== "hoje" && opcao !== "amanha" && opcao !== "data")
      throw new ErroCardapio("Pedido inválido.");
    const ate = calcularPausa(opcao, agora, data);
    if (typeof ate !== "string") throw new ErroCardapio(ate.erro);
    return definirPausa(c, itemId, ate);
  });
}

export async function excluirItemAcao(itemId: string) {
  let foto: string | null = null;
  return executar(
    (c) => {
      foto = c.itens.find((i) => i.id === itemId)?.fotoUrl ?? null;
      return excluirItem(c, itemId);
    },
    { depois: (restauranteId) => apagarFoto(restauranteId, foto) },
  );
}
