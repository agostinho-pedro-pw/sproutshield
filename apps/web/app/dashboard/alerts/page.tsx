"use client";

import { useEffect, useState } from "react";
import { api, Alert, Family } from "@/lib/api";

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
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
          const data = await api.listAlerts(familyId);
          setAlerts(data);
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return <div className="container">Loading…</div>;
  }

  return (
    <div className="container">
      <h1>Alerts</h1>

      {error && <div className="error" style={{ marginBottom: "1rem" }}>{error}</div>}

      <div className="card">
        {alerts.length === 0 ? (
          <p style={{ color: "var(--muted)" }}>No alerts yet. Alerts from child devices will appear here.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Category</th>
                <th>Severity</th>
                <th>Confidence</th>
                <th>Summary</th>
                <th>Device</th>
              </tr>
            </thead>
            <tbody>
              {alerts.map((alert) => (
                <tr key={alert.id}>
                  <td>{new Date(alert.created_at).toLocaleString()}</td>
                  <td>{alert.category}</td>
                  <td>
                    <span
                      className={`badge ${
                        alert.severity === "high" ? "badge-red" : alert.severity === "medium" ? "badge-amber" : "badge-green"
                      }`}
                    >
                      {alert.severity}
                    </span>
                  </td>
                  <td>
                    {alert.confidence != null ? `${Math.round(alert.confidence * 100)}%` : "—"}
                  </td>
                  <td>{alert.summary}</td>
                  <td style={{ fontFamily: "monospace", fontSize: "0.8rem" }}>{alert.device_id.slice(0, 8)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
