import { pino, type Logger } from "pino";

// Regra 10 do CLAUDE.md: telefone mascarado nos logs.
export function mascararTelefone(valor: unknown): string {
  const s = String(valor ?? "");
  const digitos = s.replace(/\D/g, "");
  if (digitos.length < 8) return "***";
  return `${digitos.slice(0, 4)}${"*".repeat(digitos.length - 8)}${digitos.slice(-4)}`;
}

export function criarLogger(level: string = "info"): Logger {
  return pino({
    level,
    redact: {
      paths: ["telefone", "*.telefone", "cliente.telefone", "from", "*.from", "wa_id", "*.wa_id"],
      censor: (v) => mascararTelefone(v),
    },
  });
}
