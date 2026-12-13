"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Save, Send, Upload } from "lucide-react";

export const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";
export const labelCls = "block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1";
export const btnCls =
  "inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50";
export const btnGhostCls =
  "inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800";

export async function apiFetch(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Erro ${res.status}`);
  return data;
}

function useSubmit() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function run(fn: () => Promise<string | void>) {
    setBusy(true); setMsg(null);
    try {
      const text = await fn();
      setMsg({ ok: true, text: text || "Salvo com sucesso." });
      router.refresh();
    } catch (e: any) {
      setMsg({ ok: false, text: e?.message || "Algo deu errado." });
    } finally { setBusy(false); }
  }
  return { busy, msg, run };
}
const Feedback = ({ msg }: { msg: { ok: boolean; text: string } | null }) =>
  msg ? (
    <p className={`text-sm ${msg.ok ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>{msg.text}</p>
  ) : null;
const Spin = () => <Loader2 className="h-4 w-4 animate-spin" />;

export function CustomerCreateForm({ plans }: { plans: { id: string; name: string }[] }) {
  const { busy, msg, run } = useSubmit();
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      run(async () => {
        const d = await apiFetch("/api/admin/customers", "POST", {
          companyName: f.get("companyName"), email: f.get("email"),
          phone: f.get("phone") || undefined, planId: f.get("planId"),
          siteName: f.get("siteName") || undefined,
        });
        (e.target as HTMLFormElement).reset();
        return `Cliente criado. Convite (mock): ${d.invite?.url ?? "enviado por e-mail"}`;
      });
    }}>
      <div><label className={labelCls}>Empresa *</label><input name="companyName" required className={inputCls} placeholder="Nome da empresa" /></div>
      <div><label className={labelCls}>E-mail *</label><input name="email" type="email" required className={inputCls} placeholder="contato@empresa.com.br" /></div>
      <div><label className={labelCls}>Telefone / WhatsApp</label><input name="phone" className={inputCls} placeholder="(98) 90000-0000" /></div>
      <div><label className={labelCls}>Plano *</label>
        <select name="planId" required className={inputCls}>
          {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select></div>
      <div className="sm:col-span-2"><label className={labelCls}>Primeiro site (opcional)</label>
        <input name="siteName" className={inputCls} placeholder="Ex.: Site institucional" /></div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button className={btnCls} disabled={busy}>{busy ? <Spin /> : <Plus className="h-4 w-4" />} Criar cliente</button>
        <Feedback msg={msg} />
      </div>
    </form>
  );
}

export interface PlanFormValues {
  id?: string; name: string; priceReais: number; maxSites: number;
  maxPages: number; storageMb: number; features: string; active: boolean;
}
export function PlanForm({ initial }: { initial?: PlanFormValues }) {
  const { busy, msg, run } = useSubmit();
  const v = initial ?? { name: "", priceReais: 0, maxSites: 1, maxPages: 10, storageMb: 500, features: "", active: true };
  return (
    <form className="grid gap-3 sm:grid-cols-3" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const body = {
        name: f.get("name"), priceCents: Math.round(Number(f.get("priceReais")) * 100),
        maxSites: Number(f.get("maxSites")), maxPagesPerSite: Number(f.get("maxPages")),
        storageMb: Number(f.get("storageMb")),
        features: String(f.get("features") ?? "").split("\n").map((s) => s.trim()).filter(Boolean),
        active: f.get("active") === "on",
      };
      run(async () => {
        if (initial?.id) await apiFetch(`/api/admin/plans/${initial.id}`, "PATCH", body);
        else { await apiFetch("/api/admin/plans", "POST", body); (e.target as HTMLFormElement).reset(); }
        return initial?.id ? "Plano atualizado." : "Plano criado.";
      });
    }}>
      <div><label className={labelCls}>Nome *</label><input name="name" required defaultValue={v.name} className={inputCls} /></div>
      <div><label className={labelCls}>Preço mensal (R$) *</label><input name="priceReais" type="number" step="0.01" min="0" required defaultValue={v.priceReais} className={inputCls} /></div>
      <div><label className={labelCls}>Sites</label><input name="maxSites" type="number" min="1" defaultValue={v.maxSites} className={inputCls} /></div>
      <div><label className={labelCls}>Páginas por site</label><input name="maxPages" type="number" min="1" defaultValue={v.maxPages} className={inputCls} /></div>
      <div><label className={labelCls}>Armazenamento (MB)</label><input name="storageMb" type="number" min="0" defaultValue={v.storageMb} className={inputCls} /></div>
      <label className="flex items-end gap-2 pb-2 text-sm text-slate-700 dark:text-slate-200">
        <input name="active" type="checkbox" defaultChecked={v.active} className="h-4 w-4 accent-blue-700" /> Plano ativo
      </label>
      <div className="sm:col-span-3"><label className={labelCls}>Recursos (um por linha)</label>
        <textarea name="features" rows={3} defaultValue={v.features} className={inputCls} /></div>
      <div className="flex items-center gap-3 sm:col-span-3">
        <button className={btnCls} disabled={busy}>{busy ? <Spin /> : <Save className="h-4 w-4" />} {initial?.id ? "Salvar plano" : "Criar plano"}</button>
        <Feedback msg={msg} />
      </div>
    </form>
  );
}

