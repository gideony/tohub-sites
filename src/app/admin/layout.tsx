import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { ClipboardList, CreditCard, Globe, Layers, LayoutDashboard, Palette, Users } from "lucide-react";
import { Shell } from "@/components/shell";
import { getSessionUser } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  let user: any = null;
  try { user = await getSessionUser(); } catch { user = null; }
  // Com sessão de cliente, o painel admin não é acessível. Sem sessão, as
  // páginas leem o store demo direto; as APIs continuam exigindo login.
  if (user && String(user.role ?? "").toUpperCase() !== "SUPER_ADMIN") redirect("/cliente");

  return (
    <Shell
      title="Administração"
      description="Plataforma ToHub Sites"
      nav={[
        { href: "/admin", label: "Dashboard", icon: <LayoutDashboard /> },
        { href: "/admin/clientes", label: "Clientes", icon: <Users /> },
        { href: "/admin/planos", label: "Planos", icon: <Layers /> },
        { href: "/admin/sites", label: "Sites", icon: <Globe /> },
        { href: "/admin/financeiro", label: "Financeiro", icon: <CreditCard /> },
        { href: "/admin/marca", label: "Marca", icon: <Palette /> },
        { href: "/admin/auditoria", label: "Auditoria", icon: <ClipboardList /> },
      ]}
      user={user
        ? { name: user.name, email: user.email, role: user.role }
        : { name: "Visitante (demo)", email: "sem sessão — APIs exigem login" }}
    >
      <div className="mx-auto w-full max-w-6xl">{children}</div>
    </Shell>
  );
}
