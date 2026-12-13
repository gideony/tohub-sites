import { NextResponse } from "next/server";
import { z } from "zod";
import { canCreateSite } from "@/lib/plan-limits";
import { audit, canAccessCustomer, err, isAdmin, nowIso, readJson, requireUser, store, uid, uniqueSlug, zodError } from "@/components/panels/server";
import { normalizeLimit, slugify } from "@/components/panels/helpers";

const schema = z.object({
  name: z.string().trim().min(2, "Informe o nome do site."),
  template: z.string().trim().max(60).optional(),
  customerId: z.string().optional(), // só SUPER_ADMIN pode indicar outro cliente
});

// GET /api/sites — sites do tenant da sessão (admin vê todos ou filtra ?customerId=).
export async function GET(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const s = store();
  const wanted = new URL(req.url).searchParams.get("customerId");
  let sites = s.sites ?? [];
  if (isAdmin(auth.user)) {
    if (wanted) sites = sites.filter((x: any) => String(x.customerId) === wanted);
  } else {
    if (!auth.user.customerId) return err(403, "Usuário sem cliente vinculado.");
    sites = sites.filter((x: any) => String(x.customerId) === String(auth.user.customerId));
  }
  return NextResponse.json({ sites });
}

// POST /api/sites — cria site respeitando o limite do plano.
export async function POST(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const s = store();
  const customerId = isAdmin(auth.user) && parsed.data.customerId
    ? parsed.data.customerId : auth.user.customerId;
  if (!customerId) return err(403, "Usuário sem cliente vinculado. Informe customerId (admin).");
  if (!canAccessCustomer(auth.user, customerId))
    return err(403, "Você só pode criar sites para o seu próprio cliente.");
  const customer: any = (s.customers ?? []).find((c: any) => String(c.id) === String(customerId));
  if (!customer) return err(404, "Cliente não encontrado.");
  if (String(customer.status).toUpperCase() === "SUSPENDED")
    return err(403, "Cliente suspenso. Fale com o suporte para reativar a conta.");

  const plan: any = (s.plans ?? []).find((p: any) => String(p.id) === String(customer.planId));
  if (!plan) return err(422, "Cliente sem plano válido.");
  const currentCount = (s.sites ?? []).filter((x: any) => String(x.customerId) === String(customerId)).length;
  const limit = normalizeLimit(canCreateSite(plan, currentCount));
  if (!limit.allowed)
    return err(403, limit.reason || "Limite de sites do plano atingido. Faça upgrade para criar outro site.");

  const site: any = {
    id: uid(), customerId, name: parsed.data.name,
    slug: uniqueSlug(s, slugify(parsed.data.name)),
    status: "DRAFT", template: parsed.data.template ?? "institucional",
    primaryColor: "#2563eb", accentColor: "#06b6d4",
    createdAt: nowIso(), updatedAt: nowIso(),
  };
  s.sites = [...(s.sites ?? []), site];
  s.domains = [...(s.domains ?? []), {
    id: uid(), siteId: site.id,
    hostname: `${site.slug}.${s.brand?.rootDomain ?? "tohub.com.br"}`,
    type: "SUBDOMAIN", status: "ACTIVE", isPrimary: true, sslStatus: "issued",
  }];
  s.pages = [...(s.pages ?? []), {
    id: uid(), siteId: site.id, title: "Início", slug: "inicio",
    isHome: true, status: "DRAFT", sortOrder: 0, showInMenu: true, tree: [],
    createdAt: nowIso(), updatedAt: nowIso(),
  }];
  audit(s, auth.user, "site.create", "Site", site.id, `Site ${site.name} criado.`);
  return NextResponse.json({ site }, { status: 201 });
}
