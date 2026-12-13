"use client";

import { useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Download,
  Facebook,
  Heart,
  Instagram,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Play,
  Shield,
  ShoppingCart,
  Star,
  Truck,
  Users,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { Device, NodeStyle, PageNode, PageTree } from "@/lib/editor/schema";
import { sanitizeHtml } from "@/lib/sanitize";

/**
 * Renderer público da árvore de página.
 * Sem nenhum código do editor: só lê a PageTree e emite HTML + CSS
 * responsivo (desktop base, tablet <=1024px, mobile <=640px).
 */

const ICONS: Record<string, LucideIcon> = {
  check: Check,
  zap: Zap,
  shield: Shield,
  star: Star,
  heart: Heart,
  phone: Phone,
  mail: Mail,
  "map-pin": MapPin,
  clock: Clock,
  calendar: Calendar,
  users: Users,
  "message-circle": MessageCircle,
  "shopping-cart": ShoppingCart,
  truck: Truck,
  download: Download,
  play: Play,
  "arrow-right": ArrowRight,
  instagram: Instagram,
  facebook: Facebook,
  menu: Menu,
  x: X,
};

export const SAFE_ICON_NAMES = Object.keys(ICONS);

const PX_PROPS = new Set([
  "fontSize", "padding", "paddingTop", "paddingRight", "paddingBottom",
  "paddingLeft", "margin", "marginTop", "marginRight", "marginBottom",
  "marginLeft", "borderRadius", "borderWidth", "width", "maxWidth",
  "minHeight", "height", "gap", "letterSpacing",
]);

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

function styleToCss(style: NodeStyle): string {
  const decls: string[] = [];
  for (const [key, value] of Object.entries(style)) {
    if (value === undefined || value === "" || key === "hidden") continue;
    const v =
      typeof value === "number" && PX_PROPS.has(key) ? `${value}px` : String(value);
    // valores com caracteres de quebra de CSS são descartados
    if (/[;{}<>]/.test(v)) continue;
    decls.push(`${kebab(key)}:${v}`);
  }
  if (style.hidden) decls.push("display:none !important");
  return decls.join(";");
}

function collectCss(nodes: PageNode[], device: Device, out: string[]) {
  for (const n of nodes) {
    const css = styleToCss(n.style[device] ?? {});
    if (css) out.push(`.th-${cssId(n.id)}{${css}}`);
    if (n.children) collectCss(n.children, device, out);
  }
}

const cssId = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, "-");

function responsiveCss(tree: PageTree): string {
  const desktop: string[] = [];
  const tablet: string[] = [];
  const mobile: string[] = [];
  collectCss(tree.root, "desktop", desktop);
  collectCss(tree.root, "tablet", tablet);
  collectCss(tree.root, "mobile", mobile);
  return [
    desktop.join("\n"),
    tablet.length ? `@media (max-width:1024px){${tablet.join("\n")}}` : "",
    mobile.length ? `@media (max-width:640px){${mobile.join("\n")}}` : "",
    // colunas empilham no mobile
    "@media (max-width:640px){.th-columns{grid-template-columns:1fr !important}}",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Só permite protocolos seguros em links. */
export function safeHref(href: unknown): string {
  const h = typeof href === "string" ? href.trim() : "";
  if (!h) return "#";
  if (/^(https?:|mailto:|tel:)/i.test(h)) return h;
  if (h.startsWith("#") || h.startsWith("/")) return h;
  return "#";
}

function videoEmbed(url: unknown): string | null {
  const u = typeof url === "string" ? url.trim() : "";
  const yt = u.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/,
  );
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vm = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return null;
}

const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);
const num = (v: unknown, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? v : fallback;

interface Ctx {
  siteId?: string;
  pageId?: string;
}

function LeadForm({ node, ctx }: { node: PageNode; ctx: Ctx }) {
  const [status, setStatus] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const fields = Array.isArray(node.props.fields)
    ? (node.props.fields as string[])
    : ["nome", "email", "telefone", "mensagem"];

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending");
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    // API de leads espera name/email/phone/message.
    const payload = {
      siteId: ctx.siteId,
      pageId: ctx.pageId,
      name: str(data.nome, "Visitante do site"),
      email: str(data.email),
      phone: str(data.telefone),
      message: str(data.mensagem, "Mensagem enviada pelo formulário do site."),
    };
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(String(res.status));
      setStatus("ok");
      e.currentTarget.reset();
    } catch {
      setStatus("error");
    }
  }

  const inputCls =
    "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-[15px] text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";
  const labels: Record<string, { label: string; type: string; autoComplete?: string }> = {
    nome: { label: "Nome", type: "text", autoComplete: "name" },
    email: { label: "E-mail", type: "email", autoComplete: "email" },
    telefone: { label: "Telefone / WhatsApp", type: "tel", autoComplete: "tel" },
    mensagem: { label: "Mensagem", type: "textarea" },
  };

  return (
    <div className={`th-${cssId(node.id)}`}>
      {str(node.props.title) && (
        <h3 className="mb-1 text-xl font-bold text-slate-900">{str(node.props.title)}</h3>
      )}
      {str(node.props.description) && (
        <p className="mb-4 text-[15px] text-slate-600">{str(node.props.description)}</p>
      )}
      {status === "ok" ? (
        <p className="rounded-lg bg-emerald-50 px-4 py-3 text-[15px] font-medium text-emerald-800" role="status">
          {str(node.props.successMessage, "Recebido! Entraremos em contato em breve.")}
        </p>
      ) : (
        <form onSubmit={onSubmit} className="grid gap-3">
          {fields.map((f) => {
            const meta = labels[f] ?? { label: f, type: "text" };
            return (
              <label key={f} className="grid gap-1 text-sm font-medium text-slate-700">
                {meta.label}
                {meta.type === "textarea" ? (
                  <textarea name={f} rows={4} className={inputCls} />
                ) : (
                  <input
                    name={f}
                    type={meta.type}
                    autoComplete={meta.autoComplete}
                    required={f === "nome" || f === "email" || f === "telefone"}
                    className={inputCls}
                  />
                )}
              </label>
            );
          })}
          <button
            type="submit"
            disabled={status === "sending"}
            className="rounded-full bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {status === "sending" ? "Enviando..." : str(node.props.buttonText, "Enviar")}
          </button>
          {status === "error" && (
            <p className="text-sm font-medium text-red-600" role="alert">
              Não foi possível enviar agora. Tente novamente em instantes.
            </p>
          )}
        </form>
      )}
    </div>
  );
}

