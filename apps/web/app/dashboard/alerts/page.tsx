"use client";

import { useEffect, useMemo, useState } from "react";
import { AgGridReact } from "ag-grid-react";
import type { ColDef } from "ag-grid-community";
import { api, Alert } from "@/lib/api";

import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-alpine-dark.css";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

function formatConfidence(value: number | null): string {
  if (value == null) return "—";
  return `${Math.round(value * 100)}%`;
}

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);

  const [category, setCategory] = useState("");
  const [severity, setSeverity] = useState("");
  const [deviceId, setDeviceId] = useState("");
  const [confidenceMin, setConfidenceMin] = useState("");
  const [confidenceMax, setConfidenceMax] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const familyId = useMemo(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("sproutshield_family_id");
  }, []);

  useEffect(() => {
    async function load() {
      if (!familyId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const result = await api.listAlerts(familyId, {
          skip: page * pageSize,
          limit: pageSize,
          category: category || undefined,
          severity: severity || undefined,
          device_id: deviceId || undefined,
          confidence_min: confidenceMin ? parseFloat(confidenceMin) / 100 : undefined,
          confidence_max: confidenceMax ? parseFloat(confidenceMax) / 100 : undefined,
          from_date: fromDate || undefined,
          to_date: toDate ? `${toDate}T23:59:59Z` : undefined,
          sort_by: sortBy,
          sort_order: sortOrder,
        });
        setAlerts(result.items);
        setTotal(result.total);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [familyId, page, pageSize, category, severity, deviceId, confidenceMin, confidenceMax, fromDate, toDate, sortBy, sortOrder]);

  const columnDefs = useMemo<ColDef<Alert>[]>(
    () => [
      {
        headerName: "Time",
        field: "created_at",
        valueFormatter: (p: any) => new Date(p.value).toLocaleString(),
        width: 180,
      },
      { headerName: "Category", field: "category", width: 140 },
      {
        headerName: "Severity",
        field: "severity",
        width: 110,
        cellRenderer: (p: any) => {
          const severity = p.value as string;
          const cls =
            severity === "high"
              ? "badge-red"
              : severity === "medium"
              ? "badge-amber"
              : "badge-green";
          return <span className={`badge ${cls}`}>{severity}</span>;
        },
      },
      {
        headerName: "Confidence",
        field: "confidence",
        width: 120,
        valueFormatter: (p: any) => formatConfidence(p.value),
      },
      { headerName: "Summary", field: "summary", flex: 1 },
      {
        headerName: "Device",
        field: "device_id",
        width: 110,
        valueFormatter: (p: any) => (p.value as string).slice(0, 8),
      },
    ],
    []
  );

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="container">
      <h1>Alerts</h1>

      {error && <div className="error" style={{ marginBottom: "1rem" }}>{error}</div>}

      <div className="card" style={{ marginBottom: "1rem" }}>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
          <input
            type="text"
            placeholder="Category"
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(0); }}
            className="input"
          />
          <select
            value={severity}
            onChange={(e) => { setSeverity(e.target.value); setPage(0); }}
            className="input"
          >
            <option value="">Any severity</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
            <option value="review">Review</option>
          </select>
          <input
            type="text"
            placeholder="Device ID"
            value={deviceId}
            onChange={(e) => { setDeviceId(e.target.value); setPage(0); }}
            className="input"
          />
          <input
            type="number"
            min={0}
            max={100}
            placeholder="Min conf %"
            value={confidenceMin}
            onChange={(e) => { setConfidenceMin(e.target.value); setPage(0); }}
            className="input"
            style={{ width: 110 }}
          />
          <input
            type="number"
            min={0}
            max={100}
            placeholder="Max conf %"
            value={confidenceMax}
            onChange={(e) => { setConfidenceMax(e.target.value); setPage(0); }}
            className="input"
            style={{ width: 110 }}
          />
          <input
            type="date"
            value={fromDate}
            onChange={(e) => { setFromDate(e.target.value); setPage(0); }}
            className="input"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => { setToDate(e.target.value); setPage(0); }}
            className="input"
          />
          <select
            value={sortBy}
            onChange={(e) => { setSortBy(e.target.value); setPage(0); }}
            className="input"
          >
            <option value="created_at">Sort by time</option>
            <option value="category">Sort by category</option>
            <option value="severity">Sort by severity</option>
            <option value="confidence">Sort by confidence</option>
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
        {loading && alerts.length === 0 ? (
          <p>Loading…</p>
        ) : alerts.length === 0 ? (
          <p>No alerts match the current filters.</p>
        ) : (
          <AgGridReact
            rowData={alerts}
            columnDefs={columnDefs}
            defaultColDef={{ sortable: false, filter: false, resizable: true }}
            pagination={false}
            rowSelection="single"
            domLayout="normal"
          />
        )}
      </div>

      <div
        className="card"
        style={{ marginTop: "1rem", display: "flex", gap: "1rem", alignItems: "center", justifyContent: "space-between" }}
      >
        <div>
          Page <strong>{page + 1}</strong> of <strong>{totalPages}</strong> — {total} total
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
    </div>
  );
}
