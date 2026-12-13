# ToHub Sites

Plataforma SaaS **white-label de criacao de sites multi-tenant** da ToHub:
super admin gerencia clientes e planos; cada cliente tem painel proprio,
sites com editor visual por blocos, paginas, midia, leads e equipe.
Sites publicados respondem em `<slug>.tohub.com.br` (e, nos planos
superiores, em dominio proprio).

UI em pt-BR, tema claro/escuro, titulos em Sora, destaque azul ToHub
`#2563eb` -> ciano `#06b6d4`.

## Stack

- Next.js 15.5 (App Router) + React 19 + TypeScript estrito
- Tailwind CSS v4 (`@tailwindcss/postcss`), tokens CSS claro/escuro
- NextAuth 4 (credentials, JWT) com papeis `SUPER_ADMIN`, `CUSTOMER_ADMIN`, `EDITOR`, `VIEWER`
- Prisma 6 + PostgreSQL (producao)
- bcryptjs, zod, zustand + immer, @dnd-kit, lucide-react, clsx
- Storage S3 compativel (MinIO local / S3) via assinatura SigV4, sem SDK

## Arquitetura

```
src/
  app/
    layout.tsx          fontes Sora+Inter, tema (script anti-flash)
    page.tsx            landing da plataforma
    login/page.tsx      login (credenciais demo visiveis)
    api/auth/           NextAuth
    admin/              painel do super admin      (modulo proprio)
    cliente/            painel do cliente          (modulo proprio)
    editor/             editor visual de paginas   (modulo proprio)
    sites/[slug]/       renderizacao publica dos sites
  components/
    shell.tsx           sidebar/topbar reutilizavel dos paineis
    theme-toggle.tsx    alternador claro/escuro
    editor/             componentes do editor      (modulo proprio)
  lib/
    auth.ts             NextAuth: authOptions, getSessionUser, usuarios demo
    brand.ts            marca da plataforma (white-label)
    demo-data.ts        store demo em memoria + tipos do dominio
    plan-limits.ts      limites de plano { ok, message }
    prisma.ts           cliente Prisma preguicoso (singleton)
    sanitize.ts         sanitizeHtml / sanitizeTrackingId / slugs
    storage.ts          upload S3/MinIO ou mock demo
    utils.ts            cn, formatBRL (centavos), datas, slugify
  middleware.ts         subdominio -> /sites/<slug>; protege /admin /cliente /editor
prisma/
  schema.prisma         modelos multi-tenant (tenant_id / site_id)
  migrations/           migration inicial
  seed.ts               planos, 5 clientes, usuarios demo, sites, marca
public/brand/           logos SVG da ToHub (branca, preta, simbolo)
```

### Multi-tenancy

- `Customer` e o tenant. Modelos escopados carregam `customerId`
  (coluna `tenant_id`) e, quando aplicavel, `siteId` (coluna `site_id`).
- `Site.slug` e unico globalmente (vira o subdominio);
  `Page.slug` e unico por site (`@@unique([siteId, slug])`).
- O middleware reescreve `<slug>.<dominio-raiz>` para `/sites/<slug>`,
  ignorando subdominios reservados (`www`, `painel`, `app`, `admin`, ...)
  e `localhost` (em dev, `<slug>.localhost:3000` tambem funciona).
- A autorizacao fina (papel + tenant) deve ser feita nas paginas/APIs com
  `getSessionUser()` de `src/lib/auth.ts`; o middleware so barra quem nao
  tem sessao.

### Dois runtimes: demo em memoria x producao com Prisma

| | Demo (padrao, sem `DATABASE_URL`) | Producao (com `DATABASE_URL`) |
|---|---|---|
| Dados | Store em memoria (`getStore()`), seed embutido | PostgreSQL via Prisma |
| Persistencia | **Nenhuma** — reiniciar apaga tudo | Banco de dados |
| Login | Usuarios demo (bcrypt) | Usuarios do banco; demo so se o e-mail nao existir no banco |
| Upload | Mock (`/uploads/<key>`, `demo: true`) | S3/MinIO se configurado |

O schema Prisma ja esta pronto para producao (modelos `User`, `Customer`,
`Plan`, `Subscription`, `Invoice`, `Site`, `Domain`, `Page`, `PageVersion`,
`MediaAsset`, `Lead`, `TeamMember`, `AuditLog`, `PlatformBrand`), mas as
telas do MVP leem do store demo. Migrar uma tela = trocar `getStore()` por
consultas Prisma mantendo os mesmos tipos de `src/lib/demo-data.ts`.

## Como rodar

### Local (demo, sem banco)

```bash
npm install
cp .env.example .env   # ajuste NEXTAUTH_SECRET
npm run dev            # http://localhost:3000
```

Sem `DATABASE_URL` valida, tudo roda em memoria com os dados de exemplo.

### Local com banco (Postgres + MinIO via Docker)

```bash
docker compose up -d postgres minio minio-init
cp .env.example .env
npm install
npm run db:migrate     # aplica as migrations
npm run db:seed        # planos, clientes, usuarios demo, sites
npm run dev
```

### Docker completo (app + Postgres + MinIO)

```bash
docker compose up --build
# app:        http://localhost:3000
# MinIO:      http://localhost:9001 (minioadmin / minioadmin)
# Postgres:   localhost:5432 (tohub / tohub / tohub_sites)
```

> As credenciais do `docker-compose.yml` e do `.env.example` sao apenas de
> desenvolvimento local. Troque todas em producao.

### Ver o banco visualmente (Prisma Studio)

Sem linha de codigo para consultar: com o banco local rodando e
`DATABASE_URL` valida no `.env`, abra a interface visual das tabelas:

