import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { autenticar, limparTentativasParaTeste } from "@/lib/auth/autenticar";
import { acessoDoBox, limparTentativasDeAcessoParaTeste, trocarEmail, trocarSenha } from "@/lib/conta/acesso";
import { descreverSituacao, situacaoAgora, validarHorarios, type Horarios } from "@/lib/conta/horarios";
import { alterarPerfil, perfilDoBox } from "@/lib/conta/perfil";
import { ErroConta, limparNome, problemasDaSenha } from "@/lib/conta/regras";
import { RESTAURANTES } from "@/lib/restaurantes";

const SENHA_TESTE = "123456"; // senha de desenvolvimento (apps/painel/README.md)
// 02/12/2026 é quarta-feira. Horas abaixo já em UTC (São Paulo = UTC-3).
const QUARTA_12H = Date.parse("2026-12-02T15:00:00Z");
const QUARTA_23H30 = Date.parse("2026-12-03T02:30:00Z");
const QUINTA_01H = Date.parse("2026-12-03T04:00:00Z");

describe("horário de funcionamento", () => {
  it("valida, ordena os turnos e ignora dias vazios", () => {
    expect(
      validarHorarios({
        seg: [
          ["18:00", "23:00"],
          ["11:00", "15:00"],
        ],
        ter: [],
      }),
    ).toEqual({
      horarios: {
        seg: [
          ["11:00", "15:00"],
          ["18:00", "23:00"],
        ],
      },
    });
  });

  it("aceita turno que passa da meia-noite só como o último do dia", () => {
    expect(validarHorarios({ sex: [["18:00", "02:00"]] })).toEqual({
      horarios: { sex: [["18:00", "02:00"]] },
    });
    expect(
      validarHorarios({
        sex: [
          ["11:00", "01:00"],
          ["18:00", "23:00"],
        ],
      }),
    ).toEqual({
      erros: ["Sexta: os turnos se sobrepõem. Confira os horários."],
    });
  });

  it("lista os problemas", () => {
    const r = validarHorarios({
      seg: [
        ["11:00", "15:00"],
        ["14:00", "20:00"],
      ],
      ter: [["9h", "18:00"]],
      qua: [["10:00", "10:00"]],
      qui: [
        ["1:00", "2:00"],
        ["3:00", "4:00"],
        ["5:00", "6:00"],
        ["7:00", "8:00"],
      ],
      xyz: [],
    });
    expect("erros" in r && r.erros).toEqual([
      "Dia da semana inválido.",
      "Segunda: os turnos se sobrepõem. Confira os horários.",
      "Terça: preencha a hora de abrir e de fechar (ex.: 11:00).",
      "Quarta: a hora de fechar precisa ser diferente da de abrir.",
      "Quinta: no máximo 3 turnos.",
    ]);
    expect(validarHorarios(null)).toEqual({ erros: ["Horários em formato inválido."] });
  });

  it("diz se está aberto agora, no fuso de São Paulo", () => {
    const h: Horarios = {
      qua: [
        ["11:00", "15:00"],
        ["18:00", "01:00"],
      ],
      sex: [["11:00", "23:00"]],
    };
    expect(situacaoAgora(h, QUARTA_12H)).toEqual({ aberto: true, fechaAs: "15:00" });
    expect(descreverSituacao(situacaoAgora(h, Date.parse("2026-12-02T19:00:00Z")))).toBe(
      "Fechado agora, abre hoje às 18:00.",
    );
    // quarta 23:30 e quinta 00:59 ainda são o turno de quarta
    expect(situacaoAgora(h, QUARTA_23H30)).toEqual({ aberto: true, fechaAs: "01:00" });
    expect(situacaoAgora(h, QUINTA_01H)).toEqual({
      aberto: false,
      abre: { quando: "amanhã", hora: "11:00" },
    });
    expect(descreverSituacao(situacaoAgora({ seg: [["11:00", "15:00"]] }, QUARTA_12H))).toBe(
      "Fechado agora, abre segunda às 11:00.",
    );
    expect(descreverSituacao(situacaoAgora({}, QUARTA_12H))).toBe("Nenhum horário cadastrado.");
  });
});

describe("regras de nome e senha", () => {
  it("nome do restaurante", () => {
    expect(limparNome("  Forno   da Praça ")).toBe("Forno da Praça");
    expect(() => limparNome(" ")).toThrow(ErroConta);
    expect(() => limparNome("x".repeat(41))).toThrow(/até 40/);
  });

  it("senha nova", () => {
    expect(problemasDaSenha("boa-senha-1", "boa-senha-1", "a@b.com")).toEqual([]);
    expect(problemasDaSenha("curta", "outra", "a@b.com")).toEqual([
      "A senha nova precisa ter pelo menos 8 caracteres.",
      "A confirmação não é igual à senha nova.",
    ]);
    expect(problemasDaSenha("A@b.com", "A@b.com", "a@b.com")).toContain("A senha não pode ser o seu e-mail.");
  });
});

