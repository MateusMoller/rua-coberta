import { somarDias } from "@/lib/cardapio/tempo";
import { CATALOGO, CLIENTES, geradorAleatorio } from "@/lib/pedidos/exemplo";
import type { MotivoRecusa } from "@/lib/pedidos/tipos";
import type { Restaurante } from "@/lib/restaurantes";
import type { SubpedidoHistorico } from "./calculo";
import { diaOperacional } from "./periodo";

// HISTÓRICO DE EXEMPLO para as abas Histórico e Resultados enquanto não há pedidos reais no banco.
// Cada dia é gerado com uma semente própria (restaurante + data): recarregar a página não muda o passado.

const HORA_MS = 3_600_000;
// Praça de alimentação: sexta, sábado e domingo valem várias segundas (domingo primeiro).
const PESO_DIA_SEMANA = [1.3, 0.55, 0.7, 0.8, 0.95, 1.45, 1.65];
const PRIMEIRO_DIA = Date.parse("2026-01-01T00:00:00Z");

// Número do pedido como a sequência única da praça (pedido_numero_seq, db/schema.sql): cresce com o tempo
// e nunca se repete entre boxes. Cada dia reserva 1.200 números; o box ocupa a posição dele em cada dúzia.
function numeroDoPedido(dia: string, ordemNoDia: number, box: number): number {
  const d = Math.round((Date.parse(`${dia}T00:00:00Z`) - PRIMEIRO_DIA) / (24 * HORA_MS));
  return 1000 + d * 1200 + ordemNoDia * 12 + (box - 1);
}

function normal(rnd: () => number, media: number, desvio: number): number {
  const u = Math.max(rnd(), 1e-9);
  return media + desvio * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd());
}

// Hora do pagamento em horas decimais de São Paulo: almoço, fim de tarde e jantar.
function horaDoPedido(rnd: () => number): number {
  const u = rnd();
  const h = u < 0.42 ? normal(rnd, 12.8, 0.75) : u < 0.88 ? normal(rnd, 20.1, 1.15) : 15 + rnd() * 3;
  return Math.min(23.9, Math.max(10.5, h));
}

function motivo(rnd: () => number): MotivoRecusa {
  const u = rnd();
  return u < 0.6 ? "item_indisponivel" : u < 0.8 ? "restaurante_fechado" : "outro";
}

function pedidosDoDia(
  restaurante: Restaurante,
  dia: string,
  pesos: number[],
  base: number,
): SubpedidoHistorico[] {
  const catalogo = CATALOGO[restaurante.slug] ?? [];
  const rnd = geradorAleatorio(`${restaurante.slug}:${dia}`);
  const somaPesos = pesos.reduce((s, p) => s + p, 0);
  const sortearItem = () => {
    let alvo = rnd() * somaPesos;
    for (let i = 0; i < pesos.length; i++) if ((alvo -= pesos[i]!) <= 0) return i;
    return pesos.length - 1;
  };

  const meiaNoite = Date.parse(`${dia}T00:00:00-03:00`);
  const diaDoAno = Date.parse(`${dia}T00:00:00Z`) / (24 * HORA_MS);
  const tendencia = 1 + 0.15 * Math.sin(diaDoAno / 23); // fases boas e fracas, para as comparações variarem
  const semana = PESO_DIA_SEMANA[new Date(`${dia}T12:00:00Z`).getUTCDay()]!;
  const quantos = Math.round(base * semana * tendencia * (0.85 + rnd() * 0.3));

  const subs: SubpedidoHistorico[] = [];
  for (let k = 0; k < quantos; k++) {
    const pagoEm = meiaNoite + horaDoPedido(rnd) * HORA_MS;
    const linhas = 1 + Math.floor(rnd() * 2.4);
    const itens: SubpedidoHistorico["itens"] = [];
    for (let l = 0; l < linhas; l++) {
      const i = sortearItem();
      const item = catalogo[i]!;
      if (itens.some((x) => x.itemId.endsWith(`-${i}`))) continue;
      const opcoes = item.opcoes ? item.opcoes[Math.floor(rnd() * item.opcoes.length)]! : [];
      itens.push({
        itemId: `exemplo-${restaurante.slug}-${i}`,
        nome: item.nome,
        qtd: rnd() < 0.22 ? 2 : 1,
        precoUnitarioCentavos: item.preco + opcoes.reduce((s, o) => s + o.precoExtraCentavos, 0),
        opcoes,
        obs: item.obs && rnd() < 0.3 ? item.obs[Math.floor(rnd() * item.obs.length)]! : null,
      });
    }
    const totalCentavos = itens.reduce((s, i) => s + i.precoUnitarioCentavos * i.qtd, 0);
    const recusado = rnd() < 0.028;
    subs.push({
      subpedidoId: `historico-${restaurante.slug}-${dia}-${k}`,
      restauranteId: restaurante.id,
      pedidoNumero: 0, // definido abaixo, pela ordem de pagamento
      mesa: 1 + Math.floor(rnd() * 30),
      clienteNome: CLIENTES[Math.floor(rnd() * CLIENTES.length)] ?? null,
      pagoEm: new Date(pagoEm).toISOString(),
      pagamento: rnd() < 0.68 ? "pix" : "cartao",
      status: recusado ? "recusado" : "entregue",
      motivoRecusa: recusado ? motivo(rnd) : null,
      totalCentavos,
      estornadoCentavos: recusado ? totalCentavos : 0,
      itens,
    });
  }
  subs.sort((a, b) => a.pagoEm.localeCompare(b.pagoEm));
  subs.forEach((s, i) => (s.pedidoNumero = numeroDoPedido(dia, i, restaurante.box)));
  return subs;
}

// Subpedidos pagos de um restaurante entre `inicio` e `agora`.
export function historicoDeExemplo(
  restaurante: Restaurante,
  inicio: number,
  agora: number,
): SubpedidoHistorico[] {
  const catalogo = CATALOGO[restaurante.slug] ?? [];
  if (catalogo.length === 0 || inicio >= agora) return [];
  // Perfil fixo do restaurante: tamanho do movimento e itens que vendem mais.
  const rnd = geradorAleatorio(`perfil:${restaurante.slug}`);
  const base = 26 + Math.floor(rnd() * 22);
  const pesos = catalogo.map((_, i) => (1 / (i + 1)) * (0.5 + rnd()));

  const subs: SubpedidoHistorico[] = [];
  const ultimo = diaOperacional(agora);
  for (let dia = diaOperacional(inicio); dia <= ultimo; dia = somarDias(dia, 1)) {
    for (const s of pedidosDoDia(restaurante, dia, pesos, base)) {
      const t = Date.parse(s.pagoEm);
      if (t < inicio || t >= agora) continue;
      // Pedidos da última meia hora ainda estão na cozinha.
      if (s.status === "entregue" && agora - t < 0.5 * HORA_MS) s.status = "aceito";
      subs.push(s);
    }
  }
  return subs;
}
