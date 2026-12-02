import "server-only";
import { RESTAURANTES } from "@/lib/restaurantes";
import { subpedidosDaPraca } from "./exemplo";
import { somenteDoRestaurante, type SubpedidoPainel } from "./tipos";

// Ponto único de leitura dos pedidos de um box.
// Recebe só o id do restaurante da SESSÃO (nunca um id vindo do navegador).
// Hoje lê os pedidos de exemplo da praça inteira e filtra, como a consulta
// `where restaurante_id = $1` fará no Supabase (Fases 7 e 8), reforçada pelo RLS.
export async function pedidosDoBox(
  restauranteId: string,
): Promise<{ pedidos: SubpedidoPainel[]; geradoEm: number }> {
  const geradoEm = Date.now();
  const pedidos = somenteDoRestaurante(subpedidosDaPraca(RESTAURANTES, geradoEm), restauranteId);

  // Trava de segurança: se algum dia a consulta devolver pedido de outro restaurante, falha alto em vez de mostrar.
  if (pedidos.some((p) => p.restauranteId !== restauranteId)) {
    throw new Error("Isolamento violado: pedido de outro restaurante na consulta do box");
  }
  return { pedidos, geradoEm };
}
