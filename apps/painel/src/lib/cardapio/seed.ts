import { dataSP } from "./tempo";
import type { Cardapio, GrupoOpcao, ItemCardapio, Promo } from "./tipos";

// Cardápio inicial dos restaurantes que têm cardápio no supabase/seed.sql (mesmos ids e preços).
// Os outros 10 começam vazios: o restaurante cadastra pelo painel.

const PIZZARIA = "11111111-1111-1111-1111-111111111111";
const SUSHI = "22222222-2222-2222-2222-222222222222";

function gruposDaPizza(n: number): GrupoOpcao[] {
  const g = (k: number) => `c1000000-0000-0000-0000-0000000000${n}${k}`;
  const o = (k: number) => `d1000000-0000-0000-0000-0000000000${n}${k}`;
  return [
    {
      id: g(1),
      nome: "Tamanho",
      min: 1,
      max: 1,
      opcoes: [
        { id: o(1), nome: "Média", precoExtraCentavos: 0, ativo: true },
        { id: o(2), nome: "Grande", precoExtraCentavos: 1200, ativo: true },
      ],
    },
    {
      id: g(2),
      nome: "Borda",
      min: 0,
      max: 1,
      opcoes: [
        { id: o(3), nome: "Sem borda", precoExtraCentavos: 0, ativo: true },
        { id: o(4), nome: "Catupiry", precoExtraCentavos: 800, ativo: true },
        { id: o(5), nome: "Cheddar", precoExtraCentavos: 800, ativo: true },
      ],
    },
  ];
}

const item = (
  i: Omit<ItemCardapio, "ativo" | "pausadoAte" | "grupos" | "fotoUrl"> & Partial<ItemCardapio>,
): ItemCardapio => ({
  ativo: true,
  pausadoAte: null,
  fotoUrl: null,
  grupos: [],
  ...i,
});

export function cardapioInicial(restauranteId: string, agora: number): Cardapio {
  const atualizadoEm = new Date(agora).toISOString();
  const hoje = dataSP(agora);

  if (restauranteId === PIZZARIA) {
    const pizzas = "a1000000-0000-0000-0000-000000000001";
    const bebidas = "a1000000-0000-0000-0000-000000000002";
    return {
      restauranteId,
      atualizadoEm,
      promos: promosDaPizzaria(hoje),
      categorias: [
        { id: pizzas, nome: "Pizzas" },
        { id: bebidas, nome: "Bebidas" },
      ],
      itens: [
        item({
          id: "b1000000-0000-0000-0000-000000000001",
          categoriaId: pizzas,
          nome: "Pizza marguerita",
          descricao: "Molho de tomate, muçarela, tomate e manjericão",
          precoCentavos: 5200,
          tags: ["vegetariano", "serve-2"],
          grupos: gruposDaPizza(1),
        }),
        item({
          id: "b1000000-0000-0000-0000-000000000002",
          categoriaId: pizzas,
          nome: "Pizza calabresa",
          descricao: "Calabresa fatiada, cebola e azeitona",
          precoCentavos: 5400,
          tags: ["serve-2"],
          grupos: gruposDaPizza(2),
        }),
        item({
          id: "b1000000-0000-0000-0000-000000000003",
          categoriaId: pizzas,
          nome: "Pizza linguiça artesanal",
          descricao: "Linguiça artesanal, muçarela e pimenta biquinho",
          precoCentavos: 5800,
          tags: ["serve-2", "nova"],
          grupos: gruposDaPizza(3),
        }),
        item({
          id: "b1000000-0000-0000-0000-000000000004",
          categoriaId: pizzas,
          nome: "Pizza de camarão",
          descricao: "Camarão, catupiry e alho-poró",
          precoCentavos: 7200,
          tags: ["serve-2", "frutos-do-mar"],
          pausadoAte: new Date(agora + 86_400_000).toISOString(), // começa pausada, como no seed
          grupos: gruposDaPizza(4),
        }),
        item({
          id: "b1000000-0000-0000-0000-000000000005",
          categoriaId: bebidas,
          nome: "Refrigerante lata",
          descricao: "350 ml",
          precoCentavos: 700,
          tags: ["bebida"],
        }),
      ],
    };
  }

  if (restauranteId === SUSHI) {
    const combos = "a2000000-0000-0000-0000-000000000001";
    const temakis = "a2000000-0000-0000-0000-000000000002";
    return {
      restauranteId,
      atualizadoEm,
      promos: [],
      categorias: [
        { id: combos, nome: "Combos" },
        { id: temakis, nome: "Temakis" },
      ],
      itens: [
        item({
          id: "b2000000-0000-0000-0000-000000000001",
          categoriaId: combos,
          nome: "Combo 20 peças",
          descricao: "Sashimi, niguiri e uramaki variados",
          precoCentavos: 7900,
          tags: ["serve-2", "peixe"],
        }),
        item({
          id: "b2000000-0000-0000-0000-000000000002",
          categoriaId: combos,
          nome: "Combo vegetariano 16 peças",
          descricao: "Hossomaki e uramaki de legumes",
          precoCentavos: 5900,
          tags: ["vegetariano"],
        }),
        item({
          id: "b2000000-0000-0000-0000-000000000003",
          categoriaId: temakis,
          nome: "Temaki salmão",
          descricao: "Salmão, cream cheese e cebolinha",
          precoCentavos: 3400,
          tags: ["peixe"],
        }),
      ],
    };
  }

  return { restauranteId, atualizadoEm, categorias: [], itens: [], promos: [] };
}

// Exemplos de promoção para a demonstração (a pizzaria do seed.sql tem "promo do dia").
function promosDaPizzaria(hoje: string): Promo[] {
  return [
    {
      id: "e1000000-0000-0000-0000-000000000001",
      titulo: "Quarta da calabresa",
      itemIds: ["b1000000-0000-0000-0000-000000000002"],
      desconto: { tipo: "preco", precoCentavos: 4490 },
      agenda: { tipo: "semanal", diasSemana: [3], inicio: hoje, fim: null },
      ativo: true,
    },
    {
      id: "e1000000-0000-0000-0000-000000000002",
      titulo: "Fim de semana das pizzas",
      itemIds: [
        "b1000000-0000-0000-0000-000000000001",
        "b1000000-0000-0000-0000-000000000002",
        "b1000000-0000-0000-0000-000000000003",
        "b1000000-0000-0000-0000-000000000004",
      ],
      desconto: { tipo: "percentual", percentual: 15 },
      agenda: { tipo: "semanal", diasSemana: [0, 6], inicio: hoje, fim: null },
      ativo: true,
    },
  ];
}
