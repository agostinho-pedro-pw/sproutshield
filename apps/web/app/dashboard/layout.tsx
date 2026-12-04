"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Shield, Leaf } from "lucide-react";
import AuthGuard from "@/components/AuthGuard";
import { api } from "@/lib/api";

const navItems = [
  { href: "/dashboard", label: "Visão geral" },
  { href: "/dashboard/family", label: "Família" },
  { href: "/dashboard/devices", label: "Dispositivos" },
  { href: "/dashboard/usage", label: "Utilização" },
  { href: "/dashboard/alerts", label: "Alertas" },
  { href: "/dashboard/location", label: "Localização" },
];

function useAlertCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function fetchCount() {
      const familyId = localStorage.getItem("sproutshield_family_id");
      if (!familyId) return;
      try {
        const result = await api.listAlerts(familyId, { limit: 1, unacknowledged_only: true });
        if (!cancelled) setCount(result.total);
      } catch {
        if (!cancelled) setCount(0);
      }
    }
    fetchCount();
    const id = setInterval(fetchCount, 30000);
    window.addEventListener("sproutshield:alerts-updated", fetchCount);
    return () => {
      cancelled = true;
      clearInterval(id);
      window.removeEventListener("sproutshield:alerts-updated", fetchCount);
    };
  }, []);

  return count;
}

function NavLink({ href, label, badge }: { href: string; label: string; badge?: number }) {
  const pathname = usePathname();
  const isActive = href === "/dashboard" ? pathname === href : pathname.startsWith(href);

  return (
    <Link
      href={href}
      className={isActive ? "navbar-link active" : "navbar-link"}
      aria-current={isActive ? "page" : undefined}
    >
      {label}
      {badge ? <span className="nav-badge">{badge > 99 ? "99+" : badge}</span> : null}
    </Link>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const alertCount = useAlertCount();

  function logout() {
    localStorage.removeItem("sproutshield_token");
    localStorage.removeItem("sproutshield_family_id");
    router.replace("/login");
  }

  return (
    <AuthGuard>
      <div>
        <header className="navbar">
          <Link href="/dashboard" className="brand" aria-label="Início do AMPARO">
            <Shield className="brand-icon-shield" size={22} />
            <Leaf className="brand-icon-leaf" size={18} />
            <span>AMPARO</span>
          </Link>
          <nav>
            {navItems.map((item) => (
              <NavLink
                key={item.href}
                href={item.href}
                label={item.label}
                badge={item.href === "/dashboard/alerts" ? alertCount : undefined}
              />
            ))}
            <button onClick={logout} className="secondary" style={{ padding: "0.4rem 0.75rem" }}>
              Terminar sessão
            </button>
          </nav>
        </header>
        <main>{children}</main>
      </div>
    </AuthGuard>
  );
}
