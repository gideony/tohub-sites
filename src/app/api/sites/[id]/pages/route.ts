import { NextResponse } from "next/server";
import { z } from "zod";
import { canCreatePage } from "@/lib/plan-limits";
import { audit, err, guardSite, nowIso, readJson, requireUser, store, uid, zodError } from "@/components/panels/server";
import { normalizeLimit, slugify } from "@/components/panels/helpers";

const schema = z.object({
  title: z.string().trim().min(2, "Informe o título da página."),
  slug: z.string().trim().max(60).optional(),
});

// POST /api/sites/[id]/pages — cria página respeitando o limite do plano.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const s = store();
  const guard = guardSite(auth.user, s, id);
  if ("response" in guard) return guard.response;
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);

  const customer: any = (s.customers ?? [])
    .find((c: any) => String(c.id) === String((guard.site as any).customerId));
  const plan: any = (s.plans ?? []).find((p: any) => String(p.id) === String(customer?.planId));
  if (!plan) return err(422, "Cliente sem plano válido.");
  const currentCount = (s.pages ?? []).filter((p: any) => String(p.siteId) === id).length;
  const limit = normalizeLimit(canCreatePage(plan, currentCount));
  if (!limit.allowed)
    return err(403, limit.reason || "Limite de páginas do plano atingido.");

  const base = slugify(parsed.data.slug || parsed.data.title) || "pagina";
  const taken = new Set((s.pages ?? []).filter((p: any) => String(p.siteId) === id).map((p: any) => String(p.slug)));
  let slug = base; let i = 2;
  while (taken.has(slug)) slug = `${base}-${i++}`;
  const page: any = {
    id: uid(), siteId: id, title: parsed.data.title, slug,
    isHome: false, status: "DRAFT",
    sortOrder: (s.pages ?? []).filter((p: any) => String(p.siteId) === id).length,
    showInMenu: true, tree: [], createdAt: nowIso(), updatedAt: nowIso(),
  };
  s.pages = [...(s.pages ?? []), page];
  (guard.site as any).updatedAt = nowIso();
  audit(s, auth.user, "page.create", "Page", page.id, `Página "${page.title}" criada no site ${id}.`);
  return NextResponse.json({ page }, { status: 201 });
}
