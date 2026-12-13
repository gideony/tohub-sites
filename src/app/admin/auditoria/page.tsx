import { getStore } from "@/lib/demo-data";
import { fmtDateTime, str, type AnyRec } from "@/components/panels/helpers";
import { Empty, PageTitle, tableWrapCls, tdCls, thCls } from "@/components/panels/ui";

export default function AdminAuditoriaPage() {
  const s: AnyRec = getStore() as AnyRec;
  const entries: AnyRec[] = [...(s.auditLog ?? s.audit ?? [])]
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return (
    <>
      <PageTitle title="Auditoria" subtitle="Registro de ações administrativas e dos clientes." />
      <div className={tableWrapCls}>
        <table className="w-full">
          <thead><tr>
            <th className={thCls}>Quando</th><th className={thCls}>Quem</th>
            <th className={thCls}>Ação</th><th className={thCls}>Entidade</th><th className={thCls}>Detalhes</th>
          </tr></thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id} className="border-t border-slate-100 dark:border-slate-800">
                <td className={`${tdCls} whitespace-nowrap`}>{fmtDateTime(e.createdAt)}</td>
                <td className={tdCls}>{str(e, "actorEmail", "actorName", "actorId") || "sistema"}</td>
                <td className={`${tdCls} font-mono text-xs`}>{str(e, "action")}</td>
                <td className={tdCls}>{str(e, "entity")}{e.entityId ? <span className="text-slate-400"> · {String(e.entityId).slice(0, 8)}</span> : null}</td>
                <td className={tdCls}>{typeof e.metadata === "object" && e.metadata ? String(e.metadata.details ?? JSON.stringify(e.metadata)) : str(e, "details", "metadata", "description") || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {entries.length === 0 && <Empty text="Nenhum registro de auditoria ainda." />}
      </div>
    </>
  );
}
