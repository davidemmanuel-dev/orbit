import { type Landmark } from "../experience/landmarksData";
import { type SceneSettings } from "../experience/sceneConfig";
import { type IssTelemetry } from "../hooks/useIssPosition";
import SceneControls from "./SceneControls";

interface HeroContentProps {
  landmarks: Landmark[];
  activeLandmark: Landmark | null;
  isIssSelected: boolean;
  issTelemetry: IssTelemetry;
  settings: SceneSettings;
  onSelectLandmark: (landmark: Landmark) => void;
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
  activeLandmark,
  isIssSelected,
  issTelemetry,
  settings,
  onSelectLandmark,
  onSelectIss,
  onClearSelection,
  onUpdateSettings,
  onToggleAudio,
}: HeroContentProps) {
  return (
    <section className="hero-content">
      <div className="hero-topline">
        <span>PLANET 003 — EARTH</span>
        <span>THE BLUE PLANET</span>
      </div>

      <div className="telemetry-hud" aria-live="polite">
        <div className="telemetry-controls">
          <span className="telemetry-caption">SURFACE TELEMETRY</span>
          <div className="telemetry-pills" role="group" aria-label="Earth landmarks">
            {landmarks.map((landmark) => (
              <button
                key={landmark.id}
                type="button"
                className={`telemetry-pill ${
                  activeLandmark?.id === landmark.id ? "is-active" : ""
                }`}
                onClick={() => onSelectLandmark(landmark)}
                aria-pressed={activeLandmark?.id === landmark.id}
                title={landmark.name}
              >
                {landmark.code}
              </button>
            ))}

            {settings.showIss && (
              <button
                type="button"
                className={`telemetry-pill telemetry-pill-iss ${
                  isIssSelected ? "is-active" : ""
                }`}
                onClick={onSelectIss}
                aria-pressed={isIssSelected}
                title="International Space Station"
              >
                ISS
              </button>
            )}
          </div>
        </div>

        {activeLandmark && (
          <div className="telemetry-card">
            <div className="telemetry-card-header">
              <span>
                {activeLandmark.code} / {activeLandmark.region}
              </span>
              <button
                type="button"
                className="telemetry-close"
                onClick={onClearSelection}
                aria-label="Close landmark details"
              >
                ×
              </button>
            </div>
            <h3>{activeLandmark.name}</h3>
            <span className="telemetry-coords">{activeLandmark.coordinates}</span>
            <p>{activeLandmark.summary}</p>
            <strong className="telemetry-metric">{activeLandmark.metric}</strong>
          </div>
        )}

        {isIssSelected && (
          <div className="telemetry-card">
            <div className="telemetry-card-header">
              <span>
                LEO / {issTelemetry.isLive ? "LIVE FEED" : "ORBITAL ESTIMATE"}
              </span>
              <button
                type="button"
                className="telemetry-close"
                onClick={onClearSelection}
                aria-label="Close ISS telemetry"
              >
                ×
              </button>
            </div>
            <h3>INTL. SPACE STATION</h3>
            <span className="telemetry-coords">
              {formatCoord(issTelemetry.lat, "N", "S")} ·{" "}
              {formatCoord(issTelemetry.lon, "E", "W")}
            </span>
            <p>
              Crewed orbital laboratory circling Earth every 92.7 minutes along a
              51.6° inclined low-Earth orbit.
            </p>
            <strong className="telemetry-metric">
              {issTelemetry.altitudeKm} KM ALT ·{" "}
              {issTelemetry.velocityKmh.toLocaleString()} KM/H
            </strong>
          </div>
        )}
      </div>

      <div className="hero-heading">
        <span className="hero-kicker">OUR PLACE IN THE UNIVERSE.</span>

        <h1>
          A WORLD
          <br />
          <span>WORTH EXPLORING.</span>
        </h1>
      </div>

      <div className="hero-bottom">
        <p>
          The only world we know to call home.
          <br />
          Discover the extraordinary planet beneath our feet.
        </p>

        <div className="hero-actions">
          <SceneControls
            settings={settings}
            onUpdate={onUpdateSettings}
            onToggleAudio={onToggleAudio}
          />

          <a href="#explore" className="hero-cta">
            <span className="cta-circle">↗</span>
            <span>BEGIN EXPLORATION</span>
          </a>
        </div>
      </div>

      <div className="hero-footer">
        <span>THIRD PLANET FROM THE SUN</span>
        <span>THE SOLAR SYSTEM</span>
        <span>SCROLL TO DISCOVER ↓</span>
      </div>
    </section>
  );
}
