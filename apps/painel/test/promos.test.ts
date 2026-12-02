import { describe, expect, it } from "vitest";
import { excluirItem, salvarItem, ErroCardapio } from "@/lib/cardapio/operacoes";
import {
  alternarPromo,
  dataValida,
  descreverAgenda,
  descreverDias,
  diaDaSemana,
  excluirPromo,
  melhorPromo,
  montarPromo,
  precoPromocional,
  promosDoDia,
  proximasDatas,
  salvarPromo,
  situacaoPromo,
  tituloSugerido,
  type EntradaPromo,
} from "@/lib/cardapio/promos";
import { cardapioInicial } from "@/lib/cardapio/seed";
import type { Cardapio, Promo } from "@/lib/cardapio/tipos";
import { RESTAURANTES } from "@/lib/restaurantes";

// 02/12/2026 é uma quarta-feira.
const HOJE = "2026-12-02";
const AGORA = Date.parse("2026-12-02T15:00:00Z");
let seq = 0;
const gerarId = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;

const pizzaria = (): Cardapio => cardapioInicial(RESTAURANTES[0]!.id, AGORA);
const MARGUERITA = "b1000000-0000-0000-0000-000000000001"; // R$ 52,00
const CALABRESA = "b1000000-0000-0000-0000-000000000002"; // R$ 54,00

const entrada = (extra: Partial<EntradaPromo> = {}): EntradaPromo => ({
  titulo: "",
  itemIds: [MARGUERITA],
  desconto: { tipo: "percentual", percentual: 20 },
  agenda: { tipo: "semanal", diasSemana: [2], inicio: HOJE, fim: null },
  ativo: true,
  ...extra,
});

const promo = (p: Partial<Promo>): Promo => ({
  id: gerarId(),
  titulo: "P",
  itemIds: [MARGUERITA],
  desconto: { tipo: "percentual", percentual: 10 },
  agenda: { tipo: "datas", datas: [HOJE] },
  ativo: true,
  ...p,
});

describe("datas e dias da semana", () => {
  it("dia da semana e datas válidas", () => {
    expect(diaDaSemana(HOJE)).toBe(3);
    expect(diaDaSemana("2026-12-06")).toBe(0);
    expect(dataValida("2027-02-29")).toBe(false);
    expect(dataValida("2028-02-29")).toBe(true);
    expect(dataValida("02/12/2026")).toBe(false);
  });

  it("próximas datas de uma agenda semanal respeitam início e fim", () => {
    const a = { tipo: "semanal" as const, diasSemana: [2, 4], inicio: HOJE, fim: "2026-12-15" };
    expect(proximasDatas(a, HOJE, 10)).toEqual(["2026-12-03", "2026-12-08", "2026-12-10", "2026-12-15"]);
    expect(proximasDatas({ ...a, inicio: "2026-12-09" }, HOJE, 2)).toEqual(["2026-12-10", "2026-12-15"]);
    expect(proximasDatas({ ...a, fim: null }, "2027-12-31", 1)).toEqual(["2028-01-04"]); // atravessa o ano
  });

  it("descreve dias e agenda em português", () => {
    expect(descreverDias([0, 1, 2, 3, 4, 5, 6])).toBe("todos os dias");
    expect(descreverDias([5, 1, 2, 3, 4])).toBe("de segunda a sexta");
    expect(descreverDias([6, 0])).toBe("nos fins de semana");
    expect(descreverDias([2])).toBe("toda terça");
    expect(descreverDias([6])).toBe("todo sábado");
    expect(descreverDias([4, 2, 5])).toBe("toda terça, quinta e sexta");
    expect(
      descreverAgenda({ tipo: "semanal", diasSemana: [2], inicio: "2026-12-10", fim: "2026-12-31" }, HOJE),
    ).toBe("toda terça, a partir de 10/12, até 31/12");
    expect(descreverAgenda({ tipo: "datas", datas: [HOJE] }, HOJE)).toBe("só hoje");
    expect(descreverAgenda({ tipo: "datas", datas: ["2026-12-25", "2026-12-24"] }, HOJE)).toBe(
      "em 24/12 e 25/12",
    );
  });
});

