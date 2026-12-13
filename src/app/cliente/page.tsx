import Link from "next/link";
import { ExternalLink, Globe, Pencil } from "lucide-react";
import { getStore } from "@/lib/demo-data";
import { getSessionUser } from "@/lib/auth";
import { canCreateSite } from "@/lib/plan-limits";
import { formatBRL } from "@/lib/utils";
import {
  customerName, fmtBytes, fmtDate, mediaBytes, normalizeLimit, num,
  planPriceCents, siteName, siteUrl, str, type AnyRec,
} from "@/components/panels/helpers";
import { Badge, Empty, PageTitle, Section, UsageBar, cardCls, linkCls } from "@/components/panels/ui";
import { SiteCreateForm } from "@/components/panels/forms";

export default async function ClientePage({
  searchParams,
}: { searchParams: Promise<{ customerId?: string }> }) {
  const { customerId: impersonatedId } = await searchParams;
  const s: AnyRec = getStore() as AnyRec;
  let user: AnyRec | null = null;
  try { user = await getSessionUser(); } catch { user = null; }
  const isAdmin = String(user?.role ?? "").toUpperCase() === "SUPER_ADMIN";
  // Tenant: cliente vê só o próprio; admin pode impersonar via ?customerId=;
  // sem sessão, demo mostra o primeiro cliente (APIs seguem exigindo login).
  const customerId = isAdmin && impersonatedId ? impersonatedId
    : user?.customerId ?? (s.customers?.[0]?.id as string | undefined);
  const customer: AnyRec | undefined = (s.customers ?? [])
    .find((c: AnyRec) => String(c.id) === String(customerId));
  if (!customer) {
    return <><PageTitle title="Meus sites" /><Empty text="Nenhum cliente vinculado a esta conta." /></>;
  }
  const plan: AnyRec | undefined = (s.plans ?? [])
    .find((p: AnyRec) => String(p.id) === String(customer.planId));
  const sites: AnyRec[] = (s.sites ?? [])
    .filter((x: AnyRec) => String(x.customerId) === String(customer.id))
    .sort((a: AnyRec, b: AnyRec) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  const pagesCount = (s.pages ?? []).filter((p: AnyRec) =>
    sites.some((site) => String(site.id) === String(p.siteId))).length;
  const storageBytes = (s.media ?? [])
    .filter((m: AnyRec) => String(m.customerId) === String(customer.id) ||
      sites.some((site) => String(site.id) === String(m.siteId)))
    .reduce((acc: number, m: AnyRec) => acc + mediaBytes(m), 0);
  const limit = plan ? normalizeLimit(canCreateSite(plan as any, sites.length))
    : { allowed: false, reason: "Sem plano ativo." };

  return (
    <>
      <PageTitle title="Meus sites"
        subtitle={`${customerName(customer)}${plan ? ` · Plano ${str(plan, "name")} (${formatBRL(planPriceCents(plan))}/mês)` : ""}`}
        action={<Badge status={customer.status ?? "ACTIVE"} />} />
      {isAdmin && impersonatedId && (
        <p className="mb-4 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
          Você está visualizando o painel como {customerName(customer)} (impersonação registrada em auditoria).
        </p>
      )}

      <Section title="Uso do plano">
        <div className="grid gap-4 md:grid-cols-3">
          <UsageBar label="Sites" used={sites.length} limit={num(plan ?? {}, "maxSites")} />
          <UsageBar label="Páginas (todos os sites)" used={pagesCount}
            limit={num(plan ?? {}, "maxPagesPerSite") * Math.max(1, sites.length)} />
          <UsageBar label="Armazenamento" used={storageBytes}
            limit={num(plan ?? {}, "maxStorageMb", "storageMb") * 1024 * 1024}
            format={fmtBytes} />
        </div>
      </Section>

      {sites.length === 0 ? (
        <Section title="Nenhum site ainda"><Empty text="Crie seu primeiro site abaixo." /></Section>
      ) : (
        <div className="mb-6 grid gap-4 md:grid-cols-2">
          {sites.map((site) => {
            const firstPage = (s.pages ?? []).find((p: AnyRec) =>
              String(p.siteId) === String(site.id) && p.isHome) ??
              (s.pages ?? []).find((p: AnyRec) => String(p.siteId) === String(site.id));
            return (
              <article key={site.id} className={cardCls}>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                    <Globe className="h-5 w-5 text-blue-700 dark:text-blue-400" /> {siteName(site)}
                  </h2>
                  <Badge status={site.status} />
                </div>
                <a href={siteUrl(site)} target="_blank" rel="noreferrer"
                  className={`${linkCls} mt-2 inline-flex items-center gap-1 text-sm`}>
                  {siteUrl(site).replace("https://", "")} <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Última edição: {fmtDate(site.updatedAt)}
                </p>
                <div className="mt-4 flex flex-wrap gap-3 text-sm">
                  <Link href={`/cliente/sites/${site.id}`} className={linkCls}>Gerenciar</Link>
                  {firstPage && (
                    <Link href={`/editor/${site.id}/${firstPage.id}`} className={`${linkCls} inline-flex items-center gap-1`}>
                      <Pencil className="h-3.5 w-3.5" /> Abrir editor
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div id="criar-site">
        <Section title="Criar novo site">
          <SiteCreateForm disabled={!limit.allowed} reason={limit.reason} />
        </Section>
      </div>
    </>
  );
}
