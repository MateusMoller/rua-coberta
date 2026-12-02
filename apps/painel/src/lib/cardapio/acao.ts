import "server-only";
import { restauranteDaAcao, SessaoExpirada } from "@/lib/auth/sessao";
import { alterarCardapio } from "./armazem";
import { FotoInvalida } from "./fotos-armazem";
import { ErroCardapio } from "./operacoes";
import type { Cardapio } from "./tipos";

// Fica fora dos arquivos "use server": lá toda função exportada vira um endpoint público.

export type ResultadoCardapio = { ok: true; cardapio: Cardapio } | { ok: false; erro: string };

export function erroConhecido(e: unknown): string | null {
  return e instanceof ErroCardapio || e instanceof SessaoExpirada || e instanceof FotoInvalida
    ? e.message
    : null;
}

// Toda ação: restaurante da sessão (nunca do navegador) → regra → grava → devolve o cardápio atualizado.
export async function executar(
  alterar: (c: Cardapio, agora: number) => Cardapio,
  opcoes: {
    antes?: (restauranteId: string) => Promise<void>;
    depois?: (restauranteId: string) => Promise<void>;
  } = {},
): Promise<ResultadoCardapio> {
  try {
    const restaurante = await restauranteDaAcao();
    await opcoes.antes?.(restaurante.id);
    const cardapio = await alterarCardapio(restaurante.id, alterar);
    await opcoes.depois?.(restaurante.id);
    return { ok: true, cardapio };
  } catch (e) {
    const erro = erroConhecido(e);
    if (erro) return { ok: false, erro };
    throw e;
  }
}
