import Link from "next/link";
import type { ReactNode } from "react";

export function FormPage({
  backHref,
  backLabel,
  title,
  titleTe,
  description,
  children,
}: {
  backHref: string;
  backLabel: string;
  title: string;
  titleTe?: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-lg">
      <Link
        href={backHref}
        className="mb-4 inline-flex items-center text-sm font-medium text-village-navy/60 hover:text-village-gold"
      >
        ← {backLabel}
      </Link>
      <div className="card card-pad">
        <h1 className="font-display text-2xl font-semibold text-village-navy">{title}</h1>
        {titleTe ? <p className="font-te text-sm text-village-navy/55">{titleTe}</p> : null}
        {description ? (
          <p className="mt-3 text-sm leading-relaxed text-village-navy/70">{description}</p>
        ) : null}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}