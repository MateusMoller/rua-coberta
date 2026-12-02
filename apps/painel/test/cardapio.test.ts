import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { centavosParaTexto, reaisParaCentavos } from "@/lib/cardapio/dinheiro";
import {
  alternarAtivo,
  criarCategoria,
  definirPausa,
  ErroCardapio,
  excluirCategoria,
  montarItem,
  moverCategoria,
  normalizarTag,
  regraDoGrupo,
  renomearCategoria,
  salvarItem,
  type EntradaItem,
} from "@/lib/cardapio/operacoes";
import { calcularPausa, descreverPausa, estaPausado, fimDoDiaSP, itemDisponivel } from "@/lib/cardapio/tempo";
import type { Cardapio } from "@/lib/cardapio/tipos";
import { RESTAURANTES } from "@/lib/restaurantes";

let seq = 0;
const gerarId = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
const vazio = (): Cardapio => ({
  restauranteId: RESTAURANTES[0]!.id,
  categorias: [],
  itens: [],
  promos: [],
  atualizadoEm: "",
});

const entrada = (extra: Partial<EntradaItem> = {}): EntradaItem => ({
  categoriaId: null,
  nome: "Pizza margherita",
  descricao: "",
  preco: "52,00",
  fotoUrl: null,
  tags: [],
  ativo: true,
  grupos: [],
  ...extra,
});

describe("dinheiro", () => {
  it.each([
    ["52", 5200],
    ["52,5", 5250],
    ["52,50", 5250],
    ["R$ 52,50", 5250],
    ["1.200,00", 120000],
    ["52.50", 5250],
    ["1.200", 120000],
    ["0,99", 99],
  ])("%s vira %i centavos", (texto, centavos) => {
    expect(reaisParaCentavos(texto)).toBe(centavos);
  });

  it.each(["", "abc", "52,999", "1,2,3", "-5", "100000,01"])("rejeita %j", (texto) => {
    expect(reaisParaCentavos(texto)).toBeNull();
  });

  it("volta para texto sem float", () => {
    expect(centavosParaTexto(5200)).toBe("52,00");
    expect(centavosParaTexto(805)).toBe("8,05");
    expect(reaisParaCentavos(centavosParaTexto(123456))).toBe(123456);
  });
});

describe("pausa no fuso de São Paulo", () => {
  // 02/12/2026 23:30 em SP = 03/12/2026 02:30 UTC (já é "amanhã" em UTC)
  const noitesp = Date.parse("2026-12-03T02:30:00Z");

  it("fim de hoje é a meia-noite de SP, mesmo depois da meia-noite UTC", () => {
    expect(calcularPausa("hoje", noitesp)).toBe("2026-12-03T03:00:00.000Z");
    expect(calcularPausa("amanha", noitesp)).toBe("2026-12-04T03:00:00.000Z");
    expect(fimDoDiaSP("2026-12-31")).toBe("2027-01-01T03:00:00.000Z");
  });

  it("data escolhida vale até o fim daquele dia; passado e mais de 60 dias são recusados", () => {
    expect(calcularPausa("data", noitesp, "2026-12-10")).toBe("2026-12-11T03:00:00.000Z");
    expect(calcularPausa("data", noitesp, "2026-12-01")).toEqual({
      erro: expect.stringContaining("já passou"),
    });
    expect(calcularPausa("data", noitesp, "2027-03-01")).toEqual({
      erro: expect.stringContaining("60 dias"),
    });
    expect(calcularPausa("data", noitesp, "10/12")).toEqual({ erro: expect.any(String) });
  });

  it("item pausado some e volta sozinho quando a pausa acaba", () => {
    const ate = calcularPausa("hoje", noitesp) as string;
    const item = { ativo: true, pausadoAte: ate };
    expect(estaPausado(item, noitesp)).toBe(true);
    expect(itemDisponivel(item, noitesp)).toBe(false);
    expect(itemDisponivel(item, Date.parse(ate))).toBe(true);
    expect(itemDisponivel({ ativo: false, pausadoAte: null }, noitesp)).toBe(false);
  });

  it("descreve a pausa em português", () => {
    expect(descreverPausa(calcularPausa("hoje", noitesp) as string, noitesp)).toBe("até o fim de hoje");
    expect(descreverPausa(calcularPausa("amanha", noitesp) as string, noitesp)).toBe("até o fim de amanhã");
    expect(descreverPausa(calcularPausa("data", noitesp, "2026-12-10") as string, noitesp)).toBe(
      "até o fim de 10/12",
    );
  });
});

describe("regras do cardápio", () => {
  it("cria, renomeia, ordena e exclui categorias", () => {
    let c = criarCategoria(vazio(), " Pizzas ", gerarId);
    c = criarCategoria(c, "Bebidas", gerarId);
    expect(c.categorias.map((k) => k.nome)).toEqual(["Pizzas", "Bebidas"]);
    expect(() => criarCategoria(c, "pizzas", gerarId)).toThrow(ErroCardapio);
    expect(() => criarCategoria(c, "  ", gerarId)).toThrow(ErroCardapio);

    c = moverCategoria(c, c.categorias[1]!.id, "acima");
    expect(c.categorias.map((k) => k.nome)).toEqual(["Bebidas", "Pizzas"]);
    expect(moverCategoria(c, c.categorias[0]!.id, "acima")).toBe(c); // já é a primeira

    c = renomearCategoria(c, c.categorias[0]!.id, "Refrigerantes");
    expect(c.categorias[0]!.nome).toBe("Refrigerantes");

    const pizzas = c.categorias[1]!.id;
    c = salvarItem(c, entrada({ categoriaId: pizzas }), gerarId);
    expect(() => excluirCategoria(c, pizzas)).toThrow(/ainda tem 1 item/);
    c = excluirCategoria(c, c.categorias[0]!.id);
    expect(c.categorias.map((k) => k.nome)).toEqual(["Pizzas"]);
  });

  it("preço vira centavos e o item guarda grupos com regra válida", () => {
    const c = salvarItem(
      vazio(),
      entrada({
        tags: ["Sem Glúten", "vegano", "vegano"],
        grupos: [
          {
            nome: "Tamanho",
            min: 1,
            max: 1,
            opcoes: [
              { nome: "Média", precoExtra: "", ativo: true },
              { nome: "Grande", precoExtra: "12", ativo: true },
            ],
          },
        ],
      }),
      gerarId,
    );
    const item = c.itens[0]!;
    expect(item.precoCentavos).toBe(5200);
    expect(item.tags).toEqual(["sem-gluten", "vegano"]);
    expect(item.grupos[0]!.opcoes.map((o) => o.precoExtraCentavos)).toEqual([0, 1200]);
    expect(Number.isInteger(item.precoCentavos)).toBe(true);
  });

  it("lista todos os problemas do formulário de uma vez", () => {
    const r = montarItem(
      entrada({
        nome: "",
        preco: "0",
        grupos: [
          {
            nome: "",
            min: 2,
            max: 3,
            opcoes: [
              { nome: "A", precoExtra: "x", ativo: true },
              { nome: "B", precoExtra: "", ativo: false },
            ],
          },
        ],
      }),
      vazio(),
      gerarId,
    );
    expect("erros" in r).toBe(true);
    const erros = "erros" in r ? r.erros.join(" | ") : "";
    expect(erros).toMatch(/Dê um nome ao item/);
    expect(erros).toMatch(/maior que zero/);
    expect(erros).toMatch(/Grupo 1: dê um nome/);
    expect(erros).toMatch(/preço extra/);
    expect(erros).toMatch(/máximo \(3\) é maior que o número de opções \(2\)/);
    expect(erros).toMatch(/obrigatório escolher 2, mas só há 1/);
  });

  it("editar mantém ids e pausa; categoria de outro cardápio é recusada", () => {
    let c = salvarItem(vazio(), entrada(), gerarId);
    const id = c.itens[0]!.id;
    c = definirPausa(c, id, "2030-01-01T03:00:00.000Z");
    c = salvarItem(c, entrada({ id, nome: "Pizza marguerita", preco: "55" }), gerarId);
    expect(c.itens).toHaveLength(1);
    expect(c.itens[0]).toMatchObject({ id, nome: "Pizza marguerita", precoCentavos: 5500 });
    expect(c.itens[0]!.pausadoAte).toBe("2030-01-01T03:00:00.000Z");

    expect(() => salvarItem(c, entrada({ categoriaId: gerarId() }), gerarId)).toThrow(
      /Escolha uma categoria/,
    );
    expect(() => salvarItem(c, entrada({ id: gerarId() }), gerarId)).toThrow(/não existe mais/);
    expect(() => alternarAtivo(c, id, "sim")).toThrow(ErroCardapio);
    expect(alternarAtivo(c, id, false).itens[0]!.ativo).toBe(false);
  });

  it("textos de apoio", () => {
    expect(normalizarTag("  Frutos do Mar! ")).toBe("frutos-do-mar");
    expect(regraDoGrupo(0, 1)).toBe("opcional, até 1");
    expect(regraDoGrupo(1, 1)).toBe("obrigatório, escolher 1");
    expect(regraDoGrupo(1, 3)).toBe("obrigatório, de 1 a 3");
  });
});

