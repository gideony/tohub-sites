import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, err, nowIso, readJson, requireAdmin, store, zodError } from "@/components/panels/server";

const schema = z.object({
  action: z.enum(["suspend", "reactivate"]).optional(),
  status: z.enum(["PUBLISHED", "DRAFT", "ARCHIVED", "SUSPENDED"]).optional(),
}).refine((d) => d.action || d.status, { message: "Informe uma ação." });

// PATCH /api/admin/sites/[id] — visão global: suspender/reativar site de qualquer cliente.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const s = store();
  const site: any = (s.sites ?? []).find((x: any) => String(x.id) === id);
  if (!site) return err(404, "Site não encontrado.");
  // SiteStatus da fundação não tem SUSPENDED: suspender arquiva o site.
  const raw = parsed.data.action === "suspend" ? "ARCHIVED"
    : parsed.data.action === "reactivate" ? "DRAFT" : parsed.data.status!;
  const next = raw === "SUSPENDED" ? "ARCHIVED" : raw;
  site.status = next;
  site.updatedAt = nowIso();
  audit(s, auth.user, next === "ARCHIVED" ? "site.suspend" : "site.status", "Site", id,
    `Site ${site.name ?? id} → ${next} (admin).`);
  return NextResponse.json({ ok: true, site });
}
