import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card card-pad mx-auto max-w-lg text-center">
      <p className="text-xs font-bold uppercase tracking-wide text-village-gold">404</p>
      <h1 className="font-display mt-2 text-2xl font-semibold text-village-navy">Page not found</h1>
      <p className="mt-3 text-sm text-village-navy/65">
        This link may be old or mistyped. Head back to the village home or Sankranthi pages.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-primary">
          Home
        </Link>
        <Link href="/village" className="btn-secondary">
          Village
        </Link>
      </div>
    </div>
  );
}