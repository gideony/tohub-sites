import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, nowIso, readJson, requireAdmin, store, uid, uniqueSlug, zodError, err } from "@/components/panels/server";
import { slugify } from "@/components/panels/helpers";

const schema = z.object({
  companyName: z.string().trim().min(2, "Informe a empresa."),
  email: z.string().trim().email("E-mail inválido."),
  phone: z.string().trim().max(30).optional(),
  planId: z.string().min(1, "Selecione um plano."),
  siteName: z.string().trim().min(2).optional(),
});

// POST /api/admin/customers — cria cliente + convite (mock) + site opcional.
export async function POST(req: Request) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const s = store();
  const { companyName, email, phone, planId, siteName } = parsed.data;
  if (!(s.plans ?? []).some((p: any) => String(p.id) === planId))
    return err(422, "Plano não encontrado.");
  if ((s.customers ?? []).some((c: any) => String(c.email ?? "").toLowerCase() === email.toLowerCase()))
    return err(409, "Já existe um cliente com este e-mail.");

  const customer: any = {
    id: uid(), name: companyName, email, phone: phone ?? "",
    planId, status: "ACTIVE", createdAt: nowIso(),
  };
  s.customers = [...(s.customers ?? []), customer];

  const inviteToken = uid();
  const inviteUser: any = {
    id: uid(), name: companyName, email, role: "CUSTOMER_ADMIN",
    customerId: customer.id, createdAt: nowIso(),
  };
  s.teamMembers = [...(s.teamMembers ?? []), inviteUser];

  const subscription: any = {
    id: uid(), customerId: customer.id, planId, status: "ACTIVE",
    currentPeriodStart: nowIso(),
    currentPeriodEnd: new Date(Date.now() + 30 * 864e5).toISOString(),
    cancelAtPeriodEnd: false,
  };
  s.subscriptions = [...(s.subscriptions ?? []), subscription];

  let site: any = null;
  if (siteName) {
    site = {
      id: uid(), customerId: customer.id, name: siteName,
      slug: uniqueSlug(s, slugify(siteName) || companyName),
      status: "DRAFT", template: "institucional",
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
  }
  audit(s, auth.user, "customer.create", "Customer", customer.id,
    `Cliente ${companyName} criado no plano ${planId}${site ? ` com o site ${site.name}` : ""}. Convite mock gerado.`);
  return NextResponse.json({
    customer, site, subscription,
    invite: { email, token: inviteToken, url: `/login?convite=${inviteToken}`, mock: true },
  }, { status: 201 });
}
