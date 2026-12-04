import Link from "next/link";

export default function Home() {
  return (
    <main style={{ textAlign: "center", padding: "4rem 1rem" }}>
      <h1 style={{ fontSize: "2.5rem", marginBottom: "0.5rem" }}> AMPARO</h1>
      <p
        style={{
          fontSize: "1.25rem",
          color: "var(--muted)",
          maxWidth: 600,
          margin: "0 auto 2rem",
        }}
      >
        Controlo parental gratuito e de código aberto que protege as crianças na
        internet sem as espiar.
      </p>
      <div style={{ display: "flex", gap: "1rem", justifyContent: "center" }}>
        <Link href="/login" className="button">
          Entrar
        </Link>
        <Link href="/register" className="button secondary">
          Criar conta
        </Link>
      </div>
    </main>
  );
}
