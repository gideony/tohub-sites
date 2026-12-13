import { NextResponse } from "next/server";
import { z } from "zod";
import { pageTreeSchema, validateTree } from "@/lib/editor/schema";
import {
  getDraftTree,
  nowIso,
  pageSeo,
  syncDraftTree,
} from "@/lib/editor/page-access";
import { requirePageAccess } from "@/lib/editor/page-auth";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const access = await requirePageAccess(id);
  if (!access.ok) return access.response;
  return NextResponse.json({
    page: {
      ...access.page,
      draftTree: getDraftTree(access.page),
      seo: pageSeo(access.page, access.site),
    },
    site: access.site,
  });
}

const putSchema = z.object({
  draftTree: pageTreeSchema.optional(),
  tree: pageTreeSchema.optional(),
  title: z.string().max(200).optional(),
  description: z.string().max(500).optional(),
  seo: z
    .object({
      title: z.string().max(200).optional(),
      description: z.string().max(500).optional(),
      trackingId: z.string().max(64).optional(),
      ogImage: z.string().max(2048).optional(),
    })
    .passthrough()
    .optional(),
});

/** Autosave do editor: grava draftTree (+ título/descrição/SEO). */
export async function PUT(req: Request, { params }: Params) {
  const { id } = await params;
  const access = await requirePageAccess(id, { write: true });
  if (!access.ok) return access.response;

  const body = await req.json().catch(() => null);
  const parsed = putSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const treeInput = parsed.data.draftTree ?? parsed.data.tree;
  if (treeInput) {
    const valid = validateTree(treeInput);
    if (!valid.ok) {
      return NextResponse.json(
        { error: "Árvore de página inválida.", issues: valid.errors },
        { status: 400 },
      );
    }
    syncDraftTree(access.page, valid.tree);
  }
  if (parsed.data.title !== undefined) access.page.title = parsed.data.title;
  if (parsed.data.description !== undefined) {
    access.page.description = parsed.data.description;
    access.page.seoDescription = parsed.data.description;
  }
  if (parsed.data.seo) {
    access.page.seo = { ...(access.page.seo ?? {}), ...parsed.data.seo };
    if (parsed.data.seo.title !== undefined) {
      access.page.seoTitle = parsed.data.seo.title;
    }
    if (parsed.data.seo.description !== undefined) {
      access.page.seoDescription = parsed.data.seo.description;
    }
    if (parsed.data.seo.trackingId !== undefined && access.site) {
      access.site.trackingId = parsed.data.seo.trackingId;
    }
  }
  access.page.updatedAt = nowIso();

  return NextResponse.json({
    ok: true,
    page: { ...access.page, draftTree: getDraftTree(access.page) },
    savedAt: access.page.updatedAt,
  });
}
