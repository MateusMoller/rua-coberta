import { describe, expect, it } from "vitest";
import { carregarConfig } from "../src/config.js";

describe("carregarConfig", () => {
  it("trata variável vazia como não definida", () => {
    const c = carregarConfig({ DATABASE_URL: "", PORT: "4000" });
    expect(c.DATABASE_URL).toBeUndefined();
    expect(c.PORT).toBe(4000);
  });
  it("API_PORT tem prioridade sobre PORT", () => {
    expect(carregarConfig({ PORT: "3001", API_PORT: "3000" }).PORT).toBe(3000);
    expect(carregarConfig({ PORT: "8080" }).PORT).toBe(8080);
  });
  it("recusa valor inválido", () => {
    expect(() => carregarConfig({ NODE_ENV: "qualquer" })).toThrow(/NODE_ENV/);
  });
});
