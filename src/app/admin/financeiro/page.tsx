import { getStore } from "@/lib/demo-data";
import { formatBRL } from "@/lib/utils";
import { customerName, fmtDate, num, planPriceCents, str, type AnyRec } from "@/components/panels/helpers";
import { Badge, Empty, PageTitle, Section, StatCard, tableWrapCls, tdCls, thCls } from "@/components/panels/ui";

const invoiceCents = (i: AnyRec) =>
  num(i, "amountCents") || Math.round(num(i, "amount", "valor") * 100);

export default function AdminFinanceiroPage() {
  const s: AnyRec = getStore() as AnyRec;
  const plans: AnyRec[] = s.plans ?? [];
  const planById = new Map(plans.map((p) => [String(p.id), p]));
  const customerById = new Map((s.customers ?? []).map((c: AnyRec) => [String(c.id), c]));
  const subscriptions: AnyRec[] = [...(s.subscriptions ?? [])]
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const invoices: AnyRec[] = [...(s.invoices ?? [])]
    .sort((a, b) => String(b.dueAt ?? b.dueDate ?? "").localeCompare(String(a.dueAt ?? a.dueDate ?? "")));

  const mrrCents = (s.customers ?? [])
    .filter((c: AnyRec) => ["ACTIVE", "TRIAL", "TRIALING"].includes(String(c.status ?? "ACTIVE").toUpperCase()))
    .reduce((acc: number, c: AnyRec) => acc + planPriceCents(planById.get(String(c.planId)) ?? {}), 0);
  const paidCents = invoices.filter((i) => String(i.status).toUpperCase() === "PAID")
    .reduce((acc, i) => acc + invoiceCents(i), 0);
  const openCents = invoices.filter((i) => ["OPEN", "PENDING", "OVERDUE", "PAST_DUE"].includes(String(i.status).toUpperCase()))
    .reduce((acc, i) => acc + invoiceCents(i), 0);

  return (
    <>
      <PageTitle title="Financeiro" subtitle="Assinaturas e faturas (dados mock, sem cobrança real)." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="MRR" value={formatBRL(mrrCents)} hint="Receita mensal recorrente dos planos ativos" />
        <StatCard label="Recebido (faturas pagas)" value={formatBRL(paidCents)} />
        <StatCard label="Em aberto" value={formatBRL(openCents)} hint="Faturas pendentes ou vencidas" />
      </div>

      <Section title={`Assinaturas (${subscriptions.length})`}>
        {subscriptions.length === 0 ? <Empty text="Nenhuma assinatura registrada." /> : (
          <div className={tableWrapCls}>
            <table className="w-full">
              <thead><tr><th className={thCls}>Cliente</th><th className={thCls}>Plano</th><th className={thCls}>Status</th><th className={thCls}>Início</th><th className={thCls}>Renovação</th></tr></thead>
              <tbody>
                {subscriptions.map((sub) => (
                  <tr key={sub.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className={tdCls}>{customerById.get(String(sub.customerId)) ? customerName(customerById.get(String(sub.customerId))!) : "—"}</td>
                    <td className={tdCls}>{planById.get(String(sub.planId)) ? str(planById.get(String(sub.planId))!, "name") : "—"}</td>
                    <td className={tdCls}><Badge status={sub.status} /></td>
                    <td className={tdCls}>{fmtDate(sub.currentPeriodStart ?? sub.createdAt)}</td>
                    <td className={tdCls}>{fmtDate(sub.currentPeriodEnd ?? sub.renewsAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section title={`Faturas (${invoices.length})`}>
        {invoices.length === 0 ? <Empty text="Nenhuma fatura registrada." /> : (
          <div className={tableWrapCls}>
            <table className="w-full">
              <thead><tr><th className={thCls}>Cliente</th><th className={thCls}>Valor</th><th className={thCls}>Status</th><th className={thCls}>Vencimento</th><th className={thCls}>Pago em</th></tr></thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className={tdCls}>{customerById.get(String(inv.customerId)) ? customerName(customerById.get(String(inv.customerId))!) : "—"}</td>
                    <td className={tdCls}>{formatBRL(invoiceCents(inv))}</td>
                    <td className={tdCls}><Badge status={inv.status} /></td>
                    <td className={tdCls}>{fmtDate(inv.dueAt ?? inv.dueDate)}</td>
                    <td className={tdCls}>{fmtDate(inv.paidAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </>
  );
}
