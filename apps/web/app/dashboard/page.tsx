"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, Family } from "@/lib/api";

export default function DashboardPage() {
  const [family, setFamily] = useState<Family | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        // Try the list endpoint first; fall back to the locally stored family ID.
        const families: Family[] = await api.listFamilies();
        if (families.length > 0) {
          const data = await api.getFamily(families[0].id);
          localStorage.setItem("sproutshield_family_id", data.id);
          setFamily(data);
          return;
        }
        const familyId = localStorage.getItem("sproutshield_family_id");
        if (familyId) {
          const data = await api.getFamily(familyId);
          setFamily(data);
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
      <h1>Dashboard</h1>

      {error && <div className="error" style={{ marginBottom: "1rem" }}>{error}</div>}

      {!family ? (
        <div className="card" style={{ maxWidth: 500 }}>
          <h2 style={{ marginTop: 0 }}>Welcome!</h2>
          <p>Create your family to start pairing devices.</p>
          <Link href="/dashboard/family" className="button">
            Create family
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-2" style={{ marginBottom: "1.5rem" }}>
            <div className="card">
              <h2 style={{ marginTop: 0 }}>{family.name}</h2>
              <p style={{ color: "var(--muted)" }}>
                {family.members.length} member{family.members.length !== 1 ? "s" : ""} ·{" "}
                {family.devices.length} device{family.devices.length !== 1 ? "s" : ""}
              </p>
              <Link href="/dashboard/devices" className="button">
                Manage devices
              </Link>
            </div>
            <div className="card">
              <h2 style={{ marginTop: 0 }}>Quick actions</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <Link href="/dashboard/devices" className="button secondary" style={{ justifyContent: "flex-start" }}>
                  Pair a new device
                </Link>
                <Link href="/dashboard/alerts" className="button secondary" style={{ justifyContent: "flex-start" }}>
                  View alerts
                </Link>
                <Link href="/dashboard/location" className="button secondary" style={{ justifyContent: "flex-start" }}>
                  View locations
                </Link>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 style={{ marginTop: 0 }}>Devices</h2>
            {family.devices.length === 0 ? (
              <p>No devices paired yet. <Link href="/dashboard/devices">Pair one now</Link>.</p>
            ) : (
              <ul className="list">
                {family.devices.map((device) => (
                  <li key={device.id}>
                    <span>
                      {device.name}{" "}
                      <span className="badge badge-green">{device.platform}</span>
                    </span>
                    <Link href={`/dashboard/devices/${device.id}/policy`}>Edit policy</Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
