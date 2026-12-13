import { NextResponse } from "next/server";
import { addAuditLog, uid } from "@/lib/demo-data";
import { validateTree } from "@/lib/editor/schema";
import {
  clone,
  ensureVersions,
  getDraftTree,
  nowIso,
  syncDraftTree,
} from "@/lib/editor/page-access";
import { requirePageAccess } from "@/lib/editor/page-auth";

type Params = { params: Promise<{ id: string }> };

/** Publica o rascunho: draftTree -> publishedTree e registra uma versão. */
export async function POST(_req: Request, { params }: Params) {
  const { id } = await params;
  const access = await requirePageAccess(id, { write: true });
  if (!access.ok) return access.response;

  const draft = getDraftTree(access.page);
  const valid = validateTree(draft);
  if (!valid.ok) {
    return NextResponse.json(
      { error: "O rascunho está inválido e não pode ser publicado.", issues: valid.errors },
      { status: 400 },
    );
  }

  const publishedAt = nowIso();
  syncDraftTree(access.page, valid.tree);
  access.page.publishedTree = clone(valid.tree);
  access.page.status = "PUBLISHED";
  access.page.publishedAt = publishedAt;
  access.page.updatedAt = publishedAt;
  if (access.site) {
    access.site.status = "PUBLISHED";
    access.site.publishedAt = publishedAt;
    access.site.updatedAt = publishedAt;
  }

  const versionId = uid("version");
  ensureVersions(access.store).push({
    id: versionId,
    pageId: access.page.id,
    siteId: access.page.siteId,
    tree: clone(valid.tree),
    label: "Publicação",
    createdAt: publishedAt,
  });

  addAuditLog({
    actorId: access.user.id,
    actorEmail: access.user.email,
    customerId: access.site?.customerId,
    siteId: access.page.siteId,
    action: "page.published",
    entity: "Page",
    entityId: access.page.id,
  });

  return NextResponse.json({
    ok: true,
    publishedAt,
    versionId,
    page: { ...access.page, draftTree: valid.tree },
  });
}
