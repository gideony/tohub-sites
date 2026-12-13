import { z } from "zod";

/**
 * Esquema da árvore de página do editor ToHub Sites.
 *
 * Uma página é uma `PageTree` (schemaVersion 1) cuja raiz é uma lista de
 * nós. Cada nó tem props livres (conteúdo) e estilos por dispositivo
 * (desktop / tablet / mobile). O renderer público e o editor compartilham
 * estes tipos; nenhum dos dois deve inventar campos fora daqui.
 */

export const NODE_TYPES = [
  "section",
  "container",
  "columns",
  "heading",
  "text",
  "image",
  "button",
  "icon",
  "file",
  "html",
  "spacer",
  "divider",
  "video",
  "form",
] as const;

export type NodeType = (typeof NODE_TYPES)[number];

export type Device = "desktop" | "tablet" | "mobile";
export const DEVICES: Device[] = ["desktop", "tablet", "mobile"];

/** Estilo de um dispositivo. Chaves em camelCase (CSSProperties-like). */
export interface NodeStyle {
  color?: string;
  backgroundColor?: string;
  backgroundImage?: string;
  fontSize?: number | string;
  fontWeight?: number | string;
  lineHeight?: number | string;
  letterSpacing?: number | string;
  textAlign?: "left" | "center" | "right" | "justify";
  padding?: number | string;
  paddingTop?: number | string;
  paddingRight?: number | string;
  paddingBottom?: number | string;
  paddingLeft?: number | string;
  margin?: number | string;
  marginTop?: number | string;
  marginRight?: number | string;
  marginBottom?: number | string;
  marginLeft?: number | string;
  borderRadius?: number | string;
  borderWidth?: number | string;
  borderColor?: string;
  borderStyle?: string;
  width?: number | string;
  maxWidth?: number | string;
  minHeight?: number | string;
  height?: number | string;
  display?: string;
  flexDirection?: string;
  alignItems?: string;
  justifyContent?: string;
  gap?: number | string;
  gridTemplateColumns?: string;
  boxShadow?: string;
  opacity?: number | string;
  /** Oculta o nó apenas neste dispositivo. */
  hidden?: boolean;
  [key: string]: string | number | boolean | undefined;
}

export interface DeviceStyles {
  desktop: NodeStyle;
  tablet: NodeStyle;
  mobile: NodeStyle;
}

export interface PageNode {
  id: string;
  type: NodeType;
  props: Record<string, unknown>;
  style: DeviceStyles;
  children?: PageNode[];
}

export interface PageTree {
  schemaVersion: 1;
  root: PageNode[];
}

export const emptyTree = (): PageTree => ({ schemaVersion: 1, root: [] });

export const emptyStyles = (): DeviceStyles => ({
  desktop: {},
  tablet: {},
  mobile: {},
});

