"use client";

import { useState, useTransition } from "react";
import { SENHA_MIN } from "@/lib/conta/regras";
import { trocarEmailAcao, trocarSenhaAcao } from "./actions";
import { CAMPO, Cartao, Rodape } from "./ui";

const AVISO_OUTRAS_TELAS = "Outras telas conectadas com este box vão pedir para entrar de novo.";

export function SecaoAcesso({ email: emailInicial }: { email: string }) {
  const [email, setEmail] = useState(emailInicial);
  const [aberto, setAberto] = useState<"email" | "senha" | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  function concluir(texto: string) {
    setAberto(null);
    setAviso(texto);
  }

  return (
    <Cartao id="secao-acesso" titulo="Acesso ao painel">
      {aviso && (
        <p role="status" className="mb-3 border-l-4 border-ok pl-3 text-sm font-semibold text-ok">
          {aviso}
        </p>
      )}
      <div className="divide-y-2 divide-calcada">
        <Linha
          titulo="E-mail de acesso"
          valor={email}
          aberto={aberto === "email"}
          onAbrir={() => {
            setAberto("email");
            setAviso(null);
          }}
        >
          <FormEmail
            atual={email}
            onCancelar={() => setAberto(null)}
            onPronto={(novo) => {
              setEmail(novo);
              concluir(`E-mail trocado para ${novo}. ${AVISO_OUTRAS_TELAS}`);
            }}
          />
        </Linha>
        <Linha
          titulo="Senha"
          valor="Use uma senha só deste painel."
          aberto={aberto === "senha"}
          onAbrir={() => {
            setAberto("senha");
            setAviso(null);
          }}
        >
          <FormSenha
            email={email}
            onCancelar={() => setAberto(null)}
            onPronto={() => concluir(`Senha trocada. ${AVISO_OUTRAS_TELAS}`)}
          />
        </Linha>
      </div>
    </Cartao>
  );
}

function Linha({
  titulo,
  valor,
  aberto,
  onAbrir,
  children,
}: {
  titulo: string;
  valor: string;
  aberto: boolean;
  onAbrir: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold">{titulo}</p>
          <p className="truncate text-sm text-apagado">{valor}</p>
        </div>
        {!aberto && (
          <button
            type="button"
            onClick={onAbrir}
            className="shrink-0 rounded-md border-2 border-concreto bg-white px-3 py-1.5 text-sm font-semibold hover:border-asfalto"
          >
            Trocar
          </button>
        )}
      </div>
      {aberto && <div className="mt-3">{children}</div>}
    </div>
  );
}

function FormEmail({
  atual,
  onCancelar,
  onPronto,
}: {
  atual: string;
  onCancelar: () => void;
  onPronto: (email: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [senhaAtual, setSenhaAtual] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setErro(null);
        iniciar(async () => {
          const r = await trocarEmailAcao({ email, senhaAtual });
          if (r.ok) onPronto(r.email);
          else setErro(r.erro);
        });
      }}
      className="grid gap-4 sm:grid-cols-2"
    >
      <label className="block text-sm font-semibold">
        Novo e-mail
        <input
          type="email"
          autoComplete="username"
          autoFocus
          required
          value={email}
          placeholder={atual}
          onChange={(e) => setEmail(e.target.value)}
          className={`${CAMPO} font-normal`}
        />
      </label>
      <label className="block text-sm font-semibold">
        Senha atual
        <input
          type="password"
          autoComplete="current-password"
          required
          value={senhaAtual}
          onChange={(e) => setSenhaAtual(e.target.value)}
          className={`${CAMPO} font-normal`}
        />
      </label>
      <div className="sm:col-span-2">
        <Rodape
          erro={erro}
          aviso={null}
          salvando={salvando}
          podeSalvar={email.trim() !== "" && senhaAtual !== ""}
          rotulo="Trocar e-mail"
          onCancelar={onCancelar}
        />
      </div>
    </form>
  );
}

function FormSenha({
  email,
  onCancelar,
  onPronto,
}: {
  email: string;
  onCancelar: () => void;
  onPronto: () => void;
}) {
  const [senhaAtual, setSenhaAtual] = useState("");
  const [nova, setNova] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setErro(null);
        iniciar(async () => {
          const r = await trocarSenhaAcao({ senhaAtual, nova, confirmacao });
          if (r.ok) onPronto();
          else setErro(r.erro);
        });
      }}
      className="grid gap-4 sm:grid-cols-2"
    >
      {/* Para o gerenciador de senhas saber de qual conta é a senha nova. */}
      <input type="email" autoComplete="username" value={email} readOnly hidden />
      <label className="block text-sm font-semibold sm:col-span-2 sm:max-w-[calc(50%-0.5rem)]">
        Senha atual
        <input
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          value={senhaAtual}
          onChange={(e) => setSenhaAtual(e.target.value)}
          className={`${CAMPO} font-normal`}
        />
      </label>
      <label className="block text-sm font-semibold">
        Senha nova
        <input
          type="password"
          autoComplete="new-password"
          required
          minLength={SENHA_MIN}
          value={nova}
          onChange={(e) => setNova(e.target.value)}
          className={`${CAMPO} font-normal`}
        />
        <span className="mt-1 block font-normal text-apagado">{SENHA_MIN} caracteres ou mais.</span>
      </label>
      <label className="block text-sm font-semibold">
        Repita a senha nova
        <input
          type="password"
          autoComplete="new-password"
          required
          value={confirmacao}
          onChange={(e) => setConfirmacao(e.target.value)}
          className={`${CAMPO} font-normal`}
        />
      </label>
      <div className="sm:col-span-2">
        <Rodape
          erro={erro}
          aviso={null}
          salvando={salvando}
          podeSalvar={senhaAtual !== "" && nova !== "" && confirmacao !== ""}
          rotulo="Trocar senha"
          onCancelar={onCancelar}
        />
      </div>
    </form>
  );
}
