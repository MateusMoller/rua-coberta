import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { autenticar, limparTentativasParaTeste } from "@/lib/auth/autenticar";
import { CONTAS_DEV } from "@/lib/auth/contas-dev";
import { conferirSenha, gerarHashSenha } from "@/lib/auth/senha";
import { assinarToken, lerToken } from "@/lib/auth/token";
import { RESTAURANTES } from "@/lib/restaurantes";

const SENHA_TESTE = "123456"; // senha de desenvolvimento das 12 contas (apps/painel/README.md)
const SEGREDO = "x".repeat(40);

describe("senha", () => {
  it("confere a senha certa e recusa a errada", async () => {
    const h = await gerarHashSenha("abc");
    expect(await conferirSenha("abc", h)).toBe(true);
    expect(await conferirSenha("abd", h)).toBe(false);
    expect(await conferirSenha("abc", "lixo")).toBe(false);
  });
});

describe("token de sessão", () => {
  const dados = { restauranteId: "r1", email: "a@b.com", exp: Math.floor(Date.now() / 1000) + 60 };

  it("lê o token que assinou", () => {
    expect(lerToken(assinarToken(dados, SEGREDO), SEGREDO)).toEqual(dados);
  });
  it("recusa token alterado", () => {
    const [corpo, sig] = assinarToken(dados, SEGREDO).split(".");
    const outro = Buffer.from(JSON.stringify({ ...dados, restauranteId: "r2" })).toString("base64url");
    expect(lerToken(`${outro}.${sig}`, SEGREDO)).toBeNull();
    expect(lerToken(`${corpo}.${sig}x`, SEGREDO)).toBeNull();
  });
  it("recusa token de outro segredo e token vencido", () => {
    expect(lerToken(assinarToken(dados, SEGREDO), "y".repeat(40))).toBeNull();
    expect(lerToken(assinarToken({ ...dados, exp: 1 }, SEGREDO), SEGREDO)).toBeNull();
    expect(lerToken(undefined, SEGREDO)).toBeNull();
  });
});

describe("login dos 12 restaurantes", () => {
  // Pasta vazia: senhas trocadas no painel local não interferem nos testes.
  let pasta: string;
  beforeAll(async () => {
    pasta = await mkdtemp(path.join(tmpdir(), "rc-auth-"));
    process.env.CONTAS_DADOS_DIR = pasta;
  });
  afterAll(async () => {
    delete process.env.CONTAS_DADOS_DIR;
    await rm(pasta, { recursive: true, force: true });
  });
  beforeEach(() => limparTentativasParaTeste());
  afterEach(() => vi.unstubAllEnvs());

  it("tem uma conta por restaurante, restauranteN@gmail.com para o box N", () => {
    expect(CONTAS_DEV).toHaveLength(12);
    for (const r of RESTAURANTES) {
      expect(CONTAS_DEV.find((c) => c.restauranteId === r.id)?.email).toBe(`restaurante${r.box}@gmail.com`);
    }
  });

  it("cada conta entra no próprio restaurante", async () => {
    for (const r of RESTAURANTES) {
      const res = await autenticar(`restaurante${r.box}@gmail.com`, SENHA_TESTE);
      expect(res.ok && res.restaurante.id).toBe(r.id);
    }
  });

  it("aceita e-mail com maiúsculas e espaços", async () => {
    const res = await autenticar("  Restaurante3@Gmail.com ", SENHA_TESTE);
    expect(res.ok && res.restaurante.box).toBe(3);
  });

  it("recusa senha errada e e-mail desconhecido com o mesmo motivo", async () => {
    expect(await autenticar("restaurante1@gmail.com", "errada")).toEqual({
      ok: false,
      motivo: "credenciais",
    });
    expect(await autenticar("ninguem@gmail.com", SENHA_TESTE)).toEqual({ ok: false, motivo: "credenciais" });
  });

  it("bloqueia depois de 5 falhas seguidas", async () => {
    for (let i = 0; i < 5; i++) await autenticar("restaurante2@gmail.com", "errada");
    expect(await autenticar("restaurante2@gmail.com", SENHA_TESTE)).toEqual({
      ok: false,
      motivo: "bloqueado",
    });
  });

  it("fica desligado em produção", async () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(await autenticar("restaurante1@gmail.com", SENHA_TESTE)).toEqual({
      ok: false,
      motivo: "indisponivel",
    });
  });
});
