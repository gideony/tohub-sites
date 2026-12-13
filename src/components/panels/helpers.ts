// Acessores defensivos: os painéis leem o store da fundação sem depender de
// um único nome de campo (ex.: priceCents vs price, name vs companyName).
export type AnyRec = Record<string, any>;

export function pick(obj: AnyRec | null | undefined, ...keys: string[]): any {
  if (!obj) return undefined;
  for (const k of keys) if (obj[k] !== undefined && obj[k] !== null && obj[k] !== "") return obj[k];
  return undefined;
}
export const str = (o: AnyRec, ...k: string[]) => String(pick(o, ...k) ?? "");
export const num = (o: AnyRec, ...k: string[]) => Number(pick(o, ...k) ?? 0) || 0;

export function fmtDate(v: unknown): string {
  if (!v) return "—";
  const d = v instanceof Date ? v : new Date(String(v));
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleDateString("pt-BR");
}
export function fmtDateTime(v: unknown): string {
  if (!v) return "—";
  const d = v instanceof Date ? v : new Date(String(v));
  return Number.isNaN(d.getTime())
    ? String(v)
    : d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}
export function fmtBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const u = ["B", "KB", "MB", "GB"];
  const i = Math.min(u.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** i).toFixed(i ? 1 : 0)} ${u[i]}`;
}

/** Preço mensal do plano em centavos, qualquer que seja o campo usado. */
export function planPriceCents(plan: AnyRec): number {
  const cents = pick(plan, "priceCents", "monthlyPriceCents", "priceMonthlyCents", "amountCents");
  if (cents !== undefined) return Number(cents) || 0;
  const reais = pick(plan, "priceMonthly", "monthlyPrice", "price", "valorMensal");
  return Math.round((Number(reais) || 0) * 100);
}
export const customerName = (c: AnyRec) => str(c, "companyName", "name", "nome", "email") || "Cliente";
export const siteName = (s: AnyRec) => str(s, "name", "title", "nome", "slug") || "Site";
export function siteUrl(site: AnyRec): string {
  const domain = str(site, "customDomain", "domain", "dominio");
  if (domain) return domain.startsWith("http") ? domain : `https://${domain}`;
  const slug = str(site, "slug", "subdomain", "subdominio");
  return slug ? `https://${slug}.tohub.com.br` : "—";
}
export const mediaBytes = (m: AnyRec) => num(m, "sizeBytes", "size", "bytes", "tamanho");
export const mediaName = (m: AnyRec) => str(m, "name", "fileName", "filename", "originalName") || "arquivo";

const STATUS_LABEL: Record<string, string> = {
  ACTIVE: "Ativo", ATIVO: "Ativo", TRIAL: "Teste", TRIALING: "Teste",
  SUSPENDED: "Suspenso", SUSPENSO: "Suspenso", CANCELED: "Cancelado", CANCELLED: "Cancelado",
  PUBLISHED: "Publicado", PUBLICADO: "Publicado", DRAFT: "Rascunho", RASCUNHO: "Rascunho",
  PAID: "Pago", PENDING: "Pendente", OVERDUE: "Vencido", FAILED: "Falhou",
  PENDING_VERIFICATION: "Verificação pendente", VERIFIED: "Verificado",
  INVITED: "Convidado", NEW: "Novo", CONTACTED: "Contatado",
  PAST_DUE: "Em atraso", INACTIVE: "Inativo", OPEN: "Em aberto", ARCHIVED: "Arquivado (suspenso)",
  QUALIFIED: "Qualificado", CONVERTED: "Convertido", VERIFYING: "Verificando",
  ERROR: "Erro", DISABLED: "Desativado", VOID: "Anulado", UNCOLLECTIBLE: "Incobrável",
};
export const statusLabel = (s: unknown) =>
  STATUS_LABEL[String(s ?? "").toUpperCase()] ?? (String(s ?? "") || "—");

export function statusClass(s: unknown): string {
  const v = String(s ?? "").toUpperCase();
  if (["ACTIVE", "ATIVO", "PUBLISHED", "PUBLICADO", "PAID", "VERIFIED"].includes(v))
    return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300";
  if (["SUSPENDED", "SUSPENSO", "ARCHIVED", "OVERDUE", "FAILED", "CANCELED", "CANCELLED", "PAST_DUE", "ERROR", "UNCOLLECTIBLE"].includes(v))
    return "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300";
  if (["TRIAL", "TRIALING", "PENDING", "PENDING_VERIFICATION", "VERIFYING", "OPEN", "DRAFT", "RASCUNHO", "INVITED", "NEW"].includes(v))
    return "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300";
  return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
}

/** Normaliza retorno de @/lib/plan-limits: boolean ou {allowed|ok, reason}. */
export function normalizeLimit(result: unknown): { allowed: boolean; reason?: string } {
  if (typeof result === "boolean") return { allowed: result };
  if (result && typeof result === "object") {
    const r = result as AnyRec;
    const allowed = r.allowed ?? r.ok ?? r.can ?? r.permitted;
    if (typeof allowed === "boolean")
      return { allowed, reason: r.reason ?? r.message ?? r.error };
  }
  return { allowed: true };
}
export function safeLimit(fn: () => unknown): { allowed: boolean; reason?: string } {
  try { return normalizeLimit(fn()); } catch { return { allowed: true }; }
}

export const slugify = (v: string) =>
  v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
