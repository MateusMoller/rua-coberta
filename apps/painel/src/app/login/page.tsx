import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Placa } from "@/components/placa";
import { loginDevLigado } from "@/lib/auth/autenticar";
import { todosAcessos } from "@/lib/conta/acesso";
import { perfilDoBox } from "@/lib/conta/perfil";
import { restaurantePorId } from "@/lib/restaurantes";
import { FormLogin, type ContaTeste } from "./form-login";

export const metadata: Metadata = { title: "Entrar · Rua Coberta" };

export default function PaginaLogin() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <section className="relative flex flex-col justify-between overflow-hidden bg-calcada px-4 py-8 sm:px-10 lg:py-12">
        {/* faixa amarela de sinalização no piso */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-[repeating-linear-gradient(135deg,var(--sinal)_0_14px,var(--asfalto)_14px_28px)] opacity-90"
        />
        <div className="flex flex-1 items-center justify-center py-6 lg:py-0">
          <Placa />
        </div>
        <p className="hidden max-w-xs pb-4 text-sm text-apagado lg:block">
          12 restaurantes, um WhatsApp. Cada box recebe aqui os pedidos pagos da sua cozinha.
        </p>
      </section>

      <section className="flex items-start justify-center px-4 py-10 sm:px-10 lg:items-center">
        <Suspense fallback={<FormLogin contasTeste={[]} />}>
          <FormComContasTeste />
        </Suspense>
      </section>
    </main>
  );
}

// Contas de teste com o e-mail e o nome atuais (o box pode ter trocado nas Configurações).
async function FormComContasTeste() {
  await connection(); // lido a cada acesso, não na hora do build
  if (!loginDevLigado()) return <FormLogin contasTeste={[]} />;
  const contas = await Promise.all(
    (await todosAcessos()).map(async (a): Promise<ContaTeste | null> => {
      const r = restaurantePorId(a.restauranteId);
      return r ? { box: r.box, nome: (await perfilDoBox(r.id)).nome, email: a.email } : null;
    }),
  );
  return <FormLogin contasTeste={contas.filter((c) => c !== null)} />;
}
