"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AgGridReact } from "ag-grid-react";
import type { ColDef, ICellRendererParams, SortChangedEvent } from "ag-grid-community";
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
} from "recharts";
import { Eye, EyeOff, Ban } from "lucide-react";
import { api, Family, PolicyRule, UsageAppAggregate, UsageSummary } from "@/lib/api";
import { formatDuration } from "@/lib/format";
import { getAppDisplayName, isLikelySystemProcess } from "@/lib/apps";

import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-alpine.css";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const SORTABLE_COLUMNS = ["process_name", "total_seconds", "sessions"];

function formatTooltipMinutes(value: number): string {
  if (value < 1) return `${Math.round(value * 60)}s`;
  return `${value.toFixed(1)} min`;
}

interface BlockButtonProps extends ICellRendererParams<UsageAppAggregate> {
  deviceId: string;
  blocking: string | null;
  blockApp: (name: string) => void;
}

function BlockButton({ data, deviceId, blocking, blockApp }: BlockButtonProps) {
  const processName = data?.process_name;
  if (!processName) return null;

  const disabled = deviceId === "all" || blocking === processName;
  return (
    <button
      type="button"
      className="secondary"
      style={{ padding: "0.25rem 0.5rem", fontSize: "0.8rem" }}
      disabled={disabled}
      onClick={() => blockApp(processName)}
      title={deviceId === "all" ? "Select a device to block" : `Block ${getAppDisplayName(processName)}`}
    >
      <Ban size={12} />
      {blocking === processName ? "…" : "Block"}
    </button>
  );
}

