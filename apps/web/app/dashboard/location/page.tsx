"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { MapPin, Navigation, Clock, RefreshCw } from "lucide-react";
import { api, Family } from "@/lib/api";
import { formatRelative } from "@/lib/format";
import type { LocationInfo } from "@/components/LocationMap";

const LocationMap = dynamic(() => import("@/components/LocationMap"), {
  ssr: false,
  loading: () => (
    <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--muted)" }}>
      A carregar mapa…
    </div>
  ),
});

export default function LocationPage() {
  const [family, setFamily] = useState<Family | null>(null);
  const [locations, setLocations] = useState<LocationInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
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
      const fam: Family = await api.getFamily(familyId);
      setFamily(fam);
      const locs: LocationInfo[] = fam.devices.map((device) => ({
        deviceId: device.id,
        name: device.name,
        latitude: device.last_location?.latitude || 0,
        longitude: device.last_location?.longitude || 0,
        updatedAt: device.last_location?.updated_at || null,
      }));
      setLocations(locs);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <div className="container">A carregar…</div>;
  }

  const hasAnyLocation = locations.some((l) => l.latitude !== 0 || l.longitude !== 0);

  return (
    <div className="container">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
        <div>
          <h1 style={{ margin: 0 }}>Localização</h1>
          <p style={{ margin: "0.25rem 0 0", color: "var(--muted)", fontSize: "0.95rem" }}>
            Os telemóveis enviam a localização por GPS; os PCs Windows sem GPS usam uma localização aproximada pelo IP, ao nível da cidade.
          </p>
        </div>
        <button type="button" className="secondary" onClick={load} style={{ padding: "0.45rem 0.8rem" }}>
          <RefreshCw size={15} />
          Atualizar
        </button>
      </div>

      {error && <div className="error" style={{ marginBottom: "1rem" }}>{error}</div>}

      {!family || family.devices.length === 0 ? (
        <div className="card">
          <p style={{ color: "var(--muted)" }}>Ainda não há dispositivos emparelhados. Emparelhe um para ver a localização.</p>
        </div>
      ) : !hasAnyLocation ? (
        <div className="card" style={{ maxWidth: 600 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
            <MapPin size={24} style={{ color: "var(--muted)" }} />
            <h2 style={{ margin: 0 }}>Ainda não há dados de localização</h2>
          </div>
          <p style={{ color: "var(--muted)" }}>
            A localização só está disponível quando o dispositivo tem o GPS ou os serviços de localização do Windows ativos e o AMPARO tem permissão para lhes aceder. Os PCs de secretária muitas vezes não indicam uma localização precisa.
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
                  <th>Dispositivo</th>
                  <th>Última atualização</th>
                  <th>Coordenadas</th>
                  <th style={{ textAlign: "right" }}>Ações</th>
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
                          Abrir no mapa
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