export function SiteCreateForm({ disabled, reason }: { disabled?: boolean; reason?: string }) {
  const { busy, msg, run } = useSubmit();
  if (disabled)
    return <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
      Limite de sites do plano atingido{reason ? `: ${reason}` : ""}. Faça upgrade para criar outro site.</p>;
  return (
    <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      run(async () => {
        await apiFetch("/api/sites", "POST", { name: f.get("name"), template: f.get("template") || undefined });
        (e.target as HTMLFormElement).reset();
        return "Site criado como rascunho.";
      });
    }}>
      <div className="min-w-56 flex-1"><label className={labelCls}>Nome do site *</label>
        <input name="name" required className={inputCls} placeholder="Ex.: Minha empresa" /></div>
      <div><label className={labelCls}>Modelo</label>
        <select name="template" className={inputCls}>
          <option value="institucional">Institucional</option><option value="landing">Landing page</option>
          <option value="loja">Loja / catálogo</option><option value="em-branco">Em branco</option>
        </select></div>
      <button className={btnCls} disabled={busy}>{busy ? <Spin /> : <Plus className="h-4 w-4" />} Criar site</button>
      <Feedback msg={msg} />
    </form>
  );
}

export function PageCreateForm({ siteId, disabled, reason }: { siteId: string; disabled?: boolean; reason?: string }) {
  const { busy, msg, run } = useSubmit();
  if (disabled)
    return <p className="text-sm text-amber-700 dark:text-amber-400">Limite de páginas do plano atingido{reason ? `: ${reason}` : ""}.</p>;
  return (
    <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      run(async () => {
        await apiFetch(`/api/sites/${siteId}/pages`, "POST", { title: f.get("title") });
        (e.target as HTMLFormElement).reset();
        return "Página criada.";
      });
    }}>
      <div className="min-w-48 flex-1"><label className={labelCls}>Título da página *</label>
        <input name="title" required className={inputCls} placeholder="Ex.: Serviços" /></div>
      <button className={btnCls} disabled={busy}>{busy ? <Spin /> : <Plus className="h-4 w-4" />} Nova página</button>
      <Feedback msg={msg} />
    </form>
  );
}

export function TeamInviteForm({ siteId }: { siteId: string }) {
  const { busy, msg, run } = useSubmit();
  return (
    <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      run(async () => {
        const d = await apiFetch(`/api/sites/${siteId}/team`, "POST", {
          name: f.get("name") || undefined, email: f.get("email"), role: f.get("role"),
        });
        (e.target as HTMLFormElement).reset();
        return `Convite criado (mock): ${d.invite?.url ?? d.invite?.email ?? "enviado"}`;
      });
    }}>
      <div><label className={labelCls}>Nome</label><input name="name" className={inputCls} /></div>
      <div className="min-w-52 flex-1"><label className={labelCls}>E-mail *</label><input name="email" type="email" required className={inputCls} /></div>
      <div><label className={labelCls}>Papel</label>
        <select name="role" className={inputCls}>
          <option value="EDITOR">Editor</option><option value="CUSTOMER_ADMIN">Administrador do cliente</option>
          <option value="VIEWER">Leitor</option>
        </select></div>
      <button className={btnCls} disabled={busy}>{busy ? <Spin /> : <Send className="h-4 w-4" />} Convidar</button>
      <Feedback msg={msg} />
    </form>
  );
}

export function DomainForm({ siteId, current }: { siteId: string; current?: string }) {
  const { busy, msg, run } = useSubmit();
  const [instructions, setInstructions] = useState<string[]>([]);
  return (
    <form className="space-y-3" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      run(async () => {
        const d = await apiFetch(`/api/sites/${siteId}/domain`, "POST", { domain: f.get("domain") });
        setInstructions(d.instructions ?? []);
        return "Domínio registrado. Verificação pendente — configure o DNS abaixo.";
      });
    }}>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1"><label className={labelCls}>Domínio próprio</label>
          <input name="domain" required defaultValue={current} className={inputCls} placeholder="www.minhaempresa.com.br" /></div>
        <button className={btnCls} disabled={busy}>{busy ? <Spin /> : <Save className="h-4 w-4" />} Conectar domínio</button>
      </div>
      <Feedback msg={msg} />
      {instructions.length > 0 && (
        <ul className="list-inside list-disc rounded-lg bg-slate-100 p-3 font-mono text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          {instructions.map((i) => <li key={i}>{i}</li>)}
        </ul>)}
    </form>
  );
}

