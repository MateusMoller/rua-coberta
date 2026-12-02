import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESSAO, segredoSessao } from "@/lib/auth/config";
import { lerToken } from "@/lib/auth/token";

// Checagem rápida: sem sessão válida, /painel manda para /login; com sessão, /login manda para /painel.
export function proxy(req: NextRequest) {
  const logado = lerToken(req.cookies.get(COOKIE_SESSAO)?.value, segredoSessao()) !== null;
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/painel") && !logado) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  if (pathname === "/" || pathname === "/login") {
    if (logado) return NextResponse.redirect(new URL("/painel", req.url));
    if (pathname === "/") return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/painel/:path*"],
};
