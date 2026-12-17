import { villagePublic } from "@/lib/village-data";

export type VillageWeather = {
  temperatureC: number;
  feelsLikeC: number;
  humidityPct: number;
  windKmh: number;
  weatherCode: number;
  label: string;
  fetchedAt: string;
};

const WMO_LABELS: Record<number, string> = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  80: "Rain showers",
  95: "Thunderstorm",
};

function labelFor(code: number): string {
  return WMO_LABELS[code] ?? "Variable weather";
}

export async function getVillageWeather(): Promise<VillageWeather | null> {
  const { lat, lng } = villagePublic.coordinates;
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(lat));
  url.searchParams.set("longitude", String(lng));
  url.searchParams.set(
    "current",
    "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
  );
  url.searchParams.set("timezone", "Asia/Kolkata");

  try {
    const res = await fetch(url.toString(), { next: { revalidate: 1800 } });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      current?: {
        time?: string;
        temperature_2m?: number;
        apparent_temperature?: number;
        relative_humidity_2m?: number;
        weather_code?: number;
        wind_speed_10m?: number;
      };
    };
    const c = data.current;
    if (!c || c.temperature_2m === undefined) return null;
    const code = c.weather_code ?? 0;
    return {
      temperatureC: Math.round(c.temperature_2m),
      feelsLikeC: Math.round(c.apparent_temperature ?? c.temperature_2m),
      humidityPct: Math.round(c.relative_humidity_2m ?? 0),
      windKmh: Math.round(c.wind_speed_10m ?? 0),
      weatherCode: code,
      label: labelFor(code),
      fetchedAt: c.time ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}