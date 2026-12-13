"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  Check,
  ClipboardPaste,
  Code2,
  Copy,
  Download,
  Eye,
  FileUp,
  GripVertical,
  Heading,
  History,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  LayoutTemplate,
  Minus,
  Monitor,
  Moon,
  MousePointerClick,
  MoveVertical,
  PlaySquare,
  Plus,
  Redo2,
  Shapes,
  Smartphone,
  Square,
  Columns3,
  Sun,
  Tablet,
  TextCursorInput,
  Trash2,
  Type,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import {
  canNest,
  createNode,
  isContainerType,
  NODE_LABELS,
  NODE_TYPES,
  type Device,
  type NodeStyle,
  type NodeType,
  type PageNode,
  type PageTree,
} from "@/lib/editor/schema";
import { findLocation, findNode } from "@/lib/editor/tree";
import { TEMPLATES } from "@/lib/editor/templates";
import { useEditorStore } from "@/lib/editor/store";
import { SAFE_ICON_NAMES } from "@/components/public/Renderer";
import { sanitizeHtml } from "@/lib/sanitize";

/* ------------------------------------------------------------------ */

export interface EditorMediaItem {
  id: string;
  url: string;
  name?: string;
}

export interface EditorProps {
  siteId: string;
  pageId: string;
  siteName?: string;
  siteSlug?: string;
  pageTitle?: string;
  pageDescription?: string;
  initialTree: PageTree;
  initialSeo?: Record<string, string>;
  media?: EditorMediaItem[];
}

const PALETTE_ICONS: Record<NodeType, LucideIcon> = {
  section: LayoutGrid,
  container: Square,
  columns: Columns3,
  heading: Heading,
  text: Type,
  image: ImageIcon,
  button: MousePointerClick,
  icon: Shapes,
  file: FileUp,
  html: Code2,
  spacer: MoveVertical,
  divider: Minus,
  video: PlaySquare,
  form: TextCursorInput,
};

type LeftTab = "elementos" | "camadas" | "modelos" | "midia" | "versoes";
type SaveStatus = "salvo" | "pendente" | "salvando" | "erro";

const str = (v: unknown, fb = "") => (typeof v === "string" ? v : fb);
const num = (v: unknown, fb: number) =>
  typeof v === "number" && Number.isFinite(v) ? v : fb;

/** Estilo efetivo do dispositivo (desktop como base). */
function effectiveStyle(node: PageNode, device: Device): CSSProperties {
  const merged: NodeStyle = {
    ...node.style.desktop,
    ...(device === "desktop" ? {} : node.style[device]),
  };
  const { hidden, ...rest } = merged;
  return {
    ...(rest as CSSProperties),
    ...(hidden ? { opacity: 0.35 } : {}),
  };
}

/* ------------------------------------------------------------------ */
/* Paleta                                                              */
/* ------------------------------------------------------------------ */

function PaletteItem({
  type,
  dark,
  onAdd,
}: {
  type: NodeType;
  dark: boolean;
  onAdd: (t: NodeType) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette:${type}`,
    data: { kind: "palette", type },
  });
  const Icon = PALETTE_ICONS[type];
  return (
    <button
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={() => onAdd(type)}
      title={`Adicionar ${NODE_LABELS[type]} (clique ou arraste)`}
      className={`flex cursor-grab flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-xs font-medium transition active:cursor-grabbing ${
        isDragging ? "opacity-40" : ""
      } ${
        dark
          ? "border-slate-800 bg-slate-900 text-slate-200 hover:border-blue-500 hover:text-blue-300"
          : "border-slate-200 bg-white text-slate-700 hover:border-blue-500 hover:text-blue-700"
      }`}
    >
      <Icon size={20} aria-hidden />
      {NODE_LABELS[type]}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Canvas                                                              */
/* ------------------------------------------------------------------ */

function LeafPreview({ node, device }: { node: PageNode; device: Device }) {
  const style = effectiveStyle(node, device);
  const p = node.props;
  switch (node.type) {
    case "heading": {
      const level = Math.min(6, Math.max(1, num(p.level, 2)));
      const Tag = `h${level}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
      return <Tag style={style}>{str(p.text, "Título")}</Tag>;
    }
    case "text":
      return (
        <p style={{ ...style, whiteSpace: "pre-line" }}>{str(p.text, "Texto")}</p>
      );
    case "image":
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={str(p.src)}
          alt={str(p.alt)}
          style={{ ...style, display: "block", height: "auto" }}
          draggable={false}
        />
      );
    case "button":
      return (
        <span style={{ ...style, textDecoration: "none" }}>
          {str(p.text, "Botão")}
        </span>
      );
    case "icon":
      return (
        <span style={{ ...style, display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Shapes size={num(p.size, 32)} aria-hidden />
          <span className="text-xs text-slate-400">{str(p.name, "check")}</span>
        </span>
      );
    case "file":
      return (
        <span style={{ ...style, display: "inline-flex", alignItems: "center", gap: 8 }}>
          <Download size={18} aria-hidden /> {str(p.label, "Baixar arquivo")}
        </span>
      );
    case "html":
      return (
        <iframe
          title="HTML personalizado"
          sandbox=""
          srcDoc={sanitizeHtml(str(p.html))}
          style={{ width: "100%", height: num(p.height, 200), border: 0, pointerEvents: "none" }}
        />
      );
    case "spacer":
      return (
        <div
          style={{ height: num(p.height, 40) }}
          className="flex items-center justify-center rounded border border-dashed border-slate-300 text-[11px] text-slate-400"
        >
          Espaçador {num(p.height, 40)}px
        </div>
      );
    case "divider":
      return <hr style={{ ...style, border: 0, borderTopWidth: 1, borderTopStyle: "solid" }} />;
    case "video":
      return (
        <div
          style={style}
          className="flex aspect-video w-full items-center justify-center rounded-2xl bg-slate-900 text-sm text-slate-300"
        >
          <PlaySquare size={28} className="mr-2" aria-hidden />
          {str(p.url) ? "Vídeo incorporado" : "Informe a URL do vídeo nas propriedades"}
        </div>
      );
    case "form":
      return (
        <div style={style} className="pointer-events-none">
          <p className="mb-1 text-xl font-bold text-slate-900">
            {str(p.title, "Formulário")}
          </p>
          <p className="mb-4 text-sm text-slate-600">{str(p.description)}</p>
          <div className="grid gap-3">
            {(Array.isArray(p.fields) ? (p.fields as string[]) : ["nome", "email"]).map(
              (f) => (
                <div
                  key={f}
                  className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm capitalize text-slate-400"
                >
                  {f}
                </div>
              ),
            )}
            <span className="rounded-full bg-blue-600 px-6 py-3 text-center font-semibold text-white">
              {str(p.buttonText, "Enviar")}
            </span>
          </div>
        </div>
      );
    default:
      return null;
  }
}

