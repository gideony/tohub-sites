import { NextResponse } from "next/server";
import { getSessionUser, type SessionUser } from "@/lib/auth";
import type { Site } from "@/lib/demo-data";
import {
  loadStore,
  type EditorPage,
  type EditorStore,
} from "./page-access";

/**
 * Autenticação + tenant + role para as rotas /api/pages/[id]*.
 * Separado de page-access para a página pública não arrastar a
 * cadeia de auth (next-auth/prisma) para o bundle/render público.
 */

export type AccessResult =
  | {
      ok: true;
      store: EditorStore;
      page: EditorPage;
      site: Site | null;
      user: SessionUser;
    }
  | { ok: false; response: NextResponse };

export async function requirePageAccess(
  pageId: string,
  opts: { write?: boolean } = {},
): Promise<AccessResult> {
  const user = await getSessionUser();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Não autenticado." }, { status: 401 }),
    };
  }

  const store = loadStore();
  const page = store.pages?.find((p) => p.id === pageId) as EditorPage | undefined;
  if (!page) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Página não encontrada." }, { status: 404 }),
    };
  }
  const site = store.sites?.find((x) => x.id === page.siteId) ?? null;

  if (user.role !== "SUPER_ADMIN") {
    if (!user.customerId || (site && site.customerId !== user.customerId)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Você não tem acesso a esta página." },
          { status: 403 },
        ),
      };
    }
  }
  if (opts.write && user.role === "VIEWER") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Seu perfil é somente leitura." },
        { status: 403 },
      ),
    };
  }

  return { ok: true, store, page, site, user };
}
