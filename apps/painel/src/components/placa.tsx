// A placa de rua esmaltada: o elemento de identidade do painel.
export function Placa({ tamanho = "grande" }: { tamanho?: "grande" | "pequena" }) {
  if (tamanho === "pequena") {
    return (
      <div
        className="inline-flex items-baseline gap-1.5 rounded-[5px] border-2 border-esmalte bg-placa px-2.5 py-0.5 font-placa leading-none text-esmalte shadow-[0_0_0_2px_var(--placa)]"
        aria-label="Rua Coberta"
      >
        <span className="text-xs font-medium">R.</span>
        <span className="text-lg font-bold tracking-wide">COBERTA</span>
      </div>
    );
  }
  return (
    <div
      className="relative rounded-[14px] bg-placa p-2 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.55)]"
      role="img"
      aria-label="Placa: Rua Coberta"
    >
      <div className="rounded-[9px] border-[3px] border-esmalte px-8 pb-5 pt-4 text-esmalte sm:px-12">
        <p className="font-placa text-xl font-medium leading-none sm:text-2xl">Rua</p>
        <p className="font-placa text-6xl font-bold leading-[0.9] tracking-wide sm:text-7xl">COBERTA</p>
        <div className="mt-3 flex items-center justify-between border-t-2 border-esmalte/70 pt-2 font-placa text-sm font-medium sm:text-base">
          <span>Praça de alimentação</span>
          <span>Gravataí</span>
        </div>
      </div>
      {/* parafusos da placa */}
      <span className="absolute left-3.5 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-esmalte/80" />
      <span className="absolute right-3.5 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-esmalte/80" />
    </div>
  );
}
