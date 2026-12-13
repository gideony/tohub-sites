import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Script from "next/script";
import Renderer from "@/components/public/Renderer";
import { sanitizeTrackingId } from "@/lib/sanitize";
import {
  getDraftTree,
  getPublishedTree,
  loadStore,
  pageSeo,
  type EditorPage,
} from "@/lib/editor/page-access";
import type { Site } from "@/lib/demo-data";

type Params = { params: Promise<{ slug: string; path?: string[] }> };

const normalizeSlug = (s: string) =>
  s.trim().toLowerCase().replace(/^\/+|\/+$/g, "");

function resolve(slug: string, path?: string[]) {
  const store = loadStore();
  const site = store.sites?.find(
    (s) => normalizeSlug(s.slug) === normalizeSlug(slug),
  );
  if (!site) return null;
  if (site.status === "ARCHIVED") return null;

  // Cliente suspenso/cancelado: site sai do ar.
  const customer = store.customers?.find((c) => c.id === site.customerId);
  if (customer && (customer.status === "SUSPENDED" || customer.status === "CANCELED")) {
    return null;
  }

  const pages = (store.pages ?? []).filter(
    (p) => p.siteId === site.id,
  ) as EditorPage[];
  const wanted = normalizeSlug((path ?? []).join("/"));

  let page: EditorPage | undefined;
  if (!wanted) {
    page =
      pages.find((p) => p.isHome) ??
      pages.find((p) =>
        ["", "home", "inicio", "início", "index"].includes(normalizeSlug(p.slug ?? "")),
      ) ??
      pages[0];
  } else {
    page = pages.find((p) => normalizeSlug(p.slug ?? "") === wanted);
  }
  if (!page) return null;
  return { site: site as Site, page };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug, path } = await params;
  const found = resolve(slug, path);
  if (!found) return { title: "Página não encontrada" };
  const seo = pageSeo(found.page, found.site);
  return {
    title: seo.title,
    description: seo.description,
    openGraph: {
      title: seo.title,
      description: seo.description,
      type: "website",
      ...(seo.ogImage ? { images: [{ url: seo.ogImage }] } : {}),
    },
  };
}

/** Página pública do site do cliente. Sem autenticação. */
export default async function PublicSitePage({ params }: Params) {
  const { slug, path } = await params;
  const found = resolve(slug, path);
  if (!found) notFound();

  const { site, page } = found;
  const tree = getPublishedTree(page) ?? getDraftTree(page);
  const trackingId = sanitizeTrackingId(pageSeo(page, site).trackingId);

  return (
    <>
      {trackingId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${trackingId}`}
            strategy="afterInteractive"
          />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${trackingId}');`}
          </Script>
        </>
      )}
      <Renderer tree={tree} siteId={site.id} pageId={page.id} />
    </>
  );
}
