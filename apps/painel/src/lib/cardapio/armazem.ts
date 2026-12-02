import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { cardapioInicial } from "./seed";
import type { Cardapio } from "./tipos";

// Armazenamento PROVISÓRIO do cardápio: um arquivo JSON por restaurante em apps/painel/.dados/cardapios/.
// Mesmo formato das tabelas do Supabase; nas próximas fases este módulo passa a ler e gravar no banco,
// e o resto do painel não muda.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function pasta(): string {
  return process.env.CARDAPIO_DADOS_DIR ?? path.join(process.cwd(), ".dados", "cardapios");
}

function arquivoDo(restauranteId: string): string {
  // O id vem da sessão, mas conferimos o formato para nunca montar um caminho fora da pasta.
  if (!UUID.test(restauranteId)) throw new Error("Id de restaurante inválido");
  return path.join(pasta(), `${restauranteId}.json`);
}

async function ler(restauranteId: string, agora: number): Promise<Cardapio> {
  try {
    const c = JSON.parse(await readFile(arquivoDo(restauranteId), "utf8")) as Cardapio;
    if (c.restauranteId !== restauranteId) throw new Error("Arquivo de cardápio de outro restaurante");
    // Arquivos gravados antes da foto existir não têm o campo.
    return {
      ...c,
      itens: c.itens.map((i) => ({ ...i, fotoUrl: i.fotoUrl ?? null })),
      promos: c.promos ?? [],
    };
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return cardapioInicial(restauranteId, agora);
    throw e;
  }
}

async function gravar(c: Cardapio): Promise<void> {
  await mkdir(pasta(), { recursive: true });
  const destino = arquivoDo(c.restauranteId);
  const temporario = `${destino}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(temporario, JSON.stringify(c, null, 2), "utf8");
  await rename(temporario, destino); // troca atômica: nunca fica um arquivo pela metade
}

// Uma alteração por vez em cada cardápio (duas abas salvando ao mesmo tempo não se atropelam).
const filas = new Map<string, Promise<unknown>>();
function emSerie<T>(chave: string, tarefa: () => Promise<T>): Promise<T> {
  const anterior = filas.get(chave) ?? Promise.resolve();
  const atual = anterior.catch(() => undefined).then(tarefa);
  filas.set(chave, atual);
  return atual;
}

export async function cardapioDoBox(
  restauranteId: string,
): Promise<{ cardapio: Cardapio; geradoEm: number }> {
  const geradoEm = Date.now();
  return { cardapio: await ler(restauranteId, geradoEm), geradoEm };
}

export function alterarCardapio(
  restauranteId: string,
  alterar: (atual: Cardapio, agora: number) => Cardapio,
): Promise<Cardapio> {
  return emSerie(restauranteId, async () => {
    const agora = Date.now();
    const atual = await ler(restauranteId, agora);
    const novo = alterar(atual, agora);
    if (novo.restauranteId !== restauranteId) throw new Error("Isolamento violado ao gravar cardápio");
    if (novo !== atual) await gravar(novo);
    return novo;
  });
}