// Regra 7 do CLAUDE.md: cada restaurante só lê e altera o próprio cardápio.
describe("armazenamento isolado por restaurante", () => {
  let pasta: string;
  let armazem: typeof import("@/lib/cardapio/armazem");

  beforeAll(async () => {
    pasta = await mkdtemp(path.join(tmpdir(), "rc-cardapio-"));
    process.env.CARDAPIO_DADOS_DIR = pasta;
    armazem = await import("@/lib/cardapio/armazem");
  });
  afterAll(async () => {
    delete process.env.CARDAPIO_DADOS_DIR;
    await rm(pasta, { recursive: true, force: true });
  });

  it("pizzaria e sushi começam com o cardápio do seed; os outros vazios", async () => {
    const [pizza, sushi, burger] = await Promise.all(
      RESTAURANTES.slice(0, 3).map((r) => armazem.cardapioDoBox(r.id)),
    );
    expect(pizza!.cardapio.itens.length).toBeGreaterThan(0);
    expect(sushi!.cardapio.itens.length).toBeGreaterThan(0);
    expect(burger!.cardapio.itens).toHaveLength(0);
    for (const [i, r] of RESTAURANTES.slice(0, 3).entries()) {
      expect([pizza, sushi, burger][i]!.cardapio.restauranteId).toBe(r.id);
    }
  });

  it("alterar um box não muda o cardápio de outro", async () => {
    const [a, b] = [RESTAURANTES[2]!.id, RESTAURANTES[3]!.id];
    await armazem.alterarCardapio(a, (c) => criarCategoria(c, "Lanches", gerarId));
    expect((await armazem.cardapioDoBox(a)).cardapio.categorias.map((k) => k.nome)).toEqual(["Lanches"]);
    expect((await armazem.cardapioDoBox(b)).cardapio.categorias).toHaveLength(0);

    const arquivos = await readdir(pasta);
    expect(arquivos).toEqual([`${a}.json`]);
    expect(JSON.parse(await readFile(path.join(pasta, `${a}.json`), "utf8")).restauranteId).toBe(a);
  });

  it("recusa gravar o cardápio no restaurante errado e id fora do formato", async () => {
    const [a, b] = [RESTAURANTES[4]!.id, RESTAURANTES[5]!.id];
    await expect(armazem.alterarCardapio(a, (c) => ({ ...c, restauranteId: b }))).rejects.toThrow(
      /Isolamento/,
    );
    await expect(armazem.cardapioDoBox("../../etc/passwd")).rejects.toThrow(/inválido/);
  });

  it("alterações simultâneas no mesmo box não se perdem", async () => {
    const id = RESTAURANTES[6]!.id;
    await Promise.all(
      ["Entradas", "Pratos", "Sobremesas", "Bebidas"].map((n) =>
        armazem.alterarCardapio(id, (c) => criarCategoria(c, n, gerarId)),
      ),
    );
    expect((await armazem.cardapioDoBox(id)).cardapio.categorias).toHaveLength(4);
  });
});
