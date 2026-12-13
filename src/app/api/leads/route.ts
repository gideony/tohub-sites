import { NextResponse } from "next/server";
import { z } from "zod";
import { err, findSite, isAdmin, nowIso, readJson, requireUser, store, uid, zodError } from "@/components/panels/server";

const schema = z.object({
  siteId: z.string().min(1, "siteId é obrigatório."),
  name: z.string().trim().min(2, "Informe seu nome."),
  email: z.string().trim().email("E-mail inválido.").optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional(),
  message: z.string().trim().min(2, "Escreva uma mensagem.").max(2000),
  pageSlug: z.string().trim().max(120).optional(),
}).refine((d) => d.email || d.phone, { message: "Informe e-mail ou telefone para retorno." });

// POST /api/leads — público (formulário do site publicado). Valida o siteId.
export async function POST(req: Request) {
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const s = store();
  const site: any = findSite(s, parsed.data.siteId);
  if (!site) return err(404, "Site não encontrado.");
  if (["ARCHIVED", "SUSPENDED"].includes(String(site.status).toUpperCase()))
    return err(403, "Este site está temporariamente indisponível.");
  const lead: any = {
    id: uid(), siteId: site.id, customerId: site.customerId,
    name: parsed.data.name, email: parsed.data.email || "",
    phone: parsed.data.phone ?? "", message: parsed.data.message,
    source: "formulario", status: "NEW",
    createdAt: nowIso(),
  };
  s.leads = [lead, ...(s.leads ?? [])];
  return NextResponse.json({ ok: true, lead: { id: lead.id, createdAt: lead.createdAt } }, { status: 201 });
}

// GET /api/leads — leads do cliente da sessão (admin: todos ou ?siteId=/ ?customerId=).
export async function GET(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const s = store();
  const q = new URL(req.url).searchParams;
  let leads = [...(s.leads ?? [])];
  if (isAdmin(auth.user)) {
    if (q.get("customerId")) leads = leads.filter((l: any) => String(l.customerId) === q.get("customerId"));
  } else {
    if (!auth.user.customerId) return err(403, "Usuário sem cliente vinculado.");
    const ownSiteIds = new Set((s.sites ?? [])
      .filter((x: any) => String(x.customerId) === String(auth.user.customerId))
      .map((x: any) => String(x.id)));
    leads = leads.filter((l: any) => ownSiteIds.has(String(l.siteId)));
  }
  if (q.get("siteId")) {
    const site: any = findSite(s, q.get("siteId")!);
    if (!site) return err(404, "Site não encontrado.");
    if (!isAdmin(auth.user) && String(site.customerId) !== String(auth.user.customerId))
      return err(403, "Você não tem acesso aos leads deste site.");
    leads = leads.filter((l: any) => String(l.siteId) === q.get("siteId"));
  }
  leads.sort((a: any, b: any) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return NextResponse.json({ leads });
}
