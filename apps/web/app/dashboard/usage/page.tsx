"use client";

import { useEffect, useMemo, useState } from "react";
import { api, Family } from "@/lib/api";

interface UsageRow {
  process_name: string;
  total_seconds: number;
  sessions: number;
}

function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export default function UsagePage() {
  const [family, setFamily] = useState<Family | null>(null);
  const [usage, setUsage] = useState<UsageRow[]>([]);
  const [range, setRange] = useState<"today" | "yesterday" | "week">("today");
  const [deviceId, setDeviceId] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const { from, to } = useMemo(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
    if (range === "yesterday") {
      start.setDate(start.getDate() - 1);
      end.setDate(end.getDate() - 1);
    } else if (range === "week") {
      start.setDate(start.getDate() - 6);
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
        if (!familyId) {
          setLoading(false);
          return;
        }
        const fam = await api.getFamily(familyId);
        setFamily(fam);

        const ids = deviceId === "all" ? fam.devices.map((d: { id: string }) => d.id) : [deviceId];
        const results = await Promise.all(
          ids.map(async (id: string) => ({
            id,
            rows: (await api.getDeviceUsage(id, from, to)) as UsageRow[],
          }))
        );

        const merged = new Map<string, UsageRow>();
        for (const result of results) {
          for (const row of result.rows) {
            const existing = merged.get(row.process_name);
            if (existing) {
              existing.total_seconds += row.total_seconds;
              existing.sessions += row.sessions;
            } else {
              merged.set(row.process_name, { ...row });
            }
          }
        }
        setUsage(
          Array.from(merged.values()).sort((a, b) => b.total_seconds - a.total_seconds)
        );
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [deviceId, from, to]);

  const maxSeconds = Math.max(1, ...usage.map((u) => u.total_seconds));
  const totalTime = usage.reduce((sum, u) => sum + u.total_seconds, 0);

  if (loading) return <div className="container">Loading…</div>;

  return (
    <div className="container">
      <h1>Usage</h1>

      {error && <div className="error" style={{ marginBottom: "1rem" }}>{error}</div>}

      <div className="card" style={{ marginBottom: "1rem" }}>
        <div style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap" }}>
          <label>
            Device:{" "}
            <select
              value={deviceId}
              onChange={(e) => setDeviceId(e.target.value)}
              className="input"
            >
              <option value="all">All devices</option>
              {family?.devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Range:{" "}
            <select value={range} onChange={(e) => setRange(e.target.value as any)} className="input">
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="week">Last 7 days</option>
            </select>
          </label>
          <span style={{ color: "var(--muted)" }}>
            Total active time: <strong>{formatDuration(totalTime)}</strong>
          </span>
        </div>
      </div>

      <div className="card">
        {usage.length === 0 ? (
          <p>No usage data for this period yet. Make sure the child agent tray app is running.</p>
        ) : (
          <table className="table" style={{ width: "100%" }}>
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
