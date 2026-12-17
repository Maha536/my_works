import { getVillageWeather } from "@/lib/weather";
import { villagePublic } from "@/lib/village-data";

export async function WeatherCard() {
  const weather = await getVillageWeather();
  const v = villagePublic;

  if (!weather) {
    return (
      <div className="card card-pad border-village-gold/20">
        <p className="text-xs font-bold uppercase tracking-wide text-village-gold">Weather</p>
        <p className="mt-2 text-sm text-village-navy/65">
          Could not load live weather for {v.nameEn}. Try again later.
        </p>
      </div>
    );
  }

  const updated = new Date(weather.fetchedAt).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    day: "numeric",
    month: "short",
  });

  const icon = weatherIcon(weather.weatherCode);

  return (
    <div className="card card-pad relative overflow-hidden border-village-gold/25">
      <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-village-gold/10" />
      <p className="text-[10px] font-bold uppercase tracking-widest text-village-gold">Live weather</p>
      <p className="font-te mt-1 text-sm text-village-navy/55">{v.nameTe}</p>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-display text-5xl font-semibold text-village-navy">
            {weather.temperatureC}°
            <span className="text-2xl text-village-navy/50">C</span>
          </p>
          <p className="mt-1 text-sm font-medium text-village-navy/75">{weather.label}</p>
          <p className="text-xs text-village-navy/50">
            Feels like {weather.feelsLikeC}°C · Humidity {weather.humidityPct}% · Wind{" "}
            {weather.windKmh} km/h
          </p>
        </div>
        <span className="text-5xl" aria-hidden>
          {icon}
        </span>
      </div>
      <p className="mt-4 text-[10px] text-village-navy/45">Updated {updated} (IST)</p>
    </div>
  );
}

function weatherIcon(code: number): string {
  if ([51, 53, 55, 61, 63, 65, 80, 95].includes(code)) return "🌧️";
  if ([2, 3, 45, 48].includes(code)) return "⛅";
  return "☀️";
}