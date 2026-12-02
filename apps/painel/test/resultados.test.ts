import { describe, expect, it } from "vitest";
import {
  calcularNumeros,
  calcularResultados,
  variacao,
  variacaoPontos,
  type SubpedidoHistorico,
} from "@/lib/resultados/calculo";
import { historicoDeExemplo } from "@/lib/resultados/historico-exemplo";
import { descreverComparacao, diaOperacional, lerEscolha, resolverPeriodo } from "@/lib/resultados/periodo";
import { RESTAURANTES } from "@/lib/restaurantes";

// Horas já em UTC (São Paulo = UTC-3). 02/12/2026 é quarta-feira.
const QUARTA_21H = Date.parse("2026-12-03T00:00:00Z");
const QUINTA_01H = Date.parse("2026-12-03T04:00:00Z");
const QUINTA_06H = Date.parse("2026-12-03T09:00:00Z");

let seq = 0;
function sub(
  pagoEm: string,
  totalCentavos: number,
  extra: Partial<SubpedidoHistorico> = {},
): SubpedidoHistorico {
  return {
    subpedidoId: `s${++seq}`,
    restauranteId: "A",
    pedidoNumero: 1000 + seq,
    mesa: 1,
    clienteNome: null,
    pagoEm,
    pagamento: "pix",
    status: "entregue",
    motivoRecusa: null,
    totalCentavos,
    estornadoCentavos: 0,
    itens: [
      { itemId: "pizza", nome: "Pizza", qtd: 1, precoUnitarioCentavos: totalCentavos, opcoes: [], obs: null },
    ],
    ...extra,
  };
}

describe("dia operacional e período", () => {
  it("o dia vira às 05:00 de São Paulo", () => {
    expect(diaOperacional(QUARTA_21H)).toBe("2026-12-02");
    expect(diaOperacional(QUINTA_01H)).toBe("2026-12-02"); // turno da madrugada ainda é quarta
    expect(diaOperacional(QUINTA_06H)).toBe("2026-12-03");
  });

  it("hoje compara com o mesmo dia da semana passada até a mesma hora", () => {
    const p = resolverPeriodo({ tipo: "hoje" }, QUARTA_21H);
    expect(p.dias).toEqual(["2026-12-02"]);
    expect(new Date(p.atual.inicio).toISOString()).toBe("2026-12-02T08:00:00.000Z");
    expect(p.atual.fim).toBe(QUARTA_21H);
    expect(new Date(p.anterior.inicio).toISOString()).toBe("2026-11-25T08:00:00.000Z");
    expect(new Date(p.anterior.fim).toISOString()).toBe("2026-11-26T00:00:00.000Z");
    expect(descreverComparacao(p)).toBe("Hoje até agora, comparado com quarta passada até a mesma hora.");
  });

  it("7 e 30 dias incluem hoje e comparam com o mesmo tanto de dias antes", () => {
    const p7 = resolverPeriodo({ tipo: "7d" }, QUARTA_21H);
    expect(p7.dias[0]).toBe("2026-11-26");
    expect(p7.dias).toHaveLength(7);
    expect(descreverComparacao(p7)).toBe("26/11 a 02/12 (hoje até agora), comparado com 19/11 a 25/11.");
    const p30 = resolverPeriodo({ tipo: "30d" }, QUARTA_21H);
    expect(p30.dias).toHaveLength(30);
    expect(p30.deslocamentoDias).toBe(30);
    expect(p30.semanasDasBarras).toBe(4); // colunas: sábado com sábado
    const curto = resolverPeriodo({ tipo: "datas", de: "2026-11-28", ate: "2026-11-30" }, QUARTA_21H);
    expect(curto.semanasDasBarras).toBe(1);
    expect(new Date(curto.inicioDosDados).toISOString()).toBe("2026-11-21T08:00:00.000Z");
  });

  it("período escolhido: dias inteiros, comparado com os dias logo antes", () => {
    const p = resolverPeriodo({ tipo: "datas", de: "2026-11-01", ate: "2026-11-10" }, QUARTA_21H);
    expect(p.dias).toHaveLength(10);
    expect(new Date(p.atual.fim).toISOString()).toBe("2026-11-11T08:00:00.000Z");
    expect(p.emAndamento).toBe(false);
    expect(descreverComparacao(p)).toBe("01/11 a 10/11, comparado com 22/10 a 31/10.");
  });

  it("lê a escolha da URL sem confiar nela", () => {
    expect(lerEscolha({ periodo: "30d" }, QUARTA_21H)).toEqual({ escolha: { tipo: "30d" } });
    expect(lerEscolha({ periodo: "1000d" }, QUARTA_21H)).toEqual({ escolha: { tipo: "7d" } });
    expect(lerEscolha({}, QUARTA_21H)).toEqual({ escolha: { tipo: "7d" } });
    expect(lerEscolha({ de: "2026-11-01", ate: "2026-11-10" }, QUARTA_21H).escolha).toEqual({
      tipo: "datas",
      de: "2026-11-01",
      ate: "2026-11-10",
    });
    const erro = (de: string, ate: string) => lerEscolha({ de, ate }, QUARTA_21H).erro;
    expect(erro("2026-11-10", "2026-11-01")).toMatch(/depois da data de fim/);
    expect(erro("2026-12-01", "2026-12-05")).toMatch(/depois de hoje/);
    expect(erro("2026-02-30", "2026-03-01")).toMatch(/duas datas/);
    expect(erro("2026-01-01", "2026-11-30")).toMatch(/até 62 dias/);
    expect(lerEscolha({ de: ["2026-11-01"], ate: "2026-11-02" }, QUARTA_21H).erro).toBeDefined();
  });
});

