"use client";

import L from "leaflet";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import type { LatLngExpression } from "leaflet";
import { formatRelative } from "@/lib/format";
import "leaflet/dist/leaflet.css";

export interface LocationInfo {
  deviceId: string;
  name: string;
  latitude: number;
  longitude: number;
  updatedAt: string | null;
}

const pinIcon = L.divIcon({
  className: "sproutshield-map-pin",
  html: `<div style="width:18px;height:18px;border-radius:50%;background:#0f766e;border:3px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
  popupAnchor: [0, -10],
});

export default function LocationMap({ locations }: { locations: LocationInfo[] }) {
  const valid = locations.filter((l) => l.latitude !== 0 || l.longitude !== 0);
  const center: LatLngExpression =
    valid.length > 0 ? [valid[0].latitude, valid[0].longitude] : [51.505, -0.09];

  return (
    <MapContainer center={center} zoom={12} style={{ height: "100%", width: "100%", minHeight: 360 }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {valid.map((loc) => (
        <Marker key={loc.deviceId} position={[loc.latitude, loc.longitude]} icon={pinIcon}>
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
