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
import { api, Family, UsageSummary } from "@/lib/api";
import { formatDuration, formatRelative, formatPlatform } from "@/lib/format";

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
  const [usageSummary, setUsageSummary] = useState<UsageSummary | null>(null);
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
            api.listAlerts(familyId, { limit: 1 }),
            api.listAlerts(familyId, { severity: "high", limit: 1 }),
          ]);
          setUsageSummary(usage);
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

  if (loading) {
    return <div className="container">Loading…</div>;
  }

  return (
    <div className="container">
      <h1>Dashboard</h1>

      {error && <div className="error" style={{ marginBottom: "1rem" }}>{error}</div>}

      {!family ? (
        <div className="card" style={{ maxWidth: 500, margin: "0 auto" }}>
          <h2 style={{ marginTop: 0 }}>Welcome!</h2>
          <p>Create your family to start pairing devices.</p>
          <Link href="/dashboard/family" className="button">
            Create family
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
            <div className="card">
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
                <Clock size={20} style={{ color: "var(--primary)" }} />
                <div style={{ color: "var(--muted)", fontSize: "0.875rem" }}>Screen time today</div>
              </div>
              <div style={{ fontSize: "1.5rem", fontWeight: 700 }}>
                {formatDuration(stats.screenTimeToday)}
              </div>
            </div>

            <div className="card">
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
                <AlertTriangle size={20} style={{ color: "var(--danger)" }} />
                <div style={{ color: "var(--muted)", fontSize: "0.875rem" }}>High-severity alerts</div>
              </div>
              <div style={{ fontSize: "1.5rem", fontWeight: 700 }}>{stats.highSeverityAlerts}</div>
            </div>

            <div className="card">
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
                <Bell size={20} style={{ color: "var(--warning)" }} />
                <div style={{ color: "var(--muted)", fontSize: "0.875rem" }}>Total alerts</div>
              </div>
              <div style={{ fontSize: "1.5rem", fontWeight: 700 }}>{stats.totalAlerts}</div>
            </div>

            <div className="card">
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
                <Monitor size={20} style={{ color: "var(--primary)" }} />
                <div style={{ color: "var(--muted)", fontSize: "0.875rem" }}>Devices online</div>
              </div>
              <div style={{ fontSize: "1.5rem", fontWeight: 700 }}>
                {stats.onlineDevices} <span style={{ fontSize: "0.875rem", color: "var(--muted)", fontWeight: 500 }}>/{family.devices.length}</span>
              </div>
            </div>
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
              Pair a new device
            </Link>
            <Link href="/dashboard/alerts" className="button secondary" style={{ justifyContent: "flex-start" }}>
              <Bell size={18} />
              View alerts
            </Link>
            <Link href="/dashboard/location" className="button secondary" style={{ justifyContent: "flex-start" }}>
              <MapPin size={18} />
              View locations
            </Link>
          </div>

          <div className="card">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem" }}>
              <h2 style={{ margin: 0 }}>Devices</h2>
              <Link href="/dashboard/devices" className="button secondary" style={{ padding: "0.4rem 0.75rem" }}>
                <Settings size={16} />
                Manage
              </Link>
            </div>

            {family.devices.length === 0 ? (
              <p>No devices paired yet. <Link href="/dashboard/devices">Pair one now</Link>.</p>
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
                          {device.last_check_in ? `Last contact ${formatRelative(device.last_check_in)}` : "No contact yet"}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      <Link href={`/dashboard/devices/${device.id}/policy`} className="button secondary" style={{ padding: "0.35rem 0.6rem", fontSize: "0.85rem" }}>
                        Policy
                      </Link>
                      <Link href={`/dashboard/devices/${device.id}/usage`} className="button secondary" style={{ padding: "0.35rem 0.6rem", fontSize: "0.85rem" }}>
                        Usage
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
              {family.members.length} member{family.members.length !== 1 ? "s" : ""} ·{" "}
              {family.devices.length} device{family.devices.length !== 1 ? "s" : ""}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