let counter = 0;
/** Id único e estável o bastante para nós (sem depender de crypto no SSR). */
export function newNodeId(prefix = "n"): string {
  counter += 1;
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}_${rand}`;
}

/* ------------------------------------------------------------------ */
/* Zod (recursivo)                                                     */
/* ------------------------------------------------------------------ */

const styleValue = z.union([z.string(), z.number(), z.boolean()]);
const nodeStyleSchema = z.record(z.string(), styleValue.optional());

export const deviceStylesSchema = z.object({
  desktop: nodeStyleSchema.default({}),
  tablet: nodeStyleSchema.default({}),
  mobile: nodeStyleSchema.default({}),
});

export const pageNodeSchema: z.ZodType<PageNode, z.ZodTypeDef, unknown> = z.lazy(() =>
  z.object({
    id: z.string().min(1).max(120),
    type: z.enum(NODE_TYPES),
    props: z.record(z.string(), z.unknown()).default({}),
    style: deviceStylesSchema.default({ desktop: {}, tablet: {}, mobile: {} }),
    children: z.array(pageNodeSchema).max(200).optional(),
  }),
);

export const pageTreeSchema = z.object({
  schemaVersion: z.literal(1),
  root: z.array(pageNodeSchema).max(500),
});

export type ValidateResult =
  | { ok: true; tree: PageTree }
  | { ok: false; errors: string[] };

/** Valida (e normaliza defaults) uma árvore vinda de fora (API, banco, import). */
export function validateTree(input: unknown): ValidateResult {
  const parsed = pageTreeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map(
        (i) => `${i.path.join(".") || "tree"}: ${i.message}`,
      ),
    };
  }
  const tree = parsed.data as PageTree;
  // ids duplicados quebram seleção/dnd: rejeita.
  const seen = new Set<string>();
  const dup: string[] = [];
  const walk = (nodes: PageNode[]) => {
    for (const n of nodes) {
      if (seen.has(n.id)) dup.push(n.id);
      seen.add(n.id);
      if (n.children) walk(n.children);
    }
  };
  walk(tree.root);
  if (dup.length) {
    return { ok: false, errors: [`ids duplicados: ${[...new Set(dup)].join(", ")}`] };
  }
  return { ok: true, tree };
}

/** Versão que lança em caso de árvore inválida. */
export function parseTree(input: unknown): PageTree {
  const r = validateTree(input);
  if (!r.ok) throw new Error(`Árvore de página inválida: ${r.errors.join("; ")}`);
  return r.tree;
}

/* ------------------------------------------------------------------ */
/* Regras de aninhamento                                               */
/* ------------------------------------------------------------------ */

const LEAF: NodeType[] = [
  "heading",
  "text",
  "image",
  "button",
  "icon",
  "file",
  "html",
  "spacer",
  "divider",
  "video",
];

const FLOW_CONTENT: NodeType[] = [
  "container",
  "columns",
  "heading",
  "text",
  "image",
  "button",
  "icon",
  "file",
  "html",
  "spacer",
  "divider",
  "video",
  "form",
];

/**
 * Pode `child` viver dentro de `parent`?
 * `parent === null` representa a raiz da página.
 */
export function canNest(parent: NodeType | null, child: NodeType): boolean {
  if (parent === null) {
    // Na raiz qualquer bloco é aceito (seções são o uso típico, mas o
    // usuário pode soltar um título solto sem precisar de seção antes).
    return true;
  }
  if (LEAF.includes(parent)) return false;
  switch (parent) {
    case "section":
      return child !== "section" && FLOW_CONTENT.includes(child);
    case "container":
      return child !== "section" && FLOW_CONTENT.includes(child);
    case "columns":
      // Colunas só aceitam containers (cada container é uma coluna).
      return child === "container";
    case "form":
      return ["heading", "text", "button", "spacer", "divider"].includes(child);
    default:
      return false;
  }
}

export function isContainerType(type: NodeType): boolean {
  return type === "section" || type === "container" || type === "columns" || type === "form";
}

export const NODE_LABELS: Record<NodeType, string> = {
  section: "Seção",
  container: "Container",
  columns: "Colunas",
  heading: "Título",
  text: "Texto",
  image: "Imagem",
  button: "Botão",
  icon: "Ícone",
  file: "Arquivo",
  html: "HTML personalizado",
  spacer: "Espaçador",
  divider: "Divisor",
  video: "Vídeo",
  form: "Formulário",
};

/* ------------------------------------------------------------------ */
/* createNode — defaults em pt-BR                                      */
/* ------------------------------------------------------------------ */

function base(type: NodeType, props: Record<string, unknown>): PageNode {
  return { id: newNodeId(type), type, props, style: emptyStyles() };
}

export function createNode(type: NodeType): PageNode {
  switch (type) {
    case "section": {
      const n = base(type, { anchor: "" });
      n.style.desktop = { paddingTop: 64, paddingBottom: 64, paddingLeft: 24, paddingRight: 24 };
      n.style.mobile = { paddingTop: 40, paddingBottom: 40, paddingLeft: 16, paddingRight: 16 };
      n.children = [
        (() => {
          const c = createNode("container");
          c.children = [createNode("heading"), createNode("text")];
          return c;
        })(),
      ];
      return n;
    }
    case "container": {
      const n = base(type, {});
      n.style.desktop = { maxWidth: 1100, marginLeft: "auto", marginRight: "auto", width: "100%" };
      n.children = [];
      return n;
    }
    case "columns": {
      const n = base(type, { columns: 2, gap: 24 });
      n.style.desktop = { display: "grid", gap: 24 };
      n.children = [createNode("container"), createNode("container")];
      // containers-coluna não devem centralizar com maxWidth
      for (const c of n.children) c.style.desktop = { width: "100%" };
      return n;
    }
    case "heading": {
      const n = base(type, { text: "Título da seção", level: 2 });
      n.style.desktop = { fontSize: 36, fontWeight: 700, lineHeight: 1.15, marginBottom: 16, color: "#0f172a" };
      n.style.mobile = { fontSize: 28 };
      return n;
    }
    case "text": {
      const n = base(type, {
        text: "Escreva aqui o texto desta seção. Conte o que sua empresa faz e por que o cliente deve confiar em você.",
      });
      n.style.desktop = { fontSize: 17, lineHeight: 1.6, marginBottom: 16, color: "#334155" };
      return n;
    }
    case "image": {
      const n = base(type, {
        src: "https://placehold.co/1200x675/e2e8f0/64748b?text=Sua+imagem",
        alt: "Imagem ilustrativa",
        href: "",
      });
      n.style.desktop = { width: "100%", borderRadius: 16, marginBottom: 16 };
      return n;
    }
    case "button": {
      const n = base(type, { text: "Fale conosco", href: "#contato", target: "_self" });
      n.style.desktop = {
        display: "inline-block",
        backgroundColor: "#2563eb",
        color: "#ffffff",
        fontSize: 16,
        fontWeight: 600,
        paddingTop: 14,
        paddingBottom: 14,
        paddingLeft: 28,
        paddingRight: 28,
        borderRadius: 999,
        textAlign: "center",
      };
      return n;
    }
    case "icon": {
      const n = base(type, { name: "check", size: 32 });
      n.style.desktop = { color: "#2563eb", marginBottom: 12 };
      return n;
    }
    case "file": {
      const n = base(type, { label: "Baixar arquivo", href: "", fileName: "" });
      n.style.desktop = { color: "#2563eb", fontSize: 16, fontWeight: 600, marginBottom: 12 };
      return n;
    }
    case "html": {
      const n = base(type, {
        html: "<div style=\"font-family:sans-serif;padding:16px\">HTML personalizado</div>",
        height: 200,
      });
      return n;
    }
    case "spacer": {
      return base(type, { height: 40 });
    }
    case "divider": {
      const n = base(type, {});
      n.style.desktop = {
        borderColor: "#e2e8f0",
        marginTop: 24,
        marginBottom: 24,
      };
      return n;
    }
    case "video": {
      const n = base(type, { url: "", title: "Vídeo" });
      n.style.desktop = { width: "100%", borderRadius: 16, marginBottom: 16 };
      return n;
    }
    case "form": {
      const n = base(type, {
        title: "Peça um orçamento",
        description: "Preencha os dados e retornamos em horário comercial.",
        buttonText: "Enviar",
        successMessage: "Recebido! Entraremos em contato em breve.",
        fields: ["nome", "email", "telefone", "mensagem"],
      });
      n.style.desktop = {
        backgroundColor: "#ffffff",
        borderRadius: 16,
        padding: 24,
        boxShadow: "0 10px 30px rgba(15,23,42,0.08)",
      };
      n.children = [];
      return n;
    }
  }
}