function CanvasNode({ node, device }: { node: PageNode; device: Device }) {
  const selectedId = useEditorStore((s) => s.selectedId);
  const select = useEditorStore((s) => s.select);
  const duplicate = useEditorStore((s) => s.duplicate);
  const copy = useEditorStore((s) => s.copy);
  const remove = useEditorStore((s) => s.remove);
  const selected = selectedId === node.id;

  const drag = useDraggable({
    id: `node:${node.id}`,
    data: { kind: "node", id: node.id, type: node.type },
  });
  const drop = useDroppable({
    id: `drop:${node.id}`,
    data: { kind: "drop", id: node.id },
  });

  const container = isContainerType(node.type);
  const style = effectiveStyle(node, device);
  const columnsStyle: CSSProperties =
    node.type === "columns"
      ? {
          display: "grid",
          gridTemplateColumns:
            device === "mobile"
              ? "1fr"
              : `repeat(${Math.max(1, node.children?.length ?? 2)}, minmax(0,1fr))`,
          gap: num(node.props.gap, 24),
        }
      : {};

  const inner: ReactNode = container ? (
    <>
      {(node.children ?? []).map((c) => (
        <CanvasNode key={c.id} node={c} device={device} />
      ))}
      {(node.children ?? []).length === 0 && (
        <div className="flex min-h-16 items-center justify-center rounded-lg border border-dashed border-slate-300 px-4 py-4 text-center text-xs text-slate-400">
          {NODE_LABELS[node.type]} vazio — solte elementos aqui
        </div>
      )}
    </>
  ) : (
    <LeafPreview node={node} device={device} />
  );

  return (
    <div
      ref={drop.setNodeRef}
      onClick={(e) => {
        e.stopPropagation();
        select(node.id);
      }}
      className={`group relative ${selected ? "outline outline-2 outline-blue-600" : "outline outline-1 outline-transparent hover:outline-blue-300"} ${
        drop.isOver ? "bg-blue-50/70 outline outline-2 outline-dashed outline-blue-500" : ""
      } ${drag.isDragging ? "opacity-40" : ""}`}
      style={container ? { ...style, ...columnsStyle } : undefined}
      data-node-id={node.id}
    >
      {drop.isOver && (
        <span className="pointer-events-none absolute -top-2 left-2 z-20 rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
          Soltar em {NODE_LABELS[node.type]}
        </span>
      )}
      <span
        className={`absolute -top-3 right-2 z-20 items-center gap-0.5 rounded-full bg-blue-600 py-0.5 pl-1 pr-1.5 text-[10px] font-semibold text-white shadow ${
          selected ? "flex" : "hidden group-hover:flex"
        }`}
      >
        <button
          ref={drag.setNodeRef}
          {...drag.listeners}
          {...drag.attributes}
          title="Arrastar para mover"
          className="cursor-grab rounded-full p-0.5 hover:bg-blue-500 active:cursor-grabbing"
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical size={12} aria-hidden />
        </button>
        {NODE_LABELS[node.type]}
        <button title="Duplicar" className="rounded-full p-0.5 hover:bg-blue-500"
          onClick={(e) => { e.stopPropagation(); duplicate(node.id); }}>
          <Copy size={12} aria-hidden />
        </button>
        <button title="Copiar" className="rounded-full p-0.5 hover:bg-blue-500"
          onClick={(e) => { e.stopPropagation(); copy(node.id); }}>
          <ClipboardPaste size={12} aria-hidden />
        </button>
        <button title="Excluir" className="rounded-full p-0.5 hover:bg-red-500"
          onClick={(e) => { e.stopPropagation(); remove(node.id); }}>
          <Trash2 size={12} aria-hidden />
        </button>
      </span>
      {inner}
    </div>
  );
}

