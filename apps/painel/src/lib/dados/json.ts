import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

// Armazenamento PROVISÓRIO em arquivos JSON (um por restaurante), até o Supabase entrar.

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// Caminho do arquivo de um restaurante. O id é conferido para nunca montar um caminho fora da pasta.
export function arquivoDoBox(pasta: string, restauranteId: string): string {
  if (!UUID.test(restauranteId)) throw new Error("Id de restaurante inválido");
  return path.join(pasta, `${restauranteId}.json`);
}

// Devolve null quando o arquivo ainda não existe.
export async function lerJson<T>(arquivo: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(arquivo, "utf8")) as T;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}

// Grava num temporário e troca de uma vez: nunca fica um arquivo pela metade.
export async function gravarJson(arquivo: string, dados: unknown): Promise<void> {
  await mkdir(path.dirname(arquivo), { recursive: true });
  const temporario = `${arquivo}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(temporario, JSON.stringify(dados, null, 2), "utf8");
  await rename(temporario, arquivo);
}

// Uma alteração por vez em cada chave (duas abas salvando ao mesmo tempo não se atropelam).
const filas = new Map<string, Promise<unknown>>();
export function emSerie<T>(chave: string, tarefa: () => Promise<T>): Promise<T> {
  const anterior = filas.get(chave) ?? Promise.resolve();
  const atual = anterior.catch(() => undefined).then(tarefa);
  filas.set(chave, atual);
  return atual;
}
