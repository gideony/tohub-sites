import { NextResponse } from "next/server";
import { z } from "zod";
import { canAddTeamMember } from "@/lib/plan-limits";
import { audit, err, guardSite, nowIso, readJson, requireUser, store, uid, zodError } from "@/components/panels/server";
import { normalizeLimit } from "@/components/panels/helpers";

const schema = z.object({
  email: z.string().trim().email("E-mail inválido."),
  name: z.string().trim().max(120).optional(),
  role: z.enum(["EDITOR", "CUSTOMER_ADMIN", "VIEWER"]).default("EDITOR"),
});

// POST /api/sites/[id]/team — convida editor/admin/leitor do mesmo cliente (convite mock).
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const s = store();
  const guard = guardSite(auth.user, s, id);
  if ("response" in guard) return guard.response;
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const customerId = (guard.site as any).customerId;
  const { email, name, role } = parsed.data;

  const customer: any = (s.customers ?? []).find((c: any) => String(c.id) === String(customerId));
  const plan: any = (s.plans ?? []).find((p: any) => String(p.id) === String(customer?.planId));
  const members: any[] = (s.teamMembers ?? [])
    .filter((u: any) => String(u.customerId) === String(customerId));
  if (plan) {
    const limit = normalizeLimit(canAddTeamMember(plan, members.length));
    if (!limit.allowed) return err(403, limit.reason || "Limite de membros de equipe do plano atingido.");
  }
  if (members.some((u) => String(u.email ?? "").toLowerCase() === email.toLowerCase()))
    return err(409, "Este e-mail já faz parte da equipe deste cliente.");

  const inviteToken = uid();
  const member: any = {
    id: uid(), customerId, email, name: name ?? email.split("@")[0],
    role, createdAt: nowIso(), // acceptedAt ausente = convite pendente
  };
  s.teamMembers = [...(s.teamMembers ?? []), member];
  audit(s, auth.user, "team.invite", "TeamMember", member.id,
    `Convite ${role} para ${email} (site ${id}).`);
  return NextResponse.json({
    member, invite: { email, token: inviteToken, url: `/login?convite=${inviteToken}`, mock: true },
  }, { status: 201 });
}
