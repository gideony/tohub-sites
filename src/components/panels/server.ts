import { NextResponse } from "next/server";
import { addAuditLog, getStore } from "@/lib/demo-data";
import { isReservedSlug, sanitizeSlug } from "@/lib/sanitize";
import { getSessionUser } from "@/lib/auth";
import { pick, slugify, type AnyRec } from "./helpers";

export type Store = ReturnType<typeof getStore> & AnyRec;
export const store = (): Store => getStore() as Store;

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `id_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
export const nowIso = () => new Date().toISOString();
export const err = (status: number, error: string, extra?: AnyRec) =>
  NextResponse.json({ error, ...extra }, { status });

export interface SessionUser extends AnyRec {
  id?: string; name?: string; email?: string; role?: string; customerId?: string;
}

/** Sessão obrigatória nas APIs (sem fallback demo). */
export async function requireUser(): Promise<{ user: SessionUser } | { response: NextResponse }> {
  let user: unknown = null;
  try { user = await getSessionUser(); } catch { user = null; }
  if (!user) return { response: err(401, "Não autenticado. Faça login para continuar.") };
  return { user: user as SessionUser };
}
export const isAdmin = (u: SessionUser) => String(u.role ?? "").toUpperCase() === "SUPER_ADMIN";

export async function requireAdmin() {
  const r = await requireUser();
  if ("response" in r) return r;
  if (!isAdmin(r.user)) return { response: err(403, "Acesso restrito ao administrador da plataforma.") };
  return r;
}

/** Isolamento de tenant: SUPER_ADMIN tudo; CLIENT_* só o próprio customerId. */
export function canAccessCustomer(user: SessionUser, customerId: unknown): boolean {
  if (isAdmin(user)) return true;
  return !!user.customerId && String(user.customerId) === String(customerId ?? "");
}
export function findSite(s: Store, siteId: string): AnyRec | undefined {
  return (s.sites ?? []).find((x: AnyRec) => String(x.id) === String(siteId));
}
export function guardSite(user: SessionUser, s: Store, siteId: string) {
  const site = findSite(s, siteId);
  if (!site) return { response: err(404, "Site não encontrado.") };
  if (!canAccessCustomer(user, pick(site, "customerId", "clienteId")))
    return { response: err(403, "Você não tem acesso a este site.") };
  return { site };
}

export function audit(s: Store, user: SessionUser | null, action: string,
  entity: string, entityId: string, details?: string) {
  void s;
  addAuditLog({
    actorId: user?.id ?? undefined,
    actorEmail: user?.email ?? "sistema",
    customerId: user?.customerId ?? undefined,
    action, entity, entityId,
    metadata: details ? { details } : undefined,
  });
}

export function uniqueSlug(s: Store, base: string): string {
  let root = sanitizeSlug(base) || slugify(base) || "site";
  if (isReservedSlug(root)) root = `${root}-site`;
  const taken = new Set((s.sites ?? []).map((x: AnyRec) => String(x.slug ?? "")));
  if (!taken.has(root)) return root;
  let i = 2;
  while (taken.has(`${root}-${i}`)) i++;
  return `${root}-${i}`;
}

export async function readJson(req: Request): Promise<AnyRec> {
  try { return (await req.json()) as AnyRec; } catch { return {}; }
}
export function zodError(e: any) {
  const issues = e?.issues?.map((i: any) => ({ path: i.path?.join("."), message: i.message }));
  return err(422, "Dados inválidos.", { issues });
}
