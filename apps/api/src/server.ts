import pg from "pg";
import { PgBoss } from "pg-boss";
import { construirApp } from "./app.js";
import { carregarConfig } from "./config.js";
import { criarLogger } from "./log.js";

const config = carregarConfig();
const logger = criarLogger(config.LOG_LEVEL);

const pool = config.DATABASE_URL ? new pg.Pool({ connectionString: config.DATABASE_URL, max: 5 }) : null;
const boss = config.DATABASE_URL ? new PgBoss(config.DATABASE_URL) : null;

// A fila sobe em segundo plano: se o banco estiver fora, a API continua no ar e /saude mostra a falha.
let filaPronta = false;
if (boss) {
  boss.on("error", (err) => logger.error({ err }, "pg-boss"));
  boss
    .start()
    .then(() => {
      filaPronta = true;
      logger.info("fila pg-boss iniciada");
    })
    .catch((err: unknown) => logger.error({ err }, "não foi possível iniciar a fila; confira DATABASE_URL"));
} else {
  logger.warn("DATABASE_URL não definida: banco e fila desligados");
}

const app = construirApp({
  logger,
  verificarBanco: async () => {
    if (!pool) throw new Error("sem banco");
    await pool.query("select 1");
  },
  verificarFila: async () => {
    if (!boss || !filaPronta) throw new Error("fila fora");
    await boss.getQueues();
  },
});

const encerrar = async () => {
  await app.close();
  await boss?.stop();
  await pool?.end();
  process.exit(0);
};
process.on("SIGINT", encerrar);
process.on("SIGTERM", encerrar);

await app.listen({ port: config.PORT, host: "0.0.0.0" });
