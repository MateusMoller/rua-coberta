"use client";

import { useState, useTransition } from "react";
import { NOME_MAX } from "@/lib/conta/regras";
import { CampoFoto } from "../cardapio/campo-foto";
import { salvarRestauranteAcao } from "./actions";
import { CAMPO, Cartao, Rodape } from "./ui";

export function SecaoRestaurante({
  box,
  inicial,
}: {
  box: number;
  inicial: { nome: string; fotoUrl: string | null };
}) {
  const [salvo, setSalvo] = useState(inicial);
  const [nome, setNome] = useState(inicial.nome);
  const [fotoUrl, setFotoUrl] = useState(inicial.fotoUrl);
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();

  const mudou = nome.trim() !== salvo.nome || fotoUrl !== salvo.fotoUrl;

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setAviso(null);
    iniciar(async () => {
      const r = await salvarRestauranteAcao({ nome, fotoUrl });
      if (!r.ok) return setErro(r.erro);
      setSalvo({ nome: r.nome, fotoUrl: r.fotoUrl });
      setNome(r.nome);
      setAviso("Salvo.");
    });
  }

  return (
    <Cartao id="secao-restaurante" titulo="Restaurante">
      <form onSubmit={salvar}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <CampoFoto
            fotoUrl={fotoUrl}
            nomeItem={nome}
            quadrada
            rotulo="Logo"
            onMudar={(url) => {
              setFotoUrl(url);
              setAviso(null);
            }}
            onEnviando={setEnviandoFoto}
          />
          <label className="block min-w-0 flex-1 text-sm font-semibold">
            Nome do restaurante
            <input
              value={nome}
              maxLength={NOME_MAX}
              onChange={(e) => {
                setNome(e.target.value);
                setAviso(null);
              }}
              className={`${CAMPO} font-normal`}
            />
            <span className="mt-1.5 block font-normal text-apagado">
              Box {box}. O número do box só muda pela administração da praça.
            </span>
          </label>
        </div>
        <Rodape
          erro={erro}
          aviso={aviso}
          salvando={salvando}
          podeSalvar={mudou && !enviandoFoto}
          onCancelar={
            mudou
              ? () => {
                  setNome(salvo.nome);
                  setFotoUrl(salvo.fotoUrl);
                  setErro(null);
                }
              : undefined
          }
        />
      </form>
    </Cartao>
  );
}
