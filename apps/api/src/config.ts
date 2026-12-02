import { z } from "zod";

// Variáveis de ambiente validadas na subida. Ver .env.example.
// Nas fases seguintes, torne obrigatórias as que a fase passar a usar.
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  APP_URL: z.string().url().default("http://localhost:3000"),
  TZ_EXIBICAO: z.string().default("America/Sao_Paulo"),
  DATABASE_URL: z.string().min(1).optional(),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
});

export type Config = z.infer<typeof schema>;

export function carregarConfig(env: NodeJS.ProcessEnv = process.env): Config {
  // Variáveis vazias no .env (ex.: SUPABASE_URL=) contam como não definidas.
  const limpo = Object.fromEntries(Object.entries(env).filter(([, v]) => v !== undefined && v !== ""));
  // API_PORT tem prioridade: no dev, PORT pode vir de outra ferramenta (ex.: o painel na 3001).
  // Na hospedagem (Railway, Render), sem API_PORT, vale o PORT que a plataforma define.
  if (limpo.API_PORT) limpo.PORT = limpo.API_PORT;
  const r = schema.safeParse(limpo);
  if (!r.success) {
    const campos = r.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Variáveis de ambiente inválidas: ${campos}`);
  }
  return r.data;
}
