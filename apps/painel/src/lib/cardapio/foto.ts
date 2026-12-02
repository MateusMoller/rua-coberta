// Regras da foto do item (uma por item, coluna itens.foto_url no banco).
// Puras: usadas no servidor (validação) e nos testes.

export const FOTO_MAX_BYTES = 2 * 1024 * 1024; // depois da redução feita no navegador
export const FOTO_LADO_MAX = 1280; // px, lado maior

export type TipoFoto = "webp" | "jpg" | "png";

export const CONTENT_TYPE: Record<TipoFoto, string> = {
  webp: "image/webp",
  jpg: "image/jpeg",
  png: "image/png",
};

// Descobre o formato pelos primeiros bytes do arquivo (não confia no nome nem no tipo que o navegador diz).
export function tipoDaImagem(b: Uint8Array): TipoFoto | null {
  const ascii = (ini: number, fim: number) => String.fromCharCode(...b.subarray(ini, fim));
  if (b.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length >= 8 && b[0] === 0x89 && ascii(1, 4) === "PNG" && b[4] === 0x0d && b[5] === 0x0a) return "png";
  return null;
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
export const NOME_ARQUIVO_FOTO = new RegExp(`^${UUID}\\.(webp|jpg|png)$`);
const URL_FOTO = new RegExp(`^/fotos/(${UUID})/(${UUID}\\.(?:webp|jpg|png))$`);

// Endereço público da foto. Provisório: servido pelo próprio painel; na Fase 4 vira a URL do Supabase Storage.
export function urlDaFoto(restauranteId: string, arquivo: string): string {
  return `/fotos/${restauranteId}/${arquivo}`;
}

// Separa restaurante e arquivo de uma URL de foto; null se não for uma URL de foto válida.
export function partesDaUrlFoto(url: string): { restauranteId: string; arquivo: string } | null {
  const m = URL_FOTO.exec(url);
  return m ? { restauranteId: m[1]!, arquivo: m[2]! } : null;
}
