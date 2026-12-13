import { describe, expect, it } from "vitest";
import { createNode, type PageTree } from "@/lib/editor/schema";
import { insertNode } from "@/lib/editor/tree";
import { canCreateSite } from "@/lib/plan-limits";

/**
 * Fluxo E2E de domínio (sem navegador): limite de plano -> montar página
 * arrastando/inserindo elementos -> árvore pronta para publicar.
 * O E2E de navegador (Playwright) fica como próximo passo; ver README.
 */
describe("fluxo criar site -> editar -> publicar (domínio)", () => {
  it("respeita limite, insere elementos aninhados e gera árvore publicável", () => {
    const plan = { maxSites: 1 } as never;
    expect(canCreateSite(plan, 0).ok).toBe(true);
    expect(canCreateSite(plan, 1).ok).toBe(false);

    let tree: PageTree = { schemaVersion: 1, root: [] };
    const section = createNode("section");
    tree = insertNode(tree, null, 0, section);
    tree = insertNode(tree, section.id, 0, createNode("heading"));
    tree = insertNode(tree, section.id, 1, createNode("button"));
    expect(tree.root[0].children?.map((n) => n.type)).toContain("heading");
    expect(tree.root[0].children?.map((n) => n.type)).toContain("button");
    expect(JSON.parse(JSON.stringify(tree)).schemaVersion).toBe(1);
  });
});
