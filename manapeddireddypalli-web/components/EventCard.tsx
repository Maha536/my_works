import Image from "next/image";
import type { ReactNode } from "react";
import { CountBadge } from "@/components/CountBadge";
import { formatEventWhen } from "@/lib/datetime";
import { resolveEventImageUrl } from "@/lib/events";
import type { CountUnit, RegistrationMode } from "@prisma/client";

export type EventCardEvent = {
  id: string;
  slug: string;
  nameEn: string;
  nameTe: string | null;
  description: string | null;
  startsAt: Date | null;
  imageUrl: string | null;
  registrationMode: RegistrationMode;
  countUnit: CountUnit;
};

type Props = {
  event: EventCardEvent;
  scheduleFallbackLabel?: string;
  actions?: ReactNode;
};

export function EventCard({ event, scheduleFallbackLabel, actions }: Props) {
  const when = formatEventWhen(event.startsAt);
  const imageSrc = resolveEventImageUrl(event);
  const hint = registrationHint(event.registrationMode);

  return (
    <article className="card overflow-hidden border-village-gold/20 shadow-[0_8px_30px_-12px_rgba(12,35,64,0.12)]">
      <div className="flex flex-col md:grid md:grid-cols-[minmax(10rem,18rem)_1fr] md:items-stretch">
        <div
          className="relative w-full bg-village-navy-deep/95
            aspect-[16/10] max-h-[min(72vw,22rem)]
            md:aspect-auto md:max-h-none md:min-h-[13rem]"
        >
          <Image
            src={imageSrc}
            alt={event.nameEn}
            fill
            className="object-contain p-1 sm:p-2"
            sizes="(max-width: 768px) 100vw, 18rem"
            unoptimized={imageSrc.endsWith(".svg")}
          />
        </div>
        <div className="card-pad flex min-w-0 flex-col">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <span className="text-xs font-bold uppercase tracking-wider text-village-gold">
                {when ?? scheduleFallbackLabel ?? "Date TBA"}
              </span>
              <h2 className="font-display mt-1 text-2xl font-semibold text-village-navy">{event.nameEn}</h2>
              {event.nameTe ? (
                <p className="font-te mt-1 text-village-navy/60">{event.nameTe}</p>
              ) : null}
              {event.description ? (
                <p className="mt-3 text-sm leading-relaxed text-village-navy/70">{event.description}</p>
              ) : null}
              {hint ? <p className="mt-2 text-sm text-village-navy/55">{hint}</p> : null}
            </div>
            {event.registrationMode !== "none" && (
              <CountBadge eventId={event.id} countUnit={event.countUnit} />
            )}
          </div>
          {actions ? <div className="mt-5 flex flex-wrap gap-2">{actions}</div> : null}
        </div>
      </div>
    </article>
  );
}

function registrationHint(mode: RegistrationMode): string | null {
  switch (mode) {
    case "self":
      return "Self registration";
    case "interest":
      return "Show interest · we will reach out if necessary";
    case "admin_only":
      return "Official list by organisers";
    default:
      return null;
  }
}