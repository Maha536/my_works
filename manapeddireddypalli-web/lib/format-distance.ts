export type RoadDistance = {
  km: number;
  minutesApprox?: number;
  label?: string;
};

export function formatRoadDistance(d: RoadDistance): string {
  const base = d.km < 1 ? `${Math.round(d.km * 1000)} m` : `${d.km} km`;
  return d.label ? `${base} (${d.label})` : base;
}

export function formatRoadDistanceShort(d: RoadDistance): string {
  return d.km < 1 ? `${Math.round(d.km * 1000)} m` : `~${d.km} km`;
}

export function roadHint(d?: RoadDistance): string | undefined {
  if (!d?.minutesApprox) return "By road";
  return `By road · ~${d.minutesApprox} min drive`;
}