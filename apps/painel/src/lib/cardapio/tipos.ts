// Cardápio de um restaurante, no mesmo formato das tabelas do banco
// (categorias, itens, grupos_opcao, opcoes em supabase/migrations). Dinheiro em centavos.
// A ordem das categorias, dos itens, dos grupos e das opções é a ordem dos arrays (vira a coluna "ordem" no banco).

export interface Opcao {
  id: string;
  nome: string;
  precoExtraCentavos: number;
  ativo: boolean;
}

export interface GrupoOpcao {
  id: string;
  nome: string; // "Tamanho", "Borda"
  min: number; // 0 = opcional
  max: number; // >= 1
  opcoes: Opcao[];
}

export interface ItemCardapio {
  id: string;
  categoriaId: string | null;
  nome: string;
  descricao: string | null;
  precoCentavos: number;
  fotoUrl: string | null; // foto do item (itens.foto_url); ver foto.ts
  tags: string[];
  ativo: boolean; // false = fora do cardápio
  pausadoAte: string | null; // ISO 8601 UTC; pausado enquanto agora < pausadoAte
  grupos: GrupoOpcao[];
}

export interface Categoria {
  id: string;
  nome: string;
}

export interface Cardapio {
  restauranteId: string;
  categorias: Categoria[];
  itens: ItemCardapio[];
  promos: Promo[];
  atualizadoEm: string;
}

// ---------- promoções ----------
// Desconto sobre o PREÇO BASE do item (adicionais como borda são cobrados normalmente).
export type DescontoPromo =
  | { tipo: "percentual"; percentual: number } // 1 a 90, inteiro
  | { tipo: "preco"; precoCentavos: number }; // preço promocional do item

// Quando a promoção vale. Datas AAAA-MM-DD no fuso de São Paulo; dias da semana 0 = domingo ... 6 = sábado.
export type AgendaPromo =
  | { tipo: "semanal"; diasSemana: number[]; inicio: string; fim: string | null }
  | { tipo: "datas"; datas: string[] };

export interface Promo {
  id: string;
  titulo: string;
  itemIds: string[];
  desconto: DescontoPromo;
  agenda: AgendaPromo;
  ativo: boolean;
}

// Tags sugeridas no editor (o restaurante pode criar outras).
export const TAGS_SUGERIDAS = [
  "vegetariano",
  "vegano",
  "sem-gluten",
  "sem-lactose",
  "picante",
  "serve-2",
  "frutos-do-mar",
  "bebida",
  "nova",
] as const;
