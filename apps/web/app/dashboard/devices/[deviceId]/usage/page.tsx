"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, Family } from "@/lib/api";

interface UsageRow {
  process_name: string;
  total_seconds: number;
  sessions: number;
}

type Range = "today" | "yesterday" | "week" | "month";

function formatDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) return "0s";
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return seconds > 0 ? `${hours}h ${minutes}m ${seconds}s` : `${hours}h ${minutes}m`;
  }
  return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
}

export default function DeviceUsagePage() {
  const { deviceId } = useParams<{ deviceId: string }>();
  const [family, setFamily] = useState<Family | null>(null);
  const [usage, setUsage] = useState<UsageRow[]>([]);
  const [range, setRange] = useState<Range>("today");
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
  const maxSeconds = Math.max(1, ...usage.map((u) => u.total_seconds));
  const totalTime = usage.reduce((sum, u) => sum + u.total_seconds, 0);

  if (loading) return <div className="container">Loading…</div>;

  return (
    <div className="container">
      <h1>App usage: {device?.name ?? deviceId}</h1>

      {error && <div className="error" style={{ marginBottom: "1rem" }}>{error}</div>}

      <div className="card" style={{ marginBottom: "1rem" }}>
        <div style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap" }}>
          <label>
            Range:{" "}
            <select value={range} onChange={(e) => setRange(e.target.value as Range)} className="input">
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="week">Last 7 days</option>
              <option value="month">Last 30 days</option>
            </select>
          </label>
          <span style={{ color: "var(--muted)" }}>
            Total active time: <strong>{formatDuration(totalTime)}</strong>
          </span>
        </div>
      </div>

      <div className="card" style={{ overflowX: "auto" }}>
        {usage.length === 0 ? (
          <p>No usage data for this period yet. Make sure the child agent tray app is running.</p>
        ) : (
          <table className="table" style={{ minWidth: 500 }}>
            <thead>
              <tr>
                <th>App</th>
                <th style={{ width: "50%" }}>Time</th>
                <th>Sessions</th>
              </tr>
            </thead>
            <tbody>
              {usage.map((row) => (
                <tr key={row.process_name}>
                  <td>{row.process_name}</td>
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

      <div style={{ marginTop: "1rem" }}>
        <Link href="/dashboard/devices">← Back to devices</Link>
      </div>
    </div>
  );
}
