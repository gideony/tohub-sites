import { getStore } from "@/lib/demo-data";
import { formatBRL } from "@/lib/utils";
import { fmtBytes, num, planPriceCents, str, type AnyRec } from "@/components/panels/helpers";
import { Badge, Empty, PageTitle, Section } from "@/components/panels/ui";
import { PlanForm } from "@/components/panels/forms";
import { ApiActionButton } from "@/components/panels/actions";

export default function AdminPlanosPage() {
  const s: AnyRec = getStore() as AnyRec;
  const plans: AnyRec[] = [...(s.plans ?? [])].sort((a, b) => planPriceCents(a) - planPriceCents(b));
  return (
    <>
      <PageTitle title="Planos" subtitle="Preços e limites oferecidos aos clientes." />
      <Section title="Novo plano"><PlanForm /></Section>
      {plans.length === 0 && <Empty text="Nenhum plano cadastrado." />}
      <div className="space-y-6">
        {plans.map((plan) => {
          const customers = (s.customers ?? []).filter((c: AnyRec) => String(c.planId) === String(plan.id)).length;
          const active = plan.active ?? plan.isActive ?? true;
          const storageMb = num(plan, "maxStorageMb", "storageMb") || Math.round(num(plan, "storageBytes") / 1024 / 1024);
          return (
            <Section key={plan.id} title={`${str(plan, "name")} — ${formatBRL(planPriceCents(plan))}/mês`}
              action={<span className="flex items-center gap-2">
                <Badge status={active ? "ACTIVE" : "INACTIVE"} />
                <span className="text-sm text-slate-500">{customers} cliente(s)</span>
                <ApiActionButton url={`/api/admin/plans/${plan.id}`} method="DELETE" label="Excluir" icon="trash" danger
                  confirmText="Excluir este plano? Só é possível se nenhum cliente estiver nele." />
              </span>}>
              <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
                Até {num(plan, "maxSites") || "—"} site(s), {num(plan, "maxPagesPerSite", "maxPages") || "—"} páginas por site,
                {" "}{fmtBytes(storageMb * 1024 * 1024)} de armazenamento.
              </p>
              <PlanForm initial={{
                id: String(plan.id), name: str(plan, "name"),
                priceReais: planPriceCents(plan) / 100,
                maxSites: num(plan, "maxSites") || 1,
                maxPages: num(plan, "maxPagesPerSite", "maxPages") || 10,
                storageMb: storageMb || 500,
                features: Array.isArray(plan.features) ? plan.features.join("\n") : str(plan, "features"),
                active: Boolean(active),
              }} />
            </Section>
          );
        })}
      </div>
    </>
  );
}
