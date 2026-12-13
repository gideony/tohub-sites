import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getStore } from "@/lib/demo-data";
import { formatBRL } from "@/lib/utils";
import { customerName, fmtDate, planPriceCents, siteName, siteUrl, str, type AnyRec } from "@/components/panels/helpers";
import { Badge, Empty, PageTitle, Section, linkCls, tableWrapCls, tdCls, thCls } from "@/components/panels/ui";
import { CustomerActions } from "@/components/panels/actions";

export default async function AdminClienteDetalhePage({
  params,
}: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s: AnyRec = getStore() as AnyRec;
  const customer: AnyRec | undefined = (s.customers ?? []).find((c: AnyRec) => String(c.id) === id);
  if (!customer) notFound();
  const plans: AnyRec[] = s.plans ?? [];
  const plan = plans.find((p) => String(p.id) === String(customer.planId));
  const sites: AnyRec[] = (s.sites ?? []).filter((x: AnyRec) => String(x.customerId) === id);
  const subscription: AnyRec | undefined = (s.subscriptions ?? [])
    .filter((x: AnyRec) => String(x.customerId) === id)
    .sort((a: AnyRec, b: AnyRec) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
  const users: AnyRec[] = (s.teamMembers ?? s.users ?? []).filter((u: AnyRec) => String(u.customerId) === id);

  return (
    <>
      <Link href="/admin/clientes" className={`${linkCls} mb-4 inline-flex items-center gap-1 text-sm`}>
        <ArrowLeft className="h-4 w-4" /> Voltar para clientes
      </Link>
      <PageTitle title={customerName(customer)} subtitle={str(customer, "email")}
        action={<Badge status={customer.status ?? "ACTIVE"} />} />

      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <Section title="Detalhes">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Telefone</dt><dd>{str(customer, "phone", "telefone") || "—"}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Cliente desde</dt><dd>{fmtDate(customer.createdAt)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Plano</dt><dd>{plan ? str(plan, "name") : "—"}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Valor mensal</dt><dd>{plan ? formatBRL(planPriceCents(plan)) : "—"}</dd></div>
          </dl>
        </Section>
        <Section title="Assinatura">
          {subscription ? (
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Status</dt><dd><Badge status={subscription.status} /></dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Início</dt><dd>{fmtDate(subscription.currentPeriodStart ?? subscription.createdAt)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Renovação</dt><dd>{fmtDate(subscription.currentPeriodEnd ?? subscription.renewsAt)}</dd></div>
            </dl>
          ) : <Empty text="Sem assinatura registrada (mock)." />}
        </Section>
      </div>

      <Section title="Ações">
        <CustomerActions customerId={id} status={String(customer.status ?? "ACTIVE")}
          planId={String(customer.planId ?? "")}
          plans={plans.map((p) => ({ id: String(p.id), name: str(p, "name") }))} />
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          Suspender, trocar de plano e &quot;ver como cliente&quot; são registrados em auditoria.
        </p>
      </Section>

      <Section title={`Sites (${sites.length})`}>
        {sites.length === 0 ? <Empty text="Este cliente ainda não tem sites." /> : (
          <div className={tableWrapCls}>
            <table className="w-full">
              <thead><tr><th className={thCls}>Site</th><th className={thCls}>URL</th><th className={thCls}>Status</th><th className={thCls}>Criado em</th><th className={thCls}>Última edição</th></tr></thead>
              <tbody>
                {sites.map((site) => (
                  <tr key={site.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className={tdCls}>{siteName(site)}</td>
                    <td className={tdCls}><a className={linkCls} href={siteUrl(site)} target="_blank" rel="noreferrer">{siteUrl(site).replace("https://", "")}</a></td>
                    <td className={tdCls}><Badge status={site.status} /></td>
                    <td className={tdCls}>{fmtDate(site.createdAt)}</td>
                    <td className={tdCls}>{fmtDate(site.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section title="Usuários do cliente">
        {users.length === 0 ? <Empty text="Nenhum usuário vinculado." /> : (
          <ul className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
            {users.map((u) => (
              <li key={u.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>{str(u, "name")} <span className="text-slate-500">({str(u, "email")})</span></span>
                <span className="flex items-center gap-2 text-slate-500">
                  {["CUSTOMER_ADMIN", "CLIENT_ADMIN"].includes(str(u, "role")) ? "Administrador" : str(u, "role") === "VIEWER" ? "Leitor" : "Editor"}
                  {!u.acceptedAt ? <Badge status="INVITED" /> : null}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
