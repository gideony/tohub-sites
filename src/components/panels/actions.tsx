"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, CheckCircle2, Eye, Globe, Loader2, Trash2 } from "lucide-react";
import { apiFetch, btnGhostCls, inputCls } from "./forms";

/** Botão genérico que chama uma API e atualiza a página (router.refresh). */
export function ApiActionButton({
  url, method = "PATCH", body, label, confirmText, danger, icon,
}: {
  url: string; method?: string; body?: unknown; label: string;
  confirmText?: string; danger?: boolean; icon?: "ban" | "check" | "globe" | "trash" | "eye";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const Icon = icon === "ban" ? Ban : icon === "check" ? CheckCircle2
    : icon === "globe" ? Globe : icon === "trash" ? Trash2 : icon === "eye" ? Eye : null;
  return (
    <span className="inline-flex flex-col gap-1">
      <button type="button" disabled={busy}
        className={`${btnGhostCls} ${danger ? "border-red-300 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/30" : ""}`}
        onClick={async () => {
          if (confirmText && !window.confirm(confirmText)) return;
          setBusy(true); setError("");
          try { await apiFetch(url, method, body); router.refresh(); }
          catch (e: any) { setError(e?.message || "Erro."); }
          finally { setBusy(false); }
        }}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : Icon ? <Icon className="h-4 w-4" /> : null}
        {label}
      </button>
      {error && <span className="text-xs text-red-600 dark:text-red-400">{error}</span>}
    </span>
  );
}

/** Ações do admin sobre um cliente: suspender/reativar, trocar plano, impersonar. */
export function CustomerActions({
  customerId, status, planId, plans,
}: {
  customerId: string; status: string; planId: string;
  plans: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const suspended = String(status).toUpperCase() === "SUSPENDED";
  async function call(body: unknown, okText: string) {
    setBusy(true); setMsg("");
    try {
      const d = await apiFetch(`/api/admin/customers/${customerId}`, "PATCH", body);
      setMsg(d.message || okText);
      router.refresh();
      if (d.impersonation?.redirect) router.push(d.impersonation.redirect);
    } catch (e: any) { setMsg(e?.message || "Erro."); }
    finally { setBusy(false); }
  }
  return (
    <div className="flex flex-wrap items-end gap-3">
      <button type="button" disabled={busy} className={btnGhostCls}
        onClick={() => call({ action: suspended ? "reactivate" : "suspend" },
          suspended ? "Cliente reativado." : "Cliente suspenso.")}>
        {suspended ? <CheckCircle2 className="h-4 w-4" /> : <Ban className="h-4 w-4" />}
        {suspended ? "Reativar cliente" : "Suspender cliente"}
      </button>
      <label className="text-sm text-slate-600 dark:text-slate-400">
        Trocar plano
        <select className={`${inputCls} mt-1`} defaultValue={planId} disabled={busy}
          onChange={(e) => call({ action: "changePlan", planId: e.target.value }, "Plano atualizado.")}>
          {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      <button type="button" disabled={busy} className={btnGhostCls}
        onClick={() => call({ action: "impersonate" }, "Impersonação registrada em auditoria.")}>
        <Eye className="h-4 w-4" /> Ver como cliente
      </button>
      {busy && <Loader2 className="h-4 w-4 animate-spin" />}
      {msg && <p className="w-full text-sm text-slate-600 dark:text-slate-300">{msg}</p>}
    </div>
  );
}

/** Suspender / publicar / excluir um site (admin ou dono, conforme a API). */
export function SiteStatusActions({
  siteId, status, admin = false, canDelete = false,
}: { siteId: string; status: string; admin?: boolean; canDelete?: boolean }) {
  const v = String(status).toUpperCase();
  const url = admin ? `/api/admin/sites/${siteId}` : `/api/sites/${siteId}`;
  return (
    <span className="inline-flex flex-wrap gap-2">
      {v !== "SUSPENDED" && v !== "ARCHIVED" ? (
        <ApiActionButton url={url} body={{ action: "suspend" }} label="Suspender" icon="ban"
          confirmText="Suspender este site? Ele sairá do ar até ser reativado." />
      ) : (
        <ApiActionButton url={url} body={{ action: "reactivate" }} label="Reativar" icon="check" />
      )}
      {!admin && v !== "PUBLISHED" && v !== "SUSPENDED" && v !== "ARCHIVED" && (
        <ApiActionButton url={url} body={{ status: "PUBLISHED" }} label="Publicar" icon="globe" />
      )}
      {!admin && v === "PUBLISHED" && (
        <ApiActionButton url={url} body={{ status: "DRAFT" }} label="Despublicar" icon="eye" />
      )}
      {canDelete && (
        <ApiActionButton url={`/api/sites/${siteId}`} method="DELETE" label="Excluir" icon="trash" danger
          confirmText="Excluir este site e suas páginas, mídias e leads? Essa ação não pode ser desfeita." />
      )}
    </span>
  );
}
