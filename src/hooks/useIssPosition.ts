import { useEffect, useState } from "react";

export interface IssTelemetry {
  lat: number;
  lon: number;
  altitudeKm: number;
  velocityKmh: number;
  isLive: boolean;
}

const ISS_ENDPOINT = "https://api.wheretheiss.at/v1/satellites/25544";
const POLL_INTERVAL_MS = 15000;

function computeSimulatedIss(nowMs: number): IssTelemetry {
  // 92.68 min orbital period around 51.6 deg inclination
  const periodMs = 92.68 * 60 * 1000;
  const phase = ((nowMs % periodMs) / periodMs) * Math.PI * 2;
  const lat = Math.sin(phase) * 51.6;
  const rawLon = ((nowMs / periodMs) * -360 + ((nowMs / 1000) * 0.25)) % 360;
  const lon = ((rawLon + 540) % 360) - 180;

  return {
    lat,
    lon,
    altitudeKm: 418,
    velocityKmh: 27600,
    isLive: false,
  };
}

export function useIssPosition(enabled: boolean): IssTelemetry {
  const [telemetry, setTelemetry] = useState<IssTelemetry>(() =>
    computeSimulatedIss(Date.now()),
  );

  useEffect(() => {
    if (!enabled) return;

    let active = true;
    let controller = new AbortController();

    const fetchPosition = async () => {
      controller.abort();
      controller = new AbortController();

      try {
        const res = await fetch(ISS_ENDPOINT, { signal: controller.signal });
        if (!res.ok) throw new Error("ISS API error");

        const data = (await res.json()) as {
          latitude?: number;
          longitude?: number;
          altitude?: number;
          velocity?: number;
        };

        if (
          active &&
          typeof data.latitude === "number" &&
          typeof data.longitude === "number"
        ) {
          setTelemetry({
            lat: data.latitude,
            lon: data.longitude,
            altitudeKm: Math.round(data.altitude ?? 418),
            velocityKmh: Math.round(data.velocity ?? 27600),
            isLive: true,
          });
        }
      } catch {
        if (active) {
          setTelemetry((prev) =>
            prev.isLive ? prev : computeSimulatedIss(Date.now()),
          );
        }
      }
    };

    void fetchPosition();
    const interval = window.setInterval(() => {
      void fetchPosition();
    }, POLL_INTERVAL_MS);

    return () => {
      active = false;
      controller.abort();
      window.clearInterval(interval);
    };
  }, [enabled]);

  return telemetry;
}