describe("números do período", () => {
  it("recusado não entra no faturamento nem nos pedidos, só na taxa e no devolvido", () => {
    const n = calcularNumeros([
      sub("2026-12-02T15:00:00Z", 5000),
      sub("2026-12-02T15:10:00Z", 3333),
      sub("2026-12-02T15:20:00Z", 4000, {
        status: "recusado",
        motivoRecusa: "item_indisponivel",
        estornadoCentavos: 4000,
      }),
      sub("2026-12-02T15:30:00Z", 2000, { estornadoCentavos: 500 }), // estorno parcial
    ]);
    expect(n).toEqual({
      faturamentoCentavos: 9833,
      pedidos: 3,
      ticketMedioCentavos: 3278, // 9833 / 3 = 3277,67, arredondado
      pagos: 4,
      recusados: 1,
      taxaRecusa: 0.25,
      devolvidoCentavos: 4000,
    });
    expect(Number.isInteger(n.ticketMedioCentavos)).toBe(true);
    expect(calcularNumeros([])).toMatchObject({ ticketMedioCentavos: null, taxaRecusa: null });
  });

  it("variação em %, em pontos para taxas, e 'novo' sem base", () => {
    expect(variacao(112, 100)).toEqual({ tipo: "pct", valor: 0.12 });
    expect(variacao(5, 0)).toEqual({ tipo: "novo" });
    expect(variacao(0, 0)).toEqual({ tipo: "igual" });
    expect(variacaoPontos(0.018, 0.024)).toBe(-0.6);
    expect(variacaoPontos(0.02, null)).toBeNull();
  });
});

describe("resultados do box", () => {
  const p = resolverPeriodo({ tipo: "7d" }, QUINTA_01H);
  const dados = [
    sub("2026-12-02T15:00:00Z", 5000), // hoje
    sub("2026-12-03T03:00:00Z", 2000), // quarta, 00:00: ainda é o dia de quarta
    sub("2026-11-25T15:00:00Z", 4000), // quarta passada (anterior)
    sub("2026-11-26T05:00:00Z", 1500), // quarta passada 02:00, depois da hora de agora: só na barra
    sub("2026-11-27T15:00:00Z", 3000, {
      itens: [
        {
          itemId: "pizza",
          nome: "Pizza (nome antigo)",
          qtd: 1,
          precoUnitarioCentavos: 2000,
          opcoes: [],
          obs: null,
        },
        { itemId: "refri", nome: "Refri", qtd: 2, precoUnitarioCentavos: 500, opcoes: [], obs: null },
      ],
    }),
    sub("2026-11-28T15:00:00Z", 900, {
      status: "recusado",
      motivoRecusa: "item_indisponivel",
      estornadoCentavos: 900,
    }),
    sub("2026-12-01T15:00:00Z", 7777, { restauranteId: "B" }), // outro box
  ];
  const r = calcularResultados(dados, "A", p, QUINTA_01H);

  it("o box A nunca vê números do box B", () => {
    expect(r.atual.faturamentoCentavos).toBe(5000 + 2000 + 3000);
    expect(r.barras.some((b) => b.atualCentavos === 7777)).toBe(false);
    const soB = calcularResultados(dados, "B", p, QUINTA_01H);
    expect(soB.atual.faturamentoCentavos).toBe(7777);
    expect(soB.itens.map((i) => i.itemId)).toEqual(["pizza"]);
    expect(calcularResultados(dados, "C", p, QUINTA_01H).atual.pagos).toBe(0);
  });

  it("período anterior vai até a mesma hora", () => {
    expect(r.anterior.faturamentoCentavos).toBe(4000);
  });

  it("faturamento por dia, com o dia anterior inteiro em segundo plano", () => {
    expect(r.granularidade).toBe("dia");
    expect(r.barras).toHaveLength(7);
    expect(r.barras[6]).toEqual({
      chave: "2026-12-02",
      atualCentavos: 7000,
      anteriorCentavos: 5500,
      emAndamento: true,
    });
    expect(r.barras[1]).toMatchObject({ chave: "2026-11-27", atualCentavos: 3000, emAndamento: false });
  });

  it("mais vendidos por faturamento, com o nome do retrato mais recente", () => {
    expect(r.itens.map((i) => [i.nome, i.unidades, i.faturamentoCentavos])).toEqual([
      ["Pizza", 3, 9000],
      ["Refri", 2, 1000],
    ]);
    expect(r.itens[0]!.participacao).toBeCloseTo(0.9);
    expect(r.itens[0]!.variacao).toEqual({ tipo: "pct", valor: 2 }); // 3 unidades contra 1
    expect(r.itens[1]!.variacao).toEqual({ tipo: "novo" });
  });

  it("recusas por motivo", () => {
    expect(r.recusasPorMotivo).toEqual([{ motivo: "item_indisponivel", quantidade: 1 }]);
    expect(r.atual.devolvidoCentavos).toBe(900);
  });

  it("hoje: faturamento por hora, só nas horas com movimento", () => {
    const h = calcularResultados(dados, "A", resolverPeriodo({ tipo: "hoje" }, QUINTA_01H), QUINTA_01H);
    expect(h.granularidade).toBe("hora");
    expect(h.barras[0]).toMatchObject({ chave: "12", atualCentavos: 5000, anteriorCentavos: 4000 });
    expect(h.barras.map((b) => b.chave).at(-1)).toBe("02");
    expect(h.barras.find((b) => b.chave === "00")).toMatchObject({
      atualCentavos: 2000,
      anteriorCentavos: 0,
    });
    expect(h.barras.find((b) => b.chave === "02")).toMatchObject({
      atualCentavos: 0,
      anteriorCentavos: 1500,
    });
    expect(h.barras.find((b) => b.chave === "01")).toMatchObject({ emAndamento: true });
    expect(h.barras.find((b) => b.chave === "20")).toMatchObject({ atualCentavos: 0, anteriorCentavos: 0 });
  });
});

