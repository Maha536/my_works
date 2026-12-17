"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#f6f3ea", color: "#0c2340" }}>
        <div style={{ maxWidth: "28rem", margin: "4rem auto", padding: "1.5rem", textAlign: "center" }}>
          <h1 style={{ fontSize: "1.5rem" }}>Application error</h1>
          <p style={{ fontSize: "0.875rem", opacity: 0.75 }}>{error.message || "Unexpected failure"}</p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "1.5rem",
              padding: "0.5rem 1.25rem",
              borderRadius: 9999,
              border: "none",
              background: "#c9a84c",
              color: "#071525",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}