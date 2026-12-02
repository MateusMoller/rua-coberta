import "server-only";
import { restaurantePorId } from "@/lib/restaurantes";
import { calcularResultados, type Resultados } from "./calculo";
import { historicoDeExemplo } from "./historico-exemplo";
import { lerEscolha, resolverPeriodo, type Periodo } from "./periodo";

// Ponto único de leitura dos resultados de um box. Recebe só o id do restaurante da SESSÃO;
// da URL vem apenas o período, validado em lerEscolha.
// Hoje lê o histórico de exemplo; com o banco, vira uma consulta `where restaurante_id = $1`
// entre o início do período anterior e agora, reforçada pela RLS (docs/10-resultados.md, seção 6).
export async function resultadosDoBox(
  restauranteId: string,
  params: Record<string, string | string[] | undefined>,
): Promise<{ periodo: Periodo; resultados: Resultados; erro?: string }> {
  const restaurante = restaurantePorId(restauranteId);
  if (!restaurante) throw new Error("Restaurante desconhecido");
  const agora = Date.now();
  const { escolha, erro } = lerEscolha(params, agora);
  const periodo = resolverPeriodo(escolha, agora);
  const subpedidos = historicoDeExemplo(restaurante, periodo.inicioDosDados, agora);

  // Trava de segurança: se a consulta devolver subpedido de outro restaurante, falha alto em vez de somar.
  if (subpedidos.some((s) => s.restauranteId !== restauranteId)) {
    throw new Error("Isolamento violado: subpedido de outro restaurante nos resultados do box");
  }
  return { periodo, resultados: calcularResultados(subpedidos, restauranteId, periodo, agora), erro };
}
