import { PLATFORM_BRAND, type PlatformBrandConfig } from "./brand";

/**
 * Runtime demo em memoria.
 *
 * Sem `DATABASE_URL`, a aplicacao roda sobre este store (singleton em
 * `globalThis`, sobrevive ao hot-reload do Next em dev). Os dados NAO
 * persistem entre reinicios nem entre instancias — e uma demonstracao.
 * Com `DATABASE_URL`, o caminho de producao e o Prisma (prisma/schema.prisma)
 * com os mesmos conceitos; os tipos abaixo espelham os modelos do schema.
 *
 * Datas sao strings ISO para serem serializaveis (Server -> Client Components).
 */

export type Role = "SUPER_ADMIN" | "CUSTOMER_ADMIN" | "EDITOR" | "VIEWER";
export type CustomerStatus = "TRIAL" | "ACTIVE" | "PAST_DUE" | "SUSPENDED" | "CANCELED";
export type SubscriptionStatus = "TRIALING" | "ACTIVE" | "PAST_DUE" | "CANCELED" | "EXPIRED";
export type InvoiceStatus = "DRAFT" | "OPEN" | "PAID" | "VOID" | "UNCOLLECTIBLE";
export type SiteStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type PageStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type LeadStatus = "NEW" | "CONTACTED" | "QUALIFIED" | "CONVERTED" | "ARCHIVED";

/** No da arvore de blocos de uma pagina (formato consumido pelo editor). */
export interface BlockNode {
  id: string;
  type: string;
  props: Record<string, unknown>;
  children: BlockNode[];
}

export interface Plan {
  id: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  currency: string;
  interval: "month" | "year";
  maxSites: number;
  maxPagesPerSite: number;
  maxStorageMb: number;
  maxTeamMembers: number;
  customDomain: boolean;
  whiteLabel: boolean;
  features: string[];
  isActive: boolean;
  sortOrder: number;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  document?: string;
  phone?: string;
  status: CustomerStatus;
  planId: string;
  createdAt: string;
}

export interface Subscription {
  id: string;
  customerId: string;
  planId: string;
  status: SubscriptionStatus;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
}

export interface Invoice {
  id: string;
  customerId: string;
  subscriptionId?: string;
  status: InvoiceStatus;
  amountCents: number;
  description: string;
  dueAt: string;
  paidAt?: string;
  provider: string;
}

