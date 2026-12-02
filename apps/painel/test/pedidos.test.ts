import { describe, expect, it } from "vitest";
import { pedidosDeExemplo } from "@/lib/pedidos/exemplo";
import { filaFIFO, formatarReais, totalDosItens, type SubpedidoPainel } from "@/lib/pedidos/tipos";
import { RESTAURANTES } from "@/lib/restaurantes";

function pedido(
  id: string,
  pagoEm: string,
  status: SubpedidoPainel["status"],
  numero = 1,
  restauranteId = "r1",
): SubpedidoPainel {
  return {
    subpedidoId: id,
    restauranteId,
    pedidoNumero: numero,
    mesa: 1,
    clienteNome: null,
    itens: [],
    totalCentavos: 100,
    pagoEm,
    pagamento: "pix",
    status,
    etapaDesde: pagoEm,
  };
}

describe("fila FIFO", () => {
  it("ordena pelo horário do pagamento, mais antigo primeiro", () => {
    const fila = filaFIFO([
      pedido("c", "2026-12-05T20:10:00Z", "enviado"),
      pedido("a", "2026-12-05T19:50:00Z", "aceito"),
      pedido("b", "2026-12-05T20:00:00Z", "pronto"),
    ]);
    expect(fila.map((p) => p.subpedidoId)).toEqual(["a", "b", "c"]);
  });

  it("tira da fila o que foi entregue ou recusado", () => {
    const fila = filaFIFO([
      pedido("a", "2026-12-05T19:50:00Z", "entregue"),
      pedido("b", "2026-12-05T20:00:00Z", "recusado"),
      pedido("c", "2026-12-05T20:10:00Z", "enviado"),
    ]);
    expect(fila.map((p) => p.subpedidoId)).toEqual(["c"]);
  });

  it("desempata pelo número do pedido", () => {
    const t = "2026-12-05T20:00:00Z";
    const fila = filaFIFO([pedido("x", t, "enviado", 1051), pedido("y", t, "enviado", 1050)]);
    expect(fila.map((p) => p.subpedidoId)).toEqual(["y", "x"]);
  });
});

describe("pedidos de exemplo", () => {
  const agora = Date.parse("2026-12-05T23:00:00Z");

  it("todo restaurante tem pedidos, com total igual à soma dos itens", () => {
    for (const r of RESTAURANTES) {
      const pedidos = pedidosDeExemplo(r, agora);
      expect(pedidos.length).toBeGreaterThan(0);
      for (const p of pedidos) {
        expect(p.itens.length).toBeGreaterThan(0);
        expect(Number.isInteger(p.totalCentavos)).toBe(true);
        expect(p.totalCentavos).toBe(totalDosItens(p.itens));
        expect(p.mesa).toBeGreaterThanOrEqual(1);
        expect(p.mesa).toBeLessThanOrEqual(30);
      }
    }
  });

  it("tem pedidos nas três etapas e a etapa nunca começa antes do pagamento", () => {
    for (const r of RESTAURANTES) {
      const pedidos = pedidosDeExemplo(r, agora);
      for (const s of ["enviado", "aceito", "pronto"] as const) {
        expect(pedidos.some((p) => p.status === s)).toBe(true);
      }
      for (const p of pedidos) {
        expect(Date.parse(p.etapaDesde)).toBeGreaterThanOrEqual(Date.parse(p.pagoEm));
        expect(Date.parse(p.etapaDesde)).toBeLessThanOrEqual(agora);
      }
    }
  });

  it("é igual a cada geração (determinístico)", () => {
    const r = RESTAURANTES[0]!;
    expect(pedidosDeExemplo(r, agora)).toEqual(pedidosDeExemplo(r, agora));
  });

  it("formata centavos em reais só na exibição", () => {
    expect(formatarReais(13100)).toMatch(/131,00/);
  });
});
