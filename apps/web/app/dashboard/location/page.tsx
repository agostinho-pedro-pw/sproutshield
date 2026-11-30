"use client";

import { useEffect, useState } from "react";
import { api, Family } from "@/lib/api";

interface LocationInfo {
  deviceId: string;
  name: string;
  latitude: number;
  longitude: number;
  updatedAt: string | null;
}

export default function LocationPage() {
  const [family, setFamily] = useState<Family | null>(null);
  const [locations, setLocations] = useState<LocationInfo[]>([]);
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
        if (!familyId) {
          setLoading(false);
          return;
        }
        const fam = await api.getFamily(familyId);
        setFamily(fam);
        const locs: LocationInfo[] = [];
        for (const device of fam.devices) {
          try {
            const loc = await api.getDeviceLocation(device.id);
            locs.push({
              deviceId: device.id,
              name: device.name,
              latitude: loc.latitude || 0,
              longitude: loc.longitude || 0,
              updatedAt: loc.updated_at || null,
            });
          } catch {
            locs.push({
              deviceId: device.id,
              name: device.name,
              latitude: 0,
              longitude: 0,
              updatedAt: null,
            });
          }
        }
        setLocations(locs);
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
      <h1>Location</h1>

      {error && <div className="error" style={{ marginBottom: "1rem" }}>{error}</div>}

      <div className="card">
        {!family || family.devices.length === 0 ? (
          <p style={{ color: "var(--muted)" }}>No devices paired yet. Pair a device to see its location.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Device</th>
                <th>Latitude</th>
                <th>Longitude</th>
                <th>Last updated</th>
              </tr>
            </thead>
            <tbody>
              {locations.map((loc) => (
                <tr key={loc.deviceId}>
                  <td>{loc.name}</td>
                  <td>{loc.latitude || "—"}</td>
                  <td>{loc.longitude || "—"}</td>
                  <td>{loc.updatedAt ? new Date(loc.updatedAt).toLocaleString() : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
