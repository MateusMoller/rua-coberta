import "server-only";
import path from "node:path";
import { arquivoDoBox, emSerie, gravarJson, lerJson } from "@/lib/dados/json";
import { restaurantePorId } from "@/lib/restaurantes";
import type { Horarios } from "./horarios";

// Perfil do box (o que o próprio restaurante pode mudar), PROVISÓRIO em .dados/perfis/<restauranteId>.json.
// Na Fase 4 vira colunas da tabela restaurantes (nome, horarios) e o logo vai para o Storage.

export interface Perfil {
  restauranteId: string;
  nome: string;
  fotoUrl: string | null;
  horarios: Horarios;
}

function pasta(): string {
  return process.env.PERFIS_DADOS_DIR ?? path.join(process.cwd(), ".dados", "perfis");
}

export async function perfilDoBox(restauranteId: string): Promise<Perfil> {
  const restaurante = restaurantePorId(restauranteId);
  if (!restaurante) throw new Error("Restaurante desconhecido");
  const salvo = await lerJson<Partial<Perfil>>(arquivoDoBox(pasta(), restauranteId));
  if (salvo && salvo.restauranteId !== restauranteId)
    throw new Error("Arquivo de perfil de outro restaurante");
  return {
    restauranteId,
    nome: salvo?.nome ?? restaurante.nome,
    fotoUrl: salvo?.fotoUrl ?? null,
    horarios: salvo?.horarios ?? {},
  };
}

export function alterarPerfil(
  restauranteId: string,
  alterar: (atual: Perfil) => Perfil | Promise<Perfil>,
): Promise<{ antes: Perfil; depois: Perfil }> {
  return emSerie(`perfil:${restauranteId}`, async () => {
    const antes = await perfilDoBox(restauranteId);
    const depois = await alterar(antes);
    if (depois.restauranteId !== restauranteId) throw new Error("Isolamento violado ao gravar perfil");
    await gravarJson(arquivoDoBox(pasta(), restauranteId), depois);
    return { antes, depois };
  });
}
