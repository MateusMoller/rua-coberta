import { describe, expect, it } from "vitest";
import { construirApp } from "../src/app.js";

const ok = async () => {};
const falha = async () => {
  throw new Error("fora");
};

describe("GET /saude", () => {
  it("responde 200 quando banco e fila estão ok", async () => {
    const app = construirApp({ logger: false, verificarBanco: ok, verificarFila: ok });
    const r = await app.inject({ method: "GET", url: "/saude" });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toEqual({ status: "ok", banco: "ok", fila: "ok" });
  });

  it("responde 503 quando o banco falha", async () => {
    const app = construirApp({ logger: false, verificarBanco: falha, verificarFila: ok });
    const r = await app.inject({ method: "GET", url: "/saude" });
    expect(r.statusCode).toBe(503);
    expect(r.json()).toMatchObject({ banco: "falha", fila: "ok" });
  });
});
