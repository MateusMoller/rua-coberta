import type { Restaurante } from "@/lib/restaurantes";
import {
  totalDosItens,
  type ItemPedido,
  type OpcaoPedido,
  type StatusSubpedido,
  type SubpedidoPainel,
} from "./tipos";

// PEDIDOS DE EXEMPLO para visualizar o painel enquanto o backend (Fases 7 e 8) não existe.
// Gerados de forma determinística por restaurante; os horários são relativos a "agora".

export interface ItemCatalogo {
  nome: string;
  preco: number; // centavos
  opcoes?: OpcaoPedido[][]; // conjuntos possíveis de opções
  obs?: string[];
}

export const CATALOGO: Record<string, ItemCatalogo[]> = {
  pizzaria: [
    {
      nome: "Pizza marguerita",
      preco: 5200,
      opcoes: [
        [
          { grupo: "Tamanho", nome: "Média", precoExtraCentavos: 0 },
          { grupo: "Borda", nome: "Sem borda", precoExtraCentavos: 0 },
        ],
        [
          { grupo: "Tamanho", nome: "Grande", precoExtraCentavos: 1200 },
          { grupo: "Borda", nome: "Catupiry", precoExtraCentavos: 800 },
        ],
      ],
      obs: ["pouco orégano"],
    },
    {
      nome: "Pizza calabresa",
      preco: 5400,
      opcoes: [
        [
          { grupo: "Tamanho", nome: "Média", precoExtraCentavos: 0 },
          { grupo: "Borda", nome: "Cheddar", precoExtraCentavos: 800 },
        ],
      ],
      obs: ["sem cebola", "bem assada"],
    },
    {
      nome: "Pizza linguiça artesanal",
      preco: 5800,
      opcoes: [[{ grupo: "Tamanho", nome: "Grande", precoExtraCentavos: 1200 }]],
    },
    { nome: "Refrigerante lata", preco: 700, obs: ["com gelo e limão"] },
  ],
  sushi: [
    { nome: "Combo 20 peças", preco: 7900, obs: ["sem wasabi"] },
    { nome: "Combo vegetariano 16 peças", preco: 5900 },
    { nome: "Temaki salmão", preco: 3400, obs: ["sem cebolinha"] },
  ],
  burger: [
    {
      nome: "Smash duplo",
      preco: 3600,
      opcoes: [[{ grupo: "Ponto", nome: "Ao ponto", precoExtraCentavos: 0 }]],
      obs: ["sem picles"],
    },
    {
      nome: "Burger de costela",
      preco: 4200,
      opcoes: [[{ grupo: "Ponto", nome: "Bem passado", precoExtraCentavos: 0 }]],
    },
    {
      nome: "Batata rústica",
      preco: 1800,
      opcoes: [[{ grupo: "Adicional", nome: "Cheddar e bacon", precoExtraCentavos: 900 }]],
    },
  ],
  pastel: [
    { nome: "Pastel de carne", preco: 1400, obs: ["bem sequinho"] },
    { nome: "Pastel de queijo", preco: 1300 },
    { nome: "Pastel de frango com catupiry", preco: 1500 },
    { nome: "Caldo de cana 500 ml", preco: 900, obs: ["com limão"] },
  ],
  espeto: [
    { nome: "Espeto de picanha", preco: 2200, obs: ["mal passado"] },
    { nome: "Espeto de coração", preco: 1600 },
    { nome: "Pão de alho", preco: 1000 },
    { nome: "Farofa da casa", preco: 600 },
  ],
  massas: [
    { nome: "Talharim à bolonhesa", preco: 3900, obs: ["queijo à parte"] },
    { nome: "Nhoque ao sugo", preco: 3600 },
    { nome: "Lasanha de frango", preco: 4200 },
  ],
  mexicana: [
    {
      nome: "Tacos de carnitas (3 un.)",
      preco: 3200,
      opcoes: [[{ grupo: "Pimenta", nome: "Média", precoExtraCentavos: 0 }]],
    },
    { nome: "Burrito de frango", preco: 3400, obs: ["sem coentro"] },
    { nome: "Nachos com guacamole", preco: 2800 },
  ],
  arabe: [
    { nome: "Kebab de cordeiro", preco: 3500, obs: ["molho de alho à parte"] },
    { nome: "Esfiha de carne", preco: 800 },
    { nome: "Prato de falafel", preco: 3200 },
    { nome: "Kibe frito", preco: 900 },
  ],
  saudavel: [
    { nome: "Bowl de quinoa", preco: 3300, obs: ["sem castanhas, alergia"] },
    {
      nome: "Salada caesar",
      preco: 2900,
      opcoes: [[{ grupo: "Proteína", nome: "Frango grelhado", precoExtraCentavos: 600 }]],
    },
    { nome: "Suco verde", preco: 1400 },
  ],
  acai: [
    {
      nome: "Açaí 500 ml",
      preco: 2400,
      opcoes: [
        [
          { grupo: "Adicionais", nome: "Granola", precoExtraCentavos: 300 },
          { grupo: "Adicionais", nome: "Leite em pó", precoExtraCentavos: 400 },
        ],
      ],
    },
    {
      nome: "Açaí 300 ml",
      preco: 1700,
      opcoes: [[{ grupo: "Adicionais", nome: "Banana", precoExtraCentavos: 200 }]],
    },
    { nome: "Petit gâteau", preco: 2200, obs: ["sorvete à parte"] },
  ],
  galeto: [
    {
      nome: "Galeto inteiro",
      preco: 6900,
      opcoes: [[{ grupo: "Acompanhamento", nome: "Polenta", precoExtraCentavos: 0 }]],
    },
    { nome: "Meio galeto", preco: 3900, obs: ["bem tostado"] },
    { nome: "Polenta frita", preco: 1800 },
  ],
  cafe: [
    {
      nome: "Cappuccino",
      preco: 1200,
      opcoes: [[{ grupo: "Leite", nome: "Sem lactose", precoExtraCentavos: 200 }]],
    },
    { nome: "Pão de queijo (porção)", preco: 1400 },
    { nome: "Torta de limão", preco: 1600 },
    { nome: "Espresso duplo", preco: 900, obs: ["bem quente"] },
  ],
};

