import {
  getStore,
  type BlockNode,
  type DemoStore,
  type PageRecord,
  type Site,
} from "@/lib/demo-data";
import {
  createNode,
  validateTree,
  type PageNode,
  type PageTree,
} from "./schema";

/**
 * Ponte entre o store demo e o editor.
 *
 * O PageRecord do store guarda `tree: BlockNode[]` (blocos legados do
 * seed: hero/features/text/cta/contact-form, sem estilo) e SEO em
 * seoTitle/seoDescription. O editor trabalha com PageTree
 * (draftTree/publishedTree + seo). Este módulo converte nos dois
 * sentidos e mantém os dois formatos sincronizados, para as telas de
 * admin/cliente continuarem enxergando a página.
 */

export type EditorPage = PageRecord & {
  draftTree?: PageTree;
  publishedTree?: PageTree | null;
  description?: string;
  seo?: {
    title?: string;
    description?: string;
    trackingId?: string;
    ogImage?: string;
  };
};

export interface PageVersion {
  id: string;
  pageId: string;
  siteId?: string;
  tree: PageTree;
  label?: string;
  createdAt: string;
}

export type EditorStore = DemoStore & { versions?: PageVersion[] };

export function loadStore(): EditorStore {
  return getStore() as EditorStore;
}

export const nowIso = () => new Date().toISOString();
export const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/* ------------------------------------------------------------------ */
/* Conversão legado BlockNode[] -> PageTree                            */
/* ------------------------------------------------------------------ */

const s = (v: unknown, fb = "") => (typeof v === "string" ? v : fb);

function sectionWith(children: PageNode[], background?: string): PageNode {
  const section = createNode("section");
  if (background) section.style.desktop.backgroundColor = background;
  const container = createNode("container");
  container.children = children;
  section.children = [container];
  return section;
}

function legacyBlockToNode(block: BlockNode): PageNode {
  const p = block.props ?? {};
  switch (block.type) {
    case "hero": {
      const heading = createNode("heading");
      heading.props = { text: s(p.title, "Bem-vindo"), level: 1 };
      heading.style.desktop = {
        ...heading.style.desktop,
        fontSize: 44,
        textAlign: "center",
      };
      const text = createNode("text");
      text.props = { text: s(p.subtitle) };
      text.style.desktop = { ...text.style.desktop, textAlign: "center", fontSize: 19 };
      const button = createNode("button");
      button.props = { text: s(p.ctaLabel, "Fale conosco"), href: s(p.ctaHref, "#contato") };
      const wrap = createNode("container");
      wrap.style.desktop = { textAlign: "center" };
      wrap.children = [button];
      return sectionWith([heading, text, wrap], "#eff6ff");
    }
    case "features": {
      const heading = createNode("heading");
      heading.props = { text: s(p.title, "Diferenciais"), level: 2 };
      heading.style.desktop = { ...heading.style.desktop, textAlign: "center" };
      const items = Array.isArray(p.items)
        ? (p.items as { title?: string; text?: string }[])
        : [];
      const columns = createNode("columns");
      columns.props = { columns: Math.max(1, items.length), gap: 24 };
      columns.children = items.map((item) => {
        const card = createNode("container");
        card.style.desktop = {
          backgroundColor: "#ffffff",
          borderRadius: 16,
          padding: 28,
          width: "100%",
          boxShadow: "0 8px 24px rgba(15,23,42,0.06)",
        };
        const icon = createNode("icon");
        const h = createNode("heading");
        h.props = { text: s(item.title), level: 3 };
        h.style.desktop = { ...h.style.desktop, fontSize: 20, marginBottom: 8 };
        const t = createNode("text");
        t.props = { text: s(item.text) };
        t.style.desktop = { ...t.style.desktop, fontSize: 15, marginBottom: 0 };
        card.children = [icon, h, t];
        return card;
      });
      return sectionWith([heading, columns], "#f8fafc");
    }
    case "cta": {
      const heading = createNode("heading");
      heading.props = { text: s(p.title, "Pronto para começar?"), level: 2 };
      heading.style.desktop = {
        ...heading.style.desktop,
        color: "#ffffff",
        textAlign: "center",
      };
      const text = createNode("text");
      text.props = { text: s(p.subtitle) };
      text.style.desktop = {
        ...text.style.desktop,
        color: "#dbeafe",
        textAlign: "center",
      };
      const button = createNode("button");
      button.props = { text: s(p.ctaLabel, "Fale conosco"), href: s(p.ctaHref, "#contato") };
      button.style.desktop = {
        ...button.style.desktop,
        backgroundColor: "#ffffff",
        color: "#2563eb",
      };
      const wrap = createNode("container");
      wrap.style.desktop = { textAlign: "center" };
      wrap.children = [button];
      const section = sectionWith([heading, text, wrap], "#2563eb");
      section.props = { anchor: "contato" };
      return section;
    }
    case "contact-form":
    case "form": {
      const form = createNode("form");
      form.props = {
        ...form.props,
        title: s(p.title, "Envie uma mensagem"),
        buttonText: s(p.buttonLabel, s(p.buttonText, "Enviar")),
      };
      const section = sectionWith([form], "#f8fafc");
      section.props = { anchor: "contato" };
      return section;
    }
    case "text": {
      const children: PageNode[] = [];
      if (s(p.title)) {
        const heading = createNode("heading");
        heading.props = { text: s(p.title), level: 2 };
        children.push(heading);
      }
      const text = createNode("text");
      text.props = { text: s(p.body, s(p.text)) };
      children.push(text);
      return sectionWith(children);
    }
    default: {
      // Bloco desconhecido: preserva o texto que houver, sem quebrar a página.
      const text = createNode("text");
      text.props = {
        text: s(p.text, s(p.body, s(p.title, `Bloco ${block.type}`))),
      };
      return sectionWith([text]);
    }
  }
}

/** Árvore de rascunho da página, convertendo o formato legado se preciso. */
export function getDraftTree(page: EditorPage): PageTree {
  if (page.draftTree) {
    const valid = validateTree(page.draftTree);
    if (valid.ok) return valid.tree;
  }
  if (Array.isArray(page.tree) && page.tree.length) {
    // Já pode ser PageNode[] (sincronizado pelo autosave).
    const asPageTree = validateTree({ schemaVersion: 1, root: page.tree });
    if (asPageTree.ok) return asPageTree.tree;
    return {
      schemaVersion: 1,
      root: (page.tree as BlockNode[]).map(legacyBlockToNode),
    };
  }
  return { schemaVersion: 1, root: [] };
}

export function getPublishedTree(page: EditorPage): PageTree | null {
  if (page.publishedTree) {
    const valid = validateTree(page.publishedTree);
    if (valid.ok) return valid.tree;
  }
  return null;
}

/** Grava a árvore do editor mantendo o `tree` legado sincronizado. */
export function syncDraftTree(page: EditorPage, tree: PageTree) {
  page.draftTree = clone(tree);
  page.tree = clone(tree.root) as unknown as BlockNode[];
  page.updatedAt = nowIso();
}

export function pageSeo(page: EditorPage, site?: Site | null) {
  return {
    title: page.seo?.title || page.seoTitle || page.title || site?.seoTitle || site?.name || "Site",
    description:
      page.seo?.description || page.seoDescription || page.description || site?.seoDescription || site?.description,
    ogImage: page.seo?.ogImage,
    trackingId: page.seo?.trackingId || site?.trackingId,
  };
}

/** Garante o array de versões no store (cria se ainda não existir). */
export function ensureVersions(store: EditorStore): PageVersion[] {
  if (!Array.isArray(store.versions)) store.versions = [];
  return store.versions;
}
