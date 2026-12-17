import type { RoadDistance } from "@/lib/village-data";

export function formatRoadDistanceLine(d: RoadDistance): string {
  const mins = d.minutesApprox ? ` · ~${d.minutesApprox} min drive` : "";
  return `${d.km} km by road${mins}`;
}