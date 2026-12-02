"use client";

// Botão liga/desliga acessível (role=switch).
export function Interruptor({
  ligado,
  rotulo,
  desabilitado,
  textos = ["À venda", "Fora"],
  mostrarTexto = true,
  onMudar,
}: {
  ligado: boolean;
  rotulo: string;
  desabilitado?: boolean;
  textos?: [string, string];
  mostrarTexto?: boolean;
  onMudar: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={rotulo}
      disabled={desabilitado}
      onClick={() => onMudar(!ligado)}
      className="flex items-center gap-2 text-sm font-semibold disabled:opacity-60"
    >
      <span
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${ligado ? "bg-ok" : "bg-concreto"}`}
      >
        <span
          className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform ${ligado ? "translate-x-[22px]" : "translate-x-0.5"}`}
        />
      </span>
      {mostrarTexto && (
        <span className={ligado ? "text-ok" : "text-apagado"}>{ligado ? textos[0] : textos[1]}</span>
      )}
    </button>
  );
}