describe("histórico de exemplo", () => {
  const pizzaria = RESTAURANTES[0]!;
  const inicio = Date.parse("2026-10-01T08:00:00Z");

  it("é o mesmo a cada carga e só tem o próprio box", () => {
    const a = historicoDeExemplo(pizzaria, inicio, QUARTA_21H);
    const b = historicoDeExemplo(pizzaria, inicio, QUARTA_21H + 60_000);
    expect(a.length).toBeGreaterThan(1000);
    expect(b.slice(0, a.length)).toEqual(a);
    expect(a.every((s) => s.restauranteId === pizzaria.id)).toBe(true);
    expect(a.every((s) => Date.parse(s.pagoEm) < QUARTA_21H)).toBe(true);
  });

  it("dinheiro sempre em centavos inteiros e total igual à soma dos itens", () => {
    for (const s of historicoDeExemplo(RESTAURANTES[2]!, inicio, QUARTA_21H)) {
      expect(Number.isInteger(s.totalCentavos)).toBe(true);
      expect(s.totalCentavos).toBe(s.itens.reduce((t, i) => t + i.precoUnitarioCentavos * i.qtd, 0));
    }
  });
});

describe("colunas de 30 dias", () => {
  it("comparam com o mesmo dia da semana, 4 semanas antes", () => {
    const p = resolverPeriodo({ tipo: "30d" }, QUARTA_21H);
    const r = calcularResultados(
      [
        sub("2026-11-28T15:00:00Z", 3000),
        sub("2026-10-31T15:00:00Z", 2500),
        sub("2026-10-29T15:00:00Z", 999),
      ],
      "A",
      p,
      QUARTA_21H,
    );
    // 28/11 (sábado) contra 31/10 (sábado); 29/10 fica só no total do período anterior
    expect(r.barras.find((b) => b.chave === "2026-11-28")).toMatchObject({
      atualCentavos: 3000,
      anteriorCentavos: 2500,
    });
    expect(r.anterior.faturamentoCentavos).toBe(2500 + 999);
  });
});

describe("eixo do gráfico", () => {
  it("vai até o primeiro valor redondo acima do maior, em até 4 degraus", async () => {
    const { escalaDoEixo } = await import("@/app/painel/resultados/formato");
    expect(escalaDoEixo(760_000)).toEqual([0, 200_000, 400_000, 600_000, 800_000]);
    expect(escalaDoEixo(150_000)).toEqual([0, 50_000, 100_000, 150_000]);
    expect(escalaDoEixo(0)).toEqual([0, 25, 50, 75, 100]);
  });
});
