import Link from "next/link";
import type { ReactNode } from "react";
import { statusClass, statusLabel } from "./helpers";

export const cardCls =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";
export const tableWrapCls = "overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900";
export const thCls = "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400";
export const tdCls = "px-4 py-3 text-sm text-slate-800 dark:text-slate-100";
export const linkCls = "font-medium text-blue-700 hover:underline dark:text-blue-400";

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatCard({ label, value, hint, href, icon }: {
  label: string; value: ReactNode; hint?: string; href?: string; icon?: ReactNode;
}) {
  const inner = (
    <>
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
        {icon && <span className="text-blue-700 dark:text-blue-400">{icon}</span>}
      </div>
      <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
    </>
  );
  return href
    ? <Link href={href} className={`${cardCls} block transition hover:border-blue-400`}>{inner}</Link>
    : <div className={cardCls}>{inner}</div>;
}

export const Badge = ({ status }: { status: unknown }) => (
  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass(status)}`}>
    {statusLabel(status)}
  </span>
);

export function Empty({ text }: { text: string }) {
  return <p className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">{text}</p>;
}

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className={`${cardCls} mb-6`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Gráfico de barras simples em CSS puro. */
export function BarChart({ data, format }: {
  data: { label: string; value: number }[]; format?: (n: number) => string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex h-44 items-end gap-2" role="img" aria-label="Gráfico de barras">
      {data.map((d) => (
        <div key={d.label} className="flex flex-1 flex-col items-center gap-1">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {format ? format(d.value) : d.value}
          </span>
          <div className="w-full rounded-t-md bg-blue-700/90 dark:bg-blue-500"
            style={{ height: `${Math.max(4, (d.value / max) * 120)}px` }} title={`${d.label}: ${d.value}`} />
          <span className="text-[11px] capitalize text-slate-500 dark:text-slate-400">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function UsageBar({ label, used, limit, format }: {
  label: string; used: number; limit: number; format?: (n: number) => string;
}) {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const f = format ?? ((n: number) => String(n));
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="text-slate-600 dark:text-slate-300">{label}</span>
        <span className="font-medium text-slate-800 dark:text-slate-100">{f(used)} de {limit > 0 ? f(limit) : "ilimitado"}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div className={`h-full rounded-full ${pct >= 100 ? "bg-red-600" : pct >= 80 ? "bg-amber-500" : "bg-blue-700 dark:bg-blue-500"}`}
          style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
