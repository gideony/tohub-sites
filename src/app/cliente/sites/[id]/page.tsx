import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Pencil } from "lucide-react";
import { getStore } from "@/lib/demo-data";
import { getSessionUser } from "@/lib/auth";
import { canCreatePage, canUseCustomDomain } from "@/lib/plan-limits";
import {
  customerName, fmtBytes, fmtDate, fmtDateTime, mediaBytes, mediaName,
  normalizeLimit, siteName, siteUrl, str, type AnyRec,
} from "@/components/panels/helpers";
import { Badge, Empty, PageTitle, Section, linkCls, tableWrapCls, tdCls, thCls } from "@/components/panels/ui";
import {
  DomainForm, MediaUploadForm, PageCreateForm, SiteSettingsForm, TeamInviteForm,
} from "@/components/panels/forms";
import { SiteStatusActions } from "@/components/panels/actions";

export default async function ClienteSitePage({
  params,
}: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s: AnyRec = getStore() as AnyRec;
  const site: AnyRec | undefined = (s.sites ?? []).find((x: AnyRec) => String(x.id) === id);
  if (!site) notFound();

  let user: AnyRec | null = null;
  try { user = await getSessionUser(); } catch { user = null; }
  const isAdmin = String(user?.role ?? "").toUpperCase() === "SUPER_ADMIN";
  if (user && !isAdmin && String(user.customerId) !== String(site.customerId)) {
    return (
      <>
        <PageTitle title="Acesso negado" />
        <Empty text="Este site pertence a outro cliente." />
        <Link href="/cliente" className={linkCls}>Voltar para meus sites</Link>
      </>
    );
  }

  const customer: AnyRec | undefined = (s.customers ?? [])
    .find((c: AnyRec) => String(c.id) === String(site.customerId));
  const plan: AnyRec | undefined = (s.plans ?? [])
    .find((p: AnyRec) => String(p.id) === String(customer?.planId));
  const pages: AnyRec[] = (s.pages ?? [])
    .filter((p: AnyRec) => String(p.siteId) === id)
    .sort((a: AnyRec, b: AnyRec) => (a.sortOrder ?? a.order ?? 0) - (b.sortOrder ?? b.order ?? 0));
  const media: AnyRec[] = (s.media ?? []).filter((m: AnyRec) => String(m.siteId) === id);
  const leads: AnyRec[] = (s.leads ?? [])
    .filter((l: AnyRec) => String(l.siteId) === id)
    .sort((a: AnyRec, b: AnyRec) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const team: AnyRec[] = (s.teamMembers ?? s.users ?? [])
    .filter((u: AnyRec) => String(u.customerId) === String(site.customerId));
  const domains: AnyRec[] = (s.domains ?? []).filter((d: AnyRec) => String(d.siteId) === id);
  const pageLimit = plan ? normalizeLimit(canCreatePage(plan as any, pages.length))
    : { allowed: false, reason: "Sem plano ativo." };
  const domainLimit: { allowed: boolean; reason?: string } = plan ? normalizeLimit(canUseCustomDomain(plan as any)) : { allowed: true };
  const homePage = pages.find((p) => p.isHome) ?? pages[0];

  return (
    <>
      <Link href="/cliente" className={`${linkCls} mb-4 inline-flex items-center gap-1 text-sm`}>
        <ArrowLeft className="h-4 w-4" /> Meus sites
      </Link>
      <PageTitle title={siteName(site)}
        subtitle={customer ? customerName(customer) : undefined}
        action={<Badge status={site.status} />} />

      <Section title="Visão geral"
        action={homePage ? (
          <Link href={`/editor/${site.id}/${homePage.id}`}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800">
            <Pencil className="h-4 w-4" /> Abrir editor
          </Link>) : undefined}>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-slate-500">Endereço</dt>
            <dd><a href={siteUrl(site)} target="_blank" rel="noreferrer" className={`${linkCls} inline-flex items-center gap-1`}>
              {siteUrl(site).replace("https://", "")} <ExternalLink className="h-3.5 w-3.5" /></a></dd></div>
          <div><dt className="text-slate-500">Modelo</dt><dd>{str(site, "template") || "—"}</dd></div>
          <div><dt className="text-slate-500">Criado em</dt><dd>{fmtDate(site.createdAt)}</dd></div>
          <div><dt className="text-slate-500">Última edição</dt><dd>{fmtDate(site.updatedAt)}</dd></div>
          <div><dt className="text-slate-500">Publicado em</dt><dd>{fmtDate(site.publishedAt)}</dd></div>
          <div><dt className="text-slate-500">Leads recebidos</dt><dd>{leads.length}</dd></div>
        </dl>
        <div className="mt-4">
          <SiteStatusActions siteId={id} status={String(site.status)} canDelete />
        </div>
      </Section>

      <Section title={`Páginas (${pages.length})`}>
        {pages.length === 0 ? <Empty text="Nenhuma página ainda." /> : (
          <div className={`${tableWrapCls} mb-4`}>
            <table className="w-full">
              <thead><tr><th className={thCls}>Página</th><th className={thCls}>Endereço</th><th className={thCls}>Status</th><th className={thCls}>Última edição</th><th className={thCls}>Editor</th></tr></thead>
              <tbody>
                {pages.map((page) => (
                  <tr key={page.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className={tdCls}>{str(page, "title")}{page.isHome ? " (início)" : ""}</td>
                    <td className={tdCls}>/{str(page, "slug")}</td>
                    <td className={tdCls}><Badge status={page.status} /></td>
                    <td className={tdCls}>{fmtDate(page.updatedAt)}</td>
                    <td className={tdCls}>
                      <Link href={`/editor/${site.id}/${page.id}`} className={`${linkCls} inline-flex items-center gap-1`}>
                        <Pencil className="h-3.5 w-3.5" /> Editar
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <PageCreateForm siteId={id} disabled={!pageLimit.allowed} reason={pageLimit.reason} />
      </Section>

      <Section title={`Mídia (${media.length})`}>
        {media.length === 0 ? <Empty text="Nenhum arquivo na biblioteca deste site." /> : (
          <ul className="mb-4 divide-y divide-slate-100 text-sm dark:divide-slate-800">
            {media.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>{mediaName(m)} <span className="text-slate-400">· {str(m, "mimeType", "type")}</span></span>
                <span className="text-slate-500">{fmtBytes(mediaBytes(m))} · {fmtDate(m.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
        <MediaUploadForm siteId={id} />
      </Section>

      <Section title="Domínio">
        {domains.length > 0 && (
          <ul className="mb-4 space-y-2 text-sm">
            {domains.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono">{str(d, "hostname")}</span>
                <span className="flex items-center gap-2 text-slate-500">
                  {str(d, "type") === "CUSTOM" ? "Domínio próprio" : "Subdomínio"}
                  <Badge status={d.status} />
                </span>
              </li>
            ))}
          </ul>
        )}
        {site.customDomain && <p className="mb-3 text-sm text-slate-600 dark:text-slate-300">
          Domínio próprio atual: <span className="font-mono">{str(site, "customDomain")}</span></p>}
        {domainLimit.allowed
          ? <DomainForm siteId={id} current={str(site, "customDomain", "domain")} />
          : <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
              {domainLimit.reason || "Domínio próprio não está disponível no seu plano. Faça upgrade para conectar seu domínio."}
            </p>}
      </Section>

      <Section title="Configurações">
        <SiteSettingsForm siteId={id} name={siteName(site)} slug={str(site, "slug")} />
      </Section>

      <Section title="Equipe">
        {team.length === 0 ? <Empty text="Nenhum membro na equipe." /> : (
          <ul className="mb-4 divide-y divide-slate-100 text-sm dark:divide-slate-800">
            {team.map((u) => (
              <li key={u.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>{str(u, "name") || str(u, "email")} <span className="text-slate-500">({str(u, "email")})</span></span>
                <span className="flex items-center gap-2 text-slate-500">
                  {str(u, "role") === "CUSTOMER_ADMIN" || str(u, "role") === "CLIENT_ADMIN"
                    ? "Administrador" : str(u, "role") === "VIEWER" ? "Leitor" : "Editor"}
                  {!u.acceptedAt && u.createdAt ? <Badge status="INVITED" /> : null}
                </span>
              </li>
            ))}
          </ul>
        )}
        <TeamInviteForm siteId={id} />
      </Section>

      <Section title={`Leads (${leads.length})`}>
        {leads.length === 0 ? <Empty text="Nenhum lead recebido pelo formulário do site ainda." /> : (
          <div className={tableWrapCls}>
            <table className="w-full">
              <thead><tr><th className={thCls}>Nome</th><th className={thCls}>Contato</th><th className={thCls}>Mensagem</th><th className={thCls}>Status</th><th className={thCls}>Recebido em</th></tr></thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={lead.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className={tdCls}>{str(lead, "name")}</td>
                    <td className={tdCls}>{str(lead, "email")}{lead.phone ? <><br />{str(lead, "phone")}</> : null}</td>
                    <td className={tdCls}>{str(lead, "message")}</td>
                    <td className={tdCls}><Badge status={lead.status ?? "NEW"} /></td>
                    <td className={tdCls}>{fmtDateTime(lead.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </>
  );
}
