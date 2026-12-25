import { parseOpenMeteo, type Forecast } from "../../shared/weather";

export interface Place {
  name: string;
  lat: number;
  lon: number;
}

async function getJson(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} from ${new URL(url, location.href).host}`);
  return response.json();
}

export async function fetchForecast({ lat, lon }: Place): Promise<Forecast> {
  const query = new URLSearchParams({
    // Two decimals is about 1 km: enough for weather, vaguer than the exact field.
    latitude: lat.toFixed(2),
    longitude: lon.toFixed(2),
    current: "temperature_2m,relative_humidity_2m,wind_speed_10m",
    daily:
      "temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max",
    timezone: "auto",
    forecast_days: "5",
  });
  return parseOpenMeteo(await getJson(`https://api.open-meteo.com/v1/forecast?${query}`));
}

export async function searchPlaces(name: string): Promise<Place[]> {
  const query = new URLSearchParams({ name, count: "20", language: "en" });
  const json = await getJson(`https://geocoding-api.open-meteo.com/v1/search?${query}`);
  return (json.results ?? [])
    .filter((r: any) => r.country_code === "IN")
    .slice(0, 6)
    .map((r: any) => ({
      name: [...new Set([r.name, r.admin2, r.admin1].filter(Boolean))].join(", "),
      lat: r.latitude,
      lon: r.longitude,
    }));
}

export interface Price {
  commodity: string;
  market: string;
  state: string;
  date: string;
  min: number;
  max: number;
  modal: number;
}
export interface PriceFile {
  sample: boolean;
  updated: string | null;
  rows: Price[];
}

let prices: Promise<PriceFile> | undefined;
export function fetchPrices(): Promise<PriceFile> {
  prices ??= getJson(`${import.meta.env.BASE_URL}data/prices.json`).catch((error) => {
    prices = undefined; // allow another try
    throw error;
  });
  return prices!;
}

/** Shrink a photo to at most 1024 px and return it as base64 JPEG. */
export async function shrinkPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85).split(",")[1];
}
