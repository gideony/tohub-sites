import { ArrowRight, Globe, LayoutDashboard, Layers, Palette, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { PLATFORM_BRAND } from "@/lib/brand";
import { getStore } from "@/lib/demo-data";
import { formatBRL } from "@/lib/utils";

const FEATURES = [
  {
    icon: Layers,
    title: "Editor visual por blocos",
    text: "Monte paginas arrastando blocos — hero, servicos, depoimentos, formulario — sem escrever codigo.",
  },
  {
    icon: Globe,
    title: "Subdominio e dominio proprio",
    text: "Cada site nasce em um subdominio da plataforma e pode conectar o dominio do cliente nos planos Pro e Business.",
  },
  {
    icon: Users,
    title: "Multi-cliente de verdade",
    text: "Planos, limites, equipe, midia e leads separados por cliente, com painel proprio para cada um.",
  },
  {
    icon: Palette,
    title: "White-label",
    text: "Marca, cores e logo da sua operacao no painel e nos sites publicados.",
  },
];

export default function HomePage() {
  const plans = getStore().plans.filter((plan) => plan.isActive);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-5 sm:px-6">
        <Link href="/" className="flex items-center" aria-label={PLATFORM_BRAND.name}>
          <Image src={PLATFORM_BRAND.logoLight} alt={PLATFORM_BRAND.name} width={140} height={36} className="h-9 w-auto dark:hidden" priority />
          <Image src={PLATFORM_BRAND.logoDark} alt={PLATFORM_BRAND.name} width={140} height={36} className="hidden h-9 w-auto dark:block" priority />
        </Link>
        <nav className="ml-auto flex items-center gap-2 text-sm sm:gap-4">
          <Link href="/admin" className="hidden text-muted transition hover:text-foreground sm:inline">
            Admin
          </Link>
          <Link href="/cliente" className="hidden text-muted transition hover:text-foreground sm:inline">
            Area do cliente
          </Link>
          <ThemeToggle />
          <Link
            href="/login"
            className="rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground transition hover:opacity-90"
          >
            Entrar
          </Link>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <section className="py-16 text-center sm:py-24">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">
            Criador de sites white-label
          </p>
          <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
            Sites profissionais para os seus clientes,{" "}
            <span className="brand-gradient-text">sem programar</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted">
            O {PLATFORM_BRAND.name} e a plataforma da {PLATFORM_BRAND.companyName} para criar,
            publicar e gerenciar sites de provedores, clinicas, imobiliarias e lojas — com
            editor visual, leads e planos por cliente.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-medium text-primary-foreground transition hover:opacity-90"
            >
              Acessar a plataforma
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/cliente"
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-6 py-3 font-medium transition hover:bg-surface-muted"
            >
              <LayoutDashboard className="h-4 w-4" />
              Ver area do cliente
            </Link>
          </div>
        </section>

        <section className="grid gap-4 pb-16 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <article key={feature.title} className="rounded-2xl border border-border bg-surface p-6">
              <feature.icon className="h-6 w-6 text-primary" />
              <h2 className="mt-4 text-lg font-semibold">{feature.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{feature.text}</p>
            </article>
          ))}
        </section>

        <section className="pb-20">
          <h2 className="text-center text-3xl font-bold">Planos simples, sem fidelidade</h2>
          <p className="mt-3 text-center text-muted">
            Comece no Starter e evolua quando precisar de mais sites, paginas e dominio proprio.
          </p>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {plans.map((plan) => (
              <article
                key={plan.id}
                className={
                  plan.slug === "pro"
                    ? "rounded-2xl border-2 border-primary bg-surface p-6 shadow-lg"
                    : "rounded-2xl border border-border bg-surface p-6"
                }
              >
                <h3 className="text-lg font-semibold">{plan.name}</h3>
                <p className="mt-1 text-sm text-muted">{plan.description}</p>
                <p className="mt-5">
                  <span className="text-3xl font-bold">{formatBRL(plan.priceCents)}</span>
                  <span className="text-muted">/mes</span>
                </p>
                <ul className="mt-5 space-y-2 text-sm text-muted">
                  {plan.features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
                <Link
                  href="/login"
                  className={
                    plan.slug === "pro"
                      ? "mt-6 block rounded-lg bg-primary px-4 py-2.5 text-center font-medium text-primary-foreground transition hover:opacity-90"
                      : "mt-6 block rounded-lg border border-border px-4 py-2.5 text-center font-medium transition hover:bg-surface-muted"
                  }
                >
                  Comecar agora
                </Link>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-3 px-4 py-6 text-sm text-muted sm:px-6">
          <Image src={PLATFORM_BRAND.symbol} alt="" width={24} height={24} className="h-6 w-6" />
          <span>
            {PLATFORM_BRAND.name} — uma plataforma {PLATFORM_BRAND.companyName}.
          </span>
          <span className="ml-auto">{PLATFORM_BRAND.supportEmail}</span>
        </div>
      </footer>
    </div>
  );
}
