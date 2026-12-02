// Configuração da sessão. O segredo vem só do ambiente (CLAUDE.md, regra 8).
export const COOKIE_SESSAO = "rc_sessao";
export const DURACAO_SESSAO_S = 12 * 60 * 60; // um turno longo de praça

export function segredoSessao(): string {
  const s = process.env.PAINEL_SESSION_SECRET;
  if (!s || s.length < 32) {
    throw new Error("Defina PAINEL_SESSION_SECRET (32+ caracteres) em apps/painel/.env.local");
  }
  return s;
}