type Range = "today" | "yesterday" | "week" | "month";
type Tab = "overview" | "details";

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
  const router = useRouter();
  const [familyId, setFamilyId] = useState<string | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [summary, setSummary] = useState<UsageSummary | null>(null);
  const [entries, setEntries] = useState<UsageAppAggregate[]>([]);
  const [totalEntries, setTotalEntries] = useState(0);
  const [loading, setLoading] = useState(true);
  const [blocking, setBlocking] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [showSystem, setShowSystem] = useState(false);

  const [range, setRange] = useState<Range>("today");
  const [deviceId, setDeviceId] = useState<string>("all");

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [q, setQ] = useState("");
  const [sortBy, setSortBy] = useState("total_seconds");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const { from, to } = useMemo(() => rangeDates(range), [range]);

  useEffect(() => {
    let cancelled = false;
    async function resolveFamily() {
      try {
        let id = localStorage.getItem("sproutshield_family_id");
        if (!id) {
          const families: Family[] = await api.listFamilies();
          if (families.length > 0) {
            id = families[0].id;
            localStorage.setItem("sproutshield_family_id", id);
          }
        }
        if (cancelled) return;
        if (!id) {
          setLoading(false);
          return;
        }
        setFamilyId(id);
        const fam = await api.getFamily(id);
        if (!cancelled) setFamily(fam);
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message);
          setLoading(false);
        }
      }
    }
    resolveFamily();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!familyId) return;
    let cancelled = false;
    async function loadSummary() {
      setLoading(true);
      setError("");
      try {
        const deviceParam = deviceId === "all" ? undefined : deviceId;
        const sumResult = await api.getUsageSummary(familyId!, {
          device_id: deviceParam,
          from_date: from,
          to_date: to,
        });
        if (!cancelled) setSummary(sumResult);
      } catch (err: any) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadSummary();
    return () => {
      cancelled = true;
    };
  }, [familyId, deviceId, from, to]);

  useEffect(() => {
    if (!familyId) return;
    let cancelled = false;
    async function loadEntries() {
      try {
        const result = await api.listUsageApps(familyId!, {
          skip: page * pageSize,
          limit: pageSize,
          q: q || undefined,
          device_id: deviceId === "all" ? undefined : deviceId,
          from_date: from,
          to_date: to,
          sort_by: sortBy,
          sort_order: sortOrder,
        });
        if (!cancelled) {
          setEntries(result.items);
          setTotalEntries(result.total);
        }
      } catch (err: any) {
        if (!cancelled) setError(err.message);
      }
    }
    loadEntries();
    return () => {
      cancelled = true;
    };
  }, [familyId, page, pageSize, q, sortBy, sortOrder, deviceId, from, to]);

  const blockApp = useCallback(
    async (processName: string) => {
      if (deviceId === "all" || !family) return;
      const device = family.devices.find((d) => d.id === deviceId);
      if (!device) return;
      if (!confirm(`Block "${getAppDisplayName(processName)}" on ${device.name}?`)) return;
      setBlocking(processName);
      try {
        const policy = await api.getDevicePolicy(deviceId);
        const existing = (policy.rules || []).some(
          (r: PolicyRule) => r.type === "app" && r.action === "block" && r.target === processName
        );
        if (existing) {
          router.push(`/dashboard/devices/${deviceId}/policy`);
          return;
        }
        await api.updateDevicePolicy(deviceId, {
          ...policy,
          rules: [...(policy.rules || []), { type: "app", action: "block", target: processName, details: {} }],
        });
        router.push(`/dashboard/devices/${deviceId}/policy`);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setBlocking(null);
      }
    },
    [deviceId, family, router]
  );

  const filteredEntries = useMemo(() => {
    if (showSystem) return entries;
    return entries.filter((e) => !isLikelySystemProcess(e.process_name));
  }, [entries, showSystem]);

  const columnDefs = useMemo<ColDef<UsageAppAggregate>[]>(
    () => [
      {
        headerName: "App",
        field: "process_name",
        flex: 1,
        valueFormatter: (p) => (p.value ? getAppDisplayName(String(p.value)) : ""),
      },
      {
        headerName: "Total time",
        field: "total_seconds",
        width: 150,
        valueFormatter: (p) => formatDuration(Number(p.value) || 0),
      },
      { headerName: "Sessions", field: "sessions", width: 120 },
      {
        headerName: "Actions",
        width: 110,
        sortable: false,
        cellRenderer: BlockButton,
        cellRendererParams: {
          deviceId,
          blocking,
          blockApp,
        },
      },
    ],
    [deviceId, blocking, blockApp]
  );

  const handleSortChanged = (event: SortChangedEvent<UsageAppAggregate>) => {
    const sorted = event.api.getColumnState().find((c) => c.sort != null);
    if (sorted && SORTABLE_COLUMNS.includes(sorted.colId)) {
      setSortBy(sorted.colId);
      setSortOrder(sorted.sort === "asc" ? "asc" : "desc");
    } else {
      setSortBy("total_seconds");
      setSortOrder("desc");
    }
    setPage(0);
  };

  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));

  const visibleTopApps = useMemo(
    () =>
      (summary?.top_apps || []).filter((a) => showSystem || !isLikelySystemProcess(a.process_name)),
    [summary, showSystem]
  );

  const topAppData = useMemo(
    () =>
      visibleTopApps
        .slice(0, 8)
        .map((a) => ({ name: getAppDisplayName(a.process_name), minutes: a.total_seconds / 60 })),
    [visibleTopApps]
  );

  const dailyData = useMemo(
    () =>
      (summary?.daily_totals || []).map((d) => ({
        date: new Date(d.date).toLocaleDateString(
          undefined,
          range === "month"
            ? { month: "short", day: "numeric" }
            : { weekday: "short", day: "numeric" }
        ),
        minutes: d.total_seconds / 60,
      })),
    [summary, range]
  );

  const deviceData = useMemo(
    () =>
      (summary?.device_totals || []).map((d) => ({
        name: d.device_name,
        minutes: d.total_seconds / 60,
      })),
    [summary]
  );

  const systemCount = useMemo(() => entries.filter((e) => isLikelySystemProcess(e.process_name)).length, [entries]);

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
          <button
            type="button"
            className={showSystem ? "secondary" : "button"}
            onClick={() => setShowSystem((s) => !s)}
            style={{ marginLeft: "auto" }}
          >
            {showSystem ? <Eye size={16} /> : <EyeOff size={16} />}
            {showSystem ? "Hide system processes" : `Show system processes (${systemCount})`}
          </button>
          <div style={{ display: "flex", gap: "0.5rem" }}>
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
                {visibleTopApps[0] ? getAppDisplayName(visibleTopApps[0].process_name) : "—"}
              </div>
              <div style={{ color: "var(--muted)", fontSize: "0.85rem" }}>
                {formatDuration(visibleTopApps[0]?.total_seconds || 0)}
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
                    <YAxis stroke="var(--muted)" tickFormatter={(v) => `${Math.round(v)}m`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
                      formatter={((value: number) => [formatTooltipMinutes(value), "Active time"]) as any}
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
                    <XAxis type="number" stroke="var(--muted)" tickFormatter={(v) => `${Math.round(v)}m`} />
                    <YAxis dataKey="name" type="category" width={140} stroke="var(--muted)" />
                    <Tooltip
                      contentStyle={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
                      formatter={((value: number) => [formatTooltipMinutes(value), "Time"]) as any}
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
                    <YAxis stroke="var(--muted)" tickFormatter={(v) => `${Math.round(v)}m`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
                      formatter={((value: number) => [formatTooltipMinutes(value), "Time"]) as any}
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
                placeholder="Search apps..."
                value={q}
                onChange={(e) => { setQ(e.target.value); setPage(0); }}
                className="input"
                style={{ minWidth: 280 }}
              />
            </div>
          </div>

          <div className="card ag-theme-alpine">
            {filteredEntries.length === 0 ? (
              <p>No usage records match the current filters.</p>
            ) : (
              <AgGridReact
                rowData={filteredEntries}
                columnDefs={columnDefs}
                defaultColDef={{ sortable: true, filter: false, resizable: true }}
                pagination={false}
                rowSelection={{ mode: "singleRow", checkboxes: false }}
                domLayout="autoHeight"
                onSortChanged={handleSortChanged}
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
