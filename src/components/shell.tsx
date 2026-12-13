"use client";

import { LogOut } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import type { ReactNode } from "react";
import { PLATFORM_BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";

export interface ShellNavItem {
  label: string;
  href: string;
  icon?: ReactNode;
  badge?: string | number;
}

export interface ShellUser {
  name: string;
  email: string;
  role?: string;
}

export interface ShellProps {
  title: string;
  description?: string;
  nav: ShellNavItem[];
  user: ShellUser;
  children: ReactNode;
  /** Acoes extras no topo (botoes etc.). */
  actions?: ReactNode;
}

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super admin",
  CUSTOMER_ADMIN: "Cliente",
  EDITOR: "Editor",
  VIEWER: "Visualizador",
};

/**
 * Casca reutilizavel dos paineis (admin/cliente): sidebar com marca e
 * navegacao, topo com titulo/tema/usuario e area de conteudo.
 */
export function Shell({ title, description, nav, user, children, actions }: ShellProps) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-surface md:flex">
        <div className="flex items-center gap-3 border-b border-border px-5 py-4">
          <Image
            src={PLATFORM_BRAND.logoLight}
            alt={PLATFORM_BRAND.name}
            width={120}
            height={32}
            className="h-8 w-auto dark:hidden"
            priority
          />
          <Image
            src={PLATFORM_BRAND.logoDark}
            alt={PLATFORM_BRAND.name}
            width={120}
            height={32}
            className="hidden h-8 w-auto dark:block"
            priority
          />
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Navegacao principal">
          {nav.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname?.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted hover:bg-surface-muted hover:text-foreground",
                )}
              >
                {item.icon ? <span className="shrink-0 [&>svg]:h-4 [&>svg]:w-4">{item.icon}</span> : null}
                <span className="flex-1">{item.label}</span>
                {item.badge !== undefined ? (
                  <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs text-muted">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border px-5 py-4">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-muted">{user.email}</p>
          {user.role ? (
            <p className="mt-1 text-xs font-medium text-primary">
              {ROLE_LABELS[user.role] ?? user.role}
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="mt-3 inline-flex items-center gap-2 text-sm text-muted transition hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
            Sair
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center gap-4 border-b border-border bg-background/80 px-4 py-4 backdrop-blur sm:px-6">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-semibold">{title}</h1>
            {description ? <p className="truncate text-sm text-muted">{description}</p> : null}
          </div>
          {actions}
          <ThemeToggle />
        </header>

        {/* Navegacao movel simples */}
        <nav className="flex gap-2 overflow-x-auto border-b border-border px-4 py-2 md:hidden" aria-label="Navegacao">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "whitespace-nowrap rounded-full border border-border px-3 py-1 text-sm",
                pathname === item.href ? "bg-primary text-primary-foreground" : "text-muted",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <main className="flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
