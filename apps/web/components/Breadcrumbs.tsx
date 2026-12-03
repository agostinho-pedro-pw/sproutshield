import Link from "next/link";

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" style={{ marginBottom: "1rem" }}>
      <ol
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          listStyle: "none",
          margin: 0,
          padding: 0,
          fontSize: "0.9rem",
          color: "var(--muted)",
        }}
      >
        {crumbs.map((crumb, index) => (
          <li key={index} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            {index > 0 && <span aria-hidden="true">/</span>}
            {crumb.href && index < crumbs.length - 1 ? (
              <Link href={crumb.href} style={{ color: "var(--primary)" }}>
                {crumb.label}
              </Link>
            ) : (
              <span style={{ color: "var(--text)", fontWeight: 500 }}>{crumb.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
