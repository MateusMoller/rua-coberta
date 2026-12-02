"use server";

import { z } from "zod";
import { autenticar } from "@/lib/auth/autenticar";
import { criarSessao } from "@/lib/auth/sessao";

export interface EstadoLogin {
  erro?: string;
  email?: string;
  entrou?: boolean;
}

const entrada = z.object({
  email: z.string().trim().email(),
  senha: z.string().min(1).max(200),
});

const MENSAGENS = {
  credenciais: "E-mail ou senha não conferem. Confira e tente de novo.",
  bloqueado: "Muitas tentativas com este e-mail. Espere 15 minutos e tente de novo.",
  indisponivel: "O acesso de teste está desligado neste ambiente.",
} as const;

export async function entrar(_anterior: EstadoLogin, form: FormData): Promise<EstadoLogin> {
  const email = String(form.get("email") ?? "");
  const dados = entrada.safeParse({ email, senha: form.get("senha") });
  if (!dados.success) {
    return { email, erro: "Preencha um e-mail válido e a senha." };
  }

  const r = await autenticar(dados.data.email, dados.data.senha);
  if (!r.ok) return { email, erro: MENSAGENS[r.motivo] };

  await criarSessao(r.restaurante.id, r.email, r.versao);
  // O formulário faz uma navegação completa para /painel: a tela começa do zero, sem memória de outra sessão.
  return { entrou: true };
}
