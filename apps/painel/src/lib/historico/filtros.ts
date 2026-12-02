import { somarDias } from "@/lib/cardapio/tempo";
import { calcularNumeros, type Numeros, type SubpedidoHistorico } from "@/lib/resultados/calculo";
import { diaOperacional } from "@/lib/resultados/periodo";

// Aba Histórico: pedidos pagos de um dia, ou uma busca em todos os dias guardados. Funções puras.

export const DIAS_DO_HISTORICO = 60;
export const MAX_RESULTADOS_BUSCA = 100;
const DATA = /^\d{4}-\d{2}-\d{2}$/;

export type Situacao = "todos" | "entregues" | "recusados";
const SITUACOES: readonly Situacao[] = ["todos", "entregues", "recusados"];

export interface FiltrosHistorico {
  dia: string; // dia operacional (vira às 05:00)
  situacao: Situacao;
  busca: string; // vazio = sem busca
}

export function primeiroDia(hoje: string): string {
  return somarDias(hoje, -(DIAS_DO_HISTORICO - 1));
}

// Lê os filtros da URL sem confiar neles.
export function lerFiltros(
  params: Record<string, string | string[] | undefined>,
  agora: number,
): { filtros: FiltrosHistorico; hoje: string; erro?: string } {
  const texto = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : "");
  const hoje = diaOperacional(agora);
  let dia = texto("dia") || hoje;
  let erro: string | undefined;
  const valida = DATA.test(dia) && new Date(`${dia}T00:00:00Z`).toISOString().startsWith(dia);
  if (!valida) [dia, erro] = [hoje, "Data inválida. Mostrando hoje."];
  else if (dia > hoje) [dia, erro] = [hoje, "Essa data ainda não chegou. Mostrando hoje."];
  else if (dia < primeiroDia(hoje)) {
    [dia, erro] = [hoje, `O histórico guarda os últimos ${DIAS_DO_HISTORICO} dias. Mostrando hoje.`];
  }
  const s = texto("situacao") as Situacao;
  const situacao = SITUACOES.includes(s) ? s : "todos";
  const busca = texto("busca").trim().replace(/\s+/g, " ").slice(0, 40);
  return { filtros: { dia, situacao, busca }, hoje, erro };
}

const semAcento = (t: string) =>
  t
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

// Número do pedido (exato), mesa (exata) ou parte do nome do cliente ou de um item.
export function combinaComBusca(s: SubpedidoHistorico, busca: string): boolean {
  if (/^\d+$/.test(busca)) return s.pedidoNumero === Number(busca) || s.mesa === Number(busca);
  const b = semAcento(busca);
  return (
    (s.clienteNome !== null && semAcento(s.clienteNome).includes(b)) ||
    s.itens.some((i) => semAcento(i.nome).includes(b))
  );
}

function passaNaSituacao(s: SubpedidoHistorico, situacao: Situacao): boolean {
  if (situacao === "entregues") return s.status === "entregue";
  if (situacao === "recusados") return s.status === "recusado";
  return true;
}

export interface Historico {
  pedidos: SubpedidoHistorico[]; // mais recente primeiro
  encontrados: number; // na busca, quantos combinaram (a lista para em MAX_RESULTADOS_BUSCA)
  resumoDoDia: Numeros | null; // números do dia escolhido (sem busca)
}

// Só os pedidos do restaurante da sessão (CLAUDE.md, regra 7).
export function montarHistorico(
  todos: readonly SubpedidoHistorico[],
  restauranteId: string,
  f: FiltrosHistorico,
): Historico {
  const doBox = todos.filter((s) => s.restauranteId === restauranteId);
  const recentes = (lista: SubpedidoHistorico[]) =>
    lista.sort((a, b) => b.pagoEm.localeCompare(a.pagoEm) || b.pedidoNumero - a.pedidoNumero);

  if (f.busca) {
    const achados = recentes(
      doBox.filter((s) => combinaComBusca(s, f.busca) && passaNaSituacao(s, f.situacao)),
    );
    return {
      pedidos: achados.slice(0, MAX_RESULTADOS_BUSCA),
      encontrados: achados.length,
      resumoDoDia: null,
    };
  }
  const doDia = doBox.filter((s) => diaOperacional(Date.parse(s.pagoEm)) === f.dia);
  const pedidos = recentes(doDia.filter((s) => passaNaSituacao(s, f.situacao)));
  return { pedidos, encontrados: pedidos.length, resumoDoDia: calcularNumeros(doDia) };
}

// Link da aba com os filtros; o padrão (hoje, todos) fica fora da URL.
export function urlDoHistorico(f: Partial<FiltrosHistorico>, hoje: string): string {
  const q = new URLSearchParams();
  if (f.busca) q.set("busca", f.busca);
  else if (f.dia && f.dia !== hoje) q.set("dia", f.dia);
  if (f.situacao && f.situacao !== "todos") q.set("situacao", f.situacao);
  const s = q.toString();
  return s ? `/painel/historico?${s}` : "/painel/historico";
}
