import { villagePublic } from "@/lib/village-data";

export function CensusSnapshotCard() {
  const v = villagePublic;
  const stats = [
    { value: `${v.literacyPct}%`, label: "LITERACY" },
    { value: String(v.sexRatio), label: "SEX RATIO" },
    { value: `${v.areaHa.toLocaleString("en-IN")} ha`, label: "TOTAL AREA" },
    { value: v.workforce2011.toLocaleString("en-IN"), label: "WORKFORCE" },
  ];

  return (
    <div className="census-snapshot-card relative overflow-hidden rounded-2xl border border-village-gold/30 bg-village-navy-deep/80 p-5 shadow-[0_0_40px_-8px_rgba(201,168,76,0.35)] backdrop-blur-xl sm:p-6">
      <div className="pointer-events-none absolute left-0 top-0 h-full w-1 bg-gradient-to-b from-village-gold via-village-gold/40 to-transparent" />
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-village-gold" />
        <p className="text-[10px] font-bold uppercase tracking-widest text-village-gold">
          Census 2011 snapshot
        </p>
      </div>
      <p className="font-display mt-4 text-2xl font-semibold leading-snug text-white sm:text-[1.65rem]">
        {v.population2011.toLocaleString("en-IN")} souls.{" "}
        {v.households2011.toLocaleString("en-IN")} homes.
      </p>
      <p className="mt-1 font-display text-sm italic text-white/70">
        {v.nameEn}, {v.mandal} mandal, {v.district}
      </p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-center"
          >
            <p className="font-display text-xl font-semibold text-white sm:text-2xl">{s.value}</p>
            <p className="mt-1 text-[10px] font-semibold tracking-wide text-white/50">{s.label}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap justify-between gap-2 border-t border-white/10 pt-3 text-[10px] text-white/45">
        <span>LGD {v.lgdCode}</span>
        <span>Source: Census 2011 + LGD</span>
      </div>
    </div>
  );
}