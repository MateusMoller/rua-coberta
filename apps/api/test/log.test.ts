import { describe, expect, it } from "vitest";
import { mascararTelefone } from "../src/log.js";

describe("mascararTelefone", () => {
  it("mantém só o começo e o fim", () => {
    expect(mascararTelefone("5551999998888")).toBe("5551*****8888");
  });
  it("não vaza números curtos", () => {
    expect(mascararTelefone("12345")).toBe("***");
    expect(mascararTelefone(undefined)).toBe("***");
  });
});
