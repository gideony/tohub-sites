import Link from "next/link";
import { Search } from "lucide-react";
import { getStore } from "@/lib/demo-data";
import { formatBRL } from "@/lib/utils";
import { customerName, planPriceCents, str, type AnyRec } from "@/components/panels/helpers";
import { Badge, Empty, PageTitle, Section, linkCls, tableWrapCls, tdCls, thCls } from "@/components/panels/ui";
import { CustomerCreateForm } from "@/components/panels/forms";

export default async function AdminClientesPage({
  searchParams,
}: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { q = "", status = "" } = await searchParams;
  const s: AnyRec = getStore() as AnyRec;
  const plans: AnyRec[] = s.plans ?? [];
  const planById = new Map(plans.map((p) => [String(p.id), p]));
  const term = q.trim().toLowerCase();
  const customers: AnyRec[] = (s.customers ?? []).filter((c: AnyRec) => {
    const matchesTerm = !term ||
      customerName(c).toLowerCase().includes(term) ||
      str(c, "email").toLowerCase().includes(term);
    const matchesStatus = !status || String(c.status ?? "").toUpperCase() === status;
    return matchesTerm && matchesStatus;
  });

  return (
    <>
      <PageTitle title="Clientes" subtitle="Empresas que usam a plataforma e seus planos." />
      <Section title="Novo cliente">
        <CustomerCreateForm plans={plans.map((p) => ({ id: String(p.id), name: str(p, "name") }))} />
      </Section>

      <form method="get" className="mb-4 flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Buscar por empresa ou e-mail</label>
          <input name="q" defaultValue={q} placeholder="Ex.: padaria, contato@…"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Status</label>
          <select name="status" defaultValue={status}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
            <option value="">Todos</option><option value="ACTIVE">Ativo</option>
            <option value="TRIAL">Teste</option><option value="SUSPENDED">Suspenso</option>
          </select>
        </div>
        <button className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800">
          <Search className="h-4 w-4" /> Buscar
        </button>
      </form>

      <div className={tableWrapCls}>
        <table className="w-full">
          <thead><tr>
            <th className={thCls}>Empresa</th><th className={thCls}>E-mail</th>
            <th className={thCls}>Plano</th><th className={thCls}>Status</th>
            <th className={thCls}>Sites</th><th className={thCls}>MRR</th>
          </tr></thead>
          <tbody>
            {customers.map((c) => {
              const plan = planById.get(String(c.planId));
              const siteCount = (s.sites ?? []).filter((x: AnyRec) => String(x.customerId) === String(c.id)).length;
              const active = ["ACTIVE", "TRIAL", "TRIALING"].includes(String(c.status ?? "ACTIVE").toUpperCase());
              return (
                <tr key={c.id} className="border-t border-slate-100 dark:border-slate-800">
                  <td className={tdCls}><Link href={`/admin/clientes/${c.id}`} className={linkCls}>{customerName(c)}</Link></td>
                  <td className={tdCls}>{str(c, "email")}</td>
                  <td className={tdCls}>{plan ? str(plan, "name") : "—"}</td>
                  <td className={tdCls}><Badge status={c.status ?? "ACTIVE"} /></td>
                  <td className={tdCls}>{siteCount}</td>
                  <td className={tdCls}>{active && plan ? formatBRL(planPriceCents(plan)) : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {customers.length === 0 && <Empty text="Nenhum cliente encontrado para essa busca." />}
      </div>
    </>
  );
}
