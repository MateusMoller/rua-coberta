import type { StatusSubpedido } from "@/lib/pedidos/tipos";

// As três etapas da cozinha que aparecem na tela. Cada uma tem cor própria,
// usada no título da coluna, na borda do cartão e no botão que leva até ela.
export type Etapa = "enviado" | "aceito" | "pronto";

export interface InfoEtapa {
  status: Etapa;
  titulo: string; // nome da coluna
  vazio: string;
  corVar: string; // cor forte (CSS var)
  texto: string; // classe de texto na cor da etapa
  borda: string; // classe da faixa à esquerda do cartão
}

export const ETAPAS: readonly InfoEtapa[] = [
  {
    status: "enviado",
    titulo: "Novos",
    vazio: "Nenhum pedido esperando aceite.",
    corVar: "var(--placa)",
    texto: "text-placa",
    borda: "border-l-placa",
  },
  {
    status: "aceito",
    titulo: "Em preparo",
    vazio: "Nada no fogo agora.",
    corVar: "var(--sinal)",
    texto: "text-sinal-escuro",
    borda: "border-l-sinal",
  },
  {
    status: "pronto",
    titulo: "Prontos",
    vazio: "Nenhum prato esperando o garçom.",
    corVar: "var(--ok)",
    texto: "text-ok",
    borda: "border-l-ok",
  },
];

export function infoEtapa(status: StatusSubpedido): InfoEtapa | undefined {
  return ETAPAS.find((e) => e.status === status);
}

export const PROXIMA_ETAPA: Record<Etapa, { status: StatusSubpedido; acao: string; botao: string }> = {
  enviado: { status: "aceito", acao: "Aceitar pedido", botao: "bg-sinal text-asfalto hover:brightness-95" },
  aceito: { status: "pronto", acao: "Marcar como pronto", botao: "bg-ok text-white hover:brightness-110" },
  pronto: { status: "entregue", acao: "Entregue na mesa", botao: "bg-asfalto text-esmalte hover:bg-black" },
};