function renderNode(node: PageNode, ctx: Ctx): ReactNode {
  const cls = `th-${cssId(node.id)}`;
  const children = node.children?.map((c) => renderNode(c, ctx));
  const p = node.props;

  switch (node.type) {
    case "section":
      return (
        <section key={node.id} id={str(p.anchor) || undefined} className={cls}>
          {children}
        </section>
      );
    case "container":
      return (
        <div key={node.id} className={cls}>
          {children}
        </div>
      );
    case "columns": {
      const count = Math.max(1, node.children?.length ?? num(p.columns, 2));
      const style: CSSProperties = {
        display: "grid",
        gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
        gap: num(p.gap, 24),
      };
      return (
        <div key={node.id} className={`${cls} th-columns`} style={style}>
          {children}
        </div>
      );
    }
    case "heading": {
      const level = Math.min(6, Math.max(1, num(p.level, 2)));
      const Tag = `h${level}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
      return (
        <Tag key={node.id} className={cls}>
          {str(p.text)}
        </Tag>
      );
    }
    case "text":
      return (
        <p key={node.id} className={cls} style={{ whiteSpace: "pre-line" }}>
          {str(p.text)}
        </p>
      );
    case "image": {
      const img = (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={str(p.src)}
          alt={str(p.alt)}
          loading="lazy"
          className={cls}
          style={{ display: "block", height: "auto" }}
        />
      );
      return str(p.href) ? (
        <a key={node.id} href={safeHref(p.href)}>
          {img}
        </a>
      ) : (
        <span key={node.id}>{img}</span>
      );
    }
    case "button":
      return (
        <a
          key={node.id}
          href={safeHref(p.href)}
          target={p.target === "_blank" ? "_blank" : undefined}
          rel={p.target === "_blank" ? "noopener noreferrer" : undefined}
          className={cls}
          style={{ textDecoration: "none" }}
        >
          {str(p.text, "Clique aqui")}
        </a>
      );
    case "icon": {
      const Icon = ICONS[str(p.name, "check")] ?? Check;
      return (
        <span key={node.id} className={cls} style={{ display: "inline-flex" }}>
          <Icon size={num(p.size, 32)} aria-hidden />
        </span>
      );
    }
    case "file":
      return (
        <a
          key={node.id}
          href={safeHref(p.href)}
          download={str(p.fileName) || undefined}
          className={cls}
          style={{ display: "inline-flex", alignItems: "center", gap: 8, textDecoration: "none" }}
        >
          <Download size={18} aria-hidden />
          {str(p.label, "Baixar arquivo")}
        </a>
      );
    case "html":
      return (
        <iframe
          key={node.id}
          title="Conteúdo personalizado"
          sandbox=""
          srcDoc={sanitizeHtml(str(p.html))}
          className={cls}
          style={{ width: "100%", height: num(p.height, 200), border: 0, display: "block" }}
        />
      );
    case "spacer":
      return <div key={node.id} className={cls} style={{ height: num(p.height, 40) }} aria-hidden />;
    case "divider":
      return (
        <hr
          key={node.id}
          className={cls}
          style={{ border: 0, borderTopWidth: 1, borderTopStyle: "solid" }}
        />
      );
    case "video": {
      const embed = videoEmbed(p.url);
      if (!embed) return null;
      return (
        <div
          key={node.id}
          className={cls}
          style={{ position: "relative", aspectRatio: "16 / 9", overflow: "hidden" }}
        >
          <iframe
            src={embed}
            title={str(p.title, "Vídeo")}
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
          />
        </div>
      );
    }
    case "form":
      return (
        <div key={node.id}>
          <LeadForm node={node} ctx={ctx} />
          {children}
        </div>
      );
    default:
      return null;
  }
}

export interface RendererProps {
  tree: PageTree;
  siteId?: string;
  pageId?: string;
}

export default function Renderer({ tree, siteId, pageId }: RendererProps) {
  const ctx: Ctx = { siteId, pageId };
  return (
    <div className="th-page bg-white font-sans text-slate-900 antialiased">
      <style dangerouslySetInnerHTML={{ __html: responsiveCss(tree) }} />
      {tree.root.map((n) => renderNode(n, ctx))}
    </div>
  );
}
