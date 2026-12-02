import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { acessoDoBox } from "@/lib/conta/acesso";
import { restaurantePorId, type Restaurante } from "@/lib/restaurantes";
import { COOKIE_SESSAO, DURACAO_SESSAO_S, segredoSessao } from "./config";
import { assinarToken, lerToken } from "./token";

export async function criarSessao(restauranteId: string, email: string, versao: number) {
  const exp = Math.floor(Date.now() / 1000) + DURACAO_SESSAO_S;
  const token = assinarToken({ restauranteId, email, exp, v: versao }, segredoSessao());
  (await cookies()).set(COOKIE_SESSAO, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACAO_SESSAO_S,
  });
}

export async function encerrarSessao() {
  (await cookies()).delete(COOKIE_SESSAO);
}

export class SessaoExpirada extends Error {
  constructor() {
    super("Sua sessão expirou. Entre de novo para continuar.");
  }
}

// Lê o cookie assinado e confere a versão do acesso: depois de trocar e-mail ou senha,
// as sessões abertas antes (outro tablet, outro navegador) deixam de valer.
async function sessaoValida(): Promise<{ restaurante: Restaurante; email: string } | null> {
  const dados = lerToken((await cookies()).get(COOKIE_SESSAO)?.value, segredoSessao());
  const restaurante = dados ? restaurantePorId(dados.restauranteId) : undefined;
  if (!dados || !restaurante) return null;
  const acesso = await acessoDoBox(restaurante.id);
  if (!acesso || acesso.versao !== (dados.v ?? 0)) return null;
  return { restaurante, email: acesso.email };
}

// Para ações do servidor (salvar, pausar...): o restaurante vem SEMPRE do cookie assinado,
// nunca de um parâmetro enviado pelo navegador.
export async function restauranteDaAcao(): Promise<Restaurante> {
  const sessao = await sessaoValida();
  if (!sessao) throw new SessaoExpirada();
  return sessao.restaurante;
}

// Camada de acesso: toda página protegida chama esta função (o proxy é só a checagem rápida).
export const restauranteDaSessao = cache(async (): Promise<{ restaurante: Restaurante; email: string }> => {
  await connection(); // validade do token depende do horário da requisição
  const sessao = await sessaoValida();
  // /sair apaga o cookie antes de ir ao login; sem isso o proxy, que só confere a assinatura,
  // mandaria de volta para o painel.
  if (!sessao) redirect("/sair");
  return sessao;
});
