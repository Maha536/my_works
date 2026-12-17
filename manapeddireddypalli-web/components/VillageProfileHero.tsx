import { CensusSnapshotCard } from "@/components/CensusSnapshotCard";
import { HeroWave } from "@/components/ui/HeroWave";
import { villagePublic } from "@/lib/village-data";

type VillageProfileHeroProps = {
  eyebrow: string;
  showCommunityBadge?: boolean;
};

/** Split hero: village identity left, census card right. */
export function VillageProfileHero({ eyebrow, showCommunityBadge = true }: VillageProfileHeroProps) {
  const v = villagePublic;

  return (
    <div className="hero-full-bleed mb-8">
      <div className="hero-topo relative overflow-hidden px-4 pb-14 pt-[calc(var(--nav-offset)+1rem)] sm:pb-20">
        <div className="pointer-events-none absolute inset-0 bg-hero-glow opacity-80" />

        <div className="relative mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1fr_24rem] lg:gap-10">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-village-gold sm:text-xs">
              {eyebrow}
            </p>
            <h1 className="font-display mt-5 text-4xl font-semibold tracking-tight text-white sm:text-5xl md:text-6xl">
              {v.nameEn}
            </h1>
            <p className="font-te mt-2 text-3xl font-semibold text-village-gold sm:text-4xl">{v.nameTe}</p>

            <ul className="mt-6 flex flex-wrap gap-2">
              <MetaPill icon="📍" text={`${v.mandal} mandal`} />
              <MetaPill icon="🕐" text={`Pincode ${v.pincode}`} />
              <MetaPill icon="🏠" text={`Area ${v.areaHa.toLocaleString("en-IN")} ha`} />
            </ul>

            {showCommunityBadge ? (
              <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs text-white/80 backdrop-blur-sm">
                <span aria-hidden>✓</span>
                {v.communityTagline}
              </p>
            ) : null}

            <p className="mt-6 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
              {v.summaryEn}
            </p>
          </div>

          <div className="lg:pt-4">
            <CensusSnapshotCard />
          </div>
        </div>

        <HeroWave />
      </div>
    </div>
  );
}

function MetaPill({ icon, text }: { icon: string; text: string }) {
  return (
    <li className="list-none rounded-full border border-village-gold/35 bg-village-navy-mid/50 px-3 py-1.5 text-xs text-village-gold-light backdrop-blur-sm">
      <span className="mr-1.5" aria-hidden>
        {icon}
      </span>
      {text}
    </li>
  );
}