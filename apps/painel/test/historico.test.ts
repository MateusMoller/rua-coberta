import { describe, expect, it } from "vitest";
import { combinaComBusca, lerFiltros, montarHistorico, MAX_RESULTADOS_BUSCA } from "@/lib/historico/filtros";
import type { SubpedidoHistorico } from "@/lib/resultados/calculo";
import { historicoDeExemplo } from "@/lib/resultados/historico-exemplo";
import { RESTAURANTES } from "@/lib/restaurantes";

// 02/12/2026, quarta, 21:00 em São Paulo (UTC-3).
const AGORA = Date.parse("2026-12-03T00:00:00Z");

let seq = 0;
function sub(pagoEm: string, extra: Partial<SubpedidoHistorico> = {}): SubpedidoHistorico {
  seq++;
  return {
    subpedidoId: `s${seq}`,
    restauranteId: "A",
    pedidoNumero: 2000 + seq,
    mesa: 7,
    clienteNome: "Letícia",
    pagoEm,
    pagamento: "pix",
    status: "entregue",
    motivoRecusa: null,
    totalCentavos: 1000,
    estornadoCentavos: 0,
    itens: [
      { itemId: "p", nome: "Pão de queijo", qtd: 1, precoUnitarioCentavos: 1000, opcoes: [], obs: null },
    ],
    ...extra,
  };
}

describe("filtros do histórico", () => {
  it("padrão é hoje, todos, sem busca", () => {
    expect(lerFiltros({}, AGORA)).toEqual({
      filtros: { dia: "2026-12-02", situacao: "todos", busca: "" },
      hoje: "2026-12-02",
    });
  });

  it("dia fora do histórico ou inválido volta para hoje com aviso", () => {
    expect(lerFiltros({ dia: "2026-12-05" }, AGORA)).toMatchObject({
      filtros: { dia: "2026-12-02" },
      erro: expect.stringMatching(/ainda não chegou/),
    });
    expect(lerFiltros({ dia: "2026-09-01" }, AGORA).erro).toMatch(/últimos 60 dias/);
    expect(lerFiltros({ dia: "2026-02-31" }, AGORA).erro).toMatch(/inválida/);
    expect(lerFiltros({ dia: "2026-10-04" }, AGORA).filtros.dia).toBe("2026-10-04"); // 60º dia ainda vale
    expect(lerFiltros({ dia: ["2026-12-01"] }, AGORA).filtros.dia).toBe("2026-12-02");
  });

  it("situação desconhecida vira 'todos'; busca limpa e curta", () => {
    const { filtros } = lerFiltros({ situacao: "apagados", busca: "  pão   de  queijo " }, AGORA);
    expect(filtros).toMatchObject({ situacao: "todos", busca: "pão de queijo" });
    expect(lerFiltros({ busca: "x".repeat(100) }, AGORA).filtros.busca).toHaveLength(40);
  });
});

describe("montar o histórico", () => {
  const dados = [
    sub("2026-12-02T15:00:00Z"), // quarta 12:00
    sub("2026-12-03T03:30:00Z", { status: "recusado", motivoRecusa: "outro", estornadoCentavos: 1000 }), // quinta 00:30, ainda quarta
    sub("2026-12-01T15:00:00Z", { mesa: 12, clienteNome: "Rafael" }), // terça
    sub("2026-12-02T16:00:00Z", { restauranteId: "B", clienteNome: "Letícia" }), // outro box
  ];
  const quarta = { dia: "2026-12-02", situacao: "todos" as const, busca: "" };

  it("um dia: do mais recente para o mais antigo, com o resumo do dia", () => {
    const h = montarHistorico(dados, "A", quarta);
    expect(h.pedidos.map((p) => p.subpedidoId)).toEqual(["s2", "s1"]);
    expect(h.resumoDoDia).toMatchObject({ pedidos: 1, recusados: 1, faturamentoCentavos: 1000 });
  });

  it("filtra por situação sem mudar o resumo do dia", () => {
    const h = montarHistorico(dados, "A", { ...quarta, situacao: "recusados" });
    expect(h.pedidos.map((p) => p.subpedidoId)).toEqual(["s2"]);
    expect(h.resumoDoDia?.pagos).toBe(2);
    expect(montarHistorico(dados, "A", { ...quarta, situacao: "entregues" }).pedidos).toHaveLength(1);
  });

  it("o box A nunca vê pedidos do box B", () => {
    expect(montarHistorico(dados, "A", quarta).pedidos.every((p) => p.restauranteId === "A")).toBe(true);
    expect(montarHistorico(dados, "B", quarta).pedidos.map((p) => p.subpedidoId)).toEqual(["s4"]);
    expect(montarHistorico(dados, "A", { ...quarta, busca: "2004" }).pedidos).toEqual([]);
  });

  it("busca por número, mesa, cliente ou item, em todos os dias, sem acento", () => {
    expect(montarHistorico(dados, "A", { ...quarta, busca: "2003" }).pedidos.map((p) => p.mesa)).toEqual([
      12,
    ]);
    expect(montarHistorico(dados, "A", { ...quarta, busca: "12" }).pedidos.map((p) => p.subpedidoId)).toEqual(
      ["s3"],
    );
    expect(montarHistorico(dados, "A", { ...quarta, busca: "rafa" }).encontrados).toBe(1);
    expect(montarHistorico(dados, "A", { ...quarta, busca: "leticia" }).encontrados).toBe(2);
    expect(montarHistorico(dados, "A", { ...quarta, busca: "PAO" }).encontrados).toBe(3);
    expect(combinaComBusca(dados[0]!, "pizza")).toBe(false);
    expect(montarHistorico(dados, "A", { ...quarta, busca: "rafa" }).resumoDoDia).toBeNull();
  });

  it("a busca mostra no máximo 100 pedidos, mas conta todos", () => {
    const muitos = Array.from({ length: 130 }, (_, i) =>
      sub(new Date(Date.parse("2026-11-20T15:00:00Z") + i * 60_000).toISOString()),
    );
    const h = montarHistorico(muitos, "A", { ...quarta, busca: "queijo" });
    expect(h.pedidos).toHaveLength(MAX_RESULTADOS_BUSCA);
    expect(h.encontrados).toBe(130);
  });
});

describe("histórico de exemplo", () => {
  it("números de pedido únicos na praça e crescentes com o tempo", () => {
    const inicio = Date.parse("2026-11-25T08:00:00Z");
    const todos = RESTAURANTES.flatMap((r) => historicoDeExemplo(r, inicio, AGORA));
    const numeros = todos.map((s) => s.pedidoNumero);
    expect(new Set(numeros).size).toBe(numeros.length);
    const pizzaria = todos.filter((s) => s.restauranteId === RESTAURANTES[0]!.id);
    const ordenados = [...pizzaria].sort((a, b) => a.pagoEm.localeCompare(b.pagoEm));
    expect(ordenados.map((s) => s.pedidoNumero)).toEqual(
      [...numeros.slice(0, pizzaria.length)].sort((a, b) => a - b),
    );
    expect(pizzaria.every((s) => s.mesa >= 1 && s.mesa <= 30)).toBe(true);
  });
});
