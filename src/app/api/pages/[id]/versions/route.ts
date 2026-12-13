import { NextResponse } from "next/server";
import { z } from "zod";
import { addAuditLog } from "@/lib/demo-data";
import { validateTree } from "@/lib/editor/schema";
import {
  ensureVersions,
  getDraftTree,
  syncDraftTree,
} from "@/lib/editor/page-access";
import { requirePageAccess } from "@/lib/editor/page-auth";

type Params = { params: Promise<{ id: string }> };

/** Lista as versões da página (mais recentes primeiro). */
export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const access = await requirePageAccess(id);
  if (!access.ok) return access.response;

  const versions = ensureVersions(access.store)
    .filter((v) => v.pageId === id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(({ id: vid, pageId, label, createdAt }) => ({ id: vid, pageId, label, createdAt }));

  return NextResponse.json({ versions });
}

const restoreSchema = z.object({ versionId: z.string().min(1) });

/** Restaura uma versão para o rascunho (não publica automaticamente). */
export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  const access = await requirePageAccess(id, { write: true });
  if (!access.ok) return access.response;

  const parsed = restoreSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Informe versionId." }, { status: 400 });
  }

  const version = ensureVersions(access.store).find(
    (v) => v.id === parsed.data.versionId && v.pageId === id,
  );
  if (!version) {
    return NextResponse.json({ error: "Versão não encontrada." }, { status: 404 });
  }

  const valid = validateTree(version.tree);
  if (!valid.ok) {
    return NextResponse.json(
      { error: "A versão salva está inválida.", issues: valid.errors },
      { status: 400 },
    );
  }

  syncDraftTree(access.page, valid.tree);
  addAuditLog({
    actorId: access.user.id,
    actorEmail: access.user.email,
    customerId: access.site?.customerId,
    siteId: access.page.siteId,
    action: "page.version_restored",
    entity: "Page",
    entityId: access.page.id,
    metadata: { versionId: version.id },
  });

  return NextResponse.json({
    ok: true,
    page: { ...access.page, draftTree: getDraftTree(access.page) },
  });
}
