"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthGuard from "@/components/AuthGuard";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  function logout() {
    localStorage.removeItem("sproutshield_token");
    router.replace("/login");
  }

  return (
    <AuthGuard>
      <div>
        <header className="navbar">
          <Link href="/dashboard" style={{ fontSize: "1.25rem", fontWeight: 700 }}>
            🌱🛡️ SproutShield
          </Link>
          <nav>
            <Link href="/dashboard">Overview</Link>
            <Link href="/dashboard/family">Family</Link>
            <Link href="/dashboard/devices">Devices</Link>
            <Link href="/dashboard/usage">Usage</Link>
            <Link href="/dashboard/alerts">Alerts</Link>
            <Link href="/dashboard/location">Location</Link>
            <button onClick={logout} className="secondary" style={{ padding: "0.4rem 0.75rem" }}>
              Log out
            </button>
          </nav>
        </header>
        <main>{children}</main>
      </div>
    </AuthGuard>
  );
}
