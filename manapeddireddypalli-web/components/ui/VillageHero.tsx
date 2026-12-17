import { Breadcrumbs, type Crumb } from "@/components/ui/Breadcrumbs";
import { HeroWave } from "@/components/ui/HeroWave";
import { Pill } from "@/components/ui/Pill";

type VillageHeroProps = {
  eyebrow: string;
  title: string;
  titleTe?: string;
  subtitle?: string;
  crumbs?: Crumb[];
  metaPills?: { label: string }[];
  variant?: "village" | "festival" | "home";
};

export function VillageHero({
  eyebrow,
  title,
  titleTe,
  subtitle,
  crumbs,
  metaPills,
  variant = "village",
}: VillageHeroProps) {
  const accent =
    variant === "festival"
      ? "from-village-navy-deep via-village-navy to-village-navy-mid"
      : "from-village-navy-deep via-[#0f2d52] to-village-navy-mid";

  return (
    <div className="hero-full-bleed mb-8">
      <div
        className={`relative overflow-hidden bg-gradient-to-br ${accent} bg-hero-dots px-4 pb-12 pt-[calc(var(--nav-offset)+1rem)] sm:pb-16 sm:pt-[calc(var(--nav-offset)+1.25rem)]`}
      >
        <div className="pointer-events-none absolute inset-0 bg-hero-glow" />
        <div className="pointer-events-none absolute -left-8 top-1/4 h-40 w-40 rounded-full border border-white/5" />
        <div className="pointer-events-none absolute -right-12 bottom-0 h-56 w-56 rounded-full border border-village-gold/10" />
        <div className="pointer-events-none absolute left-1/2 top-8 h-24 w-24 -translate-x-1/2 rounded-full border border-dashed border-white/10" />

        <div className="relative mx-auto max-w-6xl">
          {crumbs?.length ? (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <Breadcrumbs items={crumbs} inverted />
              {metaPills?.length ? (
                <div className="flex flex-wrap gap-2">
                  {metaPills.map((p) => (
                    <Pill key={p.label} inverted>
                      {p.label}
                    </Pill>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          <p className="text-center text-[10px] font-bold uppercase tracking-[0.2em] text-village-gold-light sm:text-xs">
            <span className="text-village-gold">✦</span> {eyebrow}{" "}
            <span className="text-village-gold">✦</span>
          </p>

          {titleTe ? (
            <p className="font-te mt-4 text-center text-lg text-white/90 sm:text-xl">{titleTe}</p>
          ) : null}

          <h1 className="font-display mt-2 text-center text-4xl font-semibold tracking-tight text-white sm:text-5xl md:text-6xl">
            {title}
          </h1>

          {subtitle ? (
            <p className="mx-auto mt-4 max-w-2xl text-center text-sm leading-relaxed text-white/75 sm:text-base">
              {subtitle}
            </p>
          ) : null}

          <div className="mt-6 flex justify-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-village-gold/80" />
            <span className="h-1 w-1 rounded-full bg-white/40" />
            <span className="h-1.5 w-1.5 rounded-full bg-village-gold/80" />
          </div>
        </div>
        <HeroWave />
      </div>
    </div>
  );
}