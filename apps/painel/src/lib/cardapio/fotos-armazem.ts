import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  FOTO_MAX_BYTES,
  NOME_ARQUIVO_FOTO,
  partesDaUrlFoto,
  tipoDaImagem,
  urlDaFoto,
  type TipoFoto,
} from "./foto";

// Fotos do cardápio, PROVISÓRIO: arquivos em apps/painel/.dados/fotos/<restauranteId>/<uuid>.<ext>.
// Na Fase 4 vira um bucket do Supabase Storage (uma pasta por restaurante, com a mesma regra de dono).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export class FotoInvalida extends Error {}

function pastaDo(restauranteId: string): string {
  if (!UUID.test(restauranteId)) throw new FotoInvalida("Restaurante inválido.");
  const base = process.env.FOTOS_DADOS_DIR ?? path.join(process.cwd(), ".dados", "fotos");
  return path.join(base, restauranteId);
}

function caminho(restauranteId: string, arquivo: string): string {
  // Os dois pedaços passam por regex antes de virar caminho: nunca sai da pasta de fotos.
  if (!NOME_ARQUIVO_FOTO.test(arquivo)) throw new FotoInvalida("Arquivo de foto inválido.");
  return path.join(pastaDo(restauranteId), arquivo);
}

// Grava a foto de um restaurante e devolve o endereço dela.
export async function salvarFoto(restauranteId: string, bytes: Uint8Array): Promise<string> {
  if (bytes.length === 0) throw new FotoInvalida("A foto está vazia.");
  if (bytes.length > FOTO_MAX_BYTES) throw new FotoInvalida("A foto passou de 2 MB. Use uma imagem menor.");
  const tipo = tipoDaImagem(bytes);
  if (!tipo) throw new FotoInvalida("Formato não aceito. Use JPG, PNG ou WebP.");

  const arquivo = `${randomUUID()}.${tipo}`;
  const destino = caminho(restauranteId, arquivo);
  await mkdir(path.dirname(destino), { recursive: true });
  const temporario = `${destino}.${process.pid}.tmp`;
  await writeFile(temporario, bytes);
  await rename(temporario, destino);
  return urlDaFoto(restauranteId, arquivo);
}

export async function lerFoto(
  restauranteId: string,
  arquivo: string,
): Promise<{ bytes: Buffer; tipo: TipoFoto } | null> {
  try {
    const bytes = await readFile(caminho(restauranteId, arquivo));
    const tipo = tipoDaImagem(bytes);
    return tipo ? { bytes, tipo } : null;
  } catch (e) {
    if (e instanceof FotoInvalida || (e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}

// A foto existe e é deste restaurante?
export async function fotoDoRestaurante(restauranteId: string, url: string): Promise<boolean> {
  const p = partesDaUrlFoto(url);
  if (!p || p.restauranteId !== restauranteId) return false;
  return (await lerFoto(p.restauranteId, p.arquivo)) !== null;
}

// Apaga uma foto do restaurante (ignora se já não existe ou se não é dele).
export async function apagarFoto(restauranteId: string, url: string | null): Promise<void> {
  const p = url ? partesDaUrlFoto(url) : null;
  if (!p || p.restauranteId !== restauranteId) return;
  await unlink(caminho(p.restauranteId, p.arquivo)).catch(() => undefined);
}
