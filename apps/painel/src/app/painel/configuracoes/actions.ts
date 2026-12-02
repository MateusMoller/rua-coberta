"use server";

import { revalidatePath } from "next/cache";
import { criarSessao, restauranteDaAcao, SessaoExpirada } from "@/lib/auth/sessao";
import { apagarFoto, fotoDoRestaurante } from "@/lib/cardapio/fotos-armazem";
import { trocarEmail, trocarSenha } from "@/lib/conta/acesso";
import { validarHorarios, type Horarios } from "@/lib/conta/horarios";
import { alterarPerfil } from "@/lib/conta/perfil";
import { ErroConta, limparNome } from "@/lib/conta/regras";

// Toda ação pega o restaurante da sessão (nunca do navegador). Só as funções exportadas viram endpoint.

export type Resultado<T = object> = ({ ok: true } & T) | { ok: false; erro: string };

async function executar<T>(tarefa: (restauranteId: string) => Promise<T>): Promise<Resultado<T>> {
  try {
    const restaurante = await restauranteDaAcao();
    return { ok: true, ...(await tarefa(restaurante.id)) };
  } catch (e) {
    if (e instanceof ErroConta || e instanceof SessaoExpirada) return { ok: false, erro: e.message };
    throw e;
  }
}

const objeto = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

export async function salvarRestauranteAcao(entrada: unknown) {
  return executar(async (restauranteId) => {
    const e = objeto(entrada);
    const nome = limparNome(e.nome);
    const fotoUrl = typeof e.fotoUrl === "string" && e.fotoUrl ? e.fotoUrl : null;
    if (fotoUrl && !(await fotoDoRestaurante(restauranteId, fotoUrl))) {
      throw new ErroConta("Não encontrei essa foto. Envie de novo.");
    }
    const { antes, depois } = await alterarPerfil(restauranteId, (p) => ({ ...p, nome, fotoUrl }));
    if (antes.fotoUrl && antes.fotoUrl !== depois.fotoUrl) await apagarFoto(restauranteId, antes.fotoUrl);
    revalidatePath("/painel", "layout"); // nome e logo do cabeçalho
    return { nome: depois.nome, fotoUrl: depois.fotoUrl };
  });
}

export async function salvarHorariosAcao(entrada: unknown) {
  return executar(async (restauranteId) => {
    const r = validarHorarios(entrada);
    if ("erros" in r) throw new ErroConta(r.erros.join(" "));
    const { depois } = await alterarPerfil(restauranteId, (p) => ({ ...p, horarios: r.horarios }));
    return { horarios: depois.horarios as Horarios };
  });
}

export async function trocarEmailAcao(entrada: unknown) {
  return executar(async (restauranteId) => {
    const e = objeto(entrada);
    const acesso = await trocarEmail(restauranteId, { email: e.email, senhaAtual: e.senhaAtual });
    // Esta tela continua conectada; as outras sessões do box saem.
    await criarSessao(restauranteId, acesso.email, acesso.versao);
    revalidatePath("/painel", "layout");
    return { email: acesso.email };
  });
}

export async function trocarSenhaAcao(entrada: unknown) {
  return executar(async (restauranteId) => {
    const e = objeto(entrada);
    const acesso = await trocarSenha(restauranteId, {
      senhaAtual: e.senhaAtual,
      nova: e.nova,
      confirmacao: e.confirmacao,
    });
    await criarSessao(restauranteId, acesso.email, acesso.versao);
    return {};
  });
}
