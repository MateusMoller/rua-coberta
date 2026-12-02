import { DIAS_CURTOS, diaMes } from "@/lib/cardapio/promos";
import type { Barra } from "@/lib/resultados/calculo";
import { escalaDoEixo, formatarReais, reaisDoEixo } from "./formato";

// Colunas do faturamento: o período atual em azul, na frente; o anterior em cinza, mais largo, atrás.
// Valores também no hover/foco de cada coluna e na tabela logo abaixo (o tooltip nunca é o único caminho).

const diaSemana = (dia: string) => DIAS_CURTOS[new Date(`${dia}T12:00:00Z`).getUTCDay()]!;

function rotuloCurto(b: Barra, porHora: boolean): string {
  return porHora ? `${Number(b.chave)}h` : `${diaSemana(b.chave).toLowerCase()} ${b.chave.slice(8)}`;
}

function rotuloLongo(b: Barra, porHora: boolean): string {
  if (porHora) return `${Number(b.chave)}h às ${(Number(b.chave) + 1) % 24}h`;
  return `${diaSemana(b.chave)}, ${diaMes(b.chave)}`;
}

export function GraficoFaturamento({
  barras,
  porHora,
  legendaAtual,
  legendaAnterior,
}: {
  barras: readonly Barra[];
  porHora: boolean;
  legendaAtual: string;
  legendaAnterior: string;
}) {
  const marcas = escalaDoEixo(Math.max(...barras.map((b) => Math.max(b.atualCentavos, b.anteriorCentavos))));
  const topo = marcas[marcas.length - 1]!;
  const altura = (c: number) => `${(c / topo) * 100}%`;
  // Muitas colunas: rótulo só em algumas, para não encavalar.
  const cada = barras.length > 20 ? 5 : barras.length > 12 ? 2 : 1;

  return (
    <figure className="m-0">
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-apagado" aria-label="Legenda">
        <li className="flex items-center gap-2">
          <span className="h-3 w-2 rounded-sm bg-placa" aria-hidden />
          {legendaAtual}
        </li>
        <li className="flex items-center gap-2">
          <span className="h-3 w-3.5 rounded-sm bg-[#b9beb6]" aria-hidden />
          {legendaAnterior}
        </li>
      </ul>

      <div className="relative mt-5 h-52 pl-16">
        {/* eixo e linhas de grade */}
        {marcas.map((m) => (
          <div
            key={m}
            className="absolute inset-x-0 flex items-center"
            style={{ bottom: altura(m), transform: "translateY(50%)" }}
            aria-hidden
          >
            <span className="w-16 shrink-0 pr-2 text-right text-xs tabular-nums text-apagado">
              {reaisDoEixo(m)}
            </span>
            <span className={`h-px flex-1 ${m === 0 ? "bg-concreto" : "bg-calcada"}`} />
          </div>
        ))}

        <ol className="absolute inset-y-0 left-16 right-0 flex">
          {barras.map((b, i) => {
            const longo = rotuloLongo(b, porHora);
            const lado = i < 2 ? "left-0" : i > barras.length - 3 ? "right-0" : "left-1/2 -translate-x-1/2";
            return (
              <li
                key={b.chave}
                tabIndex={0}
                aria-label={`${longo}${b.emAndamento ? ", até agora" : ""}: ${formatarReais(b.atualCentavos)}. ${legendaAnterior}: ${formatarReais(b.anteriorCentavos)}.`}
                className="group relative h-full min-w-0 flex-1 outline-none"
              >
                <span
                  className="absolute bottom-0 left-1/2 w-[min(72%,26px)] -translate-x-1/2 rounded-t bg-[#b9beb6]"
                  style={{ height: altura(b.anteriorCentavos) }}
                  aria-hidden
                />
                <span
                  className={`absolute bottom-0 left-1/2 w-[min(42%,14px)] -translate-x-1/2 rounded-t ring-2 ring-esmalte group-hover:bg-placa-escura group-focus-visible:bg-placa-escura ${
                    b.emAndamento ? "bg-placa/55" : "bg-placa"
                  }`}
                  style={{ height: altura(b.atualCentavos) }}
                  aria-hidden
                />
                <span
                  className="absolute inset-x-0 -bottom-px h-0 group-focus-visible:h-1 group-focus-visible:bg-sinal"
                  aria-hidden
                />
                <span
                  className={`pointer-events-none absolute z-10 hidden w-max max-w-72 rounded-md border-2 border-concreto bg-white px-3 py-2 text-sm shadow-sm group-hover:block group-focus-visible:block ${lado}`}
                  style={{ bottom: `calc(${altura(Math.max(b.atualCentavos, b.anteriorCentavos))} + 8px)` }}
                  aria-hidden
                >
                  <span className="block font-semibold">
                    {longo}
                    {b.emAndamento && <span className="font-normal text-apagado"> · até agora</span>}
                  </span>
                  <span className="mt-1 flex items-center gap-2">
                    <span className="h-0.5 w-3 bg-placa" />
                    <strong className="tabular-nums">{formatarReais(b.atualCentavos)}</strong>
                  </span>
                  <span className="flex items-center gap-2 text-apagado">
                    <span className="h-0.5 w-3 bg-[#b9beb6]" />
                    <span className="tabular-nums">{formatarReais(b.anteriorCentavos)}</span>
                    <span className="whitespace-nowrap">{legendaAnterior.toLowerCase()}</span>
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <ol className="ml-16 mt-1.5 flex text-xs text-apagado" aria-hidden>
        {barras.map((b, i) => (
          <li key={b.chave} className="relative h-4 min-w-0 flex-1">
            {i % cada === 0 && (
              <span
                className={`absolute left-1/2 -translate-x-1/2 whitespace-nowrap ${b.emAndamento ? "font-semibold text-asfalto" : ""}`}
              >
                {porHora ? (
                  rotuloCurto(b, true)
                ) : (
                  <>
                    {/* no celular só o dia da semana, para os rótulos não se encostarem */}
                    <span className="sm:hidden">
                      {b.emAndamento
                        ? "hoje"
                        : barras.length > 14
                          ? diaMes(b.chave)
                          : diaSemana(b.chave).toLowerCase()}
                    </span>
                    <span className="hidden sm:inline">{b.emAndamento ? "hoje" : rotuloCurto(b, false)}</span>
                  </>
                )}
              </span>
            )}
          </li>
        ))}
      </ol>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-semibold text-placa hover:underline">
          Ver os valores em tabela
        </summary>
        <table className="mt-2 w-full max-w-md tabular-nums">
          <thead>
            <tr className="border-b-2 border-calcada text-left text-apagado">
              <th className="py-1.5 font-semibold">{porHora ? "Hora" : "Dia"}</th>
              <th className="py-1.5 text-right font-semibold">{legendaAtual}</th>
              <th className="py-1.5 text-right font-semibold">{legendaAnterior}</th>
            </tr>
          </thead>
          <tbody>
            {barras.map((b) => (
              <tr key={b.chave} className="border-b border-calcada">
                <td className="py-1">
                  {rotuloLongo(b, porHora)}
                  {b.emAndamento && <span className="text-apagado"> (até agora)</span>}
                </td>
                <td className="py-1 text-right">{formatarReais(b.atualCentavos)}</td>
                <td className="py-1 text-right text-apagado">{formatarReais(b.anteriorCentavos)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
