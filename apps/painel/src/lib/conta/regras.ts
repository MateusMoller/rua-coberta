// Regras dos dados de conta do box (nome, e-mail, senha). Sem acesso a arquivo: testável e usável no navegador.

export class ErroConta extends Error {}

export const NOME_MIN = 2;
export const NOME_MAX = 40;
export const SENHA_MIN = 8;
export const SENHA_MAX = 200;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function limparNome(nome: unknown): string {
  const n = typeof nome === "string" ? nome.replace(/\s+/g, " ").trim() : "";
  if (n.length < NOME_MIN) throw new ErroConta("Dê um nome ao restaurante.");
  if (n.length > NOME_MAX) throw new ErroConta(`Nome com até ${NOME_MAX} letras.`);
  return n;
}

export function limparEmail(email: unknown): string {
  const e = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!EMAIL.test(e) || e.length > 120) throw new ErroConta("Digite um e-mail válido.");
  return e;
}

// Problemas da senha nova, todos de uma vez (lista vazia = pode salvar).
export function problemasDaSenha(nova: unknown, confirmacao: unknown, email: string): string[] {
  const s = typeof nova === "string" ? nova : "";
  const erros: string[] = [];
  if (s.length < SENHA_MIN) erros.push(`A senha nova precisa ter pelo menos ${SENHA_MIN} caracteres.`);
  if (s.length > SENHA_MAX) erros.push("Senha longa demais.");
  if (s && s.toLowerCase() === email.toLowerCase()) erros.push("A senha não pode ser o seu e-mail.");
  if (s !== confirmacao) erros.push("A confirmação não é igual à senha nova.");
  return erros;
}