describe("preço com desconto", () => {
  it("percentual arredonda para o centavo, sem float", () => {
    expect(precoPromocional(5200, { tipo: "percentual", percentual: 15 })).toBe(4420);
    expect(precoPromocional(999, { tipo: "percentual", percentual: 15 })).toBe(849); // 849,15 → 849
    expect(precoPromocional(5400, { tipo: "preco", precoCentavos: 4490 })).toBe(4490);
    expect(Number.isInteger(precoPromocional(3333, { tipo: "percentual", percentual: 33 }))).toBe(true);
  });

  it("duas promoções no mesmo dia: vale o menor preço", () => {
    const item = { id: MARGUERITA, precoCentavos: 5200 };
    const p10 = promo({ desconto: { tipo: "percentual", percentual: 10 } });
    const p45 = promo({ desconto: { tipo: "preco", precoCentavos: 4500 } });
    expect(melhorPromo(item, [p10, p45], HOJE)).toEqual({ promo: p45, precoCentavos: 4500 });
    expect(melhorPromo(item, [p10, { ...p45, ativo: false }], HOJE)?.precoCentavos).toBe(4680);
    expect(melhorPromo(item, [p10], "2026-12-03")).toBeNull();
    expect(melhorPromo({ id: CALABRESA, precoCentavos: 5400 }, [p10], HOJE)).toBeNull();
  });

  it("situação: hoje, programada, encerrada e desligada", () => {
    expect(situacaoPromo(promo({}), HOJE)).toBe("hoje");
    expect(situacaoPromo(promo({ agenda: { tipo: "datas", datas: ["2026-12-24"] } }), HOJE)).toBe(
      "programada",
    );
    expect(situacaoPromo(promo({ agenda: { tipo: "datas", datas: ["2026-12-01"] } }), HOJE)).toBe(
      "encerrada",
    );
    expect(situacaoPromo(promo({ ativo: false }), HOJE)).toBe("desligada");
  });
});

