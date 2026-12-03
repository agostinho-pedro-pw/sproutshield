"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Shield, Save, X } from "lucide-react";
import { api, Family, Policy, PolicyRule } from "@/lib/api";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { formatPlatform } from "@/lib/format";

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

const appPresets = [
  { label: "Discord", target: "discord" },
  { label: "YouTube", target: "youtube" },
  { label: "TikTok", target: "tiktok" },
  { label: "Roblox", target: "roblox" },
  { label: "Instagram", target: "instagram" },
  { label: "Snapchat", target: "snapchat" },
];

export default function PolicyPage() {
  const { deviceId } = useParams() as { deviceId: string };
  const [deviceName, setDeviceName] = useState("");
  const [devicePlatform, setDevicePlatform] = useState("");
  const [rules, setRules] = useState<PolicyRule[]>([]);
  const [mlSettings, setMlSettings] = useState<Policy["ml_settings"]>(defaultMlSettings);
  const [packageName, setPackageName] = useState("");
  const [recentApps, setRecentApps] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const policy: Policy = await api.getDevicePolicy(deviceId);
        const initialRules = policy.rules || [];
        const initialMl = policy.ml_settings || defaultMlSettings;
        setRules(initialRules);
        setMlSettings(initialMl);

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
          if (device) {
            setDeviceName(device.name);
            setDevicePlatform(device.platform);
          }

          try {
            const today = new Date();
            const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
            const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
            const usage = await api.listUsageApps(familyId, {
              device_id: deviceId,
              from_date: start.toISOString(),
              to_date: end.toISOString(),
              limit: 50,
            });
            setRecentApps(usage.items.map((u) => u.process_name));
          } catch {
            setRecentApps([]);
          }
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [deviceId]);

  useEffect(() => {
    setIsDirty(true);
    setSaved(false);
  }, [rules, mlSettings]);

  function addAppBlock(target: string) {
    const trimmed = target.trim();
    if (!trimmed) return;
    if (rules.some((r) => r.type === "app" && r.action === "block" && r.target === trimmed)) return;
    setRules([...rules, { type: "app", action: "block", target: trimmed, details: {} }]);
    setPackageName("");
  }

  function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    addAppBlock(packageName);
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
      setIsDirty(false);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const placeholder =
    devicePlatform === "windows"
      ? "e.g. discord.exe or msedge"
      : devicePlatform === "android"
      ? "e.g. com.example.app"
      : "App or package name";

  const suggestionApps = recentApps
    .filter((app) => !rules.some((r) => r.target === app))
    .slice(0, 5);

  if (loading) {
    return <div className="container">Loading…</div>;
  }

  return (
    <div className="container">
      <Breadcrumbs
        crumbs={[
          { label: "Devices", href: "/dashboard/devices" },
          { label: deviceName || deviceId },
          { label: "Policy" },
        ]}
      />

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
        <h1 style={{ margin: 0 }}>Policy for {deviceName || deviceId}</h1>
        <span style={{ color: "var(--muted)" }}>{formatPlatform(devicePlatform)} device</span>
      </div>

      {error && <div className="error" style={{ marginTop: "1rem" }}>{error}</div>}
      {saved && <div className="success" style={{ marginTop: "1rem" }}>Policy saved.</div>}

      <div className="card" style={{ marginTop: "1rem" }}>
        <h2 style={{ marginTop: 0 }}>App blocking</h2>
        <form onSubmit={handleAddSubmit} style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem", flexWrap: "wrap" }}>
          <input
            type="text"
            list="recent-apps"
            placeholder={placeholder}
            value={packageName}
            onChange={(e) => setPackageName(e.target.value)}
            style={{ flex: 1, minWidth: 220 }}
          />
          <datalist id="recent-apps">
            {suggestionApps.map((app) => (
              <option key={app} value={app} />
            ))}
          </datalist>
          <button type="submit">
            <Shield size={16} />
            Block app
          </button>
        </form>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1rem" }}>
          <span style={{ color: "var(--muted)", fontSize: "0.85rem" }}>Quick block:</span>
          {appPresets.map((preset) => (
            <button
              key={preset.target}
              type="button"
              className="secondary"
              style={{ padding: "0.25rem 0.5rem", fontSize: "0.8rem" }}
              onClick={() => addAppBlock(preset.target)}
              disabled={rules.some((r) => r.target === preset.target)}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {rules.length === 0 ? (
          <p style={{ color: "var(--muted)" }}>No apps blocked yet. Add an app above or choose a preset.</p>
        ) : (
          <ul className="list">
            {rules.map((rule, idx) => (
              <li key={idx}>
                <span>
                  <span className="badge badge-amber">{rule.type}</span>{" "}
                  {rule.action} {rule.target}
                </span>
                <button onClick={() => removeRule(idx)} className="danger" style={{ padding: "0.35rem 0.6rem" }}>
                  <X size={14} />
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card" style={{ marginTop: "1rem" }}>
        <h2 style={{ marginTop: 0 }}>Risk detection</h2>
        <label htmlFor="risk-threshold">
          Alert certainty: <strong>{Math.round(mlSettings.risk_threshold * 100)}%</strong>
        </label>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginTop: "0.5rem" }}>
          <span style={{ fontSize: "0.85rem", color: "var(--muted)" }}>More alerts</span>
          <input
            id="risk-threshold"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={mlSettings.risk_threshold}
            onChange={(e) =>
              setMlSettings({ ...mlSettings, risk_threshold: parseFloat(e.target.value) })
            }
            style={{ flex: 1 }}
          />
          <span style={{ fontSize: "0.85rem", color: "var(--muted)" }}>Higher certainty</span>
        </div>
        <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginBottom: 0 }}>
          Alerts are only sent when the risk model is at least this confident.
        </p>
      </div>

      {isDirty && (
        <div
          className="card"
          style={{
            position: "sticky",
            bottom: "1rem",
            marginTop: "1rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
            boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
          }}
        >
          <span style={{ fontWeight: 500 }}>You have unsaved changes.</span>
          <button onClick={savePolicy} disabled={saving}>
            <Save size={16} />
            {saving ? "Saving…" : "Save policy"}
          </button>
        </div>
      )}
    </div>
  );
}
