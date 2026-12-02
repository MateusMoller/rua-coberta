import type { ReactNode } from "react";

// Peças comuns das seções de Configurações.

export const CAMPO =
  "mt-1.5 block w-full rounded-md border-2 border-concreto bg-white px-3 py-2 focus:border-placa focus:outline-none";

export function Cartao({
  id,
  titulo,
  descricao,
  children,
}: {
  id: string;
  titulo: string;
  descricao?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="rounded-xl border-2 border-concreto bg-esmalte">
      <header className="border-b-2 border-calcada px-4 py-3 sm:px-5">
        <h2 id={id} className="font-placa text-2xl font-bold">
          {titulo}
        </h2>
        {descricao && <p className="mt-0.5 text-sm text-apagado">{descricao}</p>}
      </header>
      <div className="px-4 py-4 sm:px-5">{children}</div>
    </section>
  );
}

// Linha de baixo de um formulário: mensagem à esquerda, Cancelar e Salvar à direita.
export function Rodape({
  erro,
  aviso,
  salvando,
  podeSalvar,
  rotulo = "Salvar",
  onCancelar,
}: {
  erro: string | null;
  aviso: string | null;
  salvando: boolean;
  podeSalvar: boolean;
  rotulo?: string;
  onCancelar?: () => void;
}) {
  return (
    <div className="mt-5 flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
      <div className="mr-auto min-w-0 text-sm" aria-live="polite">
        {erro ? (
          <p role="alert" className="text-alerta">
            {erro}
          </p>
        ) : (
          aviso && <p className="font-semibold text-ok">{aviso}</p>
        )}
      </div>
      {onCancelar && (
        <button
          type="button"
          onClick={onCancelar}
          disabled={salvando}
          className="rounded-md px-2 py-2 text-sm font-semibold text-apagado hover:text-asfalto disabled:opacity-60"
        >
          Cancelar
        </button>
      )}
      <button
        type="submit"
        disabled={!podeSalvar || salvando}
        className="rounded-md bg-placa px-5 py-2 font-placa text-lg font-semibold tracking-wide text-esmalte hover:bg-placa-escura disabled:opacity-50"
      >
        {salvando ? "Salvando…" : rotulo}
      </button>
    </div>
  );
}
