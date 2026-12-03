"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, Family } from "@/lib/api";

function formatRelative(iso: string): string {
  const date = new Date(iso);
  const diff = Date.now() - date.getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function DevicesPage() {
  const [family, setFamily] = useState<Family | null>(null);
  const [deviceName, setDeviceName] = useState("");
  const [platform, setPlatform] = useState("android");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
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

  async function generateCode(e: React.FormEvent) {
    e.preventDefault();
    if (!family) return;
    setError("");
    setCreating(true);
    setCode("");
    try {
      const data = await api.generatePairingCode({
        family_id: family.id,
        name: deviceName,
        platform,
      });
      setCode(data.pairing_code);
      const refreshed = await api.getFamily(family.id);
      setFamily(refreshed);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  async function removeDevice(deviceId: string) {
    if (!family) return;
    if (!confirm("Are you sure you want to remove this device?")) return;
    setError("");
    try {
      await api.deleteDevice(deviceId);
      const refreshed = await api.getFamily(family.id);
      setFamily(refreshed);
    } catch (err: any) {
      setError(err.message);
    }
  }

  if (loading) {
    return <div className="container">Loading…</div>;
  }

  if (!family) {
    return (
      <div className="container">
        <h1>Devices</h1>
        <div className="card" style={{ maxWidth: 500 }}>
          <p>Create a family before pairing devices.</p>
          <Link href="/dashboard/family" className="button">
            Create family
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>Devices</h1>

      {error && <div className="error" style={{ marginBottom: "1rem" }}>{error}</div>}

      <div className="grid grid-2">
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Pair a new device</h2>
          <form onSubmit={generateCode}>
            <div className="form-group">
              <label htmlFor="deviceName">Device name</label>
              <input
                id="deviceName"
                type="text"
                required
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
                placeholder="e.g. Tim's phone"
              />
            </div>
            <div className="form-group">
              <label htmlFor="platform">Platform</label>
              <select id="platform" value={platform} onChange={(e) => setPlatform(e.target.value)}>
                <option value="android">Android</option>
                <option value="windows">Windows</option>
              </select>
            </div>
            <button type="submit" disabled={creating}>
              {creating ? "Generating…" : "Generate pairing code"}
            </button>
          </form>

          {code && (
            <div className="success" style={{ marginTop: "1rem" }}>
              Pairing code: <strong style={{ fontSize: "1.5rem", letterSpacing: "0.1em" }}>{code}</strong>
              <p style={{ marginBottom: 0, fontSize: "0.85rem" }}>
                Enter this code in the SproutShield child app. It expires in 24 hours.
              </p>
            </div>
          )}
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0 }}>Paired devices</h2>
          {family.devices.length === 0 ? (
            <p>No devices paired yet.</p>
          ) : (
            <table className="table" style={{ width: "100%" }}>
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Platform</th>
                  <th>Status</th>
                  <th>Last contact</th>
                  <th>Last location</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {family.devices.map((device) => (
                  <tr key={device.id}>
                    <td>{device.name}</td>
                    <td>{device.platform}</td>
                    <td>
                      <span className={`badge ${device.is_paired ? "badge-green" : "badge-amber"}`}>
                        {device.is_paired ? "paired" : "pending"}
                      </span>
                    </td>
                    <td>{device.last_check_in ? formatRelative(device.last_check_in) : "—"}</td>
                    <td>
                      {device.last_location ? (
                        <>
                          {device.last_location.latitude.toFixed(4)}, {device.last_location.longitude.toFixed(4)}
                          <br />
                          <small>{formatRelative(device.last_location.updated_at)}</small>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      <Link href={`/dashboard/devices/${device.id}/policy`}>Policy</Link>
                      {" | "}
                      <Link href={`/dashboard/devices/${device.id}/usage`}>Usage</Link>
                      <button
                        className="button secondary"
                        style={{ marginLeft: "0.5rem" }}
                        onClick={() => removeDevice(device.id)}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
