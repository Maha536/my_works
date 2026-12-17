import { formatEventWhen } from "@/lib/datetime";
import { sortEventsBySchedule } from "@/lib/events";
import type { Event } from "@prisma/client";

type Props = {
  events: Event[];
  registrationOpen: boolean;
  closesLabel: string;
};

/** Dark card listing Sankranthi programme times. */
export function FestivalScheduleCard({ events, registrationOpen, closesLabel }: Props) {
  const scheduled = sortEventsBySchedule(events.filter((e) => e.startsAt));
  const unscheduled = sortEventsBySchedule(events.filter((e) => !e.startsAt));

  return (
    <div className="census-snapshot-card relative overflow-hidden rounded-2xl border border-village-gold/30 bg-village-navy-deep/80 p-5 shadow-[0_0_40px_-8px_rgba(201,168,76,0.35)] backdrop-blur-xl sm:p-6">
      <div className="pointer-events-none absolute left-0 top-0 h-full w-1 bg-gradient-to-b from-village-gold via-village-gold/40 to-transparent" />
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-village-gold" />
        <p className="text-[10px] font-bold uppercase tracking-widest text-village-gold">Programme 2027</p>
      </div>
      <p className="font-display mt-4 text-xl font-semibold leading-snug text-white sm:text-2xl">
        {registrationOpen ? "Registrations open" : "Registrations closed"}
      </p>
      <p className="mt-1 text-sm text-white/65">{closesLabel}</p>
      <ul className="mt-5 max-h-[min(22rem,50vh)] space-y-2 overflow-y-auto pr-1 text-sm">
        {scheduled.map((e) => {
          const when = formatEventWhen(e.startsAt);
          return (
            <li
              key={e.id}
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-2.5"
            >
              <span className="block font-medium text-white">{e.nameEn}</span>
              <span className="text-xs text-village-gold-light/90">{when}</span>
            </li>
          );
        })}
        {unscheduled.map((e) => (
          <li key={e.id} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2.5">
            <span className="block font-medium text-white">{e.nameEn}</span>
            <span className="text-xs text-white/45">Date / time TBA</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 border-t border-white/10 pt-3 text-[10px] text-white/45">
        More programmes may be added — follow @peddireddy_palli
      </p>
    </div>
  );
}