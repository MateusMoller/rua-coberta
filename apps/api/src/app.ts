import Fastify, { type FastifyBaseLogger, type FastifyInstance } from "fastify";

export type Verificacao = () => Promise<void>;

export interface Dependencias {
  logger?: FastifyBaseLogger | false;
  verificarBanco: Verificacao;
  verificarFila: Verificacao;
}

export function construirApp(deps: Dependencias): FastifyInstance {
  const app = Fastify({ loggerInstance: deps.logger || undefined });

  // GET /saude confere banco e fila (Fase 2).
  app.get("/saude", async (_req, reply) => {
    const checar = async (fn: Verificacao) => {
      try {
        await fn();
        return "ok" as const;
      } catch {
        return "falha" as const;
      }
    };
    const [banco, fila] = await Promise.all([checar(deps.verificarBanco), checar(deps.verificarFila)]);
    const ok = banco === "ok" && fila === "ok";
    return reply.code(ok ? 200 : 503).send({ status: ok ? "ok" : "degradado", banco, fila });
  });

  return app;
}
