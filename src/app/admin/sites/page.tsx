import Link from "next/link";
import { Search } from "lucide-react";
import { getStore } from "@/lib/demo-data";
import { customerName, fmtDate, siteName, siteUrl, str, type AnyRec } from "@/components/panels/helpers";
import { Badge, Empty, PageTitle, linkCls, tableWrapCls, tdCls, thCls } from "@/components/panels/ui";
import { SiteStatusActions } from "@/components/panels/actions";

export default async function AdminSitesPage({
  searchParams,
}: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { q = "", status = "" } = await searchParams;
  const s: AnyRec = getStore() as AnyRec;
  const customerById = new Map<string, AnyRec>((s.customers ?? []).map((c: AnyRec) => [String(c.id), c] as [string, AnyRec]));
  const term = q.trim().toLowerCase();
  const sites: AnyRec[] = (s.sites ?? []).filter((site: AnyRec) => {
    const owner = customerById.get(String(site.customerId));
    const matchesTerm = !term || siteName(site).toLowerCase().includes(term) ||
      str(site, "slug").toLowerCase().includes(term) ||
      (owner ? customerName(owner).toLowerCase().includes(term) : false);
    return matchesTerm && (!status || String(site.status).toUpperCase() === status);
  });
  return (
    <>
      <PageTitle title="Sites" subtitle="Visão global de todos os sites da plataforma." />
      <form method="get" className="mb-4 flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Buscar site ou cliente</label>
          <input name="q" defaultValue={q}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Status</label>
          <select name="status" defaultValue={status}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
            <option value="">Todos</option><option value="PUBLISHED">Publicado</option>
            <option value="DRAFT">Rascunho</option><option value="ARCHIVED">Arquivado (suspenso)</option>
          </select>
        </div>
        <button className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800">
          <Search className="h-4 w-4" /> Buscar
        </button>
      </form>
      <div className={tableWrapCls}>
        <table className="w-full">
          <thead><tr>
            <th className={thCls}>Site</th><th className={thCls}>Cliente</th><th className={thCls}>URL</th>
            <th className={thCls}>Status</th><th className={thCls}>Última edição</th><th className={thCls}>Ações</th>
          </tr></thead>
          <tbody>
            {sites.map((site) => {
              const owner = customerById.get(String(site.customerId));
              return (
                <tr key={site.id} className="border-t border-slate-100 dark:border-slate-800">
                  <td className={tdCls}>{siteName(site)}</td>
                  <td className={tdCls}>{owner
                    ? <Link href={`/admin/clientes/${owner.id}`} className={linkCls}>{customerName(owner)}</Link> : "—"}</td>
                  <td className={tdCls}><a className={linkCls} href={siteUrl(site)} target="_blank" rel="noreferrer">{siteUrl(site).replace("https://", "")}</a></td>
                  <td className={tdCls}><Badge status={site.status} /></td>
                  <td className={tdCls}>{fmtDate(site.updatedAt)}</td>
                  <td className={tdCls}><SiteStatusActions siteId={String(site.id)} status={String(site.status)} admin /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {sites.length === 0 && <Empty text="Nenhum site encontrado." />}
      </div>
    </>
  );
}
