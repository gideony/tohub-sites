"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Suspense, useState, type FormEvent } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { PLATFORM_BRAND } from "@/lib/brand";

/**
 * Credenciais de DEMONSTRACAO exibidas de proposito nesta tela.
 * Sao as mesmas do seed/demo em memoria — nunca use em producao.
 */
const DEMO_CREDENTIALS = [
  { label: "Super admin", email: "admin@tohub.com.br", password: "admin123", home: "/admin" },
  { label: "Cliente", email: "cliente@exemplo.com.br", password: "cliente123", home: "/cliente" },
  { label: "Editor", email: "editor@exemplo.com.br", password: "editor123", home: "/cliente" },
] as const;

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });
      if (!result || result.error) {
        setError("E-mail ou senha invalidos. Confira e tente de novo.");
        return;
      }
      let destination = callbackUrl;
      if (!destination) {
        // Decide a area pelo papel da sessao recem-criada.
        const response = await fetch("/api/auth/session");
        const session = (await response.json()) as { user?: { role?: string } };
        destination = session.user?.role === "SUPER_ADMIN" ? "/admin" : "/cliente";
      }
      router.push(destination);
      router.refresh();
    } catch {
      setError("Nao foi possivel entrar agora. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-6xl items-center px-4 py-5 sm:px-6">
        <Link href="/" aria-label={PLATFORM_BRAND.name}>
          <Image src={PLATFORM_BRAND.logoLight} alt={PLATFORM_BRAND.name} width={140} height={36} className="h-9 w-auto dark:hidden" priority />
          <Image src={PLATFORM_BRAND.logoDark} alt={PLATFORM_BRAND.name} width={140} height={36} className="hidden h-9 w-auto dark:block" priority />
        </Link>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-8 sm:pt-14">
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-border bg-surface p-8 shadow-sm">
            <h1 className="text-2xl font-bold">Entrar na plataforma</h1>
            <p className="mt-2 text-sm text-muted">
              Acesse o painel para gerenciar sites, paginas e leads.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
                  E-mail
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="voce@empresa.com.br"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/30"
                />
              </div>
              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
                  Senha
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Sua senha"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/30"
                />
              </div>

              {error ? (
                <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Entrando..." : "Entrar"}
              </button>
            </form>
          </div>

          <div className="mt-4 rounded-2xl border border-dashed border-border bg-surface-muted/60 p-5">
            <h2 className="text-sm font-semibold">Acesso de demonstracao</h2>
            <p className="mt-1 text-xs text-muted">
              Ambiente demo: clique para preencher. Troque/remova estas contas em producao.
            </p>
            <ul className="mt-3 space-y-2">
              {DEMO_CREDENTIALS.map((credential) => (
                <li key={credential.email}>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail(credential.email);
                      setPassword(credential.password);
                      setError(null);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-2 text-left text-sm transition hover:border-primary"
                  >
                    <span className="font-medium">{credential.label}</span>
                    <span className="truncate text-xs text-muted">
                      {credential.email} / {credential.password}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
