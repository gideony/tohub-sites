/**
 * Seed de demonstracao do ToHub Sites.
 *
 * ATENCAO: as senhas abaixo sao APENAS de demo/desenvolvimento e estao
 * documentadas de proposito (README + tela de login). Nunca rode este seed
 * com essas senhas em producao.
 *
 *   admin@tohub.com.br        / admin123    (SUPER_ADMIN)
 *   cliente@exemplo.com.br    / cliente123  (CUSTOMER_ADMIN)
 *   editor@exemplo.com.br     / editor123   (EDITOR)
 */
import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

const homeTree = [
  {
    id: "hero-1",
    type: "hero",
    props: {
      title: "Internet fibra para a sua casa e empresa",
      subtitle: "Planos com instalacao rapida e suporte local.",
      ctaLabel: "Assinar agora",
      ctaHref: "#planos",
    },
    children: [],
  },
  {
    id: "features-1",
    type: "features",
    props: {
      title: "Por que escolher a gente",
      items: ["Fibra optica de verdade", "Suporte em portugues", "Sem fidelidade"],
    },
    children: [],
  },
  {
    id: "cta-1",
    type: "cta",
    props: { title: "Fale com a nossa equipe", ctaLabel: "Chamar no WhatsApp", ctaHref: "#contato" },
    children: [],
  },
];

