"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AgGridReact } from "ag-grid-react";
import type { ColDef, SelectionChangedEvent, SortChangedEvent } from "ag-grid-community";
import { CheckCircle, X, Ban, Trash2, SlidersHorizontal } from "lucide-react";
import { api, Alert, Family } from "@/lib/api";
import { formatCategory, formatRelative } from "@/lib/format";

import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-alpine.css";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const SORTABLE_COLUMNS = ["created_at", "category", "severity", "confidence", "device_id"];
const GROUP_MINUTES = 15;

interface AlertGroup {
  id: string;
  category: string;
  severity: string;
  summary: string;
  confidence: number | null;
  deviceId: string;
  firstAt: string;
  lastAt: string;
  count: number;
  reviewed: boolean;
  alerts: Alert[];
}

function formatConfidence(value: number | null): string {
  if (value == null) return "—";
  return `${Math.round(value * 100)}%`;
}

function groupAlerts(alerts: Alert[]): AlertGroup[] {
  if (alerts.length === 0) return [];
  const sorted = [...alerts].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  const groups: AlertGroup[] = [];
  let current: AlertGroup | null = null;

  for (const alert of sorted) {
    const alertTime = new Date(alert.created_at).getTime();
    if (
      !current ||
      current.category !== alert.category ||
      current.deviceId !== alert.device_id ||
      current.summary !== alert.summary ||
      alertTime - new Date(current.lastAt).getTime() > GROUP_MINUTES * 60 * 1000
    ) {
      current = {
        id: alert.id,
        category: alert.category,
        severity: alert.severity,
        summary: alert.summary,
        confidence: alert.confidence,
        deviceId: alert.device_id,
        firstAt: alert.created_at,
        lastAt: alert.created_at,
        count: 1,
        reviewed: Boolean(alert.acknowledged_at),
        alerts: [alert],
      };
      groups.push(current);
    } else {
      current.alerts.push(alert);
      current.lastAt = alert.created_at;
      current.count += 1;
      current.reviewed = current.reviewed && Boolean(alert.acknowledged_at);
    }
  }

  return groups.reverse();
}

