import { describe, expect, it } from "vitest";
import {
  canAddTeamMember,
  canCreatePage,
  canCreateSite,
  canUpload,
  canUseCustomDomain,
} from "@/lib/plan-limits";
import type { Plan } from "@/lib/demo-data";
import { canNest } from "../src/lib/editor/schema";

/**
 * Limites de plano (@/lib/plan-limits): funções puras (plan, contagem)
 * retornando { ok, message }. Testadas com planos fake.
 */

function fakePlan(overrides: Partial<Plan> = {}): Plan {
  return {
    id: "plan-teste",
    name: "Teste",
    slug: "teste",
    description: "Plano fake para testes",
    priceCents: 9900,
    currency: "BRL",
    interval: "month",
    maxSites: 1,
    maxPagesPerSite: 5,
    maxStorageMb: 200,
    maxTeamMembers: 1,
    customDomain: false,
    whiteLabel: false,
    features: [],
    isActive: true,
    sortOrder: 1,
    ...overrides,
  };
}

describe("plan-limits", () => {
  it("canCreateSite permite abaixo do limite e bloqueia no limite", () => {
    const plan = fakePlan({ maxSites: 3 });
    expect(canCreateSite(plan, 0).ok).toBe(true);
    expect(canCreateSite(plan, 2).ok).toBe(true);
    const blocked = canCreateSite(plan, 3);
    expect(blocked.ok).toBe(false);
    expect(blocked.message).toMatch(/upgrade/i);
  });

  it("canCreatePage respeita maxPagesPerSite", () => {
    const plan = fakePlan({ maxPagesPerSite: 5 });
    expect(canCreatePage(plan, 4).ok).toBe(true);
    expect(canCreatePage(plan, 5).ok).toBe(false);
  });

  it("canUpload soma o arquivo recebido ao uso atual", () => {
    const plan = fakePlan({ maxStorageMb: 200 });
    expect(canUpload(plan, 100, 50 * 1024 * 1024).ok).toBe(true);
    expect(canUpload(plan, 199, 2 * 1024 * 1024).ok).toBe(false);
    expect(canUpload(plan, 201).ok).toBe(false);
  });

  it("canAddTeamMember e canUseCustomDomain seguem o plano", () => {
    expect(canAddTeamMember(fakePlan({ maxTeamMembers: 1 }), 1).ok).toBe(false);
    expect(canAddTeamMember(fakePlan({ maxTeamMembers: 5 }), 1).ok).toBe(true);
    expect(canUseCustomDomain(fakePlan({ customDomain: false })).ok).toBe(false);
    expect(canUseCustomDomain(fakePlan({ customDomain: true })).ok).toBe(true);
  });
});

describe("limites estruturais do editor (canNest)", () => {
  it("seção não aninha seção; folha não tem filhos", () => {
    expect(canNest("section", "section")).toBe(false);
    expect(canNest("image", "text")).toBe(false);
    expect(canNest("video", "button")).toBe(false);
  });
});
