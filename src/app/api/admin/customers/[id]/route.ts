import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, err, nowIso, readJson, requireAdmin, store, zodError } from "@/components/panels/server";

const schema = z.object({
  action: z.enum(["suspend", "reactivate", "changePlan", "impersonate"]).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED", "TRIAL"]).optional(),
  planId: z.string().min(1).optional(),
}).refine((d) => d.action || d.status || d.planId, { message: "Informe uma ação." });

// PATCH /api/admin/customers/[id] — suspender/reativar, trocar plano, impersonar (auditoria).
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const s = store();
  const customer: any = (s.customers ?? []).find((c: any) => String(c.id) === id);
  if (!customer) return err(404, "Cliente não encontrado.");
  const { action, status, planId } = parsed.data;

  if (action === "impersonate") {
    audit(s, auth.user, "customer.impersonate", "Customer", id,
      `Admin visualizou o painel como ${customer.companyName ?? customer.name ?? customer.email}.`);
    return NextResponse.json({
      ok: true,
      message: "Impersonação registrada em auditoria. Abrindo o painel do cliente (demo, sem trocar a sessão).",
      impersonation: { customerId: id, redirect: `/cliente?customerId=${id}` },
    });
  }
  if (action === "suspend" || status === "SUSPENDED") {
    customer.status = "SUSPENDED";
    audit(s, auth.user, "customer.suspend", "Customer", id, "Cliente suspenso.");
  } else if (action === "reactivate" || status === "ACTIVE") {
    customer.status = "ACTIVE";
    audit(s, auth.user, "customer.reactivate", "Customer", id, "Cliente reativado.");
  } else if (status) {
    customer.status = status;
    audit(s, auth.user, "customer.status", "Customer", id, `Status alterado para ${status}.`);
  }
  if (action === "changePlan" || planId) {
    if (!planId) return err(422, "Informe o novo plano.");
    if (!(s.plans ?? []).some((p: any) => String(p.id) === planId))
      return err(422, "Plano não encontrado.");
    const previous = customer.planId;
    customer.planId = planId;
    const sub: any = (s.subscriptions ?? []).find(
      (x: any) => String(x.customerId) === id && ["ACTIVE", "TRIALING", "TRIAL"].includes(String(x.status).toUpperCase()));
    if (sub) sub.planId = planId;
    audit(s, auth.user, "customer.changePlan", "Customer", id, `Plano ${previous} → ${planId}.`);
  }
  return NextResponse.json({ ok: true, customer });
}
