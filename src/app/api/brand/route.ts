import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, readJson, requireAdmin, store, zodError } from "@/components/panels/server";
import { PLATFORM_BRAND } from "@/lib/brand";

const color = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida (use #RRGGBB).");
const schema = z.object({
  name: z.string().trim().min(2).optional(),
  companyName: z.string().trim().min(2).optional(),
  logoLight: z.string().trim().max(2000).optional(),
  logoDark: z.string().trim().max(2000).optional(),
  symbol: z.string().trim().max(2000).optional(),
  primaryColor: color.optional(),
  accentColor: color.optional(),
  rootDomain: z.string().trim().toLowerCase()
    .regex(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/, "Domínio raiz inválido.").optional(),
  supportEmail: z.string().trim().email("E-mail inválido.").optional().or(z.literal("")),
}).refine((d) => Object.keys(d).length > 0, { message: "Nada para atualizar." });

// PATCH /api/brand — marca da plataforma (PlatformBrandConfig), só SUPER_ADMIN.
export async function PATCH(req: Request) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return zodError(parsed.error);
  const s = store();
  if (!s.brand || typeof s.brand !== "object") s.brand = { ...PLATFORM_BRAND };
  Object.assign(s.brand, parsed.data);
  audit(s, auth.user, "brand.update", "PlatformBrand", "default",
    `Marca atualizada: ${Object.keys(parsed.data).join(", ")}.`);
  return NextResponse.json({ ok: true, brand: s.brand });
}
