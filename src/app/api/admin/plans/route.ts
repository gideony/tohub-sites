import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, readJson, requireAdmin, store, uid, zodError } from "@/components/panels/server";
import { slugify } from "@/components/panels/helpers";

const planSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do plano."),
  priceCents: z.number().int().min(0),
  maxSites: z.number().int().min(1).default(1),
  maxPagesPerSite: z.number().int().min(1).default(10),
  storageMb: z.number().int().min(0).default(500),
  features: z.array(z.string()).default([]),
  active: z.boolean().default(true),
});

// POST /api/admin/plans — cria plano.
export async function POST(req: Request) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const parsed = planSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const s = store();
  const d = parsed.data;
  const plan: any = {
    id: uid(), name: d.name, slug: slugify(d.name), description: "",
    priceCents: d.priceCents, currency: "BRL", interval: "month",
    maxSites: d.maxSites, maxPagesPerSite: d.maxPagesPerSite,
    maxStorageMb: d.storageMb, maxTeamMembers: 5,
    customDomain: d.maxSites > 1, whiteLabel: false,
    features: d.features, isActive: d.active,
    sortOrder: (s.plans ?? []).length + 1,
  };
  s.plans = [...(s.plans ?? []), plan];
  audit(s, auth.user, "plan.create", "Plan", plan.id, `Plano ${plan.name} criado.`);
  return NextResponse.json({ plan }, { status: 201 });
}