export function MediaUploadForm({ siteId }: { siteId: string }) {
  const { busy, msg, run } = useSubmit();
  return (
    <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => {
      e.preventDefault();
      const input = e.currentTarget.elements.namedItem("file") as HTMLInputElement;
      const file = input.files?.[0];
      if (!file) return;
      run(async () => {
        // Metadados + data URL apenas para arquivos pequenos (demo, sem binário no servidor).
        let dataUrl: string | undefined;
        if (file.size <= 512 * 1024 && file.type.startsWith("image/")) {
          dataUrl = await new Promise<string>((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result)); r.onerror = reject;
            r.readAsDataURL(file);
          });
        }
        await apiFetch("/api/media", "POST", {
          siteId, name: file.name, sizeBytes: file.size,
          mimeType: file.type || "application/octet-stream", url: dataUrl,
        });
        input.value = "";
        return "Mídia registrada na biblioteca.";
      });
    }}>
      <div className="min-w-56 flex-1"><label className={labelCls}>Arquivo (imagem, PDF…)</label>
        <input name="file" type="file" required className={inputCls} /></div>
      <button className={btnCls} disabled={busy}>{busy ? <Spin /> : <Upload className="h-4 w-4" />} Enviar</button>
      <Feedback msg={msg} />
    </form>
  );
}

export function SiteSettingsForm({ siteId, name, slug }: { siteId: string; name: string; slug: string }) {
  const { busy, msg, run } = useSubmit();
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      run(async () => {
        await apiFetch(`/api/sites/${siteId}`, "PATCH", { name: f.get("name"), slug: f.get("slug") });
        return "Configurações salvas.";
      });
    }}>
      <div><label className={labelCls}>Nome do site</label><input name="name" required defaultValue={name} className={inputCls} /></div>
      <div><label className={labelCls}>Endereço (subdomínio)</label>
        <div className="flex items-center gap-1"><input name="slug" required defaultValue={slug} className={inputCls} />
          <span className="text-sm text-slate-500">.tohub.com.br</span></div></div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button className={btnCls} disabled={busy}>{busy ? <Spin /> : <Save className="h-4 w-4" />} Salvar</button>
        <Feedback msg={msg} />
      </div>
    </form>
  );
}

export interface BrandValues {
  name: string; companyName: string; logoLight: string; logoDark: string;
  symbol: string; primaryColor: string; accentColor: string;
  rootDomain: string; supportEmail: string;
}
export function BrandForm({ initial }: { initial: BrandValues }) {
  const { busy, msg, run } = useSubmit();
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      run(async () => {
        await apiFetch("/api/brand", "PATCH", {
          name: f.get("name"), companyName: f.get("companyName"),
          logoLight: f.get("logoLight") || undefined,
          logoDark: f.get("logoDark") || undefined,
          symbol: f.get("symbol") || undefined,
          primaryColor: f.get("primaryColor"), accentColor: f.get("accentColor"),
          rootDomain: f.get("rootDomain") || undefined,
          supportEmail: f.get("supportEmail") || undefined,
        });
        return "Marca da plataforma atualizada.";
      });
    }}>
      <div><label className={labelCls}>Nome da plataforma *</label><input name="name" required defaultValue={initial.name} className={inputCls} /></div>
      <div><label className={labelCls}>Empresa *</label><input name="companyName" required defaultValue={initial.companyName} className={inputCls} /></div>
      <div><label className={labelCls}>Logo (fundo claro)</label><input name="logoLight" defaultValue={initial.logoLight} className={inputCls} placeholder="/brand/… ou https://…" /></div>
      <div><label className={labelCls}>Logo (fundo escuro)</label><input name="logoDark" defaultValue={initial.logoDark} className={inputCls} /></div>
      <div><label className={labelCls}>Símbolo</label><input name="symbol" defaultValue={initial.symbol} className={inputCls} /></div>
      <div><label className={labelCls}>Domínio raiz</label><input name="rootDomain" defaultValue={initial.rootDomain} className={inputCls} placeholder="tohub.com.br" /></div>
      <div><label className={labelCls}>Cor primária</label>
        <input name="primaryColor" type="color" defaultValue={initial.primaryColor || "#2563eb"} className="h-10 w-20 cursor-pointer rounded-lg border border-slate-300 bg-white p-1 dark:border-slate-700 dark:bg-slate-900" /></div>
      <div><label className={labelCls}>Cor de destaque</label>
        <input name="accentColor" type="color" defaultValue={initial.accentColor || "#06b6d4"} className="h-10 w-20 cursor-pointer rounded-lg border border-slate-300 bg-white p-1 dark:border-slate-700 dark:bg-slate-900" /></div>
      <div><label className={labelCls}>E-mail de suporte</label><input name="supportEmail" type="email" defaultValue={initial.supportEmail} className={inputCls} /></div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button className={btnCls} disabled={busy}>{busy ? <Spin /> : <Save className="h-4 w-4" />} Salvar marca</button>
        <Feedback msg={msg} />
      </div>
    </form>
  );
}
