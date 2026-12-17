import type { ReactNode } from "react";

export function StatCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="card card-pad group relative overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full bg-village-gold/10 transition group-hover:bg-village-gold/20" />
      {icon ? <div className="mb-2 text-village-gold">{icon}</div> : null}
      <p className="text-xs font-semibold uppercase tracking-wide text-village-navy/50">{label}</p>
      <p className="font-display mt-1 text-2xl font-semibold text-village-navy sm:text-3xl">{value}</p>
      {hint ? <p className="mt-1 text-xs text-village-navy/55">{hint}</p> : null}
    </div>
  );
}