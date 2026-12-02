// Subpedido como o restaurante recebe (espelha contracts/pedido-criado.schema.json),
// mas com dinheiro em centavos, como em todo o sistema (CLAUDE.md, regra 1).

export type StatusSubpedido = "enviado" | "aceito" | "pronto" | "entregue" | "recusado";
export type MotivoRecusa = "item_indisponivel" | "restaurante_fechado" | "outro";

export interface OpcaoPedido {
  grupo: string;
  nome: string;
  precoExtraCentavos: number;
}

export interface ItemPedido {
  itemId: string;
  nome: string;
  qtd: number;
  precoUnitarioCentavos: number; // já inclui as opções
  opcoes: OpcaoPedido[];
  obs: string | null;
}

export interface SubpedidoPainel {
  subpedidoId: string;
  restauranteId: string; // dono do subpedido; o painel só mostra os do restaurante logado
  pedidoNumero: number;
  mesa: number;
  clienteNome: string | null;
  itens: ItemPedido[];
  totalCentavos: number;
  pagoEm: string; // ISO 8601, UTC
  pagamento: "pix" | "cartao";
  status: StatusSubpedido;
  etapaDesde: string; // ISO 8601: quando entrou no status atual (subpedidos.atualizado_em)
}

export const STATUS_NA_FILA: readonly StatusSubpedido[] = ["enviado", "aceito", "pronto"];

// Isolamento por restaurante (CLAUDE.md, regra 7): descarta qualquer subpedido de outro restaurante.
export function somenteDoRestaurante(
  pedidos: readonly SubpedidoPainel[],
  restauranteId: string,
): SubpedidoPainel[] {
  return pedidos.filter((p) => p.restauranteId === restauranteId);
}

// FIFO: quem pagou primeiro aparece primeiro. Desempate pelo número do pedido.
export function filaFIFO(pedidos: readonly SubpedidoPainel[]): SubpedidoPainel[] {
  return pedidos
    .filter((p) => STATUS_NA_FILA.includes(p.status))
    .sort((a, b) => Date.parse(a.pagoEm) - Date.parse(b.pagoEm) || a.pedidoNumero - b.pedidoNumero);
}

export function formatarReais(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function totalDosItens(itens: readonly ItemPedido[]): number {
  return itens.reduce((s, i) => s + i.precoUnitarioCentavos * i.qtd, 0);
}
