import type { ReactNode } from "react";
import { Globe, LayoutDashboard } from "lucide-react";
import { Shell } from "@/components/shell";
import { getSessionUser } from "@/lib/auth";

export default async function ClienteLayout({ children }: { children: ReactNode }) {
  let user: any = null;
  try { user = await getSessionUser(); } catch { user = null; }
  return (
    <Shell
      title="Meu painel"
      description="Seus sites no ToHub Sites"
      nav={[
        { href: "/cliente", label: "Meus sites", icon: <LayoutDashboard /> },
        { href: "/cliente#criar-site", label: "Criar site", icon: <Globe /> },
      ]}
      user={user
        ? { name: user.name, email: user.email, role: user.role }
        : { name: "Visitante (demo)", email: "sem sessão — APIs exigem login" }}
    >
      <div className="mx-auto w-full max-w-6xl">{children}</div>
    </Shell>
  );
}
