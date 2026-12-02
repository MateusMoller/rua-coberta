import "server-only";
import { restaurantePorId, type Restaurante } from "@/lib/restaurantes";
import { acessoPorEmail } from "@/lib/conta/acesso";
import { conferirSenha } from "./senha";

// Hash qualquer, usado quando o e-mail não existe, para o tempo de resposta não revelar quais e-mails são válidos.
const HASH_FICTICIO = "scrypt$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

const LIMITE_FALHAS = 5;
const JANELA_MS = 15 * 60 * 1000;
const falhas = new Map<string, { n: number; desde: number }>();

export type ResultadoLogin =
  | { ok: true; restaurante: Restaurante; email: string; versao: number }
  | { ok: false; motivo: "credenciais" | "bloqueado" | "indisponivel" };

// Login de desenvolvimento. Em produção fica desligado até o Supabase Auth entrar (Fase 4),
// a não ser que PAINEL_LOGIN_DEV=1 seja definido de propósito.
export function loginDevLigado(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.PAINEL_LOGIN_DEV === "1";
}

export async function autenticar(
  emailBruto: string,
  senha: string,
  agora = Date.now(),
): Promise<ResultadoLogin> {
  if (!loginDevLigado()) return { ok: false, motivo: "indisponivel" };
  const email = emailBruto.trim().toLowerCase();

  const reg = falhas.get(email);
  if (reg && agora - reg.desde < JANELA_MS && reg.n >= LIMITE_FALHAS)
    return { ok: false, motivo: "bloqueado" };

  const conta = await acessoPorEmail(email);
  const senhaOk = await conferirSenha(senha, conta?.senhaHash ?? HASH_FICTICIO);
  const restaurante = conta ? restaurantePorId(conta.restauranteId) : undefined;

  if (!conta || !senhaOk || !restaurante) {
    const atual = reg && agora - reg.desde < JANELA_MS ? reg : { n: 0, desde: agora };
    falhas.set(email, { n: atual.n + 1, desde: atual.desde });
    return { ok: false, motivo: "credenciais" };
  }
  falhas.delete(email);
  return { ok: true, restaurante, email, versao: conta.versao };
}

export function limparTentativasParaTeste() {
  falhas.clear();
}
