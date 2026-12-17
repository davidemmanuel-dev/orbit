export interface CameraTelemetry {
  lat: number;
  lon: number;
  altitudeKm: number;
}

export type AltitudePresetId = "leo" | "orbital" | "lunar";

export interface AltitudePreset {
  id: AltitudePresetId;
  label: string;
  altitudeLabel: string;
  distance: number;
}

export const ALTITUDE_PRESETS: AltitudePreset[] = [
  { id: "leo", label: "LEO", altitudeLabel: "408 KM", distance: 1.85 },
  { id: "orbital", label: "ORBIT", altitudeLabel: "22,400 KM", distance: 4.4 },
  { id: "lunar", label: "SYSTEM", altitudeLabel: "384,400 KM", distance: 6.1 },
];

export interface SceneSettings {
  autoRotate: boolean;
  showClouds: boolean;
  showCityLights: boolean;
  showMoon: boolean;
  showIss: boolean;
  showEvents: boolean;
  liveUtcSun: boolean;
  solarHourUtc: number;
  zoomDistance: number;
  audioEnabled: boolean;
  zenMode: boolean;
}

export const DEFAULT_SCENE_SETTINGS: SceneSettings = {
  autoRotate: false,
  showClouds: true,
  showCityLights: true,
  showMoon: true,
  showIss: true,
  showEvents: true,
  liveUtcSun: true,
  solarHourUtc: 14,
  zoomDistance: 4.4,
  audioEnabled: false,
  zenMode: false,
};

export const MIN_ZOOM_DISTANCE = 1.65;
export const MAX_ZOOM_DISTANCE = 6.3;

