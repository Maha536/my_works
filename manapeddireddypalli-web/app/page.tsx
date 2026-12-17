import Link from "next/link";
import type { ReactNode } from "react";
import { VillageProfileHero } from "@/components/VillageProfileHero";
import { WeatherCard } from "@/components/WeatherCard";
import { SectionCard } from "@/components/ui/SectionCard";
import { IconEmergency, IconFestival, IconMap } from "@/components/ui/Icons";
import { villagePublic } from "@/lib/village-data";

export default function HomePage() {
  const v = villagePublic;

  return (
    <>
      <VillageProfileHero eyebrow={`REVENUE VILLAGE · ${v.mandal.toUpperCase()} MANDAL · ${v.district.toUpperCase()}`} />

      <section className="content-below-hero grid gap-4 lg:grid-cols-2">
        <WeatherCard />
        <div className="card card-pad flex flex-col justify-center border-village-gold/20">
          <p className="text-[10px] font-bold uppercase tracking-widest text-village-gold">Community</p>
          <h2 className="font-display mt-2 text-2xl font-semibold text-village-navy">Mana PeddiReddyPalli</h2>
          <p className="mt-2 text-sm text-village-navy/70">
            Sankranthi Sambaralu registrations, diaspora-friendly sign-in, and updates from @peddireddy_palli.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/sankranthi" className="btn-primary">
              Sankranthi 2027
            </Link>
            <Link href="/village" className="btn-secondary">
              Full village profile
            </Link>
          </div>
        </div>
      </section>

      <div className="content-below-hero mt-8 grid gap-4 md:grid-cols-3">
        <FeatureCard
          href="/village"
          title="Village facts"
          titleTe="గ్రామ వివరాలు"
          body="Geography, emergency, PHC, mandi prices, road distances, official links."
          icon={<IconMap className="h-6 w-6" />}
        />
        <FeatureCard
          href="/sankranthi"
          title="Sankranthi 2027"
          titleTe="సంక్రాంతి సంబరాలు"
          body="Rangoli, lottery & cricket interest, live counts, manager approvals."
          icon={<IconFestival className="h-6 w-6" />}
          highlight
        />
        <FeatureCard
          href="/village#emergency"
          title="Emergency"
          titleTe="అత్యవసరం"
          body={`${v.emergency.map((e) => e.number).join(" · ")} · PHC nearby`}
          icon={<IconEmergency className="h-6 w-6" />}
        />
      </div>

      <div className="mt-8">
        <SectionCard title="Stay connected" titleTe="మమ్మతో ఉండండి">
          <p className="text-sm text-village-navy/75">
            Photos and reels from village events on Instagram. Sign in to register for Sankranthi.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <a
              href="https://www.instagram.com/peddireddy_palli/"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
            >
              @peddireddy_palli
            </a>
            <Link href="/login" className="btn-primary">
              Sign in to register
            </Link>
          </div>
        </SectionCard>
      </div>
    </>
  );
}

function FeatureCard({
  href,
  title,
  titleTe,
  body,
  icon,
  highlight,
}: {
  href: string;
  title: string;
  titleTe: string;
  body: string;
  icon: ReactNode;
  highlight?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`card card-pad group block transition hover:-translate-y-1 hover:shadow-lg ${
        highlight ? "ring-2 ring-village-gold/40" : ""
      }`}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-village-cream text-village-navy transition group-hover:bg-village-gold/20">
        {icon}
      </div>
      <h2 className="font-display text-xl font-semibold text-village-navy">{title}</h2>
      <p className="font-te text-sm text-village-navy/55">{titleTe}</p>
      <p className="mt-2 text-sm leading-relaxed text-village-navy/70">{body}</p>
      <span className="mt-4 inline-block text-sm font-semibold text-village-gold group-hover:text-village-navy">
        Open →
      </span>
    </Link>
  );
}