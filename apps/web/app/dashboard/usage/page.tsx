"use client";

import { useEffect, useMemo, useState } from "react";
import { AgGridReact } from "ag-grid-react";
import type { ColDef } from "ag-grid-community";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import { api, Family, UsageEntry, UsageSummary } from "@/lib/api";

import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-alpine.css";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

type Range = "today" | "yesterday" | "week" | "month";
type Tab = "overview" | "details";

function formatDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) return "0m";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function rangeDates(range: Range) {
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
}

export default function UsagePage() {
  const [family, setFamily] = useState<Family | null>(null);
  const [summary, setSummary] = useState<UsageSummary | null>(null);
  const [entries, setEntries] = useState<UsageEntry[]>([]);
  const [totalEntries, setTotalEntries] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<Tab>("overview");

  const [range, setRange] = useState<Range>("today");
  const [deviceId, setDeviceId] = useState<string>("all");

  // Details grid state
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [processFilter, setProcessFilter] = useState("");
  const [windowFilter, setWindowFilter] = useState("");
  const [sortBy, setSortBy] = useState("started_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const familyId = useMemo(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("sproutshield_family_id");
  }, []);

  const { from, to } = useMemo(() => rangeDates(range), [range]);

  useEffect(() => {
    async function load() {
      if (!familyId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const fam = await api.getFamily(familyId);
        setFamily(fam);

        const deviceParam = deviceId === "all" ? undefined : deviceId;
        const [sumResult] = await Promise.all([
          api.getUsageSummary(familyId, {
            device_id: deviceParam,
            from_date: from,
            to_date: to,
          }),
          loadEntries(deviceParam),
        ]);
        setSummary(sumResult);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [familyId, deviceId, from, to]);

  async function loadEntries(deviceParam?: string) {
    if (!familyId) return;
    const result = await api.listUsage(familyId, {
      skip: page * pageSize,
      limit: pageSize,
      process_name: processFilter || undefined,
      window_title: windowFilter || undefined,
      device_id: deviceParam,
      from_date: from,
      to_date: to,
      sort_by: sortBy,
      sort_order: sortOrder,
    });
    setEntries(result.items);
    setTotalEntries(result.total);
  }

  useEffect(() => {
    if (familyId) {
      loadEntries(deviceId === "all" ? undefined : deviceId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [familyId, page, pageSize, processFilter, windowFilter, sortBy, sortOrder, deviceId, from, to]);

  const columnDefs = useMemo<ColDef<UsageEntry>[]>(
    () => [
      {
        headerName: "Time",
        field: "started_at",
        width: 180,
        valueFormatter: (p: any) => new Date(p.value).toLocaleString(),
      },
      { headerName: "Device", field: "device_name", width: 140 },
      { headerName: "App", field: "process_name", width: 180 },
      { headerName: "Window Title", field: "window_title", flex: 1 },
      {
        headerName: "Duration",
        field: "duration_seconds",
        width: 120,
        valueFormatter: (p: any) => formatDuration(p.value),
      },
    ],
    []
  );

  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));

  const topAppData = useMemo(
    () =>
      (summary?.top_apps || [])
        .map((a) => ({ name: a.process_name, minutes: Math.round(a.total_seconds / 60) }))
        .reverse(),
    [summary]
  );

  const dailyData = useMemo(
    () =>
      (summary?.daily_totals || []).map((d) => ({
        date: new Date(d.date).toLocaleDateString(undefined, { weekday: "short" }),
        minutes: Math.round(d.total_seconds / 60),
      })),
    [summary]
  );

  const deviceData = useMemo(
    () =>
      (summary?.device_totals || []).map((d) => ({
        name: d.device_name,
        minutes: Math.round(d.total_seconds / 60),
      })),
    [summary]
  );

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
              onChange={(e) => { setDeviceId(e.target.value); setPage(0); }}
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
            <select
              value={range}
              onChange={(e) => { setRange(e.target.value as Range); setPage(0); }}
              className="input"
            >
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="week">Last 7 days</option>
              <option value="month">Last 30 days</option>
            </select>
          </label>
          <div style={{ marginLeft: "auto", display: "flex", gap: "0.5rem" }}>
            <button
              onClick={() => setActiveTab("overview")}
              style={{
                padding: "0.5rem 1rem",
                borderRadius: "0.375rem",
                border: "1px solid var(--border)",
                background: activeTab === "overview" ? "var(--accent)" : "transparent",
                color: activeTab === "overview" ? "#fff" : "var(--foreground)",
                cursor: "pointer",
              }}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab("details")}
              style={{
                padding: "0.5rem 1rem",
                borderRadius: "0.375rem",
                border: "1px solid var(--border)",
                background: activeTab === "details" ? "var(--accent)" : "transparent",
                color: activeTab === "details" ? "#fff" : "var(--foreground)",
                cursor: "pointer",
              }}
            >
              Details
            </button>
          </div>
        </div>
      </div>

      {loading && !summary ? (
        <p>Loading…</p>
      ) : activeTab === "overview" ? (
        <>
          <div
            className="card"
            style={{ marginBottom: "1rem", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "1rem" }}
          >
            <div>
              <div style={{ color: "var(--muted)" }}>Total time</div>
              <div style={{ fontSize: "1.5rem", fontWeight: 600 }}>{formatDuration(summary?.total_seconds || 0)}</div>
            </div>
            <div>
              <div style={{ color: "var(--muted)" }}>Sessions</div>
              <div style={{ fontSize: "1.5rem", fontWeight: 600 }}>{summary?.total_sessions || 0}</div>
            </div>
            <div>
              <div style={{ color: "var(--muted)" }}>Top app</div>
              <div style={{ fontSize: "1.25rem", fontWeight: 600 }}>
                {summary?.top_apps[0]?.process_name || "—"}
              </div>
              <div style={{ color: "var(--muted)", fontSize: "0.85rem" }}>
                {formatDuration(summary?.top_apps[0]?.total_seconds || 0)}
              </div>
            </div>
            <div>
              <div style={{ color: "var(--muted)" }}>Top device</div>
              <div style={{ fontSize: "1.25rem", fontWeight: 600 }}>
                {summary?.device_totals[0]?.device_name || "—"}
              </div>
              <div style={{ color: "var(--muted)", fontSize: "0.85rem" }}>
                {formatDuration(summary?.device_totals[0]?.total_seconds || 0)}
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }}>
            <div className="card">
              <h3 style={{ marginTop: 0 }}>Daily usage</h3>
              <div style={{ width: "100%", height: 280 }}>
                <ResponsiveContainer>
                  <AreaChart data={dailyData}>
                    <defs>
                      <linearGradient id="colorMinutes" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.6} />
                        <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="date" stroke="var(--muted)" />
                    <YAxis stroke="var(--muted)" />
                    <Tooltip
                      contentStyle={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
                      formatter={((value: number) => [`${value} min`, "Active time"]) as any}
                    />
                    <Area type="monotone" dataKey="minutes" stroke="var(--accent)" fillOpacity={1} fill="url(#colorMinutes)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <h3 style={{ marginTop: 0 }}>Top apps</h3>
              <div style={{ width: "100%", height: 280 }}>
                <ResponsiveContainer>
                  <BarChart data={topAppData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis type="number" stroke="var(--muted)" />
                    <YAxis dataKey="name" type="category" width={120} stroke="var(--muted)" />
                    <Tooltip
                      contentStyle={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
                      formatter={((value: number) => [`${value} min`, "Time"]) as any}
                    />
                    <Bar dataKey="minutes" fill="var(--accent)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <h3 style={{ marginTop: 0 }}>By device</h3>
              <div style={{ width: "100%", height: 280 }}>
                <ResponsiveContainer>
                  <BarChart data={deviceData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="name" stroke="var(--muted)" />
                    <YAxis stroke="var(--muted)" />
                    <Tooltip
                      contentStyle={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
                      formatter={((value: number) => [`${value} min`, "Time"]) as any}
                    />
                    <Bar dataKey="minutes" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="card" style={{ marginBottom: "1rem" }}>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
              <input
                type="text"
                placeholder="App / process"
                value={processFilter}
                onChange={(e) => { setProcessFilter(e.target.value); setPage(0); }}
                className="input"
              />
              <input
                type="text"
                placeholder="Window title"
                value={windowFilter}
                onChange={(e) => { setWindowFilter(e.target.value); setPage(0); }}
                className="input"
              />
              <select
                value={sortBy}
                onChange={(e) => { setSortBy(e.target.value); setPage(0); }}
                className="input"
              >
                <option value="started_at">Sort by time</option>
                <option value="process_name">Sort by app</option>
                <option value="duration_seconds">Sort by duration</option>
                <option value="device_id">Sort by device</option>
              </select>
              <select
                value={sortOrder}
                onChange={(e) => { setSortOrder(e.target.value as any); setPage(0); }}
                className="input"
              >
                <option value="desc">Descending</option>
                <option value="asc">Ascending</option>
              </select>
            </div>
          </div>

          <div className="card ag-theme-alpine-dark" style={{ height: 500 }}>
            {entries.length === 0 ? (
              <p>No usage records match the current filters.</p>
            ) : (
              <AgGridReact
                rowData={entries}
                columnDefs={columnDefs}
                defaultColDef={{ sortable: false, filter: false, resizable: true }}
                pagination={false}
                rowSelection="single"
              />
            )}
          </div>

          <div
            className="card"
            style={{ marginTop: "1rem", display: "flex", gap: "1rem", alignItems: "center", justifyContent: "space-between" }}
          >
            <div>
              Page <strong>{page + 1}</strong> of <strong>{totalPages}</strong> — {totalEntries} total
            </div>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
              <button onClick={() => setPage(0)} disabled={page === 0}>First</button>
              <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>Previous</button>
              <button onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}>Next</button>
              <button onClick={() => setPage(totalPages - 1)} disabled={page >= totalPages - 1}>Last</button>
              <select
                value={pageSize}
                onChange={(e) => { setPageSize(parseInt(e.target.value, 10)); setPage(0); }}
                className="input"
              >
                {PAGE_SIZE_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s} / page</option>
                ))}
              </select>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
