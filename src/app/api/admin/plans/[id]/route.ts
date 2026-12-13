import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, err, readJson, requireAdmin, store, zodError } from "@/components/panels/server";
import { slugify } from "@/components/panels/helpers";

const schema = z.object({
  name: z.string().trim().min(2).optional(),
  priceCents: z.number().int().min(0).optional(),
  maxSites: z.number().int().min(1).optional(),
  maxPagesPerSite: z.number().int().min(1).optional(),
  storageMb: z.number().int().min(0).optional(),
  features: z.array(z.string()).optional(),
  active: z.boolean().optional(),
});

// PATCH /api/admin/plans/[id] — edita plano.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const s = store();
  const plan: any = (s.plans ?? []).find((p: any) => String(p.id) === id);
  if (!plan) return err(404, "Plano não encontrado.");
  const d = parsed.data;
  const { storageMb, active, ...rest } = d;
  Object.assign(plan, rest);
  if (d.name) plan.slug = slugify(d.name);
  if (storageMb !== undefined) plan.maxStorageMb = storageMb;
  if (active !== undefined) plan.isActive = active;
  audit(s, auth.user, "plan.update", "Plan", id, `Plano ${plan.name} atualizado.`);
  return NextResponse.json({ ok: true, plan });
}

// DELETE /api/admin/plans/[id] — exclui se nenhum cliente usa o plano.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const s = store();
  const plan: any = (s.plans ?? []).find((p: any) => String(p.id) === id);
  if (!plan) return err(404, "Plano não encontrado.");
  const inUse = (s.customers ?? []).some((c: any) => String(c.planId) === id);
  if (inUse) return err(409, "Plano em uso por clientes. Migre os clientes ou desative o plano.");
  s.plans = (s.plans ?? []).filter((p: any) => String(p.id) !== id);
  audit(s, auth.user, "plan.delete", "Plan", id, `Plano ${plan.name} excluído.`);
  return NextResponse.json({ ok: true });
}
