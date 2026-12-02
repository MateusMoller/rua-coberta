import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FOTO_MAX_BYTES, partesDaUrlFoto, tipoDaImagem, urlDaFoto } from "@/lib/cardapio/foto";
import { montarItem } from "@/lib/cardapio/operacoes";
import type { Cardapio } from "@/lib/cardapio/tipos";
import { RESTAURANTES } from "@/lib/restaurantes";

const bytes = (...partes: (string | number[])[]) =>
  new Uint8Array(partes.flatMap((p) => (typeof p === "string" ? [...p].map((c) => c.charCodeAt(0)) : p)));

const WEBP = bytes("RIFF", [0x10, 0, 0, 0], "WEBPVP8 ", [0, 0, 0, 0]);
const JPG = bytes([0xff, 0xd8, 0xff, 0xe0, 0, 0x10], "JFIF");
const PNG = bytes([0x89], "PNG", [0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

const [A, B] = [RESTAURANTES[0]!.id, RESTAURANTES[1]!.id];
const ARQ = "0b6f1c2e-1d3a-4c5b-9e8f-7a6b5c4d3e2f.webp";

describe("formato da foto pelos bytes", () => {
  it("reconhece WebP, JPG e PNG", () => {
    expect(tipoDaImagem(WEBP)).toBe("webp");
    expect(tipoDaImagem(JPG)).toBe("jpg");
    expect(tipoDaImagem(PNG)).toBe("png");
  });

  it("recusa o que não é imagem, mesmo com nome de imagem", () => {
    expect(tipoDaImagem(bytes("<svg xmlns='http://www.w3.org/2000/svg'>"))).toBeNull();
    expect(tipoDaImagem(bytes("GIF89a"))).toBeNull();
    expect(tipoDaImagem(bytes("%PDF-1.7"))).toBeNull();
    expect(tipoDaImagem(new Uint8Array())).toBeNull();
  });
});

describe("endereço da foto", () => {
  it("leva o restaurante dono e só aceita nomes gerados pelo sistema", () => {
    const url = urlDaFoto(A, ARQ);
    expect(partesDaUrlFoto(url)).toEqual({ restauranteId: A, arquivo: ARQ });
    expect(partesDaUrlFoto(`/fotos/${A}/../../.env`)).toBeNull();
    expect(partesDaUrlFoto(`/fotos/${A}/foto.svg`)).toBeNull();
    expect(partesDaUrlFoto(`https://outro-site.com/fotos/${A}/${ARQ}`)).toBeNull();
  });

  it("item não pode usar a foto de outro restaurante", () => {
    const cardapio: Cardapio = { restauranteId: A, categorias: [], itens: [], promos: [], atualizadoEm: "" };
    const base = {
      nome: "Pizza",
      preco: "50",
      tags: [],
      grupos: [],
      ativo: true,
      descricao: "",
      categoriaId: null,
    };
    const gerarId = () => crypto.randomUUID();

    const propria = montarItem({ ...base, fotoUrl: urlDaFoto(A, ARQ) }, cardapio, gerarId);
    expect("item" in propria && propria.item.fotoUrl).toBe(urlDaFoto(A, ARQ));

    const alheia = montarItem({ ...base, fotoUrl: urlDaFoto(B, ARQ) }, cardapio, gerarId);
    expect("erros" in alheia && alheia.erros).toEqual(["Foto inválida. Envie a foto de novo."]);

    const sem = montarItem({ ...base, fotoUrl: null }, cardapio, gerarId);
    expect("item" in sem && sem.item.fotoUrl).toBeNull();
  });
});

// Regra 7 do CLAUDE.md aplicada às fotos: cada restaurante só grava, lê e apaga na própria pasta.
describe("armazenamento das fotos", () => {
  let pasta: string;
  let fotos: typeof import("@/lib/cardapio/fotos-armazem");

  beforeAll(async () => {
    pasta = await mkdtemp(path.join(tmpdir(), "rc-fotos-"));
    process.env.FOTOS_DADOS_DIR = pasta;
    fotos = await import("@/lib/cardapio/fotos-armazem");
  });
  afterAll(async () => {
    delete process.env.FOTOS_DADOS_DIR;
    await rm(pasta, { recursive: true, force: true });
  });

  it("grava na pasta do restaurante com a extensão do formato real", async () => {
    const url = await fotos.salvarFoto(A, JPG);
    const p = partesDaUrlFoto(url)!;
    expect(p.restauranteId).toBe(A);
    expect(p.arquivo).toMatch(/\.jpg$/);
    expect(await readdir(path.join(pasta, A))).toEqual([p.arquivo]);
    expect(await fotos.lerFoto(A, p.arquivo)).toMatchObject({ tipo: "jpg" });
  });

  it("recusa arquivo que não é imagem, vazio ou grande demais", async () => {
    await expect(fotos.salvarFoto(A, bytes("<script>alert(1)</script>"))).rejects.toThrow(
      /Formato não aceito/,
    );
    await expect(fotos.salvarFoto(A, new Uint8Array())).rejects.toThrow(/vazia/);
    const grande = new Uint8Array(FOTO_MAX_BYTES + 1);
    grande.set(WEBP);
    await expect(fotos.salvarFoto(A, grande)).rejects.toThrow(/2 MB/);
    await expect(fotos.salvarFoto("../..", WEBP)).rejects.toThrow(/inválido/);
  });

  it("um restaurante não usa nem apaga a foto de outro", async () => {
    const url = await fotos.salvarFoto(A, WEBP);
    expect(await fotos.fotoDoRestaurante(A, url)).toBe(true);
    expect(await fotos.fotoDoRestaurante(B, url)).toBe(false);

    await fotos.apagarFoto(B, url); // não é dele: ignora
    expect(await fotos.fotoDoRestaurante(A, url)).toBe(true);

    await fotos.apagarFoto(A, url);
    expect(await fotos.fotoDoRestaurante(A, url)).toBe(false);
  });

  it("lerFoto não sai da pasta de fotos", async () => {
    expect(await fotos.lerFoto(A, "../../../package.json")).toBeNull();
    expect(await fotos.lerFoto("..", ARQ)).toBeNull();
  });
});
