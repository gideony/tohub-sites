import {
  canNest,
  newNodeId,
  NODE_LABELS,
  type Device,
  type NodeStyle,
  type PageNode,
  type PageTree,
} from "./schema";

/**
 * Operações puras e imutáveis sobre a PageTree.
 * Nenhuma função muta a árvore recebida; todas retornam uma nova árvore
 * (ou lançam Error em pt-BR quando a operação viola as regras).
 */

export function cloneTree(tree: PageTree): PageTree {
  return JSON.parse(JSON.stringify(tree)) as PageTree;
}

export function cloneNode(node: PageNode): PageNode {
  return JSON.parse(JSON.stringify(node)) as PageNode;
}

/** Cópia profunda do nó (e descendentes) com ids novos. */
export function cloneWithNewIds(node: PageNode): PageNode {
  const copy = cloneNode(node);
  const reid = (n: PageNode) => {
    n.id = newNodeId(n.type);
    n.children?.forEach(reid);
  };
  reid(copy);
  return copy;
}

export function findNode(tree: PageTree, id: string): PageNode | null {
  const walk = (nodes: PageNode[]): PageNode | null => {
    for (const n of nodes) {
      if (n.id === id) return n;
      if (n.children) {
        const found = walk(n.children);
        if (found) return found;
      }
    }
    return null;
  };
  return walk(tree.root);
}

export interface NodeLocation {
  node: PageNode;
  parent: PageNode | null;
  index: number;
  siblings: PageNode[];
}

export function findLocation(tree: PageTree, id: string): NodeLocation | null {
  const walk = (nodes: PageNode[], parent: PageNode | null): NodeLocation | null => {
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i].id === id) return { node: nodes[i], parent, index: i, siblings: nodes };
      if (nodes[i].children) {
        const found = walk(nodes[i].children!, nodes[i]);
        if (found) return found;
      }
    }
    return null;
  };
  return walk(tree.root, null);
}

export function isDescendant(tree: PageTree, ancestorId: string, id: string): boolean {
  const ancestor = findNode(tree, ancestorId);
  if (!ancestor?.children) return false;
  const walk = (nodes: PageNode[]): boolean =>
    nodes.some((n) => n.id === id || (n.children ? walk(n.children) : false));
  return walk(ancestor.children);
}

function childrenOf(tree: PageTree, parentId: string | null): PageNode[] {
  if (parentId === null) return tree.root;
  const parent = findNode(tree, parentId);
  if (!parent) throw new Error("Elemento de destino não encontrado.");
  if (!parent.children) parent.children = [];
  return parent.children;
}

function assertCanNest(tree: PageTree, parentId: string | null, node: PageNode) {
  const parent = parentId === null ? null : findNode(tree, parentId);
  if (parentId !== null && !parent) throw new Error("Elemento de destino não encontrado.");
  if (!canNest(parent?.type ?? null, node.type)) {
    throw new Error(
      parent
        ? `${NODE_LABELS[node.type]} não pode ficar dentro de ${NODE_LABELS[parent.type]}.`
        : `${NODE_LABELS[node.type]} não pode ficar na raiz da página.`,
    );
  }
}

const clampIndex = (index: number, length: number) =>
  Math.max(0, Math.min(index, length));

/** Insere `node` em `parentId` (null = raiz) na posição `index`. */
export function insertNode(
  tree: PageTree,
  parentId: string | null,
  index: number,
  node: PageNode,
): PageTree {
  const next = cloneTree(tree);
  assertCanNest(next, parentId, node);
  const siblings = childrenOf(next, parentId);
  siblings.splice(clampIndex(index, siblings.length), 0, cloneNode(node));
  return next;
}

/** Remove o nó (e seus descendentes). Id inexistente = árvore igual (cópia). */
export function removeNode(tree: PageTree, nodeId: string): PageTree {
  const next = cloneTree(tree);
  const loc = findLocation(next, nodeId);
  if (!loc) return next;
  loc.siblings.splice(loc.index, 1);
  return next;
}

/**
 * Move `nodeId` para dentro de `newParentId` (null = raiz) na posição
 * `index` (índice final desejado, já considerando a remoção da origem).
 * Impede mover para dentro de si mesmo ou de um descendente.
 */
export function moveNode(
  tree: PageTree,
  nodeId: string,
  newParentId: string | null,
  index: number,
): PageTree {
  if (newParentId === nodeId) {
    throw new Error("Um elemento não pode ser movido para dentro de si mesmo.");
  }
  if (newParentId !== null && isDescendant(tree, nodeId, newParentId)) {
    throw new Error("Um elemento não pode ser movido para dentro de um descendente dele.");
  }
  const next = cloneTree(tree);
  const loc = findLocation(next, nodeId);
  if (!loc) throw new Error("Elemento não encontrado.");
  assertCanNest(next, newParentId, loc.node);

  const [node] = loc.siblings.splice(loc.index, 1);
  const siblings = childrenOf(next, newParentId);
  siblings.splice(clampIndex(index, siblings.length), 0, node);
  return next;
}

export interface NodePatch {
  props?: Record<string, unknown>;
  /** Merge raso por dispositivo: só os dispositivos informados mudam. */
  style?: Partial<Record<Device, NodeStyle>>;
  children?: PageNode[];
}

/** Atualiza props/style do nó (merge raso em props e por dispositivo no style). */
export function updateNode(tree: PageTree, nodeId: string, patch: NodePatch): PageTree {
  const next = cloneTree(tree);
  const node = findNode(next, nodeId);
  if (!node) throw new Error("Elemento não encontrado.");
  if (patch.props) node.props = { ...node.props, ...patch.props };
  if (patch.style) {
    node.style = {
      desktop: { ...node.style.desktop, ...(patch.style.desktop ?? {}) },
      tablet: { ...node.style.tablet, ...(patch.style.tablet ?? {}) },
      mobile: { ...node.style.mobile, ...(patch.style.mobile ?? {}) },
    };
  }
  if (patch.children) node.children = patch.children;
  return next;
}

/** Duplica o nó logo após o original, com ids novos em toda a subárvore. */
export function duplicateNode(tree: PageTree, nodeId: string): PageTree {
  const next = cloneTree(tree);
  const loc = findLocation(next, nodeId);
  if (!loc) throw new Error("Elemento não encontrado.");
  loc.siblings.splice(loc.index + 1, 0, cloneWithNewIds(loc.node));
  return next;
}
