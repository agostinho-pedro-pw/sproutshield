"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Settings, BarChart3, Eye, EyeOff } from "lucide-react";
import { api, Family } from "@/lib/api";
import { formatDuration } from "@/lib/format";
import { getAppDisplayName, isLikelySystemProcess } from "@/lib/apps";
import { Breadcrumbs } from "@/components/Breadcrumbs";

interface UsageRow {
  process_name: string;
  total_seconds: number;
  sessions: number;
}

type Range = "today" | "yesterday" | "week" | "month";

export default function DeviceUsagePage() {
  const { deviceId } = useParams<{ deviceId: string }>();
  const [family, setFamily] = useState<Family | null>(null);
  const [usage, setUsage] = useState<UsageRow[]>([]);
  const [range, setRange] = useState<Range>("today");
  const [showSystem, setShowSystem] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const { from, to } = useMemo(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
    if (range === "yesterday") {
      start.setDate(start.getDate() - 1);
      end.setTime(start.getTime() + 24 * 60 * 60 * 1000 - 1);
    } else if (range === "week") {
      start.setDate(start.getDate() - 6);
    } else if (range === "month") {
      start.setDate(start.getDate() - 29);
    }
    return { from: start.toISOString(), to: end.toISOString() };
  }, [range]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        let familyId = localStorage.getItem("sproutshield_family_id");
        if (!familyId) {
          const families: Family[] = await api.listFamilies();
          if (families.length > 0) {
            familyId = families[0].id;
            localStorage.setItem("sproutshield_family_id", familyId);
          }
        }
        if (familyId) {
          const fam = await api.getFamily(familyId);
          setFamily(fam);
        }
        const rows: UsageRow[] = await api.getDeviceUsage(deviceId, from, to);
        setUsage(rows);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [deviceId, from, to]);

  const device = family?.devices.find((d) => d.id === deviceId);
  const systemCount = useMemo(
    () => usage.filter((u) => isLikelySystemProcess(u.process_name)).length,
    [usage]
  );
  const visibleUsage = useMemo(
    () => (showSystem ? usage : usage.filter((u) => !isLikelySystemProcess(u.process_name))),
    [usage, showSystem]
  );
  const maxSeconds = Math.max(1, ...visibleUsage.map((u) => u.total_seconds));
  const totalTime = visibleUsage.reduce((sum, u) => sum + u.total_seconds, 0);

  if (loading) return <div className="container">A carregar…</div>;

  return (
    <div className="container">
      <Breadcrumbs
        crumbs={[
          { label: "Dispositivos", href: "/dashboard/devices" },
          { label: device?.name || deviceId },
          { label: "Utilização" },
        ]}
      />

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
        <h1 style={{ margin: 0 }}>Utilização de aplicações: {device?.name || deviceId}</h1>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <Link href={`/dashboard/devices/${deviceId}/policy`} className="button secondary" style={{ padding: "0.4rem 0.75rem" }}>
            <Settings size={16} />
            Regras
          </Link>
          <Link href={`/dashboard/devices/${deviceId}/usage`} className="button" style={{ padding: "0.4rem 0.75rem" }}>
            <BarChart3 size={16} />
            Utilização
          </Link>
        </div>
      </div>

      {error && <div className="error" style={{ marginTop: "1rem" }}>{error}</div>}

      <div className="card" style={{ marginTop: "1rem", marginBottom: "1rem" }}>
        <div style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap" }}>
          <label>
            Período:{" "}
            <select value={range} onChange={(e) => setRange(e.target.value as Range)} className="input">
              <option value="today">Hoje</option>
              <option value="yesterday">Ontem</option>
              <option value="week">Últimos 7 dias</option>
              <option value="month">Últimos 30 dias</option>
            </select>
          </label>
          <span style={{ color: "var(--muted)" }}>
            Tempo ativo total: <strong>{formatDuration(totalTime)}</strong>
          </span>
          <button
            type="button"
            className={showSystem ? "secondary" : "button"}
            onClick={() => setShowSystem((s) => !s)}
            style={{ marginLeft: "auto" }}
          >
            {showSystem ? <Eye size={16} /> : <EyeOff size={16} />}
            {showSystem ? "Ocultar processos do sistema" : `Mostrar processos do sistema (${systemCount})`}
          </button>
        </div>
      </div>

      <div className="card" style={{ overflowX: "auto" }}>
        {visibleUsage.length === 0 ? (
          <p>Ainda não há dados neste período. Confirme que a aplicação da criança está a correr.</p>
        ) : (
          <table className="table" style={{ minWidth: 500 }}>
            <thead>
              <tr>
                <th>Aplicação</th>
                <th style={{ width: "50%" }}>Tempo</th>
                <th>Sessões</th>
              </tr>
            </thead>
            <tbody>
              {visibleUsage.map((row) => (
                <tr key={row.process_name}>
                  <td>{getAppDisplayName(row.process_name)}</td>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      <div
                        style={{
                          height: "1rem",
                          width: `${Math.max(4, (row.total_seconds / maxSeconds) * 100)}%`,
                          backgroundColor: "var(--accent)",
                          borderRadius: "0.25rem",
                          flexShrink: 0,
                        }}
                      />
                      <span>{formatDuration(row.total_seconds)}</span>
                    </div>
                  </td>
                  <td>{row.sessions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
