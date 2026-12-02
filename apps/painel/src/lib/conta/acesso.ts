import "server-only";
import path from "node:path";
import { CONTAS_DEV } from "@/lib/auth/contas-dev";
import { conferirSenha, gerarHashSenha } from "@/lib/auth/senha";
import { arquivoDoBox, emSerie, gravarJson, lerJson } from "@/lib/dados/json";
import { RESTAURANTES } from "@/lib/restaurantes";
import { ErroConta, limparEmail, problemasDaSenha } from "./regras";

// E-mail e senha de cada box, PROVISÓRIO em .dados/contas/<restauranteId>.json (só o hash da senha).
// Sem arquivo, vale a conta de desenvolvimento (contas-dev.ts). Na Fase 4 isso passa para o Supabase Auth.
// `versao` sobe a cada troca: sessões abertas com a versão antiga deixam de valer.

export interface Acesso {
  restauranteId: string;
  email: string;
  senhaHash: string;
  versao: number;
}

function pasta(): string {
  return process.env.CONTAS_DADOS_DIR ?? path.join(process.cwd(), ".dados", "contas");
}

export async function acessoDoBox(restauranteId: string): Promise<Acesso | undefined> {
  const dev = CONTAS_DEV.find((c) => c.restauranteId === restauranteId);
  if (!dev) return undefined;
  const salvo = await lerJson<Acesso>(arquivoDoBox(pasta(), restauranteId));
  if (salvo && salvo.restauranteId !== restauranteId)
    throw new Error("Arquivo de acesso de outro restaurante");
  return salvo ?? { restauranteId, email: dev.email, senhaHash: dev.senhaHash, versao: 0 };
}

export async function todosAcessos(): Promise<Acesso[]> {
  const lista = await Promise.all(RESTAURANTES.map((r) => acessoDoBox(r.id)));
  return lista.filter((a): a is Acesso => a !== undefined);
}

export async function acessoPorEmail(email: string): Promise<Acesso | undefined> {
  return (await todosAcessos()).find((a) => a.email === email);
}

// Senha atual errada várias vezes seguidas: espera 15 minutos (mesma regra do login).
const LIMITE_FALHAS = 5;
const JANELA_MS = 15 * 60 * 1000;
const falhas = new Map<string, { n: number; desde: number }>();

async function exigirSenhaAtual(acesso: Acesso, senha: unknown, agora: number): Promise<void> {
  const reg = falhas.get(acesso.restauranteId);
  if (reg && agora - reg.desde < JANELA_MS && reg.n >= LIMITE_FALHAS) {
    throw new ErroConta("Muitas tentativas com a senha errada. Espere 15 minutos e tente de novo.");
  }
  const ok = typeof senha === "string" && senha.length > 0 && (await conferirSenha(senha, acesso.senhaHash));
  if (!ok) {
    const atual = reg && agora - reg.desde < JANELA_MS ? reg : { n: 0, desde: agora };
    falhas.set(acesso.restauranteId, { n: atual.n + 1, desde: atual.desde });
    throw new ErroConta("A senha atual não confere.");
  }
  falhas.delete(acesso.restauranteId);
}

export function limparTentativasDeAcessoParaTeste() {
  falhas.clear();
}

// Todas as trocas passam por uma fila só: dois boxes não conseguem pegar o mesmo e-mail ao mesmo tempo.
function alterarAcesso(restauranteId: string, alterar: (atual: Acesso) => Promise<Acesso>): Promise<Acesso> {
  return emSerie("acessos", async () => {
    const atual = await acessoDoBox(restauranteId);
    if (!atual) throw new ErroConta("Conta não encontrada.");
    const novo = await alterar(atual);
    if (novo.restauranteId !== restauranteId) throw new Error("Isolamento violado ao gravar acesso");
    await gravarJson(arquivoDoBox(pasta(), restauranteId), novo);
    return novo;
  });
}

export function trocarEmail(
  restauranteId: string,
  entrada: { email: unknown; senhaAtual: unknown },
  agora = Date.now(),
): Promise<Acesso> {
  return alterarAcesso(restauranteId, async (atual) => {
    const email = limparEmail(entrada.email);
    if (email === atual.email) throw new ErroConta("Esse já é o seu e-mail de acesso.");
    await exigirSenhaAtual(atual, entrada.senhaAtual, agora);
    const outros = (await todosAcessos()).filter((a) => a.restauranteId !== restauranteId);
    if (outros.some((a) => a.email === email)) throw new ErroConta("Esse e-mail já é usado por outro box.");
    return { ...atual, email, versao: atual.versao + 1 };
  });
}

export function trocarSenha(
  restauranteId: string,
  entrada: { senhaAtual: unknown; nova: unknown; confirmacao: unknown },
  agora = Date.now(),
): Promise<Acesso> {
  return alterarAcesso(restauranteId, async (atual) => {
    const problemas = problemasDaSenha(entrada.nova, entrada.confirmacao, atual.email);
    if (problemas.length) throw new ErroConta(problemas.join(" "));
    await exigirSenhaAtual(atual, entrada.senhaAtual, agora);
    const nova = entrada.nova as string;
    if (await conferirSenha(nova, atual.senhaHash)) throw new ErroConta("A senha nova é igual à atual.");
    return { ...atual, senhaHash: await gerarHashSenha(nova), versao: atual.versao + 1 };
  });
}
