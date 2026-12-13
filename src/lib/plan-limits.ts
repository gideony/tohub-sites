import type { DemoStore, Plan } from "./demo-data";

/**
 * Verificacao de limites do plano. Todas as funcoes retornam
 * `{ ok, message }` (message em pt-BR, pronta para exibir na UI)
 * em vez de lancar excecao — o chamador decide como responder.
 *
 * Duas formas de chamar:
 *   canCreateSite(plan, quantidadeAtualDeSites)
 *   canCreateSite(store, customerId)   // resolve plano e contagem do store
 * Idem para as demais (canCreatePage/canUpload aceitam store + siteId).
 */
export interface LimitCheck {
  ok: boolean;
  message: string;
}

const OK: LimitCheck = { ok: true, message: "Dentro do limite do plano." };

function deny(message: string): LimitCheck {
  return { ok: false, message };
}

type AnyRecord = Record<string, unknown>;

function isStore(value: unknown): value is DemoStore {
  if (!value || typeof value !== "object") return false;
  const record = value as AnyRecord;
  return Array.isArray(record.customers) && Array.isArray(record.plans) && Array.isArray(record.sites);
}

/** Resolve o plano de um cliente dentro do store (por planId ou slug). */
function planForCustomer(store: DemoStore, customerId: string): Plan | null {
  const customer = store.customers.find((item) => item.id === customerId) as
    | (DemoStore["customers"][number] & { plan?: string })
    | undefined;
  if (!customer) return null;
  const planKey = customer.planId ?? customer.plan;
  return store.plans.find((plan) => plan.id === planKey || plan.slug === planKey) ?? null;
}

function planForSite(store: DemoStore, siteId: string): Plan | null {
  const site = store.sites.find((item) => item.id === siteId);
  if (!site) return null;
  return planForCustomer(store, site.customerId);
}

const PLAN_NOT_FOUND = deny("Plano nao encontrado para este cliente. Verifique a assinatura.");

/** O cliente pode criar mais um site? */
export function canCreateSite(plan: Plan, currentSiteCount: number): LimitCheck;
export function canCreateSite(store: DemoStore, customerId: string): LimitCheck;
export function canCreateSite(planOrStore: Plan | DemoStore, countOrCustomerId: number | string): LimitCheck {
  let plan: Plan | null;
  let currentSiteCount: number;
  if (isStore(planOrStore)) {
    plan = planForCustomer(planOrStore, String(countOrCustomerId));
    currentSiteCount = planOrStore.sites.filter(
      (site) => site.customerId === countOrCustomerId,
    ).length;
  } else {
    plan = planOrStore;
    currentSiteCount = Number(countOrCustomerId) || 0;
  }
  if (!plan) return PLAN_NOT_FOUND;
  if (currentSiteCount >= plan.maxSites) {
    return deny(
      `Seu plano ${plan.name} permite ate ${plan.maxSites} site(s). Faca upgrade para criar outro site.`,
    );
  }
  return OK;
}

/** O site pode ganhar mais uma pagina? */
export function canCreatePage(plan: Plan, currentPageCount: number): LimitCheck;
export function canCreatePage(store: DemoStore, siteId: string): LimitCheck;
export function canCreatePage(planOrStore: Plan | DemoStore, countOrSiteId: number | string): LimitCheck {
  let plan: Plan | null;
  let currentPageCount: number;
  if (isStore(planOrStore)) {
    plan = planForSite(planOrStore, String(countOrSiteId));
    currentPageCount = planOrStore.pages.filter((page) => page.siteId === countOrSiteId).length;
  } else {
    plan = planOrStore;
    currentPageCount = Number(countOrSiteId) || 0;
  }
  if (!plan) return PLAN_NOT_FOUND;
  if (currentPageCount >= plan.maxPagesPerSite) {
    return deny(
      `Seu plano ${plan.name} permite ate ${plan.maxPagesPerSite} pagina(s) por site. Faca upgrade para adicionar outra pagina.`,
    );
  }
  return OK;
}

/**
 * Cabe um upload?
 * Forma direta: canUpload(plan, usadoMb, bytesDoArquivoNovo?)
 * Forma store:  canUpload(store, siteId, bytesDoArquivoNovo)
 */
export function canUpload(plan: Plan, usedStorageMb: number, incomingBytes?: number): LimitCheck;
export function canUpload(store: DemoStore, siteId: string, incomingBytes: number): LimitCheck;
export function canUpload(
  planOrStore: Plan | DemoStore,
  usedMbOrSiteId: number | string,
  incomingBytes = 0,
): LimitCheck {
  let plan: Plan | null;
  let usedStorageMb: number;
  if (isStore(planOrStore)) {
    plan = planForSite(planOrStore, String(usedMbOrSiteId));
    const site = planOrStore.sites.find((item) => item.id === usedMbOrSiteId);
    const usedBytes = planOrStore.media
      .filter((asset) => (site ? asset.customerId === site.customerId : asset.siteId === usedMbOrSiteId))
      .reduce((total, asset) => total + (asset.sizeBytes || 0), 0);
    usedStorageMb = usedBytes / (1024 * 1024);
  } else {
    plan = planOrStore;
    usedStorageMb = Number(usedMbOrSiteId) || 0;
  }
  if (!plan) return PLAN_NOT_FOUND;
  const incomingMb = incomingBytes / (1024 * 1024);
  if (usedStorageMb + incomingMb > plan.maxStorageMb) {
    return deny(
      `Armazenamento do plano ${plan.name} excedido (${plan.maxStorageMb} MB). Remova arquivos ou faca upgrade.`,
    );
  }
  return OK;
}

/** A equipe pode receber mais um membro? */
export function canAddTeamMember(plan: Plan, currentMemberCount: number): LimitCheck;
export function canAddTeamMember(store: DemoStore, customerId: string): LimitCheck;
export function canAddTeamMember(planOrStore: Plan | DemoStore, countOrCustomerId: number | string): LimitCheck {
  let plan: Plan | null;
  let currentMemberCount: number;
  if (isStore(planOrStore)) {
    plan = planForCustomer(planOrStore, String(countOrCustomerId));
    currentMemberCount = planOrStore.teamMembers.filter(
      (member) => member.customerId === countOrCustomerId,
    ).length;
  } else {
    plan = planOrStore;
    currentMemberCount = Number(countOrCustomerId) || 0;
  }
  if (!plan) return PLAN_NOT_FOUND;
  if (currentMemberCount >= plan.maxTeamMembers) {
    return deny(
      `Seu plano ${plan.name} permite ate ${plan.maxTeamMembers} membro(s) de equipe. Faca upgrade para convidar mais pessoas.`,
    );
  }
  return OK;
}

/** O plano libera dominio proprio? */
export function canUseCustomDomain(plan: Plan): LimitCheck;
export function canUseCustomDomain(store: DemoStore, customerId: string): LimitCheck;
export function canUseCustomDomain(planOrStore: Plan | DemoStore, customerId?: string): LimitCheck {
  const plan = isStore(planOrStore) ? planForCustomer(planOrStore, String(customerId)) : planOrStore;
  if (!plan) return PLAN_NOT_FOUND;
  if (!plan.customDomain) {
    return deny(`Dominio proprio nao esta disponivel no plano ${plan.name}. Faca upgrade para conectar seu dominio.`);
  }
  return OK;
}

/** O plano libera white-label (remover a marca ToHub)? */
export function canUseWhiteLabel(plan: Plan): LimitCheck;
export function canUseWhiteLabel(store: DemoStore, customerId: string): LimitCheck;
export function canUseWhiteLabel(planOrStore: Plan | DemoStore, customerId?: string): LimitCheck {
  const plan = isStore(planOrStore) ? planForCustomer(planOrStore, String(customerId)) : planOrStore;
  if (!plan) return PLAN_NOT_FOUND;
  if (!plan.whiteLabel) {
    return deny(`White-label nao esta disponivel no plano ${plan.name}. Faca upgrade para remover a marca da plataforma.`);
  }
  return OK;
}

// Aliases "assert*" para quem prefere essa nomenclatura nas rotas de API.
// Retornam o mesmo { ok, message }; nao lancam excecao.
export const assertCanCreateSite = canCreateSite;
export const assertCanCreatePage = canCreatePage;
export const assertCanUpload = canUpload;
export const assertCanAddTeamMember = canAddTeamMember;
export const assertCanUseCustomDomain = canUseCustomDomain;
export const assertCanUseWhiteLabel = canUseWhiteLabel;
