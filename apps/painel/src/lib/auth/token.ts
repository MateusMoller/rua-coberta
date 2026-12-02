import { createHmac, timingSafeEqual } from "node:crypto";

// Token de sessão: base64url(JSON) + "." + HMAC-SHA256. Sem dependências; usado no proxy e no servidor.
export interface DadosSessao {
  restauranteId: string;
  email: string;
  exp: number; // unix segundos
  v?: number; // versão do acesso (sobe ao trocar e-mail ou senha); token antigo sem v = 0
}

function assinatura(corpo: string, segredo: string): string {
  return createHmac("sha256", segredo).update(corpo).digest("base64url");
}

export function assinarToken(dados: DadosSessao, segredo: string): string {
  const corpo = Buffer.from(JSON.stringify(dados)).toString("base64url");
  return `${corpo}.${assinatura(corpo, segredo)}`;
}

export function lerToken(token: string | undefined, segredo: string, agora = Date.now()): DadosSessao | null {
  if (!token) return null;
  const [corpo, sig] = token.split(".");
  if (!corpo || !sig) return null;
  const esperada = Buffer.from(assinatura(corpo, segredo));
  const recebida = Buffer.from(sig);
  if (esperada.length !== recebida.length || !timingSafeEqual(esperada, recebida)) return null;
  try {
    const dados = JSON.parse(Buffer.from(corpo, "base64url").toString("utf8")) as DadosSessao;
    if (typeof dados.exp !== "number" || dados.exp * 1000 <= agora) return null;
    if (typeof dados.restauranteId !== "string" || typeof dados.email !== "string") return null;
    if (dados.v !== undefined && typeof dados.v !== "number") return null;
    return dados;
  } catch {
    return null;
  }
}
