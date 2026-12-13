/**
 * Sanitizacao basica, sem dependencias.
 *
 * IMPORTANTE: isto e uma defesa minima para o MVP/demo (remove script,
 * handlers on*, javascript: etc.). Antes de aceitar HTML arbitrario de
 * clientes em producao, troque por uma biblioteca dedicada (ex.: DOMPurify
 * no servidor via jsdom, ou sanitize-html) com allowlist explicita.
 */

const DANGEROUS_TAGS = [
  "script",
  "iframe",
  "object",
  "embed",
  "form",
  "base",
  "link",
  "meta",
  "style",
  "title",
  "noscript",
  "template",
  "svg",
  "math",
];

/** Remove tags perigosas, atributos on*, URLs javascript:/data:text/html e srcdoc. */
export function sanitizeHtml(html: string): string {
  if (!html) return "";
  let output = html;

  for (const tag of DANGEROUS_TAGS) {
    // Tag com conteudo: <tag ...>...</tag>
    output = output.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?</${tag}\\s*>`, "gi"), "");
    // Tag solta/autofechada restante: <tag ...> ou </tag>
    output = output.replace(new RegExp(`</?${tag}\\b[^>]*/?>`, "gi"), "");
  }

  // Comentarios HTML (podem esconder payloads em parsers antigos)
  output = output.replace(/<!--[\s\S]*?-->/g, "");

  // Atributos de evento: onclick=, onerror=, onload= etc. (com ou sem aspas)
  output = output.replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");

  // srcdoc e formaction/action perigosos
  output = output.replace(/\s(srcdoc|formaction)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");

  // URLs javascript:, vbscript: e data:text/html em href/src/action/xlink:href
  output = output.replace(
    /\s(href|src|action|xlink:href)\s*=\s*("|')\s*(?:javascript:|vbscript:|data\s*:\s*text\/html)[\s\S]*?\2/gi,
    ' $1="#"',
  );
  output = output.replace(
    /\s(href|src|action)\s*=\s*(?:javascript:|vbscript:)[^\s>]*/gi,
    ' $1="#"',
  );

  // style com expression()/javascript:/url perigosa: remove o atributo inteiro
  output = output.replace(
    /\sstyle\s*=\s*("|')[^"']*(?:expression\s*\(|javascript:|-moz-binding)[^"']*\1/gi,
    "",
  );

  return output;
}

/** Escapa texto para interpolacao segura em HTML. */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Valida/limpa um ID de rastreamento (GA4 "G-XXXX", GTM "GTM-XXXX",
 * Meta Pixel numerico etc.). Retorna "" se nada aproveitavel restar.
 * Nunca interpole o valor bruto do usuario em <script> sem passar por aqui.
 */
export function sanitizeTrackingId(value: string | null | undefined): string {
  if (!value) return "";
  const cleaned = value.trim().replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
  // Precisa comecar com letra ou digito e ter tamanho minimo plausivel.
  if (cleaned.length < 4 || !/^[A-Za-z0-9]/.test(cleaned)) return "";
  return cleaned;
}

/** Slug seguro para site/pagina: [a-z0-9-], sem hifen nas pontas, ate 63 chars. */
export function sanitizeSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 63);
}

/** Subdominios reservados que nunca podem ser slug de site de cliente. */
export const RESERVED_SUBDOMAINS = new Set([
  "www",
  "painel",
  "app",
  "admin",
  "api",
  "login",
  "mail",
  "smtp",
  "ftp",
  "blog",
  "suporte",
  "ajuda",
  "status",
  "cdn",
  "static",
  "assets",
  "localhost",
]);

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SUBDOMAINS.has(slug.toLowerCase());
}