```bash
npm run db:studio      # http://localhost:5555
```

No navegador voce ve e edita clientes, sites, paginas, leads e as demais
tabelas como planilha. No modo demo (sem `DATABASE_URL`) nao ha banco para
abrir, porque os dados ficam em memoria. Com Supabase, a alternativa visual
e o Table Editor no painel do Supabase.

### Scripts

| Script | O que faz |
|---|---|
| `npm run dev` | Next em modo desenvolvimento |
| `npm run build` | `prisma generate` + build de producao (standalone) |
| `npm run start` | Sobe o build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest |
| `npm run db:generate` | Gera o Prisma Client |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:seed` | Seed de demonstracao (`prisma/seed.ts`) |
| `npm run db:studio` | Prisma Studio visual em `http://localhost:5555` |

## Variaveis de ambiente

Veja `.env.example` (sem segredos reais). Resumo:

| Variavel | Obrigatoria | Descricao |
|---|---|---|
| `NEXTAUTH_URL` | producao | URL publica do painel |
| `NEXTAUTH_SECRET` | producao | Segredo do JWT (`openssl rand -base64 32`) |
| `NEXT_PUBLIC_ROOT_DOMAIN` | nao | Dominio-raiz dos subdominios (padrao `tohub.com.br`) |
| `NEXT_PUBLIC_APP_URL` | nao | URL publica do app |
| `DATABASE_URL` | nao (demo) | PostgreSQL; sem ela, runtime em memoria |
| `S3_ENDPOINT` / `S3_BUCKET` / `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | nao (demo) | Storage S3/MinIO; sem elas, upload e mock |
| `S3_REGION` / `S3_PUBLIC_URL` / `S3_FORCE_PATH_STYLE` | nao | Ajustes do storage (MinIO usa path-style) |

## Acesso de demonstracao

Senhas **apenas de demo**, documentadas de proposito (tambem aparecem na
tela de login e no seed). Nunca use em producao.

| Papel | E-mail | Senha | Area |
|---|---|---|---|
| Super admin | `admin@tohub.com.br` | `admin123` | `/admin` |
| Cliente | `cliente@exemplo.com.br` | `cliente123` | `/cliente` |
| Editor | `editor@exemplo.com.br` | `editor123` | `/cliente` |

Planos de exemplo: **Starter** R$ 49/mes (1 site, 5 paginas/site, 200 MB),
**Pro** R$ 99/mes (3 sites, 20 paginas/site, 1 GB, dominio proprio) e
**Business** R$ 199/mes (10 sites, 100 paginas/site, 5 GB, white-label).
Precos sao guardados em centavos (`priceCents`); formate com `formatBRL`.

## Decisoes

- **Demo primeiro, banco pronto:** o MVP roda sem infraestrutura (store em
  memoria) para demonstracao imediata, com schema/migration/seed Prisma
  prontos para ligar o Postgres sem redesenhar o dominio.
- **Tipos compartilhados:** `src/lib/demo-data.ts` exporta os tipos do
  dominio (`Plan`, `Customer`, `Site`, `PageRecord`, `Lead`, `MediaAsset`,
  `AuditEntry`, `Subscription`, ...) espelhando o schema Prisma.
- **Limites de plano sem excecao:** `plan-limits.ts` retorna
  `{ ok, message }` em pt-BR, pronto para exibir na UI.
- **Sem SDK de storage:** upload S3/MinIO com SigV4 via `fetch`
  (`src/lib/storage.ts`), mock transparente quando nao configurado.
- **Marca em SVG:** logos versionadas em `public/brand/*.svg`
  (branca p/ fundo escuro, preta p/ fundo claro, simbolo). **PNGs sao
  omitidos de proposito** do repositorio (`.gitignore` cobre
  `public/brand/*.png`); gere a partir do SVG se precisar.
- **Tema por classe:** `dark` no `<html>`, persistido em `localStorage`
  (`tohub-theme`), com script anti-flash no layout raiz.

## Limitacoes honestas (estado atual)

- **Runtime demo em memoria:** sem `DATABASE_URL`, nada persiste entre
  reinicios/instancias e nao ha isolamento real entre tenants alem dos
  filtros por `customerId` no codigo. Nao use assim em producao.
- **Cobranca mock:** `Subscription`/`Invoice` existem no modelo e no seed,
  mas nao ha integracao com gateway de pagamento (Pix/cartao/boleto),
  webhooks, dunning ou emissao de nota. `provider: "mock"`.
- **Dominio proprio e SSL fora de escopo:** o modelo `Domain` e o
  middleware de subdominio existem, mas verificacao DNS, provisionamento
  de certificado e roteamento de dominios de clientes nao estao
  implementados — dependem da infraestrutura de producao (proxy/DNS).
- **Sanitizacao basica:** `sanitizeHtml` remove script/handlers/`javascript:`
  com regex, suficiente para o MVP. Antes de aceitar HTML arbitrario de
  clientes, adote uma biblioteca dedicada com allowlist (ex.: sanitize-html).
- **Auth demo:** os usuarios demo continuam aceitos mesmo com banco, se o
  e-mail nao existir no banco. Desative isso (e troque as senhas do seed)
  antes de qualquer deploy publico.
- **Upload demo:** sem S3 configurado, nenhum arquivo e gravado de verdade.

### Papéis

Os papéis do protótipo são `SUPER_ADMIN` (dono da plataforma),
`CUSTOMER_ADMIN` (equivalente a `CLIENT_OWNER`), `EDITOR` (equivalente a
`CLIENT_EDITOR`) e `VIEWER` (somente leitura). O isolamento é sempre por
`customerId` (tenant) nas APIs e nas páginas do cliente/editor.
