"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api, Family, PolicyRule } from "@/lib/api";

export default function PolicyPage() {
  const { deviceId } = useParams() as { deviceId: string };
  const [deviceName, setDeviceName] = useState("");
  const [rules, setRules] = useState<PolicyRule[]>([]);
  const [packageName, setPackageName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const policy = await api.getDevicePolicy(deviceId);
        setRules(policy.rules || []);
        let familyId = localStorage.getItem("sproutshield_family_id");
        if (!familyId) {
          const families: Family[] = await api.listFamilies();
          if (families.length > 0) {
            familyId = families[0].id;
            localStorage.setItem("sproutshield_family_id", familyId);
          }
        }
        if (familyId) {
          const family = await api.getFamily(familyId);
          const device = family.devices.find((d: { id: string; name: string }) => d.id === deviceId);
          if (device) setDeviceName(device.name);
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [deviceId]);

  function addAppBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!packageName.trim()) return;
    setRules([
      ...rules,
      { type: "app", action: "block", target: packageName.trim(), details: {} },
    ]);
    setPackageName("");
  }

  function removeRule(index: number) {
    setRules(rules.filter((_, i) => i !== index));
  }

  async function savePolicy() {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      await api.updateDevicePolicy(deviceId, { version: 1, rules });
      setSaved(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="container">Loading…</div>;
  }

  return (
    <div className="container">
      <h1>Policy for {deviceName || deviceId}</h1>

      {error && <div className="error" style={{ marginBottom: "1rem" }}>{error}</div>}
      {saved && <div className="success" style={{ marginBottom: "1rem" }}>Policy saved.</div>}

      <div className="card" style={{ maxWidth: 700 }}>
        <h2 style={{ marginTop: 0 }}>App blocking</h2>
        <form onSubmit={addAppBlock} style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
          <input
            type="text"
            placeholder="e.g. com.example.app"
            value={packageName}
            onChange={(e) => setPackageName(e.target.value)}
            style={{ flex: 1 }}
          />
          <button type="submit">Block app</button>
        </form>

        {rules.length === 0 ? (
          <p style={{ color: "var(--muted)" }}>No rules yet. Add an app package name above.</p>
        ) : (
          <ul className="list">
            {rules.map((rule, idx) => (
              <li key={idx}>
                <span>
                  <span className="badge badge-amber">{rule.type}</span>{" "}
                  {rule.action} {rule.target}
                </span>
                <button onClick={() => removeRule(idx)} className="secondary" style={{ padding: "0.35rem 0.6rem" }}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}

        <button onClick={savePolicy} disabled={saving} style={{ marginTop: "1rem" }}>
          {saving ? "Saving…" : "Save policy"}
        </button>
      </div>
    </div>
  );
}
