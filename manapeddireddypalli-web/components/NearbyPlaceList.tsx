import { googleMapsOpenUrl } from "@/lib/nearby-maps";
import { formatPhoneDisplay } from "@/lib/phone";
import { comingSoonLabel } from "@/lib/copy";
import type { NearbyPlace } from "@prisma/client";

export function NearbyPlaceList({ items }: { items: NearbyPlace[] }) {
  if (items.length === 0) {
    return <p className="text-sm text-village-navy/60">{comingSoonLabel}</p>;
  }

  return (
    <ul className="space-y-3 text-sm text-village-navy/80">
      {items.map((p) => (
        <li key={p.id} className="border-b border-village-cream-dark pb-3">
          <p className="font-medium text-village-navy">{p.nameEn}</p>
          {p.nameTe ? <p className="font-te text-village-navy/55">{p.nameTe}</p> : null}
          {p.address ? <p className="mt-1 text-village-navy/65">{p.address}</p> : null}
          {p.description ? <p className="mt-1 text-village-navy/65">{p.description}</p> : null}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-village-navy/55">
            {p.distanceLabel ? <span>{p.distanceLabel}</span> : null}
            {p.phone ? (
              <a className="font-medium text-village-navy underline" href={`tel:${p.phone}`}>
                {formatPhoneDisplay(p.phone)}
              </a>
            ) : null}
            <a
              className="inline-flex items-center rounded-full bg-village-gold/20 px-2.5 py-0.5 text-xs font-semibold text-village-navy"
              href={googleMapsOpenUrl(p.websiteUrl, p.nameEn)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open in Google Maps
            </a>
          </div>
        </li>
      ))}
    </ul>
  );
}