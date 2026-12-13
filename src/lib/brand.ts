/**
 * Marca da plataforma (white-label). Os valores padrao sao os da ToHub;
 * em producao podem ser sobrescritos pela linha `PlatformBrand` no banco
 * ou por variaveis de ambiente publicas.
 */
export interface PlatformBrandConfig {
  name: string;
  companyName: string;
  /** Logo para fundo claro (versao preta). */
  logoLight: string;
  /** Logo para fundo escuro (versao branca). */
  logoDark: string;
  symbol: string;
  primaryColor: string;
  accentColor: string;
  rootDomain: string;
  supportEmail: string;
}

export const PLATFORM_BRAND: PlatformBrandConfig = {
  name: "ToHub Sites",
  companyName: "ToHub",
  logoLight: "/brand/tohub-preta.svg",
  logoDark: "/brand/tohub-branca.svg",
  symbol: "/brand/tohub-simbolo.svg",
  primaryColor: "#2563eb",
  accentColor: "#06b6d4",
  rootDomain: process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "tohub.com.br",
  supportEmail: "suporte@tohub.com.br",
};

/** Retorna a marca vigente, aplicando overrides (ex.: vindos do banco). */
export function getBrand(overrides?: Partial<PlatformBrandConfig>): PlatformBrandConfig {
  return { ...PLATFORM_BRAND, ...overrides };
}

/** URL publica de um site pelo slug: https://<slug>.<dominio-raiz> */
export function sitePublicUrl(slug: string, rootDomain: string = PLATFORM_BRAND.rootDomain): string {
  return `https://${slug}.${rootDomain}`;
}
