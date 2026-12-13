import Link from "next/link";
import { Globe, HardDrive, TrendingDown, UserPlus, Users, Wallet } from "lucide-react";
import { getStore } from "@/lib/demo-data";
import { formatBRL } from "@/lib/utils";
import { customerName, fmtBytes, mediaBytes, planPriceCents, siteName, siteUrl, str, type AnyRec } from "@/components/panels/helpers";
import { Badge, BarChart, Empty, PageTitle, Section, StatCard, linkCls, tableWrapCls, tdCls, thCls } from "@/components/panels/ui";

export default function AdminDashboardPage() {
  const s: AnyRec = getStore() as AnyRec;
  const plans: AnyRec[] = s.plans ?? [];
  const customers: AnyRec[] = s.customers ?? [];
  const sites: AnyRec[] = s.sites ?? [];
  const planById = new Map(plans.map((p) => [String(p.id), p]));

  const published = sites.filter((x) => String(x.status).toUpperCase() === "PUBLISHED").length;
  const activeCustomers = customers.filter((c) =>
    ["ACTIVE", "TRIAL", "TRIALING"].includes(String(c.status ?? "ACTIVE").toUpperCase()));
  const mrrCents = activeCustomers.reduce(
    (acc, c) => acc + planPriceCents(planById.get(String(c.planId)) ?? {}), 0);

  const now = new Date();
  const thisMonth = customers.filter((c) => {
    const d = new Date(c.createdAt ?? 0);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }).length;
  const suspended = customers.filter((c) => String(c.status).toUpperCase() === "SUSPENDED").length;
  const churn = customers.length ? (suspended / customers.length) * 100 : 0;
  const storageBytes = (s.media ?? []).reduce((acc: number, m: AnyRec) => acc + mediaBytes(m), 0);

  // Novos clientes nos últimos 6 meses (gráfico de barras em CSS).
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    return {
      label: d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""),
      value: customers.filter((c) => {
        const cd = new Date(c.createdAt ?? 0);
        return cd.getFullYear() === d.getFullYear() && cd.getMonth() === d.getMonth();
      }).length,
    };
  });
  const recentSites = [...sites]
    .sort((a, b) => String(b.updatedAt ?? b.createdAt).localeCompare(String(a.updatedAt ?? a.createdAt)))
    .slice(0, 5);
  const customerById = new Map(customers.map((c) => [String(c.id), c]));

  return (
    <>
      <PageTitle title="Dashboard" subtitle="Visão geral da plataforma ToHub Sites." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Sites publicados" value={published} hint={`${sites.length} sites no total`} href="/admin/sites" icon={<Globe className="h-5 w-5" />} />
        <StatCard label="Clientes" value={customers.length} hint={`${activeCustomers.length} ativos`} href="/admin/clientes" icon={<Users className="h-5 w-5" />} />
        <StatCard label="MRR (planos ativos)" value={formatBRL(mrrCents)} hint="Soma mensal dos planos de clientes ativos" href="/admin/financeiro" icon={<Wallet className="h-5 w-5" />} />
        <StatCard label="Novos clientes no mês" value={thisMonth} href="/admin/clientes" icon={<UserPlus className="h-5 w-5" />} />
        <StatCard label="Churn simples" value={`${churn.toFixed(1).replace(".", ",")}%`} hint={`${suspended} cliente(s) suspenso(s)`} icon={<TrendingDown className="h-5 w-5" />} />
        <StatCard label="Armazenamento usado" value={fmtBytes(storageBytes)} hint={`${(s.media ?? []).length} arquivo(s) de mídia`} icon={<HardDrive className="h-5 w-5" />} />
      </div>

      <Section title="Novos clientes (últimos 6 meses)">
        <BarChart data={months} />
      </Section>

      <Section title="Sites atualizados recentemente"
        action={<Link href="/admin/sites" className={linkCls}>Ver todos os sites</Link>}>
        {recentSites.length === 0 ? <Empty text="Nenhum site criado ainda." /> : (
          <div className={tableWrapCls}>
            <table className="w-full">
              <thead><tr><th className={thCls}>Site</th><th className={thCls}>Cliente</th><th className={thCls}>URL</th><th className={thCls}>Status</th></tr></thead>
              <tbody>
                {recentSites.map((site) => (
                  <tr key={site.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className={tdCls}>{siteName(site)}</td>
                    <td className={tdCls}>{customerById.get(String(site.customerId)) ? customerName(customerById.get(String(site.customerId))!) : "—"}</td>
                    <td className={tdCls}><a className={linkCls} href={siteUrl(site)} target="_blank" rel="noreferrer">{siteUrl(site).replace("https://", "")}</a></td>
                    <td className={tdCls}><Badge status={site.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-4 flex flex-wrap gap-4 text-sm">
          <Link href="/admin/clientes" className={linkCls}>Gerenciar clientes</Link>
          <Link href="/admin/planos" className={linkCls}>Gerenciar planos</Link>
          <Link href="/admin/financeiro" className={linkCls}>Financeiro</Link>
          <Link href="/admin/auditoria" className={linkCls}>Auditoria</Link>
          <span className="text-slate-400">{str(s.brand ?? {}, "name")}</span>
        </p>
      </Section>
    </>
  );
}
