import "server-only";
import { somarDias } from "@/lib/cardapio/tempo";
import { restaurantePorId } from "@/lib/restaurantes";
import { historicoDeExemplo } from "@/lib/resultados/historico-exemplo";
import { inicioDoDiaOperacional } from "@/lib/resultados/periodo";
import { lerFiltros, montarHistorico, primeiroDia, type FiltrosHistorico, type Historico } from "./filtros";

// Ponto único de leitura do histórico de um box. Recebe só o id do restaurante da SESSÃO;
// da URL vêm apenas os filtros, validados em lerFiltros.
// Hoje lê o histórico de exemplo; com o banco, vira uma consulta `where restaurante_id = $1`
// no intervalo pedido (um dia, ou os 60 dias na busca), reforçada pela RLS.
export async function historicoDoBox(
  restauranteId: string,
  params: Record<string, string | string[] | undefined>,
): Promise<{ filtros: FiltrosHistorico; hoje: string; erro?: string; historico: Historico }> {
  const restaurante = restaurantePorId(restauranteId);
  if (!restaurante) throw new Error("Restaurante desconhecido");
  const agora = Date.now();
  const { filtros, hoje, erro } = lerFiltros(params, agora);

  const de = filtros.busca ? primeiroDia(hoje) : filtros.dia;
  const ate = filtros.busca ? hoje : filtros.dia;
  const fim = Math.min(inicioDoDiaOperacional(somarDias(ate, 1)), agora);
  const subpedidos = historicoDeExemplo(restaurante, inicioDoDiaOperacional(de), fim);

  // Trava de segurança: se a consulta devolver subpedido de outro restaurante, falha alto em vez de mostrar.
  if (subpedidos.some((s) => s.restauranteId !== restauranteId)) {
    throw new Error("Isolamento violado: subpedido de outro restaurante no histórico do box");
  }
  return { filtros, hoje, erro, historico: montarHistorico(subpedidos, restauranteId, filtros) };
}