describe("cadastro de promoção", () => {
  it("cria com título sugerido e calcula a promo do dia", () => {
    let c = salvarPromo(pizzaria(), entrada({ agenda: { tipo: "datas", datas: [HOJE] } }), gerarId, HOJE);
    const nova = c.promos.at(-1)!;
    expect(nova.titulo).toBe("20% em Pizza marguerita");
    const doDia = promosDoDia(c, HOJE).find((d) => d.promo.id === nova.id)!;
    expect(doDia.itens.map((i) => i.precoPromoCentavos)).toEqual([4160]);

    c = alternarPromo(c, nova.id, false);
    expect(promosDoDia(c, HOJE).some((d) => d.promo.id === nova.id)).toBe(false);
    c = excluirPromo(c, nova.id);
    expect(c.promos.some((p) => p.id === nova.id)).toBe(false);
  });

  it("título de categoria inteira", () => {
    const c = pizzaria();
    const pizzas = c.itens.filter((i) => i.categoriaId === c.categorias[0]!.id).map((i) => i.id);
    expect(tituloSugerido(c, pizzas, { tipo: "percentual", percentual: 15 })).toBe("15% em Pizzas");
  });

  it("lista os problemas do formulário", () => {
    const r = montarPromo(
      entrada({
        itemIds: [],
        desconto: { tipo: "percentual", percentual: 95 },
        agenda: { tipo: "semanal", diasSemana: [], inicio: HOJE, fim: null },
      }),
      pizzaria(),
      gerarId,
      HOJE,
    );
    expect("erros" in r && r.erros).toEqual([
      "Escolha pelo menos um item.",
      "Desconto: use um número inteiro de 1% a 90%.",
      "Escolha pelo menos um dia da semana.",
    ]);
  });

  it("preço promocional precisa ser menor que o do item", () => {
    const r = montarPromo(
      entrada({ itemIds: [MARGUERITA, CALABRESA], desconto: { tipo: "preco", preco: "53,00" } }),
      pizzaria(),
      gerarId,
      HOJE,
    );
    // formatarReais usa espaço não separável depois do R$
    expect("erros" in r && r.erros.map((e) => e.replace(/ /g, " "))).toEqual([
      "O preço promocional (R$ 53,00) precisa ser menor que o preço de Pizza marguerita (R$ 52,00).",
    ]);
  });

  it("recusa agenda sem data pela frente, datas passadas e mais de um ano", () => {
    const erros = (agenda: EntradaPromo["agenda"]) => {
      const r = montarPromo(entrada({ agenda }), pizzaria(), gerarId, HOJE);
      return "erros" in r ? r.erros : [];
    };
    expect(erros({ tipo: "semanal", diasSemana: [1], inicio: "2026-12-08", fim: "2026-12-10" })).toEqual([
      "Nenhum dos dias escolhidos cai entre o início e o término.",
    ]);
    expect(erros({ tipo: "semanal", diasSemana: [1], inicio: "2026-11-01", fim: "2026-11-30" })).toEqual([
      "Essa promoção já terminou. Mude a data de término.",
    ]);
    expect(erros({ tipo: "semanal", diasSemana: [1], inicio: HOJE, fim: "2026-12-01" })).toEqual([
      "A data de término não pode ser antes do início.",
    ]);
    expect(erros({ tipo: "datas", datas: ["2026-11-30"] })).toEqual([
      "Todas as datas já passaram. Escolha hoje ou um dia futuro.",
    ]);
    expect(erros({ tipo: "datas", datas: ["2028-01-10"] })).toEqual([
      "As datas podem ser no máximo um ano à frente.",
    ]);
    expect(erros({ tipo: "datas", datas: ["2026-13-01"] })).toEqual(["Uma das datas é inválida."]);
  });

  it("não aceita item de fora do cardápio nem promoção inexistente", () => {
    const c = pizzaria();
    expect(() => salvarPromo(c, entrada({ itemIds: [gerarId()] }), gerarId, HOJE)).toThrow(/não existe mais/);
    expect(() => salvarPromo(c, entrada({ id: gerarId() }), gerarId, HOJE)).toThrow(ErroCardapio);
    expect(() => alternarPromo(c, c.promos[0]!.id, "sim")).toThrow(ErroCardapio);
  });

  it("excluir um item tira o item das promoções; editar mantém o id", () => {
    let c = pizzaria();
    const fds = c.promos.find((p) => p.titulo === "Fim de semana das pizzas")!;
    c = excluirItem(c, MARGUERITA);
    expect(c.promos.find((p) => p.id === fds.id)!.itemIds).not.toContain(MARGUERITA);

    c = salvarPromo(c, entrada({ id: fds.id, titulo: "Fds", itemIds: [CALABRESA] }), gerarId, HOJE);
    expect(c.promos.filter((p) => p.id === fds.id)).toHaveLength(1);
    expect(c.promos.find((p) => p.id === fds.id)!.titulo).toBe("Fds");
  });

  it("mudar o preço do item muda o preço da promoção percentual", () => {
    let c = salvarPromo(pizzaria(), entrada({ agenda: { tipo: "datas", datas: [HOJE] } }), gerarId, HOJE);
    const item = c.itens.find((i) => i.id === MARGUERITA)!;
    c = salvarItem(
      c,
      { ...item, preco: "60,00", descricao: item.descricao ?? "", grupos: [], tags: item.tags },
      gerarId,
    );
    const p = melhorPromo(
      c.itens.find((i) => i.id === MARGUERITA)!,
      c.promos,
      HOJE,
    );
    expect(p?.precoCentavos).toBe(4800);
  });

  it("seed da pizzaria: quarta da calabresa vale hoje (quarta)", () => {
    const c = pizzaria();
    const calabresa = c.itens.find((i) => i.id === CALABRESA)!;
    expect(melhorPromo(calabresa, c.promos, HOJE)).toMatchObject({ precoCentavos: 4490 });
    expect(melhorPromo(calabresa, c.promos, "2026-12-05")).toMatchObject({ precoCentavos: 4590 }); // sábado: 15%
  });
});
