import { notFound, redirect } from "next/navigation";
import Editor from "@/components/editor/Editor";
import { getSessionUser } from "@/lib/auth";
import {
  getDraftTree,
  loadStore,
  pageSeo,
  type EditorPage,
} from "@/lib/editor/page-access";

type Params = { params: Promise<{ siteId: string; pageId: string }> };

export const metadata = { title: "Editor de página | ToHub Sites" };

export default async function EditorPage({ params }: Params) {
  const { siteId, pageId } = await params;

  const user = await getSessionUser().catch(() => null);
  if (!user) redirect("/login");

  const store = loadStore();
  const site = store.sites?.find((s) => s.id === siteId);
  const page = store.pages?.find(
    (p) => p.id === pageId && p.siteId === siteId,
  ) as EditorPage | undefined;
  if (!site || !page) notFound();

  // Tenant: cliente só edita os próprios sites (admin edita qualquer um).
  if (user.role !== "SUPER_ADMIN" && site.customerId !== user.customerId) {
    notFound();
  }

  const seo = pageSeo(page, site);
  const media = (store.media ?? [])
    .filter((m) => m.siteId === site.id || m.customerId === site.customerId)
    .map((m) => ({ id: m.id, url: m.url, name: m.alt || m.fileName }));

  return (
    <Editor
      siteId={site.id}
      pageId={page.id}
      siteName={site.name}
      siteSlug={site.slug}
      pageTitle={page.title}
      pageDescription={page.seoDescription ?? site.description ?? ""}
      initialTree={getDraftTree(page)}
      initialSeo={{
        title: seo.title ?? "",
        description: seo.description ?? "",
        trackingId: seo.trackingId ?? "",
      }}
      media={media}
    />
  );
}