export interface Site {
  id: string;
  customerId: string;
  name: string;
  slug: string;
  status: SiteStatus;
  template: string;
  description?: string;
  logoUrl?: string;
  faviconUrl?: string;
  primaryColor: string;
  accentColor: string;
  seoTitle?: string;
  seoDescription?: string;
  trackingId?: string;
  customDomain?: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface Domain {
  id: string;
  siteId: string;
  hostname: string;
  type: "SUBDOMAIN" | "CUSTOM";
  status: "PENDING" | "VERIFYING" | "ACTIVE" | "ERROR" | "DISABLED";
  isPrimary: boolean;
  sslStatus: string;
}

export interface PageRecord {
  id: string;
  siteId: string;
  title: string;
  slug: string;
  status: PageStatus;
  seoTitle?: string;
  seoDescription?: string;
  tree: BlockNode[];
  sortOrder: number;
  isHome: boolean;
  showInMenu: boolean;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface Lead {
  id: string;
  customerId: string;
  siteId: string;
  pageId?: string;
  name: string;
  email?: string;
  phone?: string;
  message?: string;
  source: string;
  status: LeadStatus;
  createdAt: string;
}

export interface MediaAsset {
  id: string;
  customerId: string;
  siteId?: string;
  fileName: string;
  storageKey: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  alt?: string;
  createdAt: string;
}

export interface TeamMember {
  id: string;
  customerId: string;
  userId?: string;
  email: string;
  name?: string;
  role: Role;
  acceptedAt?: string;
  createdAt: string;
}

/** Usuario demo (sem hash de senha; autenticacao vive em src/lib/auth.ts). */
export interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: Role;
  customerId: string | null;
  createdAt: string;
}

/** Versao salva da arvore de uma pagina (historico do editor). */
export interface PageVersionRecord {
  id: string;
  pageId: string;
  version: number;
  tree: BlockNode[];
  note?: string;
  createdBy?: string;
  createdAt: string;
}

export interface AuditEntry {
  id: string;
  actorId?: string;
  actorEmail?: string;
  customerId?: string;
  siteId?: string;
  action: string;
  entity: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface DemoStore {
  users: UserRecord[];
  plans: Plan[];
  customers: Customer[];
  subscriptions: Subscription[];
  invoices: Invoice[];
  sites: Site[];
  domains: Domain[];
  pages: PageRecord[];
  versions: PageVersionRecord[];
  leads: Lead[];
  media: MediaAsset[];
  teamMembers: TeamMember[];
  auditLog: AuditEntry[];
  brand: PlatformBrandConfig;
}

/** Gera um id unico com prefixo legivel. Ex.: uid("site") -> "site_lx3k9a2b". */
export function uid(prefix = "id"): string {
  const random = Math.random().toString(36).slice(2, 10);
  const time = Date.now().toString(36);
  return `${prefix}_${time}${random}`;
}

const now = "2026-12-13T12:00:00.000Z";
const periodEnd = "2027-01-13T12:00:00.000Z";

function exampleTree(siteName: string): BlockNode[] {
  return [
    {
      id: uid("block"),
      type: "hero",
      props: {
        title: `Bem-vindo a ${siteName}`,
        subtitle: "Site criado com o ToHub Sites. Edite este bloco no editor visual.",
        ctaLabel: "Fale conosco",
        ctaHref: "#contato",
        align: "center",
      },
      children: [],
    },
    {
      id: uid("block"),
      type: "features",
      props: {
        title: "Nossos diferenciais",
        items: [
          { title: "Atendimento rapido", text: "Resposta em minutos no horario comercial." },
          { title: "Equipe local", text: "Quem conhece a sua regiao." },
          { title: "Sem fidelidade", text: "Cancele quando quiser." },
        ],
      },
      children: [],
    },
    {
      id: uid("block"),
      type: "text",
      props: {
        title: "Sobre nos",
        body: "Conte aqui a historia da sua empresa, o que voces fazem e para quem.",
      },
      children: [],
    },
    {
      id: uid("block"),
      type: "cta",
      props: {
        title: "Pronto para comecar?",
        subtitle: "Chame a nossa equipe e tire suas duvidas.",
        ctaLabel: "Chamar no WhatsApp",
        ctaHref: "#contato",
      },
      children: [],
    },
    {
      id: uid("block"),
      type: "contact-form",
      props: { title: "Envie uma mensagem", buttonLabel: "Enviar" },
      children: [],
    },
  ];
}

function seedStore(): DemoStore {
  const plans: Plan[] = [
    {
      id: "plan-starter", name: "Starter", slug: "starter",
      description: "Para comecar com um site institucional.",
      priceCents: 4900, currency: "BRL", interval: "month",
      maxSites: 1, maxPagesPerSite: 5, maxStorageMb: 200, maxTeamMembers: 1,
      customDomain: false, whiteLabel: false,
      features: ["1 site", "5 paginas por site", "Subdominio ToHub", "200 MB de midia"],
      isActive: true, sortOrder: 1,
    },
    {
      id: "plan-pro", name: "Pro", slug: "pro",
      description: "Para empresas que precisam de mais paginas e dominio proprio.",
      priceCents: 9900, currency: "BRL", interval: "month",
      maxSites: 3, maxPagesPerSite: 20, maxStorageMb: 1024, maxTeamMembers: 5,
      customDomain: true, whiteLabel: false,
      features: ["3 sites", "20 paginas por site", "Dominio proprio", "1 GB de midia", "5 membros de equipe"],
      isActive: true, sortOrder: 2,
    },
    {
      id: "plan-business", name: "Business", slug: "business",
      description: "Para operacoes e revendas white-label.",
      priceCents: 19900, currency: "BRL", interval: "month",
      maxSites: 10, maxPagesPerSite: 100, maxStorageMb: 5120, maxTeamMembers: 20,
      customDomain: true, whiteLabel: true,
      features: ["10 sites", "100 paginas por site", "Dominio proprio", "5 GB de midia", "20 membros de equipe", "White-label"],
      isActive: true, sortOrder: 3,
    },
  ];

  const customers: Customer[] = [
    { id: "cust-provedor", name: "Provedor Exemplo Telecom", email: "cliente@exemplo.com.br", phone: "(98) 90000-0001", status: "ACTIVE", planId: "plan-pro", createdAt: now },
    { id: "cust-clinica", name: "Clinica Vida Plena", email: "contato@clinicavidaplena.com.br", phone: "(98) 90000-0002", status: "ACTIVE", planId: "plan-starter", createdAt: now },
    { id: "cust-imobiliaria", name: "Imobiliaria Horizonte", email: "contato@horizonteimoveis.com.br", phone: "(98) 90000-0003", status: "TRIAL", planId: "plan-pro", createdAt: now },
    { id: "cust-loja", name: "Loja Central Variedades", email: "contato@lojacentral.com.br", phone: "(98) 90000-0004", status: "ACTIVE", planId: "plan-business", createdAt: now },
    { id: "cust-advocacia", name: "Advocacia Prado e Associados", email: "contato@pradoadv.com.br", phone: "(98) 90000-0005", status: "PAST_DUE", planId: "plan-starter", createdAt: now },
  ];

  const subscriptions: Subscription[] = customers.map((customer) => ({
    id: `sub-${customer.id}`,
    customerId: customer.id,
    planId: customer.planId,
    status: customer.status === "TRIAL" ? "TRIALING" : customer.status === "PAST_DUE" ? "PAST_DUE" : "ACTIVE",
    currentPeriodStart: now,
    currentPeriodEnd: periodEnd,
    cancelAtPeriodEnd: false,
  }));

  const invoices: Invoice[] = customers.map((customer, index) => {
    const plan = plans.find((p) => p.id === customer.planId) ?? plans[0];
    return {
      id: `inv-${customer.id}`,
      customerId: customer.id,
      subscriptionId: `sub-${customer.id}`,
      status: index === 4 ? "OPEN" : "PAID",
      amountCents: plan.priceCents,
      description: `Assinatura ${plan.name} — dezembro/2026 (mock)`,
      dueAt: now,
      paidAt: index === 4 ? undefined : now,
      provider: "mock",
    };
  });

  const siteSeeds: Array<Pick<Site, "id" | "customerId" | "name" | "slug" | "status" | "template">> = [
    { id: "site-provedor", customerId: "cust-provedor", name: "Provedor Exemplo", slug: "provedor-exemplo", status: "PUBLISHED", template: "provedor" },
    { id: "site-clinica", customerId: "cust-clinica", name: "Clinica Vida Plena", slug: "clinica-vida-plena", status: "PUBLISHED", template: "clinica" },
    { id: "site-imobiliaria", customerId: "cust-imobiliaria", name: "Imobiliaria Horizonte", slug: "imobiliaria-horizonte", status: "DRAFT", template: "imobiliaria" },
    { id: "site-loja", customerId: "cust-loja", name: "Loja Central", slug: "loja-central", status: "PUBLISHED", template: "loja" },
    { id: "site-advocacia", customerId: "cust-advocacia", name: "Prado Advocacia", slug: "prado-advocacia", status: "DRAFT", template: "institucional" },
  ];

  const sites: Site[] = siteSeeds.map((site) => ({
    ...site,
    description: `Site de ${site.name} criado no ToHub Sites.`,
    primaryColor: "#2563eb",
    accentColor: "#06b6d4",
    seoTitle: site.name,
    seoDescription: `Conheca ${site.name}.`,
    createdAt: now,
    updatedAt: now,
    publishedAt: site.status === "PUBLISHED" ? now : undefined,
  }));

  const domains: Domain[] = sites.map((site) => ({
    id: `domain-${site.id}`,
    siteId: site.id,
    hostname: `${site.slug}.${PLATFORM_BRAND.rootDomain}`,
    type: "SUBDOMAIN",
    status: "ACTIVE",
    isPrimary: true,
    sslStatus: "issued",
  }));

  const pages: PageRecord[] = sites.flatMap((site) => [
    {
      id: `page-${site.id}-inicio`,
      siteId: site.id,
      title: "Inicio",
      slug: "inicio",
      status: site.status === "PUBLISHED" ? "PUBLISHED" as PageStatus : "DRAFT" as PageStatus,
      seoTitle: site.seoTitle,
      seoDescription: site.seoDescription,
      tree: exampleTree(site.name),
      sortOrder: 0,
      isHome: true,
      showInMenu: true,
      createdAt: now,
      updatedAt: now,
      publishedAt: site.status === "PUBLISHED" ? now : undefined,
    },
    {
      id: `page-${site.id}-contato`,
      siteId: site.id,
      title: "Contato",
      slug: "contato",
      status: site.status === "PUBLISHED" ? "PUBLISHED" as PageStatus : "DRAFT" as PageStatus,
      tree: [
        {
          id: uid("block"),
          type: "contact-form",
          props: { title: "Fale com a gente", buttonLabel: "Enviar mensagem" },
          children: [],
        },
      ],
      sortOrder: 1,
      isHome: false,
      showInMenu: true,
      createdAt: now,
      updatedAt: now,
    },
  ]);

  const leads: Lead[] = [
    { id: "lead-1", customerId: "cust-provedor", siteId: "site-provedor", pageId: "page-site-provedor-inicio", name: "Maria Exemplo", email: "maria@exemplo.com.br", phone: "(98) 90000-0010", message: "Quero saber mais sobre o plano de 500 mega.", source: "formulario", status: "NEW", createdAt: now },
    { id: "lead-2", customerId: "cust-provedor", siteId: "site-provedor", name: "Joao Exemplo", email: "joao@exemplo.com.br", phone: "(98) 90000-0011", message: "Voces atendem no meu bairro?", source: "formulario", status: "CONTACTED", createdAt: now },
    { id: "lead-3", customerId: "cust-clinica", siteId: "site-clinica", name: "Ana Exemplo", email: "ana@exemplo.com.br", message: "Gostaria de agendar uma avaliacao.", source: "formulario", status: "NEW", createdAt: now },
  ];

  const media: MediaAsset[] = [
    { id: "media-1", customerId: "cust-provedor", siteId: "site-provedor", fileName: "logo-provedor.svg", storageKey: "cust-provedor/logo-provedor.svg", url: "/brand/tohub-simbolo.svg", mimeType: "image/svg+xml", sizeBytes: 8284, alt: "Logo do provedor", createdAt: now },
    { id: "media-2", customerId: "cust-provedor", siteId: "site-provedor", fileName: "fachada.jpg", storageKey: "cust-provedor/fachada.jpg", url: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab", mimeType: "image/jpeg", sizeBytes: 245760, width: 1600, height: 900, alt: "Fachada da empresa", createdAt: now },
  ];

  const teamMembers: TeamMember[] = [
    { id: "team-1", customerId: "cust-provedor", email: "cliente@exemplo.com.br", name: "Cliente Exemplo", role: "CUSTOMER_ADMIN", acceptedAt: now, createdAt: now },
    { id: "team-2", customerId: "cust-provedor", email: "editor@exemplo.com.br", name: "Editor Exemplo", role: "EDITOR", acceptedAt: now, createdAt: now },
  ];

  const auditLog: AuditEntry[] = [
    { id: "audit-1", actorEmail: "admin@tohub.com.br", action: "platform.seeded", entity: "PlatformBrand", entityId: "default", metadata: { demo: true }, createdAt: now },
    { id: "audit-2", actorEmail: "cliente@exemplo.com.br", customerId: "cust-provedor", siteId: "site-provedor", action: "site.published", entity: "Site", entityId: "site-provedor", createdAt: now },
    { id: "audit-3", actorEmail: "editor@exemplo.com.br", customerId: "cust-provedor", siteId: "site-provedor", action: "page.updated", entity: "Page", entityId: "page-site-provedor-inicio", createdAt: now },
  ];

  const users: UserRecord[] = [
    { id: "user-admin", name: "Admin ToHub", email: "admin@tohub.com.br", role: "SUPER_ADMIN", customerId: null, createdAt: now },
    { id: "user-cliente", name: "Cliente Exemplo", email: "cliente@exemplo.com.br", role: "CUSTOMER_ADMIN", customerId: "cust-provedor", createdAt: now },
    { id: "user-editor", name: "Editor Exemplo", email: "editor@exemplo.com.br", role: "EDITOR", customerId: "cust-provedor", createdAt: now },
  ];

  const versions: PageVersionRecord[] = pages
    .filter((page) => page.isHome)
    .map((page) => ({
      id: `version-${page.id}-1`,
      pageId: page.id,
      version: 1,
      tree: page.tree,
      note: "Versao inicial (seed demo)",
      createdAt: now,
    }));

  return {
    users,
    plans,
    customers,
    subscriptions,
    invoices,
    sites,
    domains,
    pages,
    versions,
    leads,
    media,
    teamMembers,
    auditLog,
    brand: { ...PLATFORM_BRAND },
  };
}

const globalForStore = globalThis as unknown as { __tohubSitesStore?: DemoStore };

/** Store demo singleton (em memoria). Mutações sao visiveis na mesma instancia. */
export function getStore(): DemoStore {
  if (!globalForStore.__tohubSitesStore) {
    globalForStore.__tohubSitesStore = seedStore();
  }
  return globalForStore.__tohubSitesStore;
}

/** Recria o store do zero (util em testes). */
export function resetStore(): DemoStore {
  globalForStore.__tohubSitesStore = seedStore();
  return globalForStore.__tohubSitesStore;
}

/** Registra uma entrada de auditoria no store demo e a retorna. */
export function addAuditLog(entry: Omit<AuditEntry, "id" | "createdAt">): AuditEntry {
  const record: AuditEntry = { ...entry, id: uid("audit"), createdAt: new Date().toISOString() };
  getStore().auditLog.unshift(record);
  return record;
}
