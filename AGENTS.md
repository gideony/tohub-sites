# AGENTS.md — ToHub Sites

Guia para agentes e desenvolvedores trabalhando neste repositorio.

## O que e

SaaS white-label criador de sites multi-tenant (ToHub). UI pt-BR,
tema claro/escuro, Sora nos titulos, destaque `#2563eb` -> `#06b6d4`.
**Sem gradiente roxo. Sem emojis decorativos na UI.**

## Fronteiras de modulo

- Fundacao: `package.json`, configs, `prisma/`, `src/lib/`, `src/middleware.ts`,
  `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/login/`,
  `src/app/api/auth/`, `src/components/shell.tsx`, `src/components/theme-toggle.tsx`.
- Modulos de produto (donos proprios, nao mexer sem combinar):
  `src/app/admin/`, `src/app/cliente/`, `src/app/editor/`,
  `src/components/editor/`, `src/app/sites/`.

## Contratos da fundacao (nao quebrar sem avisar)

- `src/lib/demo-data.ts`: tipos `Plan`, `Customer`, `Site`, `PageRecord`,
  `Lead`, `MediaAsset`, `AuditEntry`, `Subscription`, `Invoice`, `Domain`,
  `TeamMember`, `BlockNode`, `Role` e afins; `getStore()`, `resetStore()`,
  `uid(prefix)`, `addAuditLog(entry)`. Datas sao strings ISO.
  Precos em centavos (`priceCents`).
- `src/lib/auth.ts`: `authOptions`, `getSessionUser()` ->
  `{ id, name, email, role, customerId } | null`, `requireSessionUser()`,
  `homeForRole(role)`, `DEMO_CREDENTIALS`. Sessao JWT; `role` e
  `customerId` viajam no token.
- `src/lib/plan-limits.ts`: `canCreateSite/canCreatePage/canUpload/
  canAddTeamMember/canUseCustomDomain/canUseWhiteLabel(plan, ...)` e
  aliases `assert*`, todos retornando `{ ok: boolean, message: string }`.
  `canUpload(plan, usedStorageMb, incomingBytes?)`.
- `src/lib/brand.ts`: `PLATFORM_BRAND`, `getBrand(overrides?)`,
  `sitePublicUrl(slug)`. Logos: `/brand/tohub-preta.svg` (fundo claro),
  `/brand/tohub-branca.svg` (fundo escuro), `/brand/tohub-simbolo.svg`.
- `src/lib/sanitize.ts`: `sanitizeHtml`, `escapeHtml`,
  `sanitizeTrackingId`, `sanitizeSlug`, `isReservedSlug`.
- `src/lib/storage.ts`: `uploadFile({ key, body, contentType })` ->
  `{ key, url, sizeBytes, demo }`, `deleteFile(key)`, `getPublicUrl(key)`,
  `isStorageConfigured()`.
- `src/lib/prisma.ts`: `prisma` (proxy preguicoso), `getPrisma()`,
  `isDatabaseConfigured()`. **Nunca** consulte o Prisma sem checar
  `isDatabaseConfigured()` — sem `DATABASE_URL` o runtime e demo.
- `src/lib/utils.ts`: `cn`, `formatBRL(centavos)`, `formatDate`,
  `formatDateTime`, `slugify`, `formatBytes`.
- `src/components/shell.tsx`: `<Shell title description nav user actions>`
  com `nav: { label, href, icon?, badge? }[]` e
  `user: { name, email, role? }`.
- `src/components/theme-toggle.tsx`: `<ThemeToggle />` (classe `dark` no
  `<html>`, chave `tohub-theme` no localStorage).

## Convencoes

- TypeScript estrito; alias `@/*` -> `src/*`.
- Tailwind v4: tokens em `src/app/globals.css` (`bg-background`,
  `bg-surface`, `text-muted`, `border-border`, `bg-primary`, `text-accent`,
  `font-display`...). Prefira os tokens a cores soltas.
- Toda query/acao de cliente filtra por `customerId` (tenant) e, quando
  aplicavel, `siteId`. Registre mutacoes relevantes com `addAuditLog`.
- Valide entrada de API com zod; sanitize HTML com `sanitizeHtml` e IDs de
  rastreamento com `sanitizeTrackingId` antes de renderizar.
- Slugs: `sanitizeSlug` + `isReservedSlug`; slug de site e unico global,
  slug de pagina e unico por site.
- Senhas demo (`admin123` etc.) sao so de demonstracao — nunca promova
  para producao nem adicione segredos reais ao repositorio.
- Logos apenas em SVG em `public/brand/`; PNGs ficam fora do repo.

## Verificacao

```bash
npm run typecheck
npm test
npm run build
```

Sem `DATABASE_URL`, o app deve subir em modo demo (landing, login e
paineis com dados de exemplo).
