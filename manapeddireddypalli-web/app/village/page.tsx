import Link from "next/link";
import { auth } from "@/lib/auth";
import { formatRoadDistanceLine } from "@/lib/village-display";
import { villagePublic } from "@/lib/village-data";
import { VillageProfileHero } from "@/components/VillageProfileHero";
import { WeatherCard } from "@/components/WeatherCard";
import { SectionCard } from "@/components/ui/SectionCard";
import { IconEmergency, IconMap } from "@/components/ui/Icons";

export default async function VillagePage() {
  const session = await auth();
  const v = villagePublic;

  return (
    <>
      <VillageProfileHero
        eyebrow={`REVENUE VILLAGE · ${v.mandal.toUpperCase()} MANDAL · ${v.district.toUpperCase()}`}
      />

      <section className="content-below-hero mb-8 grid gap-4 lg:grid-cols-2">
        <WeatherCard />
        <div className="card card-pad text-sm text-village-navy/70">
          <p className="text-xs font-bold uppercase tracking-wide text-village-gold">Quick facts</p>
          <ul className="mt-3 space-y-1.5">
            <li>Population (2011): {v.population2011.toLocaleString("en-IN")}</li>
            <li>Households: {v.households2011.toLocaleString("en-IN")}</li>
            <li>Literacy: {v.literacyPct}%</li>
            <li>LGD {v.lgdCode} · PIN {v.pincode}</li>
          </ul>
        </div>
      </section>

      <div className="space-y-6">
        <SectionCard title="About" titleTe="గ్రామం గురించి" icon={<IconMap />}>
          <p className="font-te text-village-navy/80">{v.aboutTe}</p>
          <p className="mt-3 text-sm text-village-navy/70">{v.summaryEn}</p>
        </SectionCard>

        <SectionCard title="Geography" titleTe="భూగోళం" id="geography">
          <ul className="grid gap-2 text-sm text-village-navy/85 sm:grid-cols-2">
            <li>Area: {v.areaHa} hectares</li>
            <li>Elevation: ~{v.elevationM} m</li>
            <li>
              Coordinates: {v.coordinates.lat}°N, {v.coordinates.lng}°E
            </li>
            <li>Mandal HQ (Varikuntapadu): {formatRoadDistanceLine(v.roadDistances.mandalHq)}</li>
            <li>Kavali (nearest town): {formatRoadDistanceLine(v.roadDistances.kavali)}</li>
            <li>District HQ (Nellore): {formatRoadDistanceLine(v.roadDistances.nellore)}</li>
            <li>Gram panchayat: {v.gramPanchayat}</li>
          </ul>
        </SectionCard>

        <SectionCard
          title="Emergency & health"
          titleTe="అత్యవసరం"
          id="emergency"
          icon={<IconEmergency />}
        >
          <ul className="space-y-3">
            {v.emergency.map((e) => (
              <li
                key={e.number}
                className="flex items-center gap-4 rounded-xl bg-village-cream/60 px-4 py-3"
              >
                <span className="font-display text-2xl font-semibold text-village-navy">
                  {e.number}
                </span>
                <span className="text-sm text-village-navy/75">{e.label}</span>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard title="Nearest services" titleTe="సమీప సేవలు" id="services">
          <div className="overflow-x-auto rounded-xl border border-village-cream-dark">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Name</th>
                  <th>Distance</th>
                </tr>
              </thead>
              <tbody>
                {v.nearestServices.map((s) => (
                  <tr key={s.name}>
                    <td>{s.type}</td>
                    <td>
                      {s.name}
                      {"phone" in s && s.phone ? ` · ${s.phone}` : ""}
                    </td>
                    <td>
                      {"distanceKey" in s && s.distanceKey
                        ? formatRoadDistanceLine(v.roadDistances[s.distanceKey])
                        : "distance" in s
                          ? s.distance
                          : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard title="Nearby temples" titleTe="సమీప ఆలయాలు">
          <ul className="space-y-2 text-sm text-village-navy/85">
            {v.templesNearby.map((t) => (
              <li key={t.name} className="flex justify-between border-b border-village-cream-dark py-2">
                <span>{t.name}</span>
                <span className="text-village-navy/50">
                  {formatRoadDistanceLine(v.roadDistances[t.distanceKey])}
                </span>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard title="Official links" titleTe="అధికార లింకులు">
          <ul className="space-y-2">
            {v.officialLinks.map((l) => (
              <li key={l.href}>
                <a
                  className="text-sm font-medium text-village-navy underline decoration-village-gold/50 underline-offset-4 hover:decoration-village-gold"
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </SectionCard>

        <p className="text-center text-xs text-village-navy/50">{v.dataSourcesNote}</p>

        {session?.user ? (
          <div className="card card-pad border-village-gold/30 bg-gradient-to-br from-village-gold/10 to-white">
            <h2 className="section-title">Member area</h2>
            <p className="mt-2 text-sm text-village-navy/75">
              Registrations, notifications, and community tools for signed-in members.
            </p>
            <Link href="/village/member" className="btn-primary mt-4 inline-flex">
              Open member area
            </Link>
          </div>
        ) : (
          <p className="text-center text-sm text-village-navy/65">
            <Link href="/login" className="font-semibold text-village-navy underline decoration-village-gold">
              Sign in
            </Link>{" "}
            for Sankranthi registrations and member tools.
          </p>
        )}
      </div>
    </>
  );
}