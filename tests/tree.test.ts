import { beforeEach, describe, expect, it } from "vitest";
import {
  canNest,
  createNode,
  emptyTree,
  validateTree,
  type PageTree,
} from "../src/lib/editor/schema";
import {
  cloneWithNewIds,
  duplicateNode,
  findNode,
  insertNode,
  moveNode,
  removeNode,
  updateNode,
} from "../src/lib/editor/tree";
import { TEMPLATES } from "../src/lib/editor/templates";
import { useEditorStore } from "../src/lib/editor/store";

function treeWithSection(): { tree: PageTree; sectionId: string } {
  const section = createNode("section");
  return {
    tree: insertNode(emptyTree(), null, 0, section),
    sectionId: section.id,
  };
}

describe("canNest", () => {
  it("aceita conteúdo em seção/container e recusa folha como pai", () => {
    expect(canNest(null, "section")).toBe(true);
    expect(canNest("section", "heading")).toBe(true);
    expect(canNest("section", "section")).toBe(false);
    expect(canNest("container", "columns")).toBe(true);
    expect(canNest("columns", "container")).toBe(true);
    expect(canNest("columns", "heading")).toBe(false);
    expect(canNest("heading", "text")).toBe(false);
    expect(canNest("form", "button")).toBe(true);
    expect(canNest("form", "image")).toBe(false);
  });
});

describe("insertNode / removeNode / updateNode", () => {
  it("insere na raiz e aninhado, sem mutar a árvore original", () => {
    const { tree, sectionId } = treeWithSection();
    const heading = createNode("heading");
    const next = insertNode(tree, sectionId, 0, heading);

    expect(findNode(next, heading.id)?.type).toBe("heading");
    expect(findNode(tree, heading.id)).toBeNull();
    expect(next.root[0].children?.[0].id).toBe(heading.id);
  });

  it("recusa aninhamento inválido", () => {
    const { tree, sectionId } = treeWithSection();
    expect(() => insertNode(tree, sectionId, 0, createNode("section"))).toThrow(
      /não pode ficar dentro/,
    );
    const heading = createNode("heading");
    const withHeading = insertNode(tree, null, 1, heading);
    expect(() =>
      insertNode(withHeading, heading.id, 0, createNode("text")),
    ).toThrow(/não pode ficar dentro/);
  });

  it("remove e atualiza props/style por dispositivo", () => {
    const { tree, sectionId } = treeWithSection();
    const updated = updateNode(tree, sectionId, {
      props: { anchor: "inicio" },
      style: { mobile: { paddingTop: 20 } },
    });
    const node = findNode(updated, sectionId)!;
    expect(node.props.anchor).toBe("inicio");
    expect(node.style.mobile.paddingTop).toBe(20);
    expect(node.style.desktop.paddingTop).toBe(64);

    expect(removeNode(updated, sectionId).root).toHaveLength(0);
  });
});

describe("moveNode", () => {
  it("reordena na raiz e aninha em container", () => {
    let tree = emptyTree();
    const a = createNode("heading");
    const b = createNode("text");
    const container = createNode("container");
    container.children = [];
    tree = insertNode(tree, null, 0, a);
    tree = insertNode(tree, null, 1, b);
    tree = insertNode(tree, null, 2, container);

    const reordered = moveNode(tree, b.id, null, 0);
    expect(reordered.root.map((n) => n.id)).toEqual([b.id, a.id, container.id]);

    const nested = moveNode(reordered, a.id, container.id, 0);
    expect(findNode(nested, container.id)?.children?.[0].id).toBe(a.id);
    expect(nested.root.map((n) => n.id)).toEqual([b.id, container.id]);
  });

  it("impede mover para dentro de si mesmo ou de descendente", () => {
    const { tree, sectionId } = treeWithSection();
    const innerContainer = tree.root[0].children![0];
    expect(() => moveNode(tree, sectionId, sectionId, 0)).toThrow(/si mesmo/);
    expect(() => moveNode(tree, sectionId, innerContainer.id, 0)).toThrow(
      /descendente/,
    );
  });
});

describe("duplicateNode / cloneWithNewIds", () => {
  it("duplica logo após o original com ids novos em toda a subárvore", () => {
    const { tree, sectionId } = treeWithSection();
    const next = duplicateNode(tree, sectionId);
    expect(next.root).toHaveLength(2);
    expect(next.root[1].id).not.toBe(sectionId);

    const ids = new Set<string>();
    const walk = (nodes: PageTree["root"]) =>
      nodes.forEach((n) => {
        expect(ids.has(n.id)).toBe(false);
        ids.add(n.id);
        if (n.children) walk(n.children);
      });
    walk(next.root);
    expect(validateTree(next).ok).toBe(true);
  });

  it("cloneWithNewIds não compartilha referências", () => {
    const section = createNode("section");
    const clone = cloneWithNewIds(section);
    clone.props.anchor = "mudou";
    expect(section.props.anchor).toBe("");
    expect(clone.id).not.toBe(section.id);
  });
});

describe("templates e validação", () => {
  it("todos os templates geram árvores válidas", () => {
    for (const t of TEMPLATES) {
      const tree = insertNode(emptyTree(), null, 0, t.create());
      const result = validateTree(tree);
      expect(result.ok, t.id).toBe(true);
    }
  });

  it("validateTree rejeita lixo e ids duplicados", () => {
    expect(validateTree(null).ok).toBe(false);
    expect(validateTree({ schemaVersion: 2, root: [] }).ok).toBe(false);
    const node = createNode("text");
    expect(
      validateTree({ schemaVersion: 1, root: [node, node] }).ok,
    ).toBe(false);
  });
});

describe("store do editor (undo/redo, copiar/colar)", () => {
  beforeEach(() => {
    useEditorStore.getState().setTree(emptyTree());
  });

  it("add + undo + redo", () => {
    const s = useEditorStore.getState();
    const id = s.add(createNode("section"), null);
    expect(useEditorStore.getState().tree.root).toHaveLength(1);
    expect(useEditorStore.getState().selectedId).toBe(id);
    expect(useEditorStore.getState().dirty).toBe(true);

    useEditorStore.getState().undo();
    expect(useEditorStore.getState().tree.root).toHaveLength(0);

    useEditorStore.getState().redo();
    expect(useEditorStore.getState().tree.root).toHaveLength(1);

    useEditorStore.getState().markSaved();
    expect(useEditorStore.getState().dirty).toBe(false);
  });

  it("copy + paste cola com id novo; remove limpa seleção", () => {
    const s = useEditorStore.getState();
    const id = s.add(createNode("heading"), null);
    s.copy(id);
    s.paste();
    const state = useEditorStore.getState();
    expect(state.tree.root).toHaveLength(2);
    expect(state.tree.root[1].id).not.toBe(id);

    state.remove(state.tree.root[1].id);
    expect(useEditorStore.getState().tree.root).toHaveLength(1);
  });

  it("move pelo store respeita descendente", () => {
    const s = useEditorStore.getState();
    const sectionId = s.add(createNode("section"), null);
    const inner = useEditorStore.getState().tree.root[0].children![0];
    expect(() =>
      useEditorStore.getState().move(sectionId, inner.id, 0),
    ).toThrow(/descendente/);
  });
});
