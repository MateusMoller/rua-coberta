"use client";

import { useState, useTransition } from "react";
import {
  atravessaMeiaNoite,
  descreverSituacao,
  DIAS_EXIBICAO,
  MAX_TURNOS,
  NOME_DIA,
  situacaoAgora,
  type Dia,
  type Horarios,
  type Turno,
} from "@/lib/conta/horarios";
import { Interruptor } from "../cardapio/interruptor";
import { salvarHorariosAcao } from "./actions";
import { Cartao, Rodape } from "./ui";

const TURNO_PADRAO: Turno = ["11:00", "23:00"];
const HORA_OK = /^\d{2}:\d{2}$/;

const igual = (a: Horarios, b: Horarios) =>
  DIAS_EXIBICAO.every((d) => JSON.stringify(a[d] ?? []) === JSON.stringify(b[d] ?? []));

export function SecaoHorarios({ inicial, agora }: { inicial: Horarios; agora: number }) {
  const [salvo, setSalvo] = useState(inicial);
  const [dias, setDias] = useState<Horarios>(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();

  const situacao = situacaoAgora(salvo, agora);
  const primeiroAberto = DIAS_EXIBICAO.find((d) => (dias[d] ?? []).length > 0);
  const modelo = primeiroAberto ? dias[primeiroAberto]! : null;
  const todosIguais =
    modelo !== null && DIAS_EXIBICAO.every((d) => JSON.stringify(dias[d] ?? []) === JSON.stringify(modelo));

  function mudar(dia: Dia, turnos: Turno[]) {
    setDias((atual) => ({ ...atual, [dia]: turnos }));
    setAviso(null);
  }

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setAviso(null);
    // Dias fechados não vão para o servidor.
    const limpo: Horarios = {};
    for (const d of DIAS_EXIBICAO) if ((dias[d] ?? []).length) limpo[d] = dias[d];
    iniciar(async () => {
      const r = await salvarHorariosAcao(limpo);
      if (!r.ok) return setErro(r.erro);
      setSalvo(r.horarios);
      setDias(r.horarios);
      setAviso("Salvo.");
    });
  }

  return (
    <Cartao
      id="secao-horarios"
      titulo="Horário de funcionamento"
      descricao={
        <span className={situacao.aberto ? "font-semibold text-ok" : undefined}>
          {descreverSituacao(situacao)}
        </span>
      }
    >
      <form onSubmit={salvar}>
        <ul className="divide-y-2 divide-calcada">
          {DIAS_EXIBICAO.map((dia) => {
            const turnos = dias[dia] ?? [];
            const aberto = turnos.length > 0;
            return (
              <li key={dia} className="flex flex-wrap items-start gap-x-4 gap-y-2 py-3 first:pt-0">
                <div className="flex w-36 shrink-0 items-center gap-3 pt-1.5">
                  <Interruptor
                    ligado={aberto}
                    rotulo={`${NOME_DIA[dia]} aberto`}
                    mostrarTexto={false}
                    onMudar={(v) => mudar(dia, v ? [[...(modelo?.[0] ?? TURNO_PADRAO)] as Turno] : [])}
                  />
                  <span className="font-semibold">{NOME_DIA[dia]}</span>
                </div>

                {aberto ? (
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    {turnos.map((t, i) => (
                      <div key={i} className="flex flex-wrap items-center gap-2">
                        <HoraCampo
                          valor={t[0]}
                          rotulo={`${NOME_DIA[dia]}, turno ${i + 1}, abre`}
                          onMudar={(v) =>
                            mudar(
                              dia,
                              turnos.map((x, j) => (j === i ? [v, x[1]] : x)),
                            )
                          }
                        />
                        <span className="text-sm text-apagado">às</span>
                        <HoraCampo
                          valor={t[1]}
                          rotulo={`${NOME_DIA[dia]}, turno ${i + 1}, fecha`}
                          onMudar={(v) =>
                            mudar(
                              dia,
                              turnos.map((x, j) => (j === i ? [x[0], v] : x)),
                            )
                          }
                        />
                        {HORA_OK.test(t[0]) &&
                          HORA_OK.test(t[1]) &&
                          t[0] !== t[1] &&
                          atravessaMeiaNoite(t) && (
                            <span className="text-sm text-apagado">do dia seguinte</span>
                          )}
                        {turnos.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              mudar(
                                dia,
                                turnos.filter((_, j) => j !== i),
                              )
                            }
                            className="rounded-md px-1.5 py-1 text-sm font-semibold text-apagado hover:text-alerta"
                            aria-label={`Tirar o turno ${i + 1} de ${NOME_DIA[dia]}`}
                          >
                            Tirar
                          </button>
                        )}
                      </div>
                    ))}
                    {turnos.length < MAX_TURNOS && (
                      <button
                        type="button"
                        onClick={() => mudar(dia, [...turnos, ["18:00", "23:00"]])}
                        className="self-start text-sm font-semibold text-placa hover:underline"
                      >
                        Adicionar turno
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="pt-1.5 text-apagado">Fechado</p>
                )}
              </li>
            );
          })}
        </ul>

        {modelo && primeiroAberto && !todosIguais && (
          <button
            type="button"
            onClick={() => {
              const copia: Horarios = {};
              for (const d of DIAS_EXIBICAO) copia[d] = modelo.map((t) => [...t] as Turno);
              setDias(copia);
              setAviso(null);
            }}
            className="mt-3 text-sm font-semibold text-placa hover:underline"
          >
            Usar o horário de {NOME_DIA[primeiroAberto].toLowerCase()} em todos os dias
          </button>
        )}

        <Rodape
          erro={erro}
          aviso={aviso}
          salvando={salvando}
          podeSalvar={!igual(dias, salvo)}
          onCancelar={
            igual(dias, salvo)
              ? undefined
              : () => {
                  setDias(salvo);
                  setErro(null);
                }
          }
        />
      </form>
    </Cartao>
  );
}

function HoraCampo({
  valor,
  rotulo,
  onMudar,
}: {
  valor: string;
  rotulo: string;
  onMudar: (v: string) => void;
}) {
  return (
    <input
      type="time"
      value={valor}
      aria-label={rotulo}
      onChange={(e) => onMudar(e.target.value)}
      className="w-36 rounded-md border-2 border-concreto bg-white px-2 py-1.5 tabular-nums focus:border-placa focus:outline-none"
    />
  );
}