export const CLIENTES: (string | null)[] = [
  "Carla",
  "Rafael",
  "Juliana",
  "Diego",
  null,
  "Bruna",
  "Thiago",
  "Letícia",
  "Marcos",
  "Fernanda",
  "Gustavo",
  "Patrícia",
  "Eduardo",
  "Camila",
  "Vinícius",
  "Aline",
  "Roberto",
  null,
];

// minutos desde o pagamento e situação de cada pedido de exemplo
const LINHA_DO_TEMPO: { min: number; status: StatusSubpedido }[] = [
  { min: 31, status: "pronto" },
  { min: 24, status: "pronto" },
  { min: 19, status: "aceito" },
  { min: 13, status: "aceito" },
  { min: 9, status: "aceito" },
  { min: 5, status: "enviado" },
  { min: 3, status: "enviado" },
  { min: 1, status: "enviado" },
];

// Quantos minutos depois do pagamento o pedido entrou na etapa atual (aceite ~2 min, preparo ~15 min).
function minutosAteEtapa(status: StatusSubpedido, minDesdePagamento: number): number {
  if (status === "aceito") return Math.min(2, minDesdePagamento);
  if (status === "pronto") return Math.min(17, minDesdePagamento);
  return 0;
}

export function geradorAleatorio(semente: string) {
  let h = 2166136261;
  for (const c of semente) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

// Todos os subpedidos de exemplo da praça (os 12 restaurantes), como numa tabela do banco.
export function subpedidosDaPraca(restaurantes: readonly Restaurante[], agora: number): SubpedidoPainel[] {
  return restaurantes.flatMap((r) => pedidosDeExemplo(r, agora));
}

export function pedidosDeExemplo(restaurante: Restaurante, agora: number): SubpedidoPainel[] {
  const rnd = geradorAleatorio(restaurante.slug);
  const escolher = <T>(lista: readonly T[]): T => lista[Math.floor(rnd() * lista.length)] as T;
  const catalogo = CATALOGO[restaurante.slug] ?? [];
  if (catalogo.length === 0) return [];

  return LINHA_DO_TEMPO.map(({ min: base, status }, i) => {
    // cada restaurante com horários e clientes diferentes, para não parecerem o mesmo pedido
    const min = Math.max(1, base + Math.floor(rnd() * 7) - 3);
    const nLinhas = 1 + Math.floor(rnd() * 3);
    const usados = new Set<string>();
    const itens: ItemPedido[] = [];
    for (let l = 0; l < nLinhas; l++) {
      const base = escolher(catalogo);
      if (usados.has(base.nome)) continue;
      usados.add(base.nome);
      const opcoes = base.opcoes ? escolher(base.opcoes) : [];
      const extra = opcoes.reduce((s, o) => s + o.precoExtraCentavos, 0);
      itens.push({
        itemId: `${restaurante.id.slice(0, 8)}-item-${l}`,
        nome: base.nome,
        qtd: rnd() < 0.3 ? 2 : 1,
        precoUnitarioCentavos: base.preco + extra,
        opcoes,
        obs: base.obs && rnd() < 0.5 ? escolher(base.obs) : null,
      });
    }
    return {
      subpedidoId: `exemplo-${restaurante.slug}-${i}`,
      restauranteId: restaurante.id,
      pedidoNumero: 1040 + restaurante.box * 7 + i,
      mesa: 1 + Math.floor(rnd() * 30),
      clienteNome: CLIENTES[(restaurante.box * 5 + i * 3) % CLIENTES.length] ?? null,
      itens,
      totalCentavos: totalDosItens(itens),
      pagoEm: new Date(agora - min * 60_000).toISOString(),
      pagamento: rnd() < 0.7 ? "pix" : "cartao",
      status,
      etapaDesde: new Date(agora - Math.max(0, min - minutosAteEtapa(status, min)) * 60_000).toISOString(),
    };
  });
}
