"use client";

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { LatLngExpression } from "leaflet";
import { MapPin, Navigation, Clock } from "lucide-react";
import { api, Family } from "@/lib/api";
import { formatRelative } from "@/lib/format";
import "leaflet/dist/leaflet.css";

interface LocationInfo {
  deviceId: string;
  name: string;
  latitude: number;
  longitude: number;
  updatedAt: string | null;
}

function LocationMap({ locations }: { locations: LocationInfo[] }) {
  const valid = locations.filter((l) => l.latitude && l.longitude);
  const center: LatLngExpression =
    valid.length > 0 ? [valid[0].latitude, valid[0].longitude] : [51.505, -0.09];

  return (
    <MapContainer center={center} zoom={13} style={{ height: "100%", width: "100%", minHeight: 360 }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {valid.map((loc) => (
        <Marker key={loc.deviceId} position={[loc.latitude, loc.longitude]}>
          <Popup>
            <strong>{loc.name}</strong>
            <br />
            {loc.updatedAt ? formatRelative(loc.updatedAt) : "No timestamp"}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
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

  const hasAnyLocation = locations.some((l) => l.latitude && l.longitude);

  return (
    <div className="container">
      <h1>Location</h1>

      {error && <div className="error" style={{ marginBottom: "1rem" }}>{error}</div>}

      {!family || family.devices.length === 0 ? (
        <div className="card">
          <p style={{ color: "var(--muted)" }}>No devices paired yet. Pair a device to see its location.</p>
        </div>
      ) : !hasAnyLocation ? (
        <div className="card" style={{ maxWidth: 600 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
            <MapPin size={24} style={{ color: "var(--muted)" }} />
            <h2 style={{ margin: 0 }}>No location data yet</h2>
          </div>
          <p style={{ color: "var(--muted)" }}>
            Location is only available when a device has GPS or Windows location services enabled and
            the SproutShield agent has permission to access it. Desktop PCs often do not report a
            precise location.
          </p>
        </div>
      ) : (
        <>
          <div className="card" style={{ height: 400, padding: 0, overflow: "hidden", marginBottom: "1rem" }}>
            <LocationMap locations={locations} />
          </div>

          <div className="card">
            <table className="table" style={{ width: "100%" }}>
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Last updated</th>
                  <th>Coordinates</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {locations.map((loc) => (
                  <tr key={loc.deviceId}>
                    <td><strong>{loc.name}</strong></td>
                    <td>
                      {loc.updatedAt ? (
                        <span style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                          <Clock size={14} />
                          {formatRelative(loc.updatedAt)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      {loc.latitude && loc.longitude
                        ? `${loc.latitude.toFixed(5)}, ${loc.longitude.toFixed(5)}`
                        : "—"}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {loc.latitude && loc.longitude && (
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${loc.latitude}&mlon=${loc.longitude}&zoom=15`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="button secondary"
                          style={{ padding: "0.35rem 0.6rem", fontSize: "0.85rem" }}
                        >
                          <Navigation size={14} />
                          Open in Maps
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
