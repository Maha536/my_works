"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="card card-pad mx-auto max-w-lg text-center">
      <p className="text-xs font-bold uppercase tracking-wide text-village-gold">Something went wrong</p>
      <h1 className="font-display mt-2 text-2xl font-semibold text-village-navy">We could not load this page</h1>
      <p className="mt-3 text-sm text-village-navy/65">
        Try again. If the problem continues, restart the dev server after a fresh build.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn-primary">
          Try again
        </button>
        <Link href="/" className="btn-secondary">
          Home
        </Link>
      </div>
    </div>
  );
}