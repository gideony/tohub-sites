import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, err, guardSite, nowIso, readJson, requireUser, store, zodError } from "@/components/panels/server";
import { isReservedSlug, sanitizeSlug } from "@/lib/sanitize";

const schema = z.object({
  name: z.string().trim().min(2).optional(),
  slug: z.string().trim().min(2).max(60).optional(),
  status: z.enum(["PUBLISHED", "DRAFT", "ARCHIVED", "SUSPENDED"]).optional(),
  action: z.enum(["suspend", "reactivate"]).optional(),
  template: z.string().trim().max(60).optional(),
}).refine((d) => Object.keys(d).length > 0, { message: "Nada para atualizar." });

// PATCH /api/sites/[id] — configurações/status do próprio site (tenant isolation).
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const s = store();
  const guard = guardSite(auth.user, s, id);
  if ("response" in guard) return guard.response;
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const site: any = guard.site;
  const d = parsed.data;
  if (d.slug) {
    const slug = sanitizeSlug(d.slug);
    if (!slug || isReservedSlug(slug)) return err(422, "Este endereço é reservado ou inválido.");
    const taken = (s.sites ?? []).some((x: any) => String(x.id) !== id && String(x.slug) === slug);
    if (taken) return err(409, "Este endereço já está em uso por outro site.");
    site.slug = slug;
    const sub: any = (s.domains ?? []).find((x: any) =>
      String(x.siteId) === id && x.type === "SUBDOMAIN");
    if (sub) sub.hostname = `${slug}.${s.brand?.rootDomain ?? "tohub.com.br"}`;
  }
  if (d.name) site.name = d.name;
  if (d.template) site.template = d.template;
  const rawStatus = d.action === "suspend" ? "ARCHIVED"
    : d.action === "reactivate" ? "DRAFT" : d.status;
  const nextStatus = rawStatus === "SUSPENDED" ? "ARCHIVED" : rawStatus;
  if (nextStatus) {
    site.status = nextStatus;
    if (nextStatus === "PUBLISHED") site.publishedAt = nowIso();
  }
  site.updatedAt = nowIso();
  audit(s, auth.user, "site.update", "Site", id, `Site ${site.name} atualizado (${site.status}).`);
  return NextResponse.json({ ok: true, site });
}

// DELETE /api/sites/[id] — exclui site e dependentes do próprio tenant.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const s = store();
  const guard = guardSite(auth.user, s, id);
  if ("response" in guard) return guard.response;
  const name = (guard.site as any).name;
  s.sites = (s.sites ?? []).filter((x: any) => String(x.id) !== id);
  s.pages = (s.pages ?? []).filter((x: any) => String(x.siteId) !== id);
  s.leads = (s.leads ?? []).filter((x: any) => String(x.siteId) !== id);
  s.media = (s.media ?? []).filter((x: any) => String(x.siteId) !== id);
  s.domains = (s.domains ?? []).filter((x: any) => String(x.siteId) !== id);
  audit(s, auth.user, "site.delete", "Site", id, `Site ${name ?? id} excluído.`);
  return NextResponse.json({ ok: true });
}