export default function AlertsPage() {
  const router = useRouter();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [family, setFamily] = useState<Family | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);

  const [q, setQ] = useState("");
  const [reviewFilter, setReviewFilter] = useState<"unreviewed" | "all">("unreviewed");
  const [severity, setSeverity] = useState<string>("all");
  const [deviceFilter, setDeviceFilter] = useState<string>("all");
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [confidenceMin, setConfidenceMin] = useState("");
  const [confidenceMax, setConfidenceMax] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const [selectedGroup, setSelectedGroup] = useState<AlertGroup | null>(null);
  const [selectedGroups, setSelectedGroups] = useState<AlertGroup[]>([]);
  const [acknowledging, setAcknowledging] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [familyId, setFamilyId] = useState<string | null>(null);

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
        if (!cancelled) {
          setFamilyId(id);
          if (!id) setLoading(false);
        }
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

  const deviceNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    family?.devices.forEach((d) => (map[d.id] = d.name));
    return map;
  }, [family]);

  const hasFilters = q || severity !== "all" || deviceFilter !== "all" || confidenceMin || confidenceMax || fromDate || toDate;

  useEffect(() => {
    async function load() {
      if (!familyId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const [result, fam] = await Promise.all([
          api.listAlerts(familyId, {
            skip: page * pageSize,
            limit: pageSize,
            q: q || undefined,
            severity: severity === "all" ? undefined : severity,
            device_id: deviceFilter === "all" ? undefined : deviceFilter,
            unacknowledged_only: reviewFilter === "unreviewed" ? true : undefined,
            confidence_min: confidenceMin ? parseFloat(confidenceMin) / 100 : undefined,
            confidence_max: confidenceMax ? parseFloat(confidenceMax) / 100 : undefined,
            from_date: fromDate || undefined,
            to_date: toDate ? `${toDate}T23:59:59Z` : undefined,
            sort_by: sortBy,
            sort_order: sortOrder,
          }),
          api.getFamily(familyId),
        ]);
        setAlerts(result.items);
        setTotal(result.total);
        setFamily(fam);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [familyId, page, pageSize, q, reviewFilter, severity, deviceFilter, confidenceMin, confidenceMax, fromDate, toDate, sortBy, sortOrder]);

  const groupedAlerts = useMemo(() => groupAlerts(alerts), [alerts]);

  function formatGroupTime(group: AlertGroup): string {
    if (group.count === 1) return new Date(group.firstAt).toLocaleString("pt-PT");
    const first = new Date(group.firstAt).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
    const last = new Date(group.lastAt).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
    return `${new Date(group.firstAt).toLocaleDateString("pt-PT")} ${first}–${last}`;
  }

  async function refreshAlerts() {
    if (!familyId) return;
    const result = await api.listAlerts(familyId, {
      skip: page * pageSize,
      limit: pageSize,
      q: q || undefined,
      severity: severity === "all" ? undefined : severity,
      device_id: deviceFilter === "all" ? undefined : deviceFilter,
      unacknowledged_only: reviewFilter === "unreviewed" ? true : undefined,
      confidence_min: confidenceMin ? parseFloat(confidenceMin) / 100 : undefined,
      confidence_max: confidenceMax ? parseFloat(confidenceMax) / 100 : undefined,
      from_date: fromDate || undefined,
      to_date: toDate ? `${toDate}T23:59:59Z` : undefined,
      sort_by: sortBy,
      sort_order: sortOrder,
    });
    setAlerts(result.items);
    setTotal(result.total);
    setSelectedGroups([]);
    window.dispatchEvent(new Event("sproutshield:alerts-updated"));
  }

  async function acknowledgeGroup(group: AlertGroup) {
    if (!familyId) return;
    setAcknowledging(true);
    try {
      await api.bulkAcknowledgeAlerts(familyId, group.alerts.map((a) => a.id));
      await refreshAlerts();
      setSelectedGroup(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setAcknowledging(false);
    }
  }

  async function handleBulkAcknowledge(all: boolean) {
    if (!familyId) return;
    const ids = all ? undefined : selectedGroups.flatMap((g) => g.alerts.map((a) => a.id));
    if (!all && (!ids || ids.length === 0)) return;
    setBulkBusy(true);
    setError("");
    try {
      await api.bulkAcknowledgeAlerts(familyId, ids);
      setPage(0);
      await refreshAlerts();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleBulkDelete(all: boolean) {
    if (!familyId) return;
    const ids = all ? undefined : selectedGroups.flatMap((g) => g.alerts.map((a) => a.id));
    if (!all && (!ids || ids.length === 0)) return;
    const msg = all
      ? "Eliminar TODOS os alertas desta família? Não é possível anular."
      : `Eliminar os alertas selecionados (${ids!.length})? Não é possível anular.`;
    if (!confirm(msg)) return;
    setBulkBusy(true);
    setError("");
    try {
      await api.bulkDeleteAlerts(familyId, ids, all);
      setSelectedGroup(null);
      setPage(0);
      await refreshAlerts();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBulkBusy(false);
    }
  }

  function handleSelectionChanged(event: SelectionChangedEvent<AlertGroup>) {
    setSelectedGroups(event.api.getSelectedRows());
  }

  function blockAppFromAlert(group: AlertGroup) {
    router.push(`/dashboard/devices/${group.deviceId}/policy`);
  }

  const columnDefs = useMemo<ColDef<AlertGroup>[]>(
    () => [
      {
        headerName: "Hora",
        field: "firstAt",
        valueFormatter: (p: any) => formatGroupTime(p.data),
        width: 165,
      },
      {
        headerName: "Categoria",
        field: "category",
        width: 125,
        valueFormatter: (p: any) => formatCategory(p.value),
      },
      {
        headerName: "Gravidade",
        field: "severity",
        width: 90,
        valueFormatter: (p: any) => ({ high: "Alta", medium: "Média", low: "Baixa" } as Record<string, string>)[p.value] || p.value,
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
        headerName: "Conf.",
        field: "confidence",
        width: 80,
        valueFormatter: (p: any) => formatConfidence(p.value),
      },
      { headerName: "Resumo", field: "summary", flex: 1, minWidth: 200 },
      {
        headerName: "Dispositivo",
        field: "deviceId",
        width: 120,
        valueFormatter: (p: any) => deviceNameMap[p.value] || p.value.slice(0, 8),
      },
      {
        headerName: "Estado",
        colId: "status",
        width: 115,
        sortable: false,
        valueGetter: (p: any) => (p.data?.reviewed ? "Revisto" : "Por rever"),
        cellStyle: (p: any) =>
          p.data?.reviewed
            ? { backgroundColor: "#dcfce7", color: "#166534", fontWeight: 600 }
            : { backgroundColor: "#fef3c7", color: "#92400e", fontWeight: 600 },
      },
      {
        headerName: "Total",
        field: "count",
        width: 85,
        valueFormatter: (p: any) => (p.value > 1 ? `${p.value}×` : "1×"),
      },
    ],
    [deviceNameMap]
  );

  const handleSortChanged = (event: SortChangedEvent<AlertGroup>) => {
    const sorted = event.api.getColumnState().find((c) => c.sort != null);
    if (sorted) {
      const apiField =
        sorted.colId === "firstAt"
          ? "created_at"
          : sorted.colId === "deviceId"
          ? "device_id"
          : sorted.colId;
      if (SORTABLE_COLUMNS.includes(apiField)) {
        setSortBy(apiField);
        setSortOrder(sorted.sort === "asc" ? "asc" : "desc");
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
    setSeverity("all");
    setDeviceFilter("all");
    setConfidenceMin("");
    setConfidenceMax("");
    setFromDate("");
    setToDate("");
    setPage(0);
  }

  return (
    <div className="container">
      <div style={{ marginBottom: "1rem" }}>
        <h1 style={{ margin: 0 }}>Alertas</h1>
        <p style={{ margin: "0.25rem 0 0", color: "var(--muted)", fontSize: "0.95rem" }}>
          Clique num alerta para ver os detalhes, marcá-lo como revisto ou ajustar as regras.
        </p>
      </div>

      {error && <div className="error" style={{ marginBottom: "1rem" }}>{error}</div>}

      <div className="card" style={{ marginBottom: "1rem", padding: "0.85rem 1rem" }}>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
          {/* Segmented review status control */}
          <div
            role="group"
            aria-label="Filtro de revisão"
            style={{
              display: "inline-flex",
              background: "var(--bg)",
              padding: "0.2rem",
              borderRadius: "0.5rem",
              border: "1px solid var(--border)",
              gap: "0.15rem",
            }}
          >
            {[
              { value: "unreviewed" as const, label: "Por rever" },
              { value: "all" as const, label: "Todos os alertas" },
            ].map((opt) => {
              const active = reviewFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => { setReviewFilter(opt.value); setPage(0); }}
                  style={{
                    padding: "0.35rem 0.7rem",
                    fontSize: "0.85rem",
                    borderRadius: "0.375rem",
                    background: active ? "#ffffff" : "transparent",
                    color: active ? "var(--text)" : "var(--muted)",
                    fontWeight: active ? 600 : 500,
                    boxShadow: active ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <select
            aria-label="Filtrar por gravidade"
            value={severity}
            onChange={(e) => { setSeverity(e.target.value); setPage(0); }}
            className="input"
            style={{ width: "auto", minWidth: 135, padding: "0.4rem 0.65rem", fontSize: "0.875rem" }}
          >
            <option value="all">Todas as gravidades</option>
            <option value="high">Alta</option>
            <option value="review">Rever</option>
            <option value="medium">Média</option>
            <option value="low">Baixa</option>
          </select>

          <select
            aria-label="Filtrar por dispositivo"
            value={deviceFilter}
            onChange={(e) => { setDeviceFilter(e.target.value); setPage(0); }}
            className="input"
            style={{ width: "auto", minWidth: 145, padding: "0.4rem 0.65rem", fontSize: "0.875rem" }}
          >
            <option value="all">Todos os dispositivos</option>
            {family?.devices.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>

          <input
            id="alert-search"
            type="text"
            placeholder="Pesquisar alertas…"
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(0); }}
            className="input"
            style={{ flex: "1 1 180px", minWidth: 160, maxWidth: 280, padding: "0.4rem 0.65rem", fontSize: "0.875rem" }}
          />

          <button
            type="button"
            className="secondary"
            onClick={() => setShowMoreFilters((v) => !v)}
            style={{ marginLeft: "auto", padding: "0.4rem 0.75rem", fontSize: "0.85rem", color: "var(--muted)" }}
          >
            <SlidersHorizontal size={14} />
            {showMoreFilters ? "Ocultar filtros" : "Mais filtros"}
          </button>

          {hasFilters && (
            <button
              type="button"
              className="secondary"
              onClick={clearFilters}
              style={{ padding: "0.4rem 0.7rem", fontSize: "0.85rem" }}
            >
              Limpar
            </button>
          )}
        </div>

        {showMoreFilters && (
          <div
            style={{
              display: "flex",
              gap: "0.75rem",
              flexWrap: "wrap",
              alignItems: "flex-end",
              marginTop: "0.75rem",
              paddingTop: "0.75rem",
              borderTop: "1px solid var(--border)",
            }}
          >
            <div style={{ flex: "0 1 110px", minWidth: 90 }}>
              <label htmlFor="conf-min" style={{ fontSize: "0.8rem" }}>Confiança mín. %</label>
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
              <label htmlFor="conf-max" style={{ fontSize: "0.8rem" }}>Confiança máx. %</label>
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
            <div style={{ flex: "0 1 165px", minWidth: 140 }}>
              <label htmlFor="from-date" style={{ fontSize: "0.8rem" }}>De</label>
              <input
                id="from-date"
                type="date"
                value={fromDate}
                onChange={(e) => { setFromDate(e.target.value); setPage(0); }}
                className="input"
              />
            </div>
            <div style={{ flex: "0 1 165px", minWidth: 140 }}>
              <label htmlFor="to-date" style={{ fontSize: "0.8rem" }}>Até</label>
              <input
                id="to-date"
                type="date"
                value={toDate}
                onChange={(e) => { setToDate(e.target.value); setPage(0); }}
                className="input"
              />
            </div>
          </div>
        )}
      </div>

      <div className="card ag-theme-alpine">
        {groupedAlerts.length > 0 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "0.5rem",
              marginBottom: "0.75rem",
            }}
          >
            <span style={{ color: "var(--muted)", fontSize: "0.875rem" }}>
              {selectedGroups.length > 0
                ? `Linhas selecionadas: ${selectedGroups.length}`
                : "Use as caixas para selecionar alertas, ou aplique a todos."}
            </span>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              {selectedGroups.length > 0 ? (
                <>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => handleBulkAcknowledge(false)}
                    style={{ padding: "0.35rem 0.7rem", fontSize: "0.85rem" }}
                  >
                    <CheckCircle size={14} />
                    Marcar selecionados como revistos
                  </button>
                  <button
                    type="button"
                    className="danger"
                    disabled={bulkBusy}
                    onClick={() => handleBulkDelete(false)}
                    style={{ padding: "0.35rem 0.7rem", fontSize: "0.85rem" }}
                  >
                    <Trash2 size={14} />
                    Eliminar selecionados
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="secondary"
                    disabled={bulkBusy}
                    onClick={() => handleBulkAcknowledge(true)}
                    style={{ padding: "0.35rem 0.7rem", fontSize: "0.85rem" }}
                  >
                    <CheckCircle size={14} />
                    Marcar todos como revistos
                  </button>
                  <button
                    type="button"
                    className="danger"
                    disabled={bulkBusy}
                    onClick={() => handleBulkDelete(true)}
                    style={{ padding: "0.35rem 0.7rem", fontSize: "0.85rem" }}
                  >
                    <Trash2 size={14} />
                    Eliminar todos
                  </button>
                </>
              )}
            </div>
          </div>
        )}
        {loading && alerts.length === 0 ? (
          <p>A carregar…</p>
        ) : groupedAlerts.length === 0 ? (
          <p>{hasFilters ? "Nenhum alerta corresponde aos filtros." : "Ainda não há alertas."}</p>
        ) : (
          <AgGridReact
            rowData={groupedAlerts}
            columnDefs={columnDefs}
            defaultColDef={{ sortable: true, filter: false, resizable: true }}
            pagination={false}
            rowSelection={{ mode: "multiRow", checkboxes: true, headerCheckbox: true, enableClickSelection: false }}
            domLayout="autoHeight"
            onSortChanged={handleSortChanged}
            onSelectionChanged={handleSelectionChanged}
            onRowClicked={(event) => {
              if (event.data) setSelectedGroup(event.data as AlertGroup);
            }}
          />
        )}
      </div>

      <div
        className="card"
        style={{ marginTop: "1rem", display: "flex", gap: "1rem", alignItems: "center", justifyContent: "space-between" }}
      >
        <div>
          Página <strong>{page + 1}</strong> de <strong>{totalPages}</strong> — {total} no total
        </div>
        <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
          <button className="secondary" style={{ padding: "0.35rem 0.65rem", fontSize: "0.85rem" }} onClick={() => setPage(0)} disabled={page === 0}>Primeira</button>
          <button className="secondary" style={{ padding: "0.35rem 0.65rem", fontSize: "0.85rem" }} onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>Anterior</button>
          <button className="secondary" style={{ padding: "0.35rem 0.65rem", fontSize: "0.85rem" }} onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}>Seguinte</button>
          <button className="secondary" style={{ padding: "0.35rem 0.65rem", fontSize: "0.85rem" }} onClick={() => setPage(totalPages - 1)} disabled={page >= totalPages - 1}>Última</button>
          <select
            value={pageSize}
            onChange={(e) => { setPageSize(parseInt(e.target.value, 10)); setPage(0); }}
            className="input"
            style={{ width: "auto", padding: "0.35rem 0.6rem", fontSize: "0.85rem" }}
          >
            {PAGE_SIZE_OPTIONS.map((s) => (
              <option key={s} value={s}>{s} / página</option>
            ))}
          </select>
        </div>
      </div>

      {selectedGroup && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.4)",
            display: "flex",
            justifyContent: "flex-end",
            zIndex: 50,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedGroup(null);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="card"
            style={{
              width: "100%",
              maxWidth: 420,
              height: "100%",
              borderRadius: 0,
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1rem" }}>
              <div>
                <h2 style={{ margin: 0 }}>Detalhes do alerta</h2>
                <p style={{ margin: "0.25rem 0 0", color: "var(--muted)", fontSize: "0.85rem" }}>
                  {formatGroupTime(selectedGroup)}
                </p>
              </div>
              <button
                onClick={() => setSelectedGroup(null)}
                aria-label="Fechar"
                className="secondary"
                style={{ padding: "0.25rem 0.5rem" }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ marginBottom: "1rem" }}>
              <span
                className="badge"
                style={{
                  background:
                    selectedGroup.severity === "high"
                      ? "#fee2e2"
                      : selectedGroup.severity === "medium"
                      ? "#fef3c7"
                      : "#dcfce7",
                  color:
                    selectedGroup.severity === "high"
                      ? "#991b1b"
                      : selectedGroup.severity === "medium"
                      ? "#92400e"
                      : "#166534",
                }}
              >
                {({ high: "ALTA", medium: "MÉDIA", low: "BAIXA" } as Record<string, string>)[selectedGroup.severity] || selectedGroup.severity.toUpperCase()}
              </span>
              <span style={{ marginLeft: "0.5rem", fontWeight: 600 }}>{formatCategory(selectedGroup.category)}</span>
            </div>

            <p style={{ fontSize: "1rem", marginBottom: "1rem" }}>{selectedGroup.summary}</p>

            <div style={{ color: "var(--muted)", fontSize: "0.9rem", marginBottom: "1rem" }}>
              <div>Estado: <strong>{selectedGroup.reviewed ? "Revisto" : "Por rever"}</strong></div>
              <div>Dispositivo: {deviceNameMap[selectedGroup.deviceId] || selectedGroup.deviceId.slice(0, 8)}</div>
              <div>Confiança: {formatConfidence(selectedGroup.confidence)}</div>
              <div>Ocorrências: {selectedGroup.count}</div>
            </div>

            <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
              <button
                onClick={() => acknowledgeGroup(selectedGroup)}
                disabled={acknowledging || selectedGroup.reviewed}
              >
                <CheckCircle size={16} />
                {selectedGroup.reviewed ? "Revisto" : acknowledging ? "A guardar…" : "Marcar como revisto"}
              </button>
              <button className="secondary" onClick={() => blockAppFromAlert(selectedGroup)}>
                <Ban size={16} />
                Bloquear aplicação
              </button>
            </div>

            <h3 style={{ fontSize: "0.9rem", color: "var(--muted)", marginTop: "1rem" }}>Alertas individuais</h3>
            <ul className="list" style={{ flex: 1 }}>
              {selectedGroup.alerts.map((alert) => (
                <li key={alert.id} style={{ display: "block", padding: "0.5rem 0" }}>
                  <div style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
                    {new Date(alert.created_at).toLocaleString("pt-PT")}
                  </div>
                  <div style={{ fontSize: "0.9rem" }}>{alert.summary}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
