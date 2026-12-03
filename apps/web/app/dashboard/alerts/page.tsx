"use client";

import { useEffect, useMemo, useState } from "react";
import { AgGridReact } from "ag-grid-react";
import type { ColDef } from "ag-grid-community";
import { api, Alert } from "@/lib/api";

import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-alpine.css";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const SORTABLE_COLUMNS = ["created_at", "category", "severity", "confidence", "device_id"];

function formatConfidence(value: number | null): string {
  if (value == null) return "—";
  return `${Math.round(value * 100)}%`;
}

function formatCategory(value: string): string {
  return value
    .replace(/_/g, " ")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);

  const [q, setQ] = useState("");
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

  const hasFilters = q || confidenceMin || confidenceMax || fromDate || toDate;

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
          q: q || undefined,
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
  }, [familyId, page, pageSize, q, confidenceMin, confidenceMax, fromDate, toDate, sortBy, sortOrder]);

  const columnDefs = useMemo<ColDef<Alert>[]>(
    () => [
      {
        headerName: "Time",
        field: "created_at",
        valueFormatter: (p: any) => new Date(p.value).toLocaleString(),
        width: 180,
      },
      {
        headerName: "Category",
        field: "category",
        width: 150,
        valueFormatter: (p: any) => formatCategory(p.value),
      },
      {
        headerName: "Severity",
        field: "severity",
        width: 110,
        cellStyle: (p: any) => {
          const severity = p.value as string;
          const backgroundColor =
            severity === "high"
              ? "#fee2e2"
              : severity === "medium"
              ? "#fef3c7"
              : severity === "low"
              ? "#dcfce7"
              : "#e0e7ff";
          return { backgroundColor, fontWeight: 600, textTransform: "capitalize" };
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

  const handleSortChanged = (event: any) => {
    const model = event.api.getSortModel ? event.api.getSortModel() : [];
    if (model && model.length > 0) {
      const { colId, sort } = model[0];
      if (SORTABLE_COLUMNS.includes(colId)) {
        setSortBy(colId);
        setSortOrder(sort === "asc" ? "asc" : "desc");
      }
    } else {
      setSortBy("created_at");
      setSortOrder("desc");
    }
    setPage(0);
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function clearFilters() {
    setQ("");
    setConfidenceMin("");
    setConfidenceMax("");
    setFromDate("");
    setToDate("");
    setPage(0);
  }

  return (
    <div className="container">
      <h1>Alerts</h1>

      {error && <div className="error" style={{ marginBottom: "1rem" }}>{error}</div>}

      <div className="card" style={{ marginBottom: "1rem" }}>
        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "flex-end" }}>
          <div style={{ flex: "1 1 220px", minWidth: 180 }}>
            <label htmlFor="alert-search" style={{ fontSize: "0.8rem" }}>Search</label>
            <input
              id="alert-search"
              type="text"
              placeholder="Text, category, device…"
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(0); }}
              className="input"
            />
          </div>
          <div style={{ flex: "0 1 110px", minWidth: 90 }}>
            <label htmlFor="conf-min" style={{ fontSize: "0.8rem" }}>Min conf %</label>
            <input
              id="conf-min"
              type="number"
              min={0}
              max={100}
              placeholder="0"
              value={confidenceMin}
              onChange={(e) => { setConfidenceMin(e.target.value); setPage(0); }}
              className="input"
            />
          </div>
          <div style={{ flex: "0 1 110px", minWidth: 90 }}>
            <label htmlFor="conf-max" style={{ fontSize: "0.8rem" }}>Max conf %</label>
            <input
              id="conf-max"
              type="number"
              min={0}
              max={100}
              placeholder="100"
              value={confidenceMax}
              onChange={(e) => { setConfidenceMax(e.target.value); setPage(0); }}
              className="input"
            />
          </div>
          <div style={{ flex: "0 1 170px", minWidth: 140 }}>
            <label htmlFor="from-date" style={{ fontSize: "0.8rem" }}>From</label>
            <input
              id="from-date"
              type="date"
              value={fromDate}
              onChange={(e) => { setFromDate(e.target.value); setPage(0); }}
              className="input"
            />
          </div>
          <div style={{ flex: "0 1 170px", minWidth: 140 }}>
            <label htmlFor="to-date" style={{ fontSize: "0.8rem" }}>To</label>
            <input
              id="to-date"
              type="date"
              value={toDate}
              onChange={(e) => { setToDate(e.target.value); setPage(0); }}
              className="input"
            />
          </div>
          <div style={{ flex: "0 0 auto" }}>
            <button
              type="button"
              className="secondary"
              onClick={clearFilters}
              disabled={!hasFilters}
            >
              Clear filters
            </button>
          </div>
        </div>
      </div>

      <div className="card ag-theme-alpine" style={{ height: 500 }}>
        {loading && alerts.length === 0 ? (
          <p>Loading…</p>
        ) : alerts.length === 0 ? (
          <p>{hasFilters ? "No alerts match the current filters." : "No alerts yet."}</p>
        ) : (
          <AgGridReact
            rowData={alerts}
            columnDefs={columnDefs}
            defaultColDef={{ sortable: true, filter: false, resizable: true }}
            pagination={false}
            rowSelection="single"
            domLayout="normal"
            onSortChanged={handleSortChanged}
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
