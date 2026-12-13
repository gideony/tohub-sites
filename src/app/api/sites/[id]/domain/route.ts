import { NextResponse } from "next/server";
import { z } from "zod";
import { canUseCustomDomain } from "@/lib/plan-limits";
import { audit, err, guardSite, nowIso, readJson, requireUser, store, uid, zodError } from "@/components/panels/server";
import { normalizeLimit } from "@/components/panels/helpers";

const schema = z.object({
  domain: z.string().trim().toLowerCase()
    .regex(/^(?!-)[a-z0-9-]{1,63}(?<!-)(\.[a-z0-9-]{1,63})+$/, "Domínio inválido. Ex.: www.minhaempresa.com.br"),
});

// POST /api/sites/[id]/domain — domínio próprio pendente de verificação (Domain PENDING).
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const s = store();
  const guard = guardSite(auth.user, s, id);
  if ("response" in guard) return guard.response;
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const site: any = guard.site;

  const customer: any = (s.customers ?? []).find((c: any) => String(c.id) === String(site.customerId));
  const plan: any = (s.plans ?? []).find((p: any) => String(p.id) === String(customer?.planId));
  if (plan) {
    const limit = normalizeLimit(canUseCustomDomain(plan));
    if (!limit.allowed) return err(403, limit.reason || "Domínio próprio não disponível no seu plano.");
  }
  const taken = (s.domains ?? []).some((d: any) =>
    String(d.hostname).toLowerCase() === parsed.data.domain && String(d.siteId) !== id);
  if (taken) return err(409, "Este domínio já está conectado a outro site.");

  const token = `tohub-verify=${uid().replace(/-/g, "").slice(0, 24)}`;
  site.customDomain = parsed.data.domain;
  site.updatedAt = nowIso();
  const existing: any = (s.domains ?? []).find((d: any) =>
    String(d.siteId) === id && d.type === "CUSTOM");
  const domain: any = existing ?? { id: uid(), siteId: id, type: "CUSTOM", isPrimary: false };
  Object.assign(domain, {
    hostname: parsed.data.domain, status: "PENDING", sslStatus: "pending",
  });
  if (!existing) s.domains = [...(s.domains ?? []), domain];
  audit(s, auth.user, "site.domain", "Domain", domain.id,
    `Domínio ${parsed.data.domain} registrado para o site ${id}, aguardando verificação de DNS.`);
  return NextResponse.json({
    ok: true, domain: parsed.data.domain, status: "PENDING",
    instructions: [
      `TXT  _tohub-verification.${parsed.data.domain}  "${token}"`,
      `CNAME  ${parsed.data.domain}  sites.${s.brand?.rootDomain ?? "tohub.com.br"}`,
    ],
  });
}
