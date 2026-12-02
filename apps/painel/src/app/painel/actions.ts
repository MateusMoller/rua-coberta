"use server";

import { encerrarSessao } from "@/lib/auth/sessao";

// Apaga a sessão. O botão recarrega a página inteira em seguida, para não sobrar
// nenhum dado do restaurante na memória do navegador (tablet compartilhado no balcão).
export async function sair() {
  await encerrarSessao();
}
