import { NextResponse, type NextRequest } from "next/server";

/**
 * Middleware da plataforma:
 *
 * 1) Subdominio de cliente: `<slug>.<dominio-raiz>` reescreve para
 *    `/sites/<slug>` (e `/sites/<slug>/<caminho>` nas subpaginas).
 *    Reservados (www, painel, app...) e localhost nao sao reescritos.
 * 2) Areas protegidas `/admin`, `/cliente` e `/editor`: sem cookie de
 *    sessao do NextAuth, redireciona para `/login?callbackUrl=...`.
 *    A autorizacao fina (papel/tenant) fica nas paginas e APIs, via
 *    getSessionUser() — aqui e apenas a barreira de autenticacao.
 */

const RESERVED_SUBDOMAINS = new Set([
  "www",
  "painel",
  "app",
  "admin",
  "api",
  "login",
  "mail",
  "blog",
  "suporte",
  "localhost",
]);

const PROTECTED_PREFIXES = ["/admin", "/cliente", "/editor"];

const SESSION_COOKIES = [
  "next-auth.session-token",
  "__Secure-next-auth.session-token",
];

function rootDomain(): string {
  return (process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "tohub.com.br").toLowerCase();
}

/** Extrai o slug do subdominio, ou null se o host nao for de um site. */
function siteSlugFromHost(hostname: string): string | null {
  const host = hostname.toLowerCase().split(":")[0];
  if (host === "localhost" || host.endsWith(".localhost")) {
    // Em dev, `provedor-exemplo.localhost:3000` tambem resolve o site.
    const parts = host.split(".");
    if (parts.length === 2 && !RESERVED_SUBDOMAINS.has(parts[0])) return parts[0];
    return null;
  }
  const root = rootDomain();
  if (host === root || !host.endsWith(`.${root}`)) return null;
  const subdomain = host.slice(0, -(root.length + 1));
  // Apenas um nivel de subdominio (slug), sem pontos.
  if (!subdomain || subdomain.includes(".")) return null;
  if (RESERVED_SUBDOMAINS.has(subdomain)) return null;
  return subdomain;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get("host") ?? "";

  const slug = siteSlugFromHost(host);
  if (slug && !pathname.startsWith("/sites/") && !pathname.startsWith("/api/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/" ? `/sites/${slug}` : `/sites/${slug}${pathname}`;
    return NextResponse.rewrite(url);
  }

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  if (isProtected) {
    const hasSession = SESSION_COOKIES.some((name) => request.cookies.has(name));
    if (!hasSession) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.search = "";
      url.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  // Roda em tudo, exceto assets internos do Next e arquivos estaticos.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|brand/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|txt|xml)$).*)"],
};
