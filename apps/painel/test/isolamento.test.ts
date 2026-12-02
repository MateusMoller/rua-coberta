import { describe, expect, it } from "vitest";
import { pedidosDoBox } from "@/lib/pedidos/fonte";
import { somenteDoRestaurante, type SubpedidoPainel } from "@/lib/pedidos/tipos";
import { RESTAURANTES } from "@/lib/restaurantes";

// Regra 7 do CLAUDE.md: o restaurante logado vê só os próprios pedidos.
describe("isolamento de pedidos por restaurante", () => {
  it("cada box recebe só subpedidos do próprio restaurante", async () => {
    for (const r of RESTAURANTES) {
      const { pedidos } = await pedidosDoBox(r.id);
      expect(pedidos.length).toBeGreaterThan(0);
      for (const p of pedidos) {
        expect(p.restauranteId).toBe(r.id);
        // itens de exemplo carregam o prefixo do restaurante dono
        for (const i of p.itens) expect(i.itemId.startsWith(r.id.slice(0, 8))).toBe(true);
      }
    }
  });

  it("nenhum subpedido aparece em dois boxes", async () => {
    const vistos = new Map<string, string>();
    for (const r of RESTAURANTES) {
      const { pedidos } = await pedidosDoBox(r.id);
      for (const p of pedidos) {
        expect(vistos.has(p.subpedidoId), `${p.subpedidoId} já visto em ${vistos.get(p.subpedidoId)}`).toBe(
          false,
        );
        vistos.set(p.subpedidoId, r.nome);
      }
    }
  });

  it("restaurante desconhecido não recebe nada", async () => {
    const { pedidos } = await pedidosDoBox("00000000-0000-0000-0000-000000000000");
    expect(pedidos).toEqual([]);
  });

  it("o filtro descarta pedidos de outro restaurante numa lista misturada", () => {
    const base = { pedidoNumero: 1, mesa: 1, clienteNome: null, itens: [], totalCentavos: 100 };
    const lista: SubpedidoPainel[] = [
      {
        ...base,
        subpedidoId: "a",
        restauranteId: "pizzaria",
        pagoEm: "2026-12-05T20:00:00Z",
        pagamento: "pix",
        status: "enviado",
        etapaDesde: "2026-12-05T20:00:00Z",
      },
      {
        ...base,
        subpedidoId: "b",
        restauranteId: "sushi",
        pagoEm: "2026-12-05T20:01:00Z",
        pagamento: "pix",
        status: "enviado",
        etapaDesde: "2026-12-05T20:00:00Z",
      },
    ];
    expect(somenteDoRestaurante(lista, "pizzaria").map((p) => p.subpedidoId)).toEqual(["a"]);
    expect(somenteDoRestaurante(lista, "burger")).toEqual([]);
  });
});
