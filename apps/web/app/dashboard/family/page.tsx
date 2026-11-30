"use client";

import { useEffect, useState } from "react";
import { api, Family } from "@/lib/api";

export default function FamilyPage() {
  const [family, setFamily] = useState<Family | null>(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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

  async function createFamily(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const data = await api.createFamily(name);
      localStorage.setItem("sproutshield_family_id", data.id);
      setFamily(data);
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
      <h1>Family</h1>

      {error && <div className="error" style={{ marginBottom: "1rem" }}>{error}</div>}

      {family ? (
        <div className="card" style={{ maxWidth: 600 }}>
          <h2 style={{ marginTop: 0 }}>{family.name}</h2>
          <h3>Members</h3>
          <ul className="list">
            {family.members.map((m) => (
              <li key={m.id}>
                <span>
                  {m.name} <span className="badge badge-amber">{m.role}</span>
                </span>
                <span style={{ color: "var(--muted)" }}>{m.email}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="card" style={{ maxWidth: 500 }}>
          <h2 style={{ marginTop: 0 }}>Create your family</h2>
          <form onSubmit={createFamily}>
            <div className="form-group">
              <label htmlFor="familyName">Family name</label>
              <input
                id="familyName"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. The Smiths"
              />
            </div>
            <button type="submit" disabled={saving}>
              {saving ? "Creating…" : "Create family"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
