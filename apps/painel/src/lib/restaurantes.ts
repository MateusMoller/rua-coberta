// Os 12 restaurantes da praça (dados de exemplo, iguais a supabase/seed.sql).
// Enquanto o painel não lê do Supabase, esta lista é a fonte para o login de desenvolvimento.
export interface Restaurante {
  id: string;
  slug: string;
  nome: string;
  segmento: string;
  box: number; // número do box na praça
}

export const RESTAURANTES: readonly Restaurante[] = [
  {
    box: 1,
    id: "11111111-1111-1111-1111-111111111111",
    slug: "pizzaria",
    nome: "Forno da Praça",
    segmento: "Pizza",
  },
  {
    box: 2,
    id: "22222222-2222-2222-2222-222222222222",
    slug: "sushi",
    nome: "Kaizen Sushi",
    segmento: "Sushi",
  },
  {
    box: 3,
    id: "33333333-3333-3333-3333-333333333333",
    slug: "burger",
    nome: "Brasa Burger",
    segmento: "Hambúrguer",
  },
  {
    box: 4,
    id: "44444444-4444-4444-4444-444444444444",
    slug: "pastel",
    nome: "Pastel da Esquina",
    segmento: "Pastel",
  },
  {
    box: 5,
    id: "55555555-5555-5555-5555-555555555555",
    slug: "espeto",
    nome: "Espeto Coberto",
    segmento: "Espetinho",
  },
  {
    box: 6,
    id: "66666666-6666-6666-6666-666666666666",
    slug: "massas",
    nome: "Massa Fina",
    segmento: "Massas",
  },
  {
    box: 7,
    id: "77777777-7777-7777-7777-777777777777",
    slug: "mexicana",
    nome: "Taco Sul",
    segmento: "Mexicana",
  },
  {
    box: 8,
    id: "88888888-8888-8888-8888-888888888888",
    slug: "arabe",
    nome: "Cedro Árabe",
    segmento: "Árabe",
  },
  {
    box: 9,
    id: "99999999-9999-9999-9999-999999999999",
    slug: "saudavel",
    nome: "Horta Viva",
    segmento: "Saudável",
  },
  {
    box: 10,
    id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    slug: "acai",
    nome: "Açaí da Rua",
    segmento: "Açaí e doces",
  },
  {
    box: 11,
    id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
    slug: "galeto",
    nome: "Galeto do Largo",
    segmento: "Galeto",
  },
  {
    box: 12,
    id: "cccccccc-cccc-cccc-cccc-cccccccccccc",
    slug: "cafe",
    nome: "Café Marquise",
    segmento: "Cafeteria",
  },
];

export function restaurantePorId(id: string): Restaurante | undefined {
  return RESTAURANTES.find((r) => r.id === id);
}
