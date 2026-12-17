import { type Continent, type Landmark } from "../experience/landmarksData";
import { type SceneSettings } from "../experience/sceneConfig";
import { type EarthEvent } from "../hooks/useEonetEvents";
import { type IssTelemetry } from "../hooks/useIssPosition";
import SceneControls from "./SceneControls";

interface HeroContentProps {
  landmarks: Landmark[];
  continents: Continent[];
  events: EarthEvent[];
  activeLandmark: Landmark | null;
  activeContinent: Continent | null;
  activeEvent: EarthEvent | null;
  isIssSelected: boolean;
  issTelemetry: IssTelemetry;
  settings: SceneSettings;
  utcLabel: string;
  onSelectLandmark: (landmark: Landmark) => void;
  onSelectContinent: (continent: Continent) => void;
  onSelectEvent: (event: EarthEvent) => void;
  onSelectIss: () => void;
  onClearSelection: () => void;
  onUpdateSettings: (patch: Partial<SceneSettings>) => void;
  onToggleAudio: () => void;
}

function formatCoord(value: number, posLabel: string, negLabel: string) {
  const dir = value >= 0 ? posLabel : negLabel;
  return `${Math.abs(value).toFixed(2)}° ${dir}`;
}

export default function HeroContent({
  landmarks,
  continents,
  events,
  activeLandmark,
  activeContinent,
  activeEvent,
  isIssSelected,
  issTelemetry,
  settings,
  utcLabel,
  onSelectLandmark,
  onSelectContinent,
  onSelectEvent,
  onSelectIss,
  onClearSelection,
  onUpdateSettings,
  onToggleAudio,
}: HeroContentProps) {
  const hasInspector = Boolean(
    activeLandmark || activeContinent || activeEvent || isIssSelected,
  );

  return (
    <section className="hero-content">
      <div className="hero-heading">
        <span className="hero-kicker">
          Earth Observation · Third Planet from Sol
        </span>

        <h1>
          A living world,
          <br />
          <em>seen from orbit.</em>
        </h1>

        <p className="hero-lead">
          Real-time orbital telemetry, atmospheric scattering, and live NASA
          Earth event tracking rendered directly in WebGL.
        </p>

        <a href="#explore" className="hero-link">
          Read planetary dossier <span>↓</span>
        </a>
      </div>

      {hasInspector && (
        <aside className="inspector-drawer" aria-live="polite">
          {activeLandmark && (
            <>
              <div className="inspector-top">
                <span className="mono">
                  {activeLandmark.code} · {activeLandmark.region}
                </span>
                <button
                  type="button"
                  className="inspector-close"
                  onClick={onClearSelection}
                  aria-label="Close telemetry"
                >
                  ×
                </button>
              </div>
              <h2>{activeLandmark.name}</h2>
              <span className="mono inspector-coords">
                {activeLandmark.coordinates}
              </span>
              <p>{activeLandmark.summary}</p>
              <div className="mono inspector-metric">
                {activeLandmark.metric}
              </div>
            </>
          )}

          {activeContinent && (
            <>
              <div className="inspector-top">
                <span className="mono">CONTINENT · ZOOM VIEW</span>
                <button
                  type="button"
                  className="inspector-close"
                  onClick={onClearSelection}
                  aria-label="Close continent telemetry"
                >
                  ×
                </button>
              </div>
              <h2>{activeContinent.name}</h2>
              <span className="mono inspector-coords">
                {formatCoord(activeContinent.lat, "N", "S")} ·{" "}
                {formatCoord(activeContinent.lon, "E", "W")}
              </span>
              <p>{activeContinent.summary}</p>
              <div className="mono inspector-metric">
                {activeContinent.area}
              </div>
            </>
          )}

          {activeEvent && (
            <>
              <div className="inspector-top">
                <span className="mono inspector-tag-event">
                  {activeEvent.isLive ? "NASA EONET · LIVE" : "NASA EONET"} ·{" "}
                  {activeEvent.category.toUpperCase()}
                </span>
                <button
                  type="button"
                  className="inspector-close"
                  onClick={onClearSelection}
                  aria-label="Close event telemetry"
                >
                  ×
                </button>
              </div>
              <h2>{activeEvent.title}</h2>
              <span className="mono inspector-coords">
                {formatCoord(activeEvent.lat, "N", "S")} ·{" "}
                {formatCoord(activeEvent.lon, "E", "W")}
              </span>
              <p>
                Tracked natural surface or atmospheric event monitored via
                Earth-observing satellite instrumentation.
              </p>
              <div className="mono inspector-metric">
                OBSERVED · {activeEvent.dateLabel}
              </div>
            </>
          )}

          {isIssSelected && (
            <>
              <div className="inspector-top">
                <span className="mono inspector-tag-iss">
                  LEO · {issTelemetry.isLive ? "LIVE FEED" : "ESTIMATED ORBIT"}
                </span>
                <button
                  type="button"
                  className="inspector-close"
                  onClick={onClearSelection}
                  aria-label="Close ISS telemetry"
                >
                  ×
                </button>
              </div>
              <h2>International Space Station</h2>
              <span className="mono inspector-coords">
                {formatCoord(issTelemetry.lat, "N", "S")} ·{" "}
                {formatCoord(issTelemetry.lon, "E", "W")}
              </span>
              <p>
                Crewed orbital laboratory completing roughly 15.5 orbits per day
                along a 51.6° inclined low-Earth trajectory.
              </p>
              <div className="mono inspector-metric">
                {issTelemetry.altitudeKm} KM ALT ·{" "}
                {issTelemetry.velocityKmh.toLocaleString()} KM/H
              </div>
            </>
          )}
        </aside>
      )}

      <SceneControls
        settings={settings}
        landmarks={landmarks}
        continents={continents}
        events={events}
        activeLandmark={activeLandmark}
        activeContinent={activeContinent}
        activeEvent={activeEvent}
        isIssSelected={isIssSelected}
        utcLabel={utcLabel}
        onUpdate={onUpdateSettings}
        onToggleAudio={onToggleAudio}
        onSelectLandmark={onSelectLandmark}
        onSelectContinent={onSelectContinent}
        onSelectEvent={onSelectEvent}
        onSelectIss={onSelectIss}
      />
    </section>
  );
}
