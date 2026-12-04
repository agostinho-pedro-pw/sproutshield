"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Monitor,
  AlertTriangle,
  Clock,
  Users,
  Smartphone,
  Settings,
  Plus,
  Bell,
  MapPin,
} from "lucide-react";
import { api, Alert, Family } from "@/lib/api";
import { formatCategory, formatDuration, formatRelative, formatPlatform } from "@/lib/format";

interface DashboardStats {
  screenTimeToday: number;
  totalAlerts: number;
  highSeverityAlerts: number;
  onlineDevices: number;
}

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function endOfToday() {
  return new Date(startOfToday().getTime() + 24 * 60 * 60 * 1000 - 1);
}

function isOnline(lastCheckIn?: string) {
  if (!lastCheckIn) return false;
  return Date.now() - new Date(lastCheckIn).getTime() < 5 * 60 * 1000;
}

export default function DashboardPage() {
  const [family, setFamily] = useState<Family | null>(null);
  const [recentAlerts, setRecentAlerts] = useState<Alert[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    screenTimeToday: 0,
    totalAlerts: 0,
    highSeverityAlerts: 0,
    onlineDevices: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const todayRange = useMemo(
    () => ({ from: startOfToday().toISOString(), to: endOfToday().toISOString() }),
    []
  );

  useEffect(() => {
    async function load() {
      try {
        const families: Family[] = await api.listFamilies();
        let familyId: string | null = null;
        if (families.length > 0) {
          const data = await api.getFamily(families[0].id);
          localStorage.setItem("sproutshield_family_id", data.id);
          setFamily(data);
          familyId = data.id;
        } else {
          familyId = localStorage.getItem("sproutshield_family_id");
          if (familyId) {
            const data = await api.getFamily(familyId);
            setFamily(data);
          }
        }

        if (familyId) {
          const [usage, allAlerts, highAlerts] = await Promise.all([
            api.getUsageSummary(familyId, {
              from_date: todayRange.from,
              to_date: todayRange.to,
            }),
            api.listAlerts(familyId, { limit: 3, sort_by: "created_at", sort_order: "desc" }),
            api.listAlerts(familyId, { severity: "high", limit: 1 }),
          ]);
          setRecentAlerts(allAlerts.items || []);
          setStats({
            screenTimeToday: usage.total_seconds,
            totalAlerts: allAlerts.total,
            highSeverityAlerts: highAlerts.total,
            onlineDevices: 0, // computed below after family set
          });
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [todayRange.from, todayRange.to]);

  useEffect(() => {
    if (!family) return;
    setStats((s) => ({
      ...s,
      onlineDevices: family.devices.filter((d) => isOnline(d.last_check_in)).length,
    }));
  }, [family]);

  const deviceNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    family?.devices.forEach((d) => (map[d.id] = d.name));
    return map;
  }, [family]);

  if (loading) {
    return <div className="container">A carregar…</div>;
  }

  return (
    <div className="container">
      <div style={{ marginBottom: "1rem" }}>
        <h1 style={{ margin: 0 }}>Painel</h1>
        {family && (
          <p style={{ margin: "0.25rem 0 0", color: "var(--muted)", fontSize: "0.95rem" }}>
            {stats.highSeverityAlerts > 0
              ? `Alertas graves por rever (${family.name}): ${stats.highSeverityAlerts}.`
              : `Hoje está tudo calmo (${family.name}).`}
          </p>
        )}
      </div>

      {error && <div className="error" style={{ marginBottom: "1rem" }}>{error}</div>}

      {!family ? (
        <div className="card" style={{ maxWidth: 500, margin: "0 auto" }}>
          <h2 style={{ marginTop: 0 }}>Bem-vindo!</h2>
          <p>Crie a sua família para começar a emparelhar dispositivos.</p>
          <Link href="/dashboard/family" className="button">
            Criar família
          </Link>
        </div>
      ) : (
        <>
          <div
            className="grid"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              marginBottom: "1.5rem",
            }}
          >
            <Link href="/dashboard/usage" className="card" style={{ color: "inherit", display: "block" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
                <Clock size={20} style={{ color: "var(--primary)" }} />
                <div style={{ color: "var(--muted)", fontSize: "0.875rem" }}>Tempo de ecrã hoje</div>
              </div>
              <div style={{ fontSize: "1.5rem", fontWeight: 700 }}>
                {formatDuration(stats.screenTimeToday)}
              </div>
            </Link>

            <Link href="/dashboard/alerts" className="card" style={{ color: "inherit", display: "block" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
                <AlertTriangle size={20} style={{ color: "var(--danger)" }} />
                <div style={{ color: "var(--muted)", fontSize: "0.875rem" }}>Alertas graves</div>
              </div>
              <div style={{ fontSize: "1.5rem", fontWeight: 700 }}>{stats.highSeverityAlerts}</div>
            </Link>

            <Link href="/dashboard/alerts" className="card" style={{ color: "inherit", display: "block" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
                <Bell size={20} style={{ color: "var(--warning)" }} />
                <div style={{ color: "var(--muted)", fontSize: "0.875rem" }}>Total de alertas</div>
              </div>
              <div style={{ fontSize: "1.5rem", fontWeight: 700 }}>{stats.totalAlerts}</div>
            </Link>

            <Link href="/dashboard/devices" className="card" style={{ color: "inherit", display: "block" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
                <Monitor size={20} style={{ color: "var(--primary)" }} />
                <div style={{ color: "var(--muted)", fontSize: "0.875rem" }}>Dispositivos online</div>
              </div>
              <div style={{ fontSize: "1.5rem", fontWeight: 700 }}>
                {stats.onlineDevices} <span style={{ fontSize: "0.875rem", color: "var(--muted)", fontWeight: 500 }}>/{family.devices.length}</span>
              </div>
            </Link>
          </div>

          <div
            className="grid"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              marginBottom: "1.5rem",
            }}
          >
            <Link href="/dashboard/devices" className="button" style={{ justifyContent: "flex-start" }}>
              <Plus size={18} />
              Emparelhar dispositivo
            </Link>
            <Link href="/dashboard/alerts" className="button secondary" style={{ justifyContent: "flex-start" }}>
              <Bell size={18} />
              Ver alertas
            </Link>
            <Link href="/dashboard/location" className="button secondary" style={{ justifyContent: "flex-start" }}>
              <MapPin size={18} />
              Ver localizações
            </Link>
          </div>

          {recentAlerts.length > 0 && (
            <div className="card" style={{ marginBottom: "1.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
                <h2 style={{ margin: 0 }}>Alertas recentes</h2>
                <Link href="/dashboard/alerts" className="button secondary" style={{ padding: "0.35rem 0.7rem", fontSize: "0.85rem" }}>
                  Ver todos
                </Link>
              </div>
              <ul className="list">
                {recentAlerts.map((alert) => (
                  <li key={alert.id}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                        <span
                          className={`badge ${
                            alert.severity === "high"
                              ? "badge-red"
                              : alert.severity === "medium"
                              ? "badge-amber"
                              : "badge-green"
                          }`}
                        >
                          {alert.severity === "high" ? "alta" : alert.severity === "medium" ? "média" : "baixa"}
                        </span>
                        <strong>{formatCategory(alert.category)}</strong>
                        <span style={{ color: "var(--muted)", fontSize: "0.85rem" }}>
                          · {deviceNameMap[alert.device_id] || alert.device_id.slice(0, 8)} · {formatRelative(alert.created_at)}
                        </span>
                      </div>
                      <div style={{ fontSize: "0.9rem", marginTop: "0.2rem" }}>{alert.summary}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="card">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem" }}>
              <h2 style={{ margin: 0 }}>Dispositivos</h2>
              <Link href="/dashboard/devices" className="button secondary" style={{ padding: "0.4rem 0.75rem" }}>
                <Settings size={16} />
                Gerir
              </Link>
            </div>

            {family.devices.length === 0 ? (
              <p>Ainda não há dispositivos emparelhados. <Link href="/dashboard/devices">Emparelhar agora</Link>.</p>
            ) : (
              <ul className="list">
                {family.devices.map((device) => (
                  <li key={device.id}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      <Smartphone size={18} style={{ color: "var(--muted)" }} />
                      <div>
                        <div style={{ fontWeight: 600 }}>{device.name}</div>
                        <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
                          <span
                            style={{
                              display: "inline-block",
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              background: isOnline(device.last_check_in) ? "#16a34a" : "#9ca3af",
                              marginRight: "0.35rem",
                            }}
                          />
                          {isOnline(device.last_check_in) ? "Online" : "Offline"} · {" "}
                          {formatPlatform(device.platform)} · {" "}
                          {device.last_check_in ? `Último contacto ${formatRelative(device.last_check_in)}` : "Sem contacto"}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      <Link href={`/dashboard/devices/${device.id}/policy`} className="button secondary" style={{ padding: "0.35rem 0.6rem", fontSize: "0.85rem" }}>
                        Regras
                      </Link>
                      <Link href={`/dashboard/devices/${device.id}/usage`} className="button secondary" style={{ padding: "0.35rem 0.6rem", fontSize: "0.85rem" }}>
                        Utilização
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card" style={{ marginTop: "1.5rem" }}>
            <h2 style={{ marginTop: 0 }}>{family.name}</h2>
            <p style={{ color: "var(--muted)", marginBottom: 0 }}>
              <Users size={16} style={{ verticalAlign: "text-bottom", marginRight: "0.35rem" }} />
              {family.members.length} membro{family.members.length !== 1 ? "s" : ""} ·{" "}
              {family.devices.length} dispositivo{family.devices.length !== 1 ? "s" : ""}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
