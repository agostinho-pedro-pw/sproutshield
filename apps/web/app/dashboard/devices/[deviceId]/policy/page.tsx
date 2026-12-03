"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api, Family, Policy, PolicyRule } from "@/lib/api";

const defaultMlSettings: Policy["ml_settings"] = {
  screen_text_analysis_enabled: true,
  scan_mode: "all",
  scan_packages: [],
  scan_interval_seconds: 5,
  max_text_length: 2000,
  pause_on_low_battery: true,
  pause_when_screen_off: true,
  risk_threshold: 0.8,
};

export default function PolicyPage() {
  const { deviceId } = useParams() as { deviceId: string };
  const [deviceName, setDeviceName] = useState("");
  const [rules, setRules] = useState<PolicyRule[]>([]);
  const [mlSettings, setMlSettings] = useState<Policy["ml_settings"]>(defaultMlSettings);
  const [packageName, setPackageName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const policy: Policy = await api.getDevicePolicy(deviceId);
        setRules(policy.rules || []);
        setMlSettings(policy.ml_settings || defaultMlSettings);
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
      await api.updateDevicePolicy(deviceId, {
        version: 1,
        rules,
        app_rules: [],
        web_rules: [],
        time_rules: [],
        location_rules: [],
        ml_settings: mlSettings,
      });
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

      <div className="card" style={{ maxWidth: 700, marginTop: "1rem" }}>
        <h2 style={{ marginTop: 0 }}>Risk detection</h2>
        <label>
          Alert threshold: <strong>{Math.round(mlSettings.risk_threshold * 100)}%</strong>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={mlSettings.risk_threshold}
            onChange={(e) =>
              setMlSettings({ ...mlSettings, risk_threshold: parseFloat(e.target.value) })
            }
            style={{ width: "100%", marginTop: "0.5rem" }}
          />
        </label>
        <p style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
          The child agent will only send alerts when the model confidence is at or above this
          threshold. Lower values mean more alerts; higher values mean fewer, more certain alerts.
        </p>
      </div>
    </div>
  );
}
