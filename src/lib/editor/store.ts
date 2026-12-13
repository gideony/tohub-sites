import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import {
  canNest,
  emptyTree,
  type Device,
  type PageNode,
  type PageTree,
} from "./schema";
import {
  cloneNode,
  cloneWithNewIds,
  duplicateNode,
  findLocation,
  findNode,
  insertNode,
  moveNode,
  removeNode,
  updateNode,
  type NodePatch,
} from "./tree";

const HISTORY_LIMIT = 100;

export interface EditorState {
  tree: PageTree;
  selectedId: string | null;
  device: Device;
  past: PageTree[];
  future: PageTree[];
  clipboard: PageNode | null;
  dirty: boolean;

  setTree: (tree: PageTree) => void;
  select: (id: string | null) => void;
  /** Insere nó; sem parentId, tenta dentro do selecionado, senão na raiz. Retorna o id inserido. */
  add: (node: PageNode, parentId?: string | null, index?: number) => string;
  remove: (id?: string) => void;
  move: (nodeId: string, newParentId: string | null, index: number) => void;
  update: (id: string, patch: NodePatch) => void;
  duplicate: (id?: string) => void;
  copy: (id?: string) => void;
  paste: () => void;
  undo: () => void;
  redo: () => void;
  setDevice: (device: Device) => void;
  markSaved: () => void;
}

export const useEditorStore = create<EditorState>()(
  immer((set, get) => {
    /** Aplica uma nova árvore registrando histórico. */
    const commit = (next: PageTree) => {
      set((s) => {
        s.past.push(JSON.parse(JSON.stringify(s.tree)) as PageTree);
        if (s.past.length > HISTORY_LIMIT) s.past.shift();
        s.future = [];
        s.tree = next;
        s.dirty = true;
      });
    };

    return {
      tree: emptyTree(),
      selectedId: null,
      device: "desktop",
      past: [],
      future: [],
      clipboard: null,
      dirty: false,

      setTree: (tree) =>
        set((s) => {
          s.tree = JSON.parse(JSON.stringify(tree)) as PageTree;
          s.selectedId = null;
          s.past = [];
          s.future = [];
          s.dirty = false;
        }),

      select: (id) => set((s) => { s.selectedId = id; }),

      add: (node, parentId, index) => {
        const { tree, selectedId } = get();
        let parent = parentId;
        if (parent === undefined) {
          const selected = selectedId ? findNode(tree, selectedId) : null;
          parent = selected && canNest(selected.type, node.type) ? selected.id : null;
        }
        const siblings =
          parent === null ? tree.root : (findNode(tree, parent)?.children ?? []);
        const at = index ?? siblings.length;
        commit(insertNode(tree, parent, at, node));
        set((s) => { s.selectedId = node.id; });
        return node.id;
      },

      remove: (id) => {
        const target = id ?? get().selectedId;
        if (!target) return;
        commit(removeNode(get().tree, target));
        if (get().selectedId === target) set((s) => { s.selectedId = null; });
      },

      move: (nodeId, newParentId, index) => {
        commit(moveNode(get().tree, nodeId, newParentId, index));
        set((s) => { s.selectedId = nodeId; });
      },

      update: (id, patch) => commit(updateNode(get().tree, id, patch)),

      duplicate: (id) => {
        const target = id ?? get().selectedId;
        if (!target) return;
        const before = get().tree;
        const loc = findLocation(before, target);
        const next = duplicateNode(before, target);
        commit(next);
        if (loc) {
          const siblings =
            loc.parent === null
              ? next.root
              : (findNode(next, loc.parent.id)?.children ?? []);
          const copy = siblings[loc.index + 1];
          if (copy) set((s) => { s.selectedId = copy.id; });
        }
      },

      copy: (id) => {
        const target = id ?? get().selectedId;
        if (!target) return;
        const node = findNode(get().tree, target);
        if (node) set((s) => { s.clipboard = cloneNode(node); });
      },

      paste: () => {
        const { clipboard, tree, selectedId } = get();
        if (!clipboard) return;
        const node = cloneWithNewIds(clipboard);
        const selected = selectedId ? findNode(tree, selectedId) : null;
        const parent =
          selected && canNest(selected.type, node.type) ? selected.id : null;
        const siblings =
          parent === null ? tree.root : (findNode(tree, parent)?.children ?? []);
        commit(insertNode(tree, parent, siblings.length, node));
        set((s) => { s.selectedId = node.id; });
      },

      undo: () =>
        set((s) => {
          const previous = s.past.pop();
          if (!previous) return;
          s.future.push(JSON.parse(JSON.stringify(s.tree)) as PageTree);
          s.tree = previous;
          s.dirty = true;
          if (s.selectedId && !findNode(s.tree as PageTree, s.selectedId)) {
            s.selectedId = null;
          }
        }),

      redo: () =>
        set((s) => {
          const next = s.future.pop();
          if (!next) return;
          s.past.push(JSON.parse(JSON.stringify(s.tree)) as PageTree);
          s.tree = next;
          s.dirty = true;
          if (s.selectedId && !findNode(s.tree as PageTree, s.selectedId)) {
            s.selectedId = null;
          }
        }),

      setDevice: (device) => set((s) => { s.device = device; }),
      markSaved: () => set((s) => { s.dirty = false; }),
    };
  }),
);
