import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESSAO } from "@/lib/auth/config";

// Sessão que deixou de valer (senha trocada em outro aparelho): apaga o cookie e vai para o login.
export function GET(req: NextRequest) {
  const resposta = NextResponse.redirect(new URL("/login", req.url));
  resposta.cookies.delete(COOKIE_SESSAO);
  return resposta;
}