async function main() {
  const [adminHash, clienteHash, editorHash] = await Promise.all([
    hash("admin123", 10),
    hash("cliente123", 10),
    hash("editor123", 10),
  ]);

  await prisma.platformBrand.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      name: "ToHub Sites",
      companyName: "ToHub",
      logoLightUrl: "/brand/tohub-preta.svg",
      logoDarkUrl: "/brand/tohub-branca.svg",
      symbolUrl: "/brand/tohub-simbolo.svg",
      primaryColor: "#2563eb",
      accentColor: "#06b6d4",
      rootDomain: "tohub.com.br",
      supportEmail: "suporte@tohub.com.br",
    },
  });

  const plans = [
    {
      id: "plan-starter",
      name: "Starter",
      slug: "starter",
      description: "Para comecar com um site institucional.",
      priceCents: 4900,
      maxSites: 1,
      maxPagesPerSite: 5,
      maxStorageMb: 200,
      maxTeamMembers: 1,
      customDomain: false,
      whiteLabel: false,
      features: ["1 site", "5 paginas por site", "Subdominio ToHub", "200 MB de midia"],
      sortOrder: 1,
    },
    {
      id: "plan-pro",
      name: "Pro",
      slug: "pro",
      description: "Para empresas que precisam de mais paginas e dominio proprio.",
      priceCents: 9900,
      maxSites: 3,
      maxPagesPerSite: 20,
      maxStorageMb: 1024,
      maxTeamMembers: 5,
      customDomain: true,
      whiteLabel: false,
      features: ["3 sites", "20 paginas por site", "Dominio proprio", "1 GB de midia", "5 membros"],
      sortOrder: 2,
    },
    {
      id: "plan-business",
      name: "Business",
      slug: "business",
      description: "Para operacoes e revendas white-label.",
      priceCents: 19900,
      maxSites: 10,
      maxPagesPerSite: 100,
      maxStorageMb: 5120,
      maxTeamMembers: 20,
      customDomain: true,
      whiteLabel: true,
      features: ["10 sites", "100 paginas por site", "Dominio proprio", "5 GB de midia", "20 membros", "White-label"],
      sortOrder: 3,
    },
  ];
  for (const plan of plans) {
    const { id: _planId, ...planData } = plan;
    await prisma.plan.upsert({ where: { slug: plan.slug }, update: planData, create: plan });
  }

  const customers = [
    { id: "cust-provedor", name: "Provedor Exemplo Telecom", email: "cliente@exemplo.com.br", phone: "(98) 90000-0001", status: "ACTIVE" as const, planId: "plan-pro" },
    { id: "cust-clinica", name: "Clinica Vida Plena", email: "contato@clinicavidaplena.com.br", phone: "(98) 90000-0002", status: "ACTIVE" as const, planId: "plan-starter" },
    { id: "cust-imobiliaria", name: "Imobiliaria Horizonte", email: "contato@horizonteimoveis.com.br", phone: "(98) 90000-0003", status: "TRIAL" as const, planId: "plan-pro" },
    { id: "cust-loja", name: "Loja Central Variedades", email: "contato@lojacentral.com.br", phone: "(98) 90000-0004", status: "ACTIVE" as const, planId: "plan-business" },
    { id: "cust-advocacia", name: "Advocacia Prado e Associados", email: "contato@pradoadv.com.br", phone: "(98) 90000-0005", status: "PAST_DUE" as const, planId: "plan-starter" },
  ];
  for (const customer of customers) {
    const { id: _customerId, ...customerData } = customer;
    await prisma.customer.upsert({ where: { id: customer.id }, update: customerData, create: customer });
  }

  const users = [
    { id: "user-admin", name: "Admin ToHub", email: "admin@tohub.com.br", passwordHash: adminHash, role: "SUPER_ADMIN" as const, customerId: null },
    { id: "user-cliente", name: "Cliente Exemplo", email: "cliente@exemplo.com.br", passwordHash: clienteHash, role: "CUSTOMER_ADMIN" as const, customerId: "cust-provedor" },
    { id: "user-editor", name: "Editor Exemplo", email: "editor@exemplo.com.br", passwordHash: editorHash, role: "EDITOR" as const, customerId: "cust-provedor" },
  ];
  for (const user of users) {
    const { id: _userId, ...userData } = user;
    await prisma.user.upsert({ where: { email: user.email }, update: userData, create: user });
  }

  const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  for (const customer of customers) {
    await prisma.subscription.upsert({
      where: { id: `sub-${customer.id}` },
      update: {},
      create: {
        id: `sub-${customer.id}`,
        customerId: customer.id,
        planId: customer.planId,
        status: customer.status === "TRIAL" ? "TRIALING" : customer.status === "PAST_DUE" ? "PAST_DUE" : "ACTIVE",
        currentPeriodEnd: periodEnd,
      },
    });
  }

  const sites = [
    { id: "site-provedor", customerId: "cust-provedor", name: "Provedor Exemplo", slug: "provedor-exemplo", status: "PUBLISHED" as const, template: "provedor", seoTitle: "Provedor Exemplo — Internet Fibra", seoDescription: "Planos de internet fibra para casa e empresa." },
    { id: "site-clinica", customerId: "cust-clinica", name: "Clinica Vida Plena", slug: "clinica-vida-plena", status: "PUBLISHED" as const, template: "clinica", seoTitle: "Clinica Vida Plena", seoDescription: "Agende sua consulta." },
    { id: "site-imobiliaria", customerId: "cust-imobiliaria", name: "Imobiliaria Horizonte", slug: "imobiliaria-horizonte", status: "DRAFT" as const, template: "imobiliaria", seoTitle: "Imobiliaria Horizonte", seoDescription: "Imoveis para comprar e alugar." },
    { id: "site-loja", customerId: "cust-loja", name: "Loja Central", slug: "loja-central", status: "PUBLISHED" as const, template: "loja", seoTitle: "Loja Central Variedades", seoDescription: "Ofertas da semana." },
    { id: "site-advocacia", customerId: "cust-advocacia", name: "Prado Advocacia", slug: "prado-advocacia", status: "DRAFT" as const, template: "institucional", seoTitle: "Prado e Associados", seoDescription: "Advocacia empresarial." },
  ];
  for (const site of sites) {
    await prisma.site.upsert({
      where: { slug: site.slug },
      update: { ...site, id: undefined },
      create: { ...site, publishedAt: site.status === "PUBLISHED" ? new Date() : null },
    });
    await prisma.domain.upsert({
      where: { hostname: `${site.slug}.tohub.com.br` },
      update: {},
      create: { siteId: site.id, hostname: `${site.slug}.tohub.com.br`, type: "SUBDOMAIN", status: "ACTIVE", isPrimary: true, sslStatus: "issued", verifiedAt: new Date() },
    });
    await prisma.page.upsert({
      where: { siteId_slug: { siteId: site.id, slug: "inicio" } },
      update: { tree: homeTree },
      create: {
        id: `page-${site.id}-inicio`,
        siteId: site.id,
        title: "Inicio",
        slug: "inicio",
        status: site.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
        isHome: true,
        sortOrder: 0,
        tree: homeTree,
        publishedAt: site.status === "PUBLISHED" ? new Date() : null,
      },
    });
  }

  await prisma.teamMember.upsert({
    where: { customerId_email: { customerId: "cust-provedor", email: "editor@exemplo.com.br" } },
    update: {},
    create: { customerId: "cust-provedor", userId: "user-editor", email: "editor@exemplo.com.br", name: "Editor Exemplo", role: "EDITOR", acceptedAt: new Date() },
  });

  await prisma.lead.upsert({
    where: { id: "lead-exemplo-1" },
    update: {},
    create: {
      id: "lead-exemplo-1",
      customerId: "cust-provedor",
      siteId: "site-provedor",
      pageId: "page-site-provedor-inicio",
      name: "Maria Exemplo",
      email: "maria@exemplo.com.br",
      phone: "(98) 90000-0010",
      message: "Quero saber mais sobre o plano de 500 mega.",
      source: "formulario",
      status: "NEW",
    },
  });

  await prisma.auditLog.create({
    data: { actorEmail: "seed@tohub.com.br", action: "seed.executed", entity: "PlatformBrand", entityId: "default", metadata: { demo: true } },
  });

  console.log("Seed concluido: planos, 5 clientes, usuarios demo, sites e marca ToHub.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
