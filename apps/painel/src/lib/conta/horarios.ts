// Horário de funcionamento do box, no fuso de São Paulo (sempre UTC-3, sem horário de verão).
// Mesmo formato da coluna restaurantes.horarios: {"seg": [["11:00","15:00"],["18:00","23:00"]], ...}.
// Turno que fecha "antes" de abrir (18:00 às 02:00) atravessa a meia-noite.

export const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"] as const; // índice = getDay()
export type Dia = (typeof DIAS)[number];
export type Turno = [abre: string, fecha: string];
export type Horarios = Partial<Record<Dia, Turno[]>>;

export const NOME_DIA: Record<Dia, string> = {
  dom: "Domingo",
  seg: "Segunda",
  ter: "Terça",
  qua: "Quarta",
  qui: "Quinta",
  sex: "Sexta",
  sab: "Sábado",
};
const NOME_DIA_MINUSCULO: Record<Dia, string> = {
  dom: "domingo",
  seg: "segunda",
  ter: "terça",
  qua: "quarta",
  qui: "quinta",
  sex: "sexta",
  sab: "sábado",
};

// Ordem de exibição: a semana do restaurante começa na segunda.
export const DIAS_EXIBICAO: readonly Dia[] = ["seg", "ter", "qua", "qui", "sex", "sab", "dom"];
export const MAX_TURNOS = 3;

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const OFFSET_SP_MS = 3 * 60 * 60 * 1000;

export const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
export const atravessaMeiaNoite = ([abre, fecha]: Turno) => minutos(fecha) <= minutos(abre);

// Valida o que veio do navegador. Devolve os horários limpos (turnos em ordem) ou a lista de problemas.
export function validarHorarios(entrada: unknown): { horarios: Horarios } | { erros: string[] } {
  if (!entrada || typeof entrada !== "object" || Array.isArray(entrada)) {
    return { erros: ["Horários em formato inválido."] };
  }
  const bruto = entrada as Record<string, unknown>;
  const erros: string[] = [];
  const horarios: Horarios = {};

  for (const chave of Object.keys(bruto)) {
    if (!(DIAS as readonly string[]).includes(chave)) erros.push("Dia da semana inválido.");
  }

  for (const dia of DIAS_EXIBICAO) {
    const v = bruto[dia];
    if (v === undefined) continue;
    const nome = NOME_DIA[dia];
    if (!Array.isArray(v) || v.length > MAX_TURNOS) {
      erros.push(`${nome}: no máximo ${MAX_TURNOS} turnos.`);
      continue;
    }
    if (v.length === 0) continue;
    const turnos: Turno[] = [];
    let valido = true;
    for (const t of v) {
      if (!Array.isArray(t) || t.length !== 2 || !t.every((h) => typeof h === "string" && HORA.test(h))) {
        erros.push(`${nome}: preencha a hora de abrir e de fechar (ex.: 11:00).`);
        valido = false;
        break;
      }
      if (t[0] === t[1]) {
        erros.push(`${nome}: a hora de fechar precisa ser diferente da de abrir.`);
        valido = false;
        break;
      }
      turnos.push([t[0], t[1]]);
    }
    if (!valido) continue;

    turnos.sort((a, b) => minutos(a[0]) - minutos(b[0]));
    // Só o último turno do dia pode passar da meia-noite, e os turnos não podem se sobrepor.
    const conflito = turnos.some((t, i) => {
      const prox = turnos[i + 1];
      if (!prox) return false;
      return atravessaMeiaNoite(t) || minutos(t[1]) > minutos(prox[0]);
    });
    if (conflito) {
      erros.push(`${nome}: os turnos se sobrepõem. Confira os horários.`);
      continue;
    }
    horarios[dia] = turnos;
  }

  return erros.length ? { erros: [...new Set(erros)] } : { horarios };
}

function agoraSP(instante: number): { dia: number; min: number } {
  const d = new Date(instante - OFFSET_SP_MS);
  return { dia: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

export type Situacao =
  { aberto: true; fechaAs: string } | { aberto: false; abre: { quando: string; hora: string } | null };

// Aberto ou fechado agora, e quando fecha ou abre (procura até uma semana à frente).
export function situacaoAgora(h: Horarios, instante: number): Situacao {
  const { dia, min } = agoraSP(instante);
  const turnosDe = (d: number) => h[DIAS[((d % 7) + 7) % 7]!] ?? [];

  // Turno de ontem que atravessou a meia-noite.
  for (const t of turnosDe(dia - 1)) {
    if (atravessaMeiaNoite(t) && min < minutos(t[1])) return { aberto: true, fechaAs: t[1] };
  }
  for (const t of turnosDe(dia)) {
    const [a, f] = [minutos(t[0]), minutos(t[1])];
    if (min >= a && (atravessaMeiaNoite(t) ? true : min < f)) return { aberto: true, fechaAs: t[1] };
  }

  for (let soma = 0; soma <= 7; soma++) {
    const proximo = turnosDe(dia + soma).find((t) => soma > 0 || minutos(t[0]) > min);
    if (proximo) {
      const d = DIAS[(dia + soma) % 7]!;
      const quando = soma === 0 ? "hoje" : soma === 1 ? "amanhã" : NOME_DIA_MINUSCULO[d];
      return { aberto: false, abre: { quando, hora: proximo[0] } };
    }
  }
  return { aberto: false, abre: null };
}

export function descreverSituacao(s: Situacao): string {
  if (s.aberto) return `Aberto agora, fecha às ${s.fechaAs}.`;
  if (!s.abre) return "Nenhum horário cadastrado.";
  return `Fechado agora, abre ${s.abre.quando} às ${s.abre.hora}.`;
}