function RootDrop({ children, empty }: { children: ReactNode; empty: boolean }) {
  const drop = useDroppable({ id: "drop:root", data: { kind: "drop", id: null } });
  const select = useEditorStore((s) => s.select);
  return (
    <div
      ref={drop.setNodeRef}
      onClick={() => select(null)}
      className={`min-h-[70vh] ${drop.isOver ? "outline outline-2 outline-dashed outline-blue-500" : ""}`}
    >
      {empty ? (
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-2 px-6 text-center">
          <LayoutTemplate size={36} className="text-blue-600" aria-hidden />
          <p className="font-semibold text-slate-700">Página em branco</p>
          <p className="max-w-sm text-sm text-slate-500">
            Clique num elemento da paleta, arraste para cá ou insira um modelo
            pronto na aba Modelos.
          </p>
        </div>
      ) : (
        children
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Camadas                                                             */
/* ------------------------------------------------------------------ */

function LayerRow({ node, depth, dark }: { node: PageNode; depth: number; dark: boolean }) {
  const selectedId = useEditorStore((s) => s.selectedId);
  const select = useEditorStore((s) => s.select);
  const snippet = str(node.props.text) || str(node.props.title) || str(node.props.label);
  return (
    <>
      <button
        onClick={() => select(node.id)}
        style={{ paddingLeft: 8 + depth * 16 }}
        className={`flex w-full items-center gap-2 rounded-md py-1.5 pr-2 text-left text-[13px] ${
          selectedId === node.id
            ? "bg-blue-600 font-medium text-white"
            : dark
              ? "text-slate-300 hover:bg-slate-800"
              : "text-slate-700 hover:bg-slate-100"
        }`}
      >
        <span className="shrink-0 font-medium">{NODE_LABELS[node.type]}</span>
        {snippet && <span className="truncate opacity-60">{snippet}</span>}
      </button>
      {(node.children ?? []).map((c) => (
        <LayerRow key={c.id} node={c} depth={depth + 1} dark={dark} />
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Campos do painel de propriedades                                    */
/* ------------------------------------------------------------------ */

function Field({ label, children, dark }: { label: string; children: ReactNode; dark: boolean }) {
  return (
    <label className="grid gap-1">
      <span className={`text-xs font-semibold uppercase tracking-wide ${dark ? "text-slate-400" : "text-slate-500"}`}>
        {label}
      </span>
      {children}
    </label>
  );
}

const inputCls = (dark: boolean) =>
  `w-full rounded-lg border px-2.5 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 ${
    dark
      ? "border-slate-700 bg-slate-900 text-slate-100"
      : "border-slate-300 bg-white text-slate-900"
  }`;

/* ------------------------------------------------------------------ */
/* Editor                                                              */
/* ------------------------------------------------------------------ */

export default function Editor(props: EditorProps) {
  const { siteId, pageId } = props;
  const tree = useEditorStore((s) => s.tree);
  const selectedId = useEditorStore((s) => s.selectedId);
  const device = useEditorStore((s) => s.device);
  const dirty = useEditorStore((s) => s.dirty);
  const canUndo = useEditorStore((s) => s.past.length > 0);
  const canRedo = useEditorStore((s) => s.future.length > 0);
  const clipboard = useEditorStore((s) => s.clipboard);
  const st = useEditorStore.getState;

  const [dark, setDark] = useState(false);
  const [tab, setTab] = useState<LeftTab>("elementos");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("salvo");
  const [publishing, setPublishing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [dragLabel, setDragLabel] = useState<string | null>(null);
  const [title, setTitle] = useState(props.pageTitle ?? "");
  const [description, setDescription] = useState(props.pageDescription ?? "");
  const [seo, setSeo] = useState({
    title: props.initialSeo?.title ?? "",
    description: props.initialSeo?.description ?? "",
    trackingId: props.initialSeo?.trackingId ?? "",
  });
  const [versions, setVersions] = useState<
    { id: string; label?: string; createdAt: string }[]
  >([]);
  const [mediaUrl, setMediaUrl] = useState("");
  const [extraMedia, setExtraMedia] = useState<EditorMediaItem[]>([]);

  const initialized = useRef(false);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    st().setTree(props.initialTree);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = useMemo(
    () => (selectedId ? findNode(tree, selectedId) : null),
    [tree, selectedId],
  );

  /* Autosave (debounce 1200ms) */
  const firstSave = useRef(true);
  const save = useCallback(async () => {
    setSaveStatus("salvando");
    try {
      const res = await fetch(`/api/pages/${pageId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draftTree: st().tree,
          title,
          description,
          seo,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      st().markSaved();
      setSaveStatus("salvo");
      return true;
    } catch {
      setSaveStatus("erro");
      return false;
    }
  }, [pageId, title, description, seo, st]);

  useEffect(() => {
    if (!initialized.current) return;
    if (firstSave.current) {
      firstSave.current = false;
      return;
    }
    setSaveStatus("pendente");
    const t = setTimeout(() => void save(), 1200);
    return () => clearTimeout(t);
  }, [tree, title, description, seo, save]);

  async function publish() {
    setPublishing(true);
    setMessage(null);
    try {
      const saved = await save();
      if (!saved) throw new Error("save");
      const res = await fetch(`/api/pages/${pageId}/publish`, { method: "POST" });
      if (!res.ok) throw new Error(String(res.status));
      setMessage("Página publicada com sucesso.");
    } catch {
      setMessage("Não foi possível publicar. Verifique a conexão e tente de novo.");
    } finally {
      setPublishing(false);
    }
  }

  const loadVersions = useCallback(async () => {
    try {
      const res = await fetch(`/api/pages/${pageId}/versions`);
      const data = (await res.json()) as { versions?: typeof versions };
      setVersions(data.versions ?? []);
    } catch {
      setVersions([]);
    }
  }, [pageId]);

  useEffect(() => {
    if (tab === "versoes") void loadVersions();
  }, [tab, loadVersions]);

  async function restoreVersion(versionId: string) {
    try {
      const res = await fetch(`/api/pages/${pageId}/versions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ versionId }),
      });
      const data = (await res.json()) as { page?: { draftTree: PageTree } };
      if (!res.ok || !data.page) throw new Error(String(res.status));
      st().setTree(data.page.draftTree);
      setMessage("Versão restaurada para o rascunho. Publique para valer no site.");
    } catch {
      setMessage("Não foi possível restaurar esta versão.");
    }
  }

  /* Atalhos de teclado */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable) return;
      const s = st();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) s.redo(); else s.undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault(); s.redo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
        e.preventDefault(); s.duplicate();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") {
        s.copy();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v") {
        s.paste();
      } else if ((e.key === "Delete" || e.key === "Backspace") && s.selectedId) {
        e.preventDefault(); s.remove();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [st]);

  /* Drag and drop */
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  function onDragStart(e: DragStartEvent) {
    const data = e.active.data.current as { kind: string; type?: NodeType } | undefined;
    setDragLabel(data?.type ? NODE_LABELS[data.type] : "Elemento");
  }

  function onDragEnd(e: DragEndEvent) {
    setDragLabel(null);
    const active = e.active.data.current as
      | { kind: "palette"; type: NodeType }
      | { kind: "node"; id: string; type: NodeType }
      | undefined;
    const over = e.over?.data.current as
      | { kind: "drop"; id: string | null }
      | undefined;
    if (!active || !over) return;

    const s = st();
    const currentTree = s.tree;
    try {
      let parentId: string | null;
      let index: number;

      if (over.id === null) {
        parentId = null;
        index = currentTree.root.length;
      } else {
        const target = findNode(currentTree, over.id);
        if (!target) return;
        if (active.kind === "node" && active.id === target.id) return;
        if (isContainerType(target.type) && canNest(target.type, active.type)) {
          parentId = target.id;
          index = (target.children ?? []).length;
        } else {
          const loc = findLocation(currentTree, target.id);
          if (!loc) return;
          parentId = loc.parent?.id ?? null;
          index = loc.index;
          if (active.kind === "node") {
            const from = findLocation(currentTree, active.id);
            if (
              from &&
              (from.parent?.id ?? null) === parentId &&
              from.index < index
            ) {
              index -= 1;
            }
          }
        }
      }

      if (active.kind === "palette") {
        s.add(createNode(active.type), parentId, index);
      } else {
        s.move(active.id, parentId, index);
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Não foi possível mover o elemento.");
    }
  }

  const addFromPalette = (type: NodeType) => {
    try {
      st().add(createNode(type));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Não foi possível adicionar.");
    }
  };

  /* Mídia: itens recebidos + imagens já usadas na página + adicionadas */
  const mediaItems = useMemo<EditorMediaItem[]>(() => {
    const used: EditorMediaItem[] = [];
    const walk = (nodes: PageNode[]) => {
      for (const n of nodes) {
        if (n.type === "image" && str(n.props.src)) {
          used.push({ id: `used-${n.id}`, url: str(n.props.src), name: str(n.props.alt, "Imagem da página") });
        }
        if (n.children) walk(n.children);
      }
    };
    walk(tree.root);
    const seen = new Set<string>();
    return [...(props.media ?? []), ...extraMedia, ...used].filter((m) => {
      if (seen.has(m.url)) return false;
      seen.add(m.url);
      return true;
    });
  }, [tree, props.media, extraMedia]);

  function applyMedia(url: string) {
    const s = st();
    if (selected?.type === "image") {
      s.update(selected.id, { props: { src: url } });
    } else {
      const img = createNode("image");
      img.props = { ...img.props, src: url };
      s.add(img);
    }
  }

  /* Classes por tema */
  const panel = dark
    ? "border-slate-800 bg-slate-950 text-slate-100"
    : "border-slate-200 bg-white text-slate-900";
  const muted = dark ? "text-slate-400" : "text-slate-500";
  const toolBtn = (active = false) =>
    `flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium transition disabled:opacity-40 ${
      active
        ? "bg-blue-600 text-white"
        : dark
          ? "text-slate-200 hover:bg-slate-800"
          : "text-slate-700 hover:bg-slate-100"
    }`;

  const saveLabel =
    saveStatus === "salvando"
      ? "Salvando..."
      : saveStatus === "pendente" || dirty
        ? "Alterações pendentes"
        : saveStatus === "erro"
          ? "Erro ao salvar"
          : "Salvo automaticamente";

  const deviceWidth =
    device === "desktop" ? "w-full" : device === "tablet" ? "w-[768px] max-w-full" : "w-[390px] max-w-full";

  /* Painel de propriedades do nó selecionado */
  const setProp = (key: string, value: unknown) => {
    if (selected) st().update(selected.id, { props: { [key]: value } });
  };
  const setStyle = (key: string, value: string | number | boolean | undefined) => {
    if (selected) {
      st().update(selected.id, { style: { [device]: { [key]: value } } });
    }
  };
  const eff = selected
    ? { ...selected.style.desktop, ...(device === "desktop" ? {} : selected.style[device]) }
    : {};
  const styleNum = (key: string) =>
    typeof eff[key] === "number" ? (eff[key] as number) : "";
  const styleStr = (key: string, fb = "") =>
    typeof eff[key] === "string" ? (eff[key] as string) : fb;

  const contentFields = () => {
    if (!selected) return null;
    const p = selected.props;
    switch (selected.type) {
      case "heading":
        return (
          <>
            <Field label="Texto" dark={dark}>
              <textarea rows={2} className={inputCls(dark)} value={str(p.text)}
                onChange={(e) => setProp("text", e.target.value)} />
            </Field>
            <Field label="Nível" dark={dark}>
              <select className={inputCls(dark)} value={num(p.level, 2)}
                onChange={(e) => setProp("level", Number(e.target.value))}>
                {[1, 2, 3, 4, 5, 6].map((l) => (
                  <option key={l} value={l}>H{l}</option>
                ))}
              </select>
            </Field>
          </>
        );
      case "text":
        return (
          <Field label="Texto" dark={dark}>
            <textarea rows={5} className={inputCls(dark)} value={str(p.text)}
              onChange={(e) => setProp("text", e.target.value)} />
          </Field>
        );
      case "image":
        return (
          <>
            <Field label="URL da imagem" dark={dark}>
              <input className={inputCls(dark)} value={str(p.src)}
                onChange={(e) => setProp("src", e.target.value)} placeholder="https://..." />
            </Field>
            <Field label="Texto alternativo" dark={dark}>
              <input className={inputCls(dark)} value={str(p.alt)}
                onChange={(e) => setProp("alt", e.target.value)} />
            </Field>
            <Field label="Link ao clicar (opcional)" dark={dark}>
              <input className={inputCls(dark)} value={str(p.href)}
                onChange={(e) => setProp("href", e.target.value)} placeholder="https://..." />
            </Field>
          </>
        );
      case "button":
        return (
          <>
            <Field label="Texto do botão" dark={dark}>
              <input className={inputCls(dark)} value={str(p.text)}
                onChange={(e) => setProp("text", e.target.value)} />
            </Field>
            <Field label="Link" dark={dark}>
              <input className={inputCls(dark)} value={str(p.href)}
                onChange={(e) => setProp("href", e.target.value)} placeholder="#contato ou https://..." />
            </Field>
            <Field label="Abrir em" dark={dark}>
              <select className={inputCls(dark)} value={str(p.target, "_self")}
                onChange={(e) => setProp("target", e.target.value)}>
                <option value="_self">Mesma aba</option>
                <option value="_blank">Nova aba</option>
              </select>
            </Field>
          </>
        );
      case "icon":
        return (
          <>
            <Field label="Ícone" dark={dark}>
              <select className={inputCls(dark)} value={str(p.name, "check")}
                onChange={(e) => setProp("name", e.target.value)}>
                {SAFE_ICON_NAMES.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </Field>
            <Field label="Tamanho (px)" dark={dark}>
              <input type="number" className={inputCls(dark)} value={num(p.size, 32)}
                onChange={(e) => setProp("size", Number(e.target.value))} />
            </Field>
          </>
        );
      case "file":
        return (
          <>
            <Field label="Texto do link" dark={dark}>
              <input className={inputCls(dark)} value={str(p.label)}
                onChange={(e) => setProp("label", e.target.value)} />
            </Field>
            <Field label="URL do arquivo" dark={dark}>
              <input className={inputCls(dark)} value={str(p.href)}
                onChange={(e) => setProp("href", e.target.value)} placeholder="https://..." />
            </Field>
          </>
        );
      case "html":
        return (
          <>
            <Field label="Código HTML" dark={dark}>
              <textarea rows={6} className={`${inputCls(dark)} font-mono text-xs`} value={str(p.html)}
                onChange={(e) => setProp("html", e.target.value)} />
            </Field>
            <Field label="Altura (px)" dark={dark}>
              <input type="number" className={inputCls(dark)} value={num(p.height, 200)}
                onChange={(e) => setProp("height", Number(e.target.value))} />
            </Field>
            <p className={`text-xs ${muted}`}>
              O HTML é sanitizado e exibido num quadro isolado (sandbox) no site publicado.
            </p>
          </>
        );
      case "spacer":
        return (
          <Field label="Altura (px)" dark={dark}>
            <input type="number" className={inputCls(dark)} value={num(p.height, 40)}
              onChange={(e) => setProp("height", Number(e.target.value))} />
          </Field>
        );
      case "video":
        return (
          <Field label="URL do YouTube ou Vimeo" dark={dark}>
            <input className={inputCls(dark)} value={str(p.url)}
              onChange={(e) => setProp("url", e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..." />
          </Field>
        );
      case "form": {
        const fields = Array.isArray(p.fields) ? (p.fields as string[]) : [];
        const toggle = (f: string, on: boolean) =>
          setProp("fields", on ? [...fields, f] : fields.filter((x) => x !== f));
        return (
          <>
            <Field label="Título" dark={dark}>
              <input className={inputCls(dark)} value={str(p.title)}
                onChange={(e) => setProp("title", e.target.value)} />
            </Field>
            <Field label="Descrição" dark={dark}>
              <textarea rows={2} className={inputCls(dark)} value={str(p.description)}
                onChange={(e) => setProp("description", e.target.value)} />
            </Field>
            <Field label="Texto do botão" dark={dark}>
              <input className={inputCls(dark)} value={str(p.buttonText)}
                onChange={(e) => setProp("buttonText", e.target.value)} />
            </Field>
            <Field label="Mensagem de sucesso" dark={dark}>
              <input className={inputCls(dark)} value={str(p.successMessage)}
                onChange={(e) => setProp("successMessage", e.target.value)} />
            </Field>
            <div className="grid gap-1.5">
              <span className={`text-xs font-semibold uppercase tracking-wide ${muted}`}>Campos</span>
              {["nome", "email", "telefone", "mensagem"].map((f) => (
                <label key={f} className="flex items-center gap-2 text-sm capitalize">
                  <input type="checkbox" checked={fields.includes(f)}
                    onChange={(e) => toggle(f, e.target.checked)}
                    className="h-4 w-4 accent-blue-600" />
                  {f}
                </label>
              ))}
            </div>
            <p className={`text-xs ${muted}`}>
              Envios viram leads do site (POST /api/leads).
            </p>
          </>
        );
      }
      case "section":
        return (
          <Field label="Âncora (id da seção)" dark={dark}>
            <input className={inputCls(dark)} value={str(p.anchor)}
              onChange={(e) => setProp("anchor", e.target.value)} placeholder="contato" />
          </Field>
        );
      case "columns":
        return (
          <Field label="Espaço entre colunas (px)" dark={dark}>
            <input type="number" className={inputCls(dark)} value={num(p.gap, 24)}
              onChange={(e) => setProp("gap", Number(e.target.value))} />
          </Field>
        );
      default:
        return <p className={`text-sm ${muted}`}>Sem conteúdo editável.</p>;
    }
  };

  const tabs: { id: LeftTab; label: string; icon: LucideIcon }[] = [
    { id: "elementos", label: "Elementos", icon: Plus },
    { id: "camadas", label: "Camadas", icon: Layers },
    { id: "modelos", label: "Modelos", icon: LayoutTemplate },
    { id: "midia", label: "Mídia", icon: ImageIcon },
    { id: "versoes", label: "Versões", icon: History },
  ];

  return (
    <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
      <div className={`flex h-screen flex-col ${dark ? "bg-slate-950" : "bg-slate-100"}`}>
        {/* Barra superior */}
        <header className={`flex h-14 shrink-0 items-center gap-2 border-b px-3 ${panel}`}>
          <div className="mr-1 min-w-0">
            <p className="truncate text-sm font-bold leading-tight">
              {props.siteName ?? "Site"}
            </p>
            <p className={`truncate text-xs leading-tight ${muted}`}>
              {title || "Página"} · {saveLabel}
            </p>
          </div>

          <div className={`mx-auto flex items-center gap-1 rounded-xl border p-1 ${dark ? "border-slate-800" : "border-slate-200"}`}>
            {(
              [
                ["desktop", Monitor, "Computador"],
                ["tablet", Tablet, "Tablet"],
                ["mobile", Smartphone, "Celular"],
              ] as [Device, LucideIcon, string][]
            ).map(([d, Icon, label]) => (
              <button key={d} title={label} onClick={() => st().setDevice(d)}
                className={toolBtn(device === d)}>
                <Icon size={17} aria-hidden />
              </button>
            ))}
          </div>

          <button title="Desfazer (Ctrl+Z)" disabled={!canUndo} onClick={() => st().undo()} className={toolBtn()}>
            <Undo2 size={17} aria-hidden />
          </button>
          <button title="Refazer (Ctrl+Shift+Z)" disabled={!canRedo} onClick={() => st().redo()} className={toolBtn()}>
            <Redo2 size={17} aria-hidden />
          </button>
          <button title="Copiar elemento" disabled={!selected} onClick={() => st().copy()} className={toolBtn()}>
            <Copy size={17} aria-hidden />
          </button>
          <button title="Colar elemento" disabled={!clipboard} onClick={() => st().paste()} className={toolBtn()}>
            <ClipboardPaste size={17} aria-hidden />
          </button>
          <button title="Duplicar (Ctrl+D)" disabled={!selected} onClick={() => st().duplicate()} className={toolBtn()}>
            <Plus size={17} aria-hidden />
          </button>
          <button title="Excluir (Delete)" disabled={!selected} onClick={() => st().remove()} className={toolBtn()}>
            <Trash2 size={17} aria-hidden />
          </button>
          <button title={dark ? "Tema claro" : "Tema escuro"} onClick={() => setDark(!dark)} className={toolBtn()}>
            {dark ? <Sun size={17} aria-hidden /> : <Moon size={17} aria-hidden />}
          </button>
          {props.siteSlug && (
            <a href={`/sites/${props.siteSlug}`} target="_blank" rel="noreferrer" className={toolBtn()}>
              <Eye size={17} aria-hidden /> Ver site
            </a>
          )}
          <button
            onClick={() => void publish()}
            disabled={publishing}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            <Check size={16} aria-hidden />
            {publishing ? "Publicando..." : "Publicar"}
          </button>
        </header>

        {message && (
          <div className="flex shrink-0 items-center justify-between bg-blue-50 px-4 py-2 text-sm font-medium text-blue-900">
            <span>{message}</span>
            <button onClick={() => setMessage(null)} className="font-bold">Fechar</button>
          </div>
        )}

        <div className="flex min-h-0 flex-1">
          {/* Painel esquerdo */}
          <aside className={`flex w-64 shrink-0 flex-col border-r ${panel}`}>
            <nav className={`flex flex-wrap gap-1 border-b p-2 ${dark ? "border-slate-800" : "border-slate-200"}`}>
              {tabs.map(({ id, label, icon: Icon }) => (
                <button key={id} onClick={() => setTab(id)} className={toolBtn(tab === id)}>
                  <Icon size={15} aria-hidden /> {label}
                </button>
              ))}
            </nav>
            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              {tab === "elementos" && (
                <>
                  <p className={`mb-3 text-xs ${muted}`}>
                    Clique para adicionar ou arraste para a página.
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {NODE_TYPES.map((t) => (
                      <PaletteItem key={t} type={t} dark={dark} onAdd={addFromPalette} />
                    ))}
                  </div>
                </>
              )}
              {tab === "camadas" && (
                <div className="grid gap-0.5">
                  {tree.root.length === 0 && (
                    <p className={`text-sm ${muted}`}>Nenhum elemento ainda.</p>
                  )}
                  {tree.root.map((n) => (
                    <LayerRow key={n.id} node={n} depth={0} dark={dark} />
                  ))}
                </div>
              )}
              {tab === "modelos" && (
                <div className="grid gap-2">
                  {TEMPLATES.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => {
                        try {
                          st().add(t.create(), null);
                          setMessage(`Modelo ${t.name} inserido no fim da página.`);
                        } catch {
                          setMessage("Não foi possível inserir o modelo.");
                        }
                      }}
                      className={`rounded-xl border p-3 text-left transition ${
                        dark
                          ? "border-slate-800 hover:border-blue-500"
                          : "border-slate-200 hover:border-blue-500"
                      }`}
                    >
                      <span className="block text-sm font-semibold">{t.name}</span>
                      <span className={`block text-xs ${muted}`}>{t.description}</span>
                    </button>
                  ))}
                </div>
              )}
              {tab === "midia" && (
                <div className="grid gap-3">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const url = mediaUrl.trim();
                      if (!url) return;
                      setExtraMedia((m) => [
                        { id: `m-${Date.now()}`, url, name: "Imagem adicionada" },
                        ...m,
                      ]);
                      setMediaUrl("");
                    }}
                    className="grid gap-2"
                  >
                    <Field label="Adicionar por URL" dark={dark}>
                      <input className={inputCls(dark)} value={mediaUrl}
                        onChange={(e) => setMediaUrl(e.target.value)}
                        placeholder="https://..." />
                    </Field>
                    <button className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700">
                      Adicionar à lista
                    </button>
                  </form>
                  <p className={`text-xs ${muted}`}>
                    Clique numa imagem para aplicar no elemento selecionado ou
                    inserir na página.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {mediaItems.map((m) => (
                      <button key={m.id} onClick={() => applyMedia(m.url)}
                        title={m.name ?? m.url}
                        className={`overflow-hidden rounded-lg border text-left ${dark ? "border-slate-800" : "border-slate-200"}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={m.url} alt={m.name ?? ""} className="h-20 w-full object-cover" loading="lazy" />
                        <span className={`block truncate px-1.5 py-1 text-[11px] ${muted}`}>
                          {m.name ?? m.url}
                        </span>
                      </button>
                    ))}
                    {mediaItems.length === 0 && (
                      <p className={`col-span-2 text-sm ${muted}`}>Nenhuma mídia ainda.</p>
                    )}
                  </div>
                </div>
              )}
              {tab === "versoes" && (
                <div className="grid gap-2">
                  <p className={`text-xs ${muted}`}>
                    Cada publicação gera uma versão. Restaurar volta o rascunho
                    (publique depois para valer).
                  </p>
                  {versions.map((v) => (
                    <div key={v.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${dark ? "border-slate-800" : "border-slate-200"}`}>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{v.label ?? "Versão"}</p>
                        <p className={`text-xs ${muted}`}>
                          {new Date(v.createdAt).toLocaleString("pt-BR")}
                        </p>
                      </div>
                      <button onClick={() => void restoreVersion(v.id)}
                        className="shrink-0 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700">
                        Restaurar
                      </button>
                    </div>
                  ))}
                  {versions.length === 0 && (
                    <p className={`text-sm ${muted}`}>Nenhuma versão publicada ainda.</p>
                  )}
                </div>
              )}
            </div>
          </aside>

          {/* Canvas */}
          <main className={`min-w-0 flex-1 overflow-auto p-4 ${dark ? "bg-slate-900" : "bg-slate-200"}`}>
            <div
              className={`mx-auto bg-white shadow-xl transition-all duration-300 ${deviceWidth}`}
            >
              <RootDrop empty={tree.root.length === 0}>
                {tree.root.map((n) => (
                  <CanvasNode key={n.id} node={n} device={device} />
                ))}
              </RootDrop>
            </div>
            <p className={`mt-3 text-center text-xs ${muted}`}>
              Editando para {device === "desktop" ? "computador" : device === "tablet" ? "tablet" : "celular"} ·
              site {siteId} · página {pageId}
            </p>
          </main>

          {/* Painel direito */}
          <aside className={`w-80 shrink-0 overflow-y-auto border-l p-4 ${panel}`}>
            {selected ? (
              <div className="grid gap-4">
                <div>
                  <h2 className="text-base font-bold">{NODE_LABELS[selected.type]}</h2>
                  <p className={`text-xs ${muted}`}>
                    Estilo aplicado ao dispositivo selecionado ({device}).
                  </p>
                </div>
                {contentFields()}

                <hr className={dark ? "border-slate-800" : "border-slate-200"} />
                <h3 className="text-sm font-bold">Estilo</h3>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Cor do texto" dark={dark}>
                    <div className="flex items-center gap-2">
                      <input type="color" className="h-9 w-10 shrink-0 cursor-pointer rounded border border-slate-300 bg-transparent"
                        value={styleStr("color", "#0f172a")}
                        onChange={(e) => setStyle("color", e.target.value)} />
                      <input className={inputCls(dark)} value={styleStr("color")}
                        onChange={(e) => setStyle("color", e.target.value)} placeholder="#0f172a" />
                    </div>
                  </Field>
                  <Field label="Fundo" dark={dark}>
                    <div className="flex items-center gap-2">
                      <input type="color" className="h-9 w-10 shrink-0 cursor-pointer rounded border border-slate-300 bg-transparent"
                        value={styleStr("backgroundColor", "#ffffff")}
                        onChange={(e) => setStyle("backgroundColor", e.target.value)} />
                      <input className={inputCls(dark)} value={styleStr("backgroundColor")}
                        onChange={(e) => setStyle("backgroundColor", e.target.value)} placeholder="#ffffff" />
                    </div>
                  </Field>
                  <Field label="Fonte (px)" dark={dark}>
                    <input type="number" className={inputCls(dark)} value={styleNum("fontSize")}
                      onChange={(e) => setStyle("fontSize", e.target.value === "" ? undefined : Number(e.target.value))} />
                  </Field>
                  <Field label="Alinhamento" dark={dark}>
                    <select className={inputCls(dark)} value={styleStr("textAlign", "left")}
                      onChange={(e) => setStyle("textAlign", e.target.value)}>
                      <option value="left">Esquerda</option>
                      <option value="center">Centro</option>
                      <option value="right">Direita</option>
                      <option value="justify">Justificado</option>
                    </select>
                  </Field>
                  <Field label="Padding (px)" dark={dark}>
                    <input type="number" className={inputCls(dark)} value={styleNum("padding")}
                      onChange={(e) => setStyle("padding", e.target.value === "" ? undefined : Number(e.target.value))} />
                  </Field>
                  <Field label="Margin (px)" dark={dark}>
                    <input type="number" className={inputCls(dark)} value={styleNum("margin")}
                      onChange={(e) => setStyle("margin", e.target.value === "" ? undefined : Number(e.target.value))} />
                  </Field>
                  <Field label="Cantos (radius px)" dark={dark}>
                    <input type="number" className={inputCls(dark)} value={styleNum("borderRadius")}
                      onChange={(e) => setStyle("borderRadius", e.target.value === "" ? undefined : Number(e.target.value))} />
                  </Field>
                  <Field label="Largura máxima (px)" dark={dark}>
                    <input type="number" className={inputCls(dark)} value={styleNum("maxWidth")}
                      onChange={(e) => setStyle("maxWidth", e.target.value === "" ? undefined : Number(e.target.value))} />
                  </Field>
                </div>

                <div className="grid gap-1.5">
                  <span className={`text-xs font-semibold uppercase tracking-wide ${muted}`}>
                    Visibilidade
                  </span>
                  {(
                    [
                      ["desktop", "Computador"],
                      ["tablet", "Tablet"],
                      ["mobile", "Celular"],
                    ] as [Device, string][]
                  ).map(([d, label]) => (
                    <label key={d} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={!selected.style[d].hidden}
                        onChange={(e) =>
                          st().update(selected.id, {
                            style: { [d]: { hidden: !e.target.checked } },
                          })
                        }
                        className="h-4 w-4 accent-blue-600"
                      />
                      Mostrar no {label.toLowerCase()}
                    </label>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid gap-2">
                <h2 className="text-base font-bold">Nenhum elemento selecionado</h2>
                <p className={`text-sm ${muted}`}>
                  Clique num elemento da página para editar conteúdo e estilo,
                  ou adicione algo pela paleta à esquerda.
                </p>
              </div>
            )}

            <hr className={`my-5 ${dark ? "border-slate-800" : "border-slate-200"}`} />
            <div className="grid gap-4">
              <h3 className="text-sm font-bold">Página e SEO</h3>
              <Field label="Título da página" dark={dark}>
                <input className={inputCls(dark)} value={title}
                  onChange={(e) => setTitle(e.target.value)} />
              </Field>
              <Field label="Descrição" dark={dark}>
                <textarea rows={2} className={inputCls(dark)} value={description}
                  onChange={(e) => setDescription(e.target.value)} />
              </Field>
              <Field label="SEO — título (Google)" dark={dark}>
                <input className={inputCls(dark)} value={seo.title}
                  onChange={(e) => setSeo({ ...seo, title: e.target.value })}
                  placeholder={title || "Título que aparece no Google"} />
              </Field>
              <Field label="SEO — descrição" dark={dark}>
                <textarea rows={3} className={inputCls(dark)} value={seo.description}
                  onChange={(e) => setSeo({ ...seo, description: e.target.value })}
                  placeholder="Resumo da página nos resultados de busca" />
              </Field>
              <Field label="Tracking — Google Analytics (G-...)" dark={dark}>
                <input className={inputCls(dark)} value={seo.trackingId}
                  onChange={(e) => setSeo({ ...seo, trackingId: e.target.value })}
                  placeholder="G-XXXXXXXXXX" />
              </Field>
            </div>
          </aside>
        </div>
      </div>

      <DragOverlay>
        {dragLabel ? (
          <div className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-xl">
            {dragLabel}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
