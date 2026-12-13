import { clsx, type ClassValue } from "clsx";

/** Junta classes condicionais (clsx). Sem tailwind-merge de proposito. */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}

/**
 * Formata um valor em CENTAVOS como moeda brasileira.
 * Ex.: formatBRL(9900) === "R$ 99,00". Todos os precos do sistema
 * (Plan.priceCents, Invoice.amountCents) sao guardados em centavos.
 */
export function formatBRL(valueCents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valueCents / 100);
}

/** Formata data ISO/Date em pt-BR (dd/mm/aaaa). Retorna "-" se invalida. */
export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(date);
}

/** Formata data e hora em pt-BR. Retorna "-" se invalida. */
export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

/** Gera slug URL-safe a partir de um texto (sem acentos, minusculas, hifens). */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 63);
}

/** Formata bytes de forma legivel (KB, MB, GB). */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value >= 10 ? 0 : 1).replace(".", ",")} ${units[unit]}`;
}
