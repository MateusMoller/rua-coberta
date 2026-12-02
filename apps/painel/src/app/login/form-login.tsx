"use client";

import { useActionState, useEffect, useRef } from "react";
import { entrar, type EstadoLogin } from "./actions";

export interface ContaTeste {
  box: number;
  nome: string;
  email: string;
}

export function FormLogin({ contasTeste }: { contasTeste: ContaTeste[] }) {
  const [estado, acao, enviando] = useActionState<EstadoLogin, FormData>(entrar, {});
  const emailRef = useRef<HTMLInputElement>(null);
  const senhaRef = useRef<HTMLInputElement>(null);

  // Login aceito: navegação completa, para o painel abrir sem nenhum estado de sessão anterior.
  useEffect(() => {
    if (estado.entrou) window.location.replace("/painel");
  }, [estado.entrou]);

  function usarConta(email: string) {
    if (emailRef.current) emailRef.current.value = email;
    senhaRef.current?.focus();
  }

  return (
    <div className="w-full max-w-sm">
      <h1 className="font-placa text-4xl font-bold leading-tight text-asfalto">Entrar no seu box</h1>
      <p className="mt-2 text-base text-apagado">Use o e-mail e a senha do seu restaurante.</p>

      <form action={acao} className="mt-8 space-y-5" noValidate>
        <div>
          <label htmlFor="email" className="block text-sm font-semibold">
            E-mail
          </label>
          <input
            ref={emailRef}
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            defaultValue={estado.email}
            aria-invalid={Boolean(estado.erro)}
            aria-describedby={estado.erro ? "erro-login" : undefined}
            className="mt-1.5 block w-full rounded-md border-2 border-concreto bg-white px-3 py-2.5 text-base text-asfalto placeholder:text-apagado/70 focus:border-placa focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="senha" className="block text-sm font-semibold">
            Senha
          </label>
          <input
            ref={senhaRef}
            id="senha"
            name="senha"
            type="password"
            autoComplete="current-password"
            required
            aria-invalid={Boolean(estado.erro)}
            aria-describedby={estado.erro ? "erro-login" : undefined}
            className="mt-1.5 block w-full rounded-md border-2 border-concreto bg-white px-3 py-2.5 text-base text-asfalto focus:border-placa focus:outline-none"
          />
        </div>

        {estado.erro && (
          <p
            id="erro-login"
            role="alert"
            className="border-l-4 border-alerta bg-alerta/5 px-3 py-2 text-sm text-alerta"
          >
            {estado.erro}
          </p>
        )}

        <button
          type="submit"
          disabled={enviando || estado.entrou}
          className="w-full rounded-md bg-placa px-4 py-3 font-placa text-xl font-semibold tracking-wide text-esmalte transition-colors hover:bg-placa-escura disabled:opacity-60"
        >
          {enviando || estado.entrou ? "Entrando…" : "Entrar"}
        </button>
      </form>

      {contasTeste.length > 0 && (
        <details className="mt-10">
          <summary className="cursor-pointer text-sm font-semibold text-apagado hover:text-asfalto">
            Contas de teste (só em desenvolvimento)
          </summary>
          <ul className="mt-3 grid grid-cols-2 gap-1.5">
            {contasTeste.map((c) => (
              <li key={c.email}>
                <button
                  type="button"
                  onClick={() => usarConta(c.email)}
                  className="flex w-full items-baseline gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-calcada"
                >
                  <span className="w-5 shrink-0 text-right font-placa font-bold text-placa">{c.box}</span>
                  <span className="truncate">{c.nome}</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
