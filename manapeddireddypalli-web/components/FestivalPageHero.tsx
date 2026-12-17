import { FestivalScheduleCard } from "@/components/FestivalScheduleCard";
import { HeroWave } from "@/components/ui/HeroWave";
import type { Edition, Event, Festival } from "@prisma/client";

type EditionWithRelations = Edition & {
  festival: Festival;
  events: Event[];
};

type Props = {
  edition: EditionWithRelations;
  registrationOpen: boolean;
  closesLabel: string;
  subtitle: string;
};

export function FestivalPageHero({ edition, registrationOpen, closesLabel, subtitle }: Props) {
  return (
    <div className="hero-full-bleed mb-8">
      <div className="hero-topo relative overflow-hidden px-4 pb-14 pt-[calc(var(--nav-offset)+1rem)] sm:pb-20">
        <div className="pointer-events-none absolute inset-0 bg-hero-glow opacity-80" />

        <div className="relative mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1fr_24rem] lg:gap-10">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-village-gold sm:text-xs">
              ANNUAL FESTIVAL · {edition.year} · {edition.festival.nameEn.toUpperCase()}
            </p>
            <h1 className="font-display mt-5 text-4xl font-semibold tracking-tight text-white sm:text-5xl md:text-6xl">
              {edition.title}
            </h1>
            <p className="font-te mt-2 text-3xl font-semibold text-village-gold sm:text-4xl">
              {edition.festival.nameTe ?? "సంక్రాంతి సంబరాలు"}
            </p>

            <ul className="mt-6 flex flex-wrap gap-2">
              <MetaPill
                icon="📅"
                text={registrationOpen ? "Registrations open" : "Registrations closed"}
              />
              <MetaPill icon="📍" text="Peddireddipalle village" />
              <MetaPill icon="🎉" text="Jan 13 – 15, 2027" />
            </ul>

            <p className="mt-6 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">{subtitle}</p>
          </div>

          <div className="lg:pt-4">
            <FestivalScheduleCard
              events={edition.events}
              registrationOpen={registrationOpen}
              closesLabel={closesLabel}
            />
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