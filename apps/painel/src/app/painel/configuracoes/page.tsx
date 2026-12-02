import type { Metadata } from "next";
import { Suspense } from "react";
import { restauranteDaSessao } from "@/lib/auth/sessao";
import { perfilDoBox } from "@/lib/conta/perfil";
import { SecaoAcesso } from "./secao-acesso";
import { SecaoHorarios } from "./secao-horarios";
import { SecaoRestaurante } from "./secao-restaurante";

export const metadata: Metadata = { title: "Configurações · Rua Coberta" };

export default function PaginaConfiguracoes() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6">
      <h1 className="font-placa text-4xl font-bold leading-none">Configurações</h1>
      <Suspense
        fallback={
          <p className="mt-6 text-apagado" role="status">
            Abrindo as configurações…
          </p>
        }
      >
        <Conteudo />
      </Suspense>
    </main>
  );
}

async function Conteudo() {
  const { restaurante, email } = await restauranteDaSessao();
  const { perfil, geradoEm } = await carregar(restaurante.id);
  return (
    // key: trocar de box na mesma aba nunca reaproveita o estado do anterior
    <div key={restaurante.id} className="mt-6 space-y-6">
      <SecaoRestaurante box={restaurante.box} inicial={{ nome: perfil.nome, fotoUrl: perfil.fotoUrl }} />
      <SecaoHorarios inicial={perfil.horarios} agora={geradoEm} />
      <SecaoAcesso email={email} />
    </div>
  );
}

// "Agora" do servidor, para dizer se o box está aberto sem diferença entre servidor e navegador.
async function carregar(restauranteId: string) {
  return { perfil: await perfilDoBox(restauranteId), geradoEm: Date.now() };
}
