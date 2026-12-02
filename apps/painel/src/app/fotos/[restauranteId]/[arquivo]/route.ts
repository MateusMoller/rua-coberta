import { CONTENT_TYPE } from "@/lib/cardapio/foto";
import { lerFoto } from "@/lib/cardapio/fotos-armazem";

// Fotos do cardápio são públicas (a atendente vai mandá-las no WhatsApp).
// Cada arquivo tem nome único, então pode ficar em cache para sempre.
export async function GET(_req: Request, ctx: RouteContext<"/fotos/[restauranteId]/[arquivo]">) {
  const { restauranteId, arquivo } = await ctx.params;
  const foto = await lerFoto(restauranteId, arquivo);
  if (!foto) return new Response("Foto não encontrada", { status: 404 });
  return new Response(new Uint8Array(foto.bytes), {
    headers: {
      "Content-Type": CONTENT_TYPE[foto.tipo],
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
