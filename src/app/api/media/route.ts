import { NextResponse } from "next/server";
import { z } from "zod";
import { canUpload } from "@/lib/plan-limits";
import { audit, err, guardSite, isAdmin, nowIso, readJson, requireUser, store, uid, zodError } from "@/components/panels/server";
import { mediaBytes, normalizeLimit } from "@/components/panels/helpers";

const schema = z.object({
  siteId: z.string().min(1),
  name: z.string().trim().min(1).max(255),
  sizeBytes: z.number().int().min(0),
  mimeType: z.string().trim().max(120).default("application/octet-stream"),
  // data URL opcional (demo, arquivos pequenos) ou URL externa; sem binário multipart.
  url: z.string().max(1_500_000).optional(),
});

// GET /api/media?siteId= — mídias do site (tenant isolation) ou de todos os sites do cliente.
export async function GET(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const s = store();
  const siteId = new URL(req.url).searchParams.get("siteId");
  let media = [...(s.media ?? [])];
  if (siteId) {
    const guard = guardSite(auth.user, s, siteId);
    if ("response" in guard) return guard.response;
    media = media.filter((m: any) => String(m.siteId) === siteId);
  } else if (!isAdmin(auth.user)) {
    if (!auth.user.customerId) return err(403, "Usuário sem cliente vinculado.");
    media = media.filter((m: any) => String(m.customerId) === String(auth.user.customerId));
  }
  const totalBytes = media.reduce((acc: number, m: any) => acc + mediaBytes(m), 0);
  return NextResponse.json({ media, totalBytes });
}

// POST /api/media — metadados de upload respeitando a cota do plano (canUpload).
export async function POST(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const s = store();
  const guard = guardSite(auth.user, s, parsed.data.siteId);
  if ("response" in guard) return guard.response;
  const customerId = (guard.site as any).customerId;

  const customer: any = (s.customers ?? []).find((c: any) => String(c.id) === String(customerId));
  const plan: any = (s.plans ?? []).find((p: any) => String(p.id) === String(customer?.planId));
  if (!plan) return err(422, "Cliente sem plano válido.");
  const usedBytes = (s.media ?? [])
    .filter((m: any) => String(m.customerId) === String(customerId))
    .reduce((acc: number, m: any) => acc + mediaBytes(m), 0);
  const limit = normalizeLimit(canUpload(plan, usedBytes / (1024 * 1024), parsed.data.sizeBytes));
  if (!limit.allowed)
    return err(413, limit.reason || "Cota de armazenamento do plano excedida. Exclua mídias ou faça upgrade.");

  const item: any = {
    id: uid(), customerId, siteId: parsed.data.siteId,
    fileName: parsed.data.name,
    storageKey: `${customerId}/${uid()}-${parsed.data.name}`,
    url: parsed.data.url ?? "",
    mimeType: parsed.data.mimeType,
    sizeBytes: parsed.data.sizeBytes,
    createdAt: nowIso(),
  };
  s.media = [item, ...(s.media ?? [])];
  audit(s, auth.user, "media.upload", "MediaAsset", item.id,
    `${item.fileName} (${item.sizeBytes} bytes) no site ${parsed.data.siteId}.`);
  return NextResponse.json({ media: item }, { status: 201 });
}