// Cada box só muda o próprio acesso e o próprio perfil (CLAUDE.md, regra 7).
describe("acesso e perfil gravados por box", () => {
  let base: string;
  const [box1, box2, box3, box4] = RESTAURANTES.map((r) => r.id) as [string, string, string, string];

  beforeAll(async () => {
    base = await mkdtemp(path.join(tmpdir(), "rc-conta-"));
    process.env.CONTAS_DADOS_DIR = path.join(base, "contas");
    process.env.PERFIS_DADOS_DIR = path.join(base, "perfis");
  });
  afterAll(async () => {
    delete process.env.CONTAS_DADOS_DIR;
    delete process.env.PERFIS_DADOS_DIR;
    await rm(base, { recursive: true, force: true });
  });
  beforeEach(() => {
    limparTentativasDeAcessoParaTeste();
    limparTentativasParaTeste();
  });

  it("sem arquivo, vale a conta de desenvolvimento", async () => {
    expect(await acessoDoBox(box1)).toMatchObject({ email: "restaurante1@gmail.com", versao: 0 });
    expect(await perfilDoBox(box1)).toMatchObject({ nome: "Forno da Praça", fotoUrl: null, horarios: {} });
  });

  it("trocar a senha: a nova entra, a antiga não, e a versão sobe", async () => {
    await expect(
      trocarSenha(box1, { senhaAtual: "errada", nova: "senha-nova-1", confirmacao: "senha-nova-1" }),
    ).rejects.toThrow("A senha atual não confere.");
    const a = await trocarSenha(box1, {
      senhaAtual: SENHA_TESTE,
      nova: "senha-nova-1",
      confirmacao: "senha-nova-1",
    });
    expect(a.versao).toBe(1);
    expect(await autenticar("restaurante1@gmail.com", "senha-nova-1")).toMatchObject({ ok: true, versao: 1 });
    expect(await autenticar("restaurante1@gmail.com", SENHA_TESTE)).toMatchObject({ ok: false });
    // o box 2 continua igual
    expect(await autenticar("restaurante2@gmail.com", SENHA_TESTE)).toMatchObject({ ok: true, versao: 0 });
    await expect(
      trocarSenha(box1, { senhaAtual: "senha-nova-1", nova: "senha-nova-1", confirmacao: "senha-nova-1" }),
    ).rejects.toThrow("igual à atual");
  });

  it("trocar o e-mail: o antigo deixa de entrar; e-mail de outro box é recusado", async () => {
    await expect(
      trocarEmail(box2, { email: "Restaurante3@gmail.com", senhaAtual: SENHA_TESTE }),
    ).rejects.toThrow("já é usado por outro box");
    await expect(trocarEmail(box2, { email: "nao-e-email", senhaAtual: SENHA_TESTE })).rejects.toThrow(
      "e-mail válido",
    );
    const a = await trocarEmail(box2, { email: " Kaizen@Exemplo.com ", senhaAtual: SENHA_TESTE });
    expect(a).toMatchObject({ email: "kaizen@exemplo.com", versao: 1 });
    expect(await autenticar("kaizen@exemplo.com", SENHA_TESTE)).toMatchObject({ ok: true });
    expect(await autenticar("restaurante2@gmail.com", SENHA_TESTE)).toMatchObject({ ok: false });
  });

  it("dois boxes não pegam o mesmo e-mail ao mesmo tempo", async () => {
    const r = await Promise.allSettled([
      trocarEmail(box3, { email: "mesmo@exemplo.com", senhaAtual: SENHA_TESTE }),
      trocarEmail(box4, { email: "mesmo@exemplo.com", senhaAtual: SENHA_TESTE }),
    ]);
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  });

  it("senha atual errada 5 vezes bloqueia por 15 minutos", async () => {
    const box = RESTAURANTES[5]!.id;
    const tentar = (agora: number) =>
      trocarSenha(box, { senhaAtual: "errada", nova: "senha-nova-1", confirmacao: "senha-nova-1" }, agora);
    for (let i = 0; i < 5; i++) await expect(tentar(QUARTA_12H)).rejects.toThrow("não confere");
    await expect(tentar(QUARTA_12H)).rejects.toThrow("Muitas tentativas");
    await expect(tentar(QUARTA_12H + 16 * 60 * 1000)).rejects.toThrow("não confere");
  });

  it("perfil: cada box grava no próprio arquivo", async () => {
    await alterarPerfil(box1, (p) => ({ ...p, nome: "Forno Novo", horarios: { seg: [["11:00", "15:00"]] } }));
    expect((await perfilDoBox(box1)).nome).toBe("Forno Novo");
    expect((await perfilDoBox(box2)).nome).toBe("Kaizen Sushi");
    await expect(alterarPerfil(box1, (p) => ({ ...p, restauranteId: box2 }))).rejects.toThrow(/Isolamento/);
    expect(await readdir(path.join(base, "perfis"))).toEqual([`${box1}.json`]);
  });
});
