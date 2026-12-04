"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Settings, BarChart3, Trash2, Copy, Check, Plus } from "lucide-react";
import { api, Family } from "@/lib/api";
import { formatPlatform, formatRelative } from "@/lib/format";

function isOnline(lastCheckIn?: string) {
  if (!lastCheckIn) return false;
  return Date.now() - new Date(lastCheckIn).getTime() < 5 * 60 * 1000;
}

export default function DevicesPage() {
  const [family, setFamily] = useState<Family | null>(null);
  const [deviceName, setDeviceName] = useState("");
  const [platform, setPlatform] = useState("android");
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [isPairModalOpen, setIsPairModalOpen] = useState(false);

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

  async function removeDevice(deviceId: string, deviceName: string) {
    if (!family) return;
    if (!confirm(`Remover "${deviceName}" da família? Não é possível anular.`)) return;
    setError("");
    try {
      await api.deleteDevice(deviceId);
      const refreshed = await api.getFamily(family.id);
      setFamily(refreshed);
    } catch (err: any) {
      setError(err.message);
    }
  }

  function closeModal() {
    setIsPairModalOpen(false);
    setDeviceName("");
    setPlatform("android");
    setCode("");
    setCopied(false);
  }

  async function copyCode() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  }

  if (loading) {
    return <div className="container">A carregar…</div>;
  }

  if (!family) {
    return (
      <div className="container">
        <h1>Dispositivos</h1>
        <div className="card" style={{ maxWidth: 500 }}>
          <p>Crie uma família antes de emparelhar dispositivos.</p>
          <Link href="/dashboard/family" className="button">
            Criar família
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ margin: 0 }}>Dispositivos</h1>
          <p style={{ margin: "0.25rem 0 0", color: "var(--muted)", fontSize: "0.95rem" }}>
            Emparelhe os telemóveis Android ou PCs Windows das crianças e faça a gestão das regras.
          </p>
        </div>
        <button onClick={() => setIsPairModalOpen(true)}>
          <Plus size={16} />
          Emparelhar dispositivo
        </button>
      </div>

      {error && <div className="error" style={{ marginTop: "1rem" }}>{error}</div>}

      <div className="card" style={{ marginTop: "1rem", overflowX: "auto" }}>
        <h2 style={{ marginTop: 0 }}>Dispositivos emparelhados</h2>
        {family.devices.length === 0 ? (
          <p>Ainda não há dispositivos emparelhados. Clique em <strong>Emparelhar dispositivo</strong> para adicionar um.</p>
        ) : (
          <table className="table" style={{ minWidth: 720 }}>
            <thead>
              <tr>
                <th>Dispositivo</th>
                <th>Plataforma</th>
                <th>Estado</th>
                <th>Último contacto</th>
                <th>Última localização</th>
                <th style={{ textAlign: "right" }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {family.devices.map((device) => (
                <tr key={device.id}>
                  <td>
                    <span
                      style={{
                        display: "inline-block",
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: isOnline(device.last_check_in) ? "#16a34a" : "#9ca3af",
                        marginRight: "0.5rem",
                      }}
                      title={isOnline(device.last_check_in) ? "Online" : "Offline"}
                    />
                    <strong>{device.name}</strong>
                  </td>
                  <td>{formatPlatform(device.platform)}</td>
                  <td>
                    <span className={`badge ${device.is_paired ? "badge-green" : "badge-amber"}`}>
                      {device.is_paired ? "emparelhado" : "pendente"}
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
                  <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    <div style={{ display: "inline-flex", gap: "0.4rem", alignItems: "center" }}>
                      <Link
                        href={`/dashboard/devices/${device.id}/policy`}
                        className="button secondary"
                        style={{ padding: "0.35rem 0.65rem", fontSize: "0.85rem" }}
                      >
                        <Settings size={14} />
                        Regras
                      </Link>
                      <Link
                        href={`/dashboard/devices/${device.id}/usage`}
                        className="button secondary"
                        style={{ padding: "0.35rem 0.65rem", fontSize: "0.85rem" }}
                      >
                        <BarChart3 size={14} />
                        Utilização
                      </Link>
                      <button
                        className="danger"
                        style={{ padding: "0.35rem 0.65rem", fontSize: "0.85rem" }}
                        onClick={() => removeDevice(device.id, device.name)}
                      >
                        <Trash2 size={14} />
                        Remover
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {isPairModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
            zIndex: 50,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="pair-device-title"
        >
          <div className="card" style={{ width: "100%", maxWidth: 420 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h2 id="pair-device-title" style={{ margin: 0 }}>Emparelhar novo dispositivo</h2>
              <button
                onClick={closeModal}
                aria-label="Fechar"
                style={{ background: "transparent", color: "var(--text)", padding: "0.25rem 0.5rem" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={generateCode}>
              <div className="form-group">
                <label htmlFor="deviceName">Nome do dispositivo</label>
                <input
                  id="deviceName"
                  type="text"
                  required
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  placeholder="ex.: telemóvel do João"
                />
              </div>
              <div className="form-group">
                <label htmlFor="platform">Plataforma</label>
                <select id="platform" value={platform} onChange={(e) => setPlatform(e.target.value)}>
                  <option value="android">Android</option>
                  <option value="windows">Windows</option>
                </select>
              </div>
              <div style={{ display: "flex", gap: "0.75rem" }}>
                <button type="submit" disabled={creating} style={{ flex: 1 }}>
                  {creating ? "A gerar…" : "Gerar código de emparelhamento"}
                </button>
                <button type="button" className="secondary" onClick={closeModal}>
                  Cancelar
                </button>
              </div>
            </form>

            {code && (
              <div className="success" style={{ marginTop: "1rem" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
                  <span>
                    Código de emparelhamento: <strong style={{ fontSize: "1.5rem", letterSpacing: "0.1em" }}>{code}</strong>
                  </span>
                  <button
                    type="button"
                    className="secondary"
                    onClick={copyCode}
                    style={{ padding: "0.3rem 0.6rem", fontSize: "0.8rem" }}
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? "Copiado" : "Copiar"}
                  </button>
                </div>
                <p style={{ marginBottom: 0, fontSize: "0.85rem" }}>
                  Introduza este código na aplicação AMPARO da criança. Expira em 24 horas.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
