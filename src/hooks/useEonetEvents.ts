import { useEffect, useState } from "react";

export interface EarthEvent {
  id: string;
  title: string;
  category: string;
  dateLabel: string;
  lat: number;
  lon: number;
  isLive: boolean;
}

const EONET_ENDPOINT =
  "https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=10";

const FALLBACK_EVENTS: EarthEvent[] = [
  {
    id: "eonet-fallback-1",
    title: "Kilauea Volcanic Activity",
    category: "Volcanoes",
    dateLabel: "ACTIVE MONITOR",
    lat: 19.42,
    lon: -155.29,
    isLive: false,
  },
  {
    id: "eonet-fallback-2",
    title: "Mount Etna Thermal Plume",
    category: "Volcanoes",
    dateLabel: "ACTIVE MONITOR",
    lat: 37.75,
    lon: 14.99,
    isLive: false,
  },
  {
    id: "eonet-fallback-3",
    title: "Western Pacific Convection",
    category: "Severe Storms",
    dateLabel: "ACTIVE MONITOR",
    lat: 16.8,
    lon: 134.5,
    isLive: false,
  },
  {
    id: "eonet-fallback-4",
    title: "Southern Ocean Sea Ice Drift",
    category: "Sea and Lake Ice",
    dateLabel: "ACTIVE MONITOR",
    lat: -64.2,
    lon: -52.4,
    isLive: false,
  },
];

interface EonetApiResponse {
  events?: Array<{
    id?: string;
    title?: string;
    categories?: Array<{ title?: string }>;
    geometry?: Array<{
      date?: string;
      type?: string;
      coordinates?: unknown;
    }>;
  }>;
}

export function useEonetEvents(enabled: boolean): EarthEvent[] {
  const [events, setEvents] = useState<EarthEvent[]>(FALLBACK_EVENTS);

  useEffect(() => {
    if (!enabled) return;

    const controller = new AbortController();

    const loadEvents = async () => {
      try {
        const res = await fetch(EONET_ENDPOINT, { signal: controller.signal });
        if (!res.ok) throw new Error("EONET fetch failed");

        const payload = (await res.json()) as EonetApiResponse;
        const parsed: EarthEvent[] = [];

        for (const item of payload.events ?? []) {
          const geom = item.geometry?.[item.geometry.length - 1];
          const coords = geom?.coordinates;

          if (
            item.id &&
            item.title &&
            geom?.type === "Point" &&
            Array.isArray(coords) &&
            coords.length >= 2 &&
            typeof coords[0] === "number" &&
            typeof coords[1] === "number"
          ) {
            const rawDate = geom.date ? geom.date.slice(0, 10) : "LIVE";
            parsed.push({
              id: item.id,
              title: item.title,
              category: item.categories?.[0]?.title ?? "Natural Event",
              dateLabel: rawDate,
              lon: coords[0],
              lat: coords[1],
              isLive: true,
            });
          }

          if (parsed.length >= 6) break;
        }

        if (parsed.length > 0) {
          setEvents(parsed);
        }
      } catch {
        // Keep curated fallback events when offline or rate-limited
      }
    };

    void loadEvents();
    return () => controller.abort();
  }, [enabled]);

  return events;
}
