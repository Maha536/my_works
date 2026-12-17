import { getEventCounts, unitLabel } from "@/lib/registration";
import type { CountUnit } from "@prisma/client";

export async function CountBadge({
  eventId,
  countUnit,
}: {
  eventId: string;
  countUnit: CountUnit;
}) {
  const { registeredCount, pendingCount, approvedCount } = await getEventCounts(eventId);
  const unit = unitLabel(countUnit, registeredCount);

  return (
    <div className="glass-panel min-w-[10rem] rounded-2xl px-4 py-3 text-right">
      <p className="font-display text-2xl font-semibold text-village-navy">
        {registeredCount}
        <span className="ml-1 text-sm font-sans font-medium text-village-navy/55">{unit}</span>
      </p>
      <p className="text-xs text-village-navy/55">
        <span className="text-village-saffron">{pendingCount}</span> verifying ·{" "}
        <span className="text-village-forest">{approvedCount}</span> confirmed
      </p>
    </div>
  );
}