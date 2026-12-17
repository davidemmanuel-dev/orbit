import { useState } from "react";
import { type Continent, type Landmark } from "../experience/landmarksData";
import {
  ALTITUDE_PRESETS,
  MAX_ZOOM_DISTANCE,
  MIN_ZOOM_DISTANCE,
  type SceneSettings,
} from "../experience/sceneConfig";
import { type EarthEvent } from "../hooks/useEonetEvents";

interface SceneControlsProps {
  settings: SceneSettings;
  landmarks: Landmark[];
  continents: Continent[];
  events: EarthEvent[];
  activeLandmark: Landmark | null;
  activeContinent: Continent | null;
  activeEvent: EarthEvent | null;
  isIssSelected: boolean;
  utcLabel: string;
  onUpdate: (patch: Partial<SceneSettings>) => void;
  onToggleAudio: () => void;
  onSelectLandmark: (landmark: Landmark) => void;
  onSelectContinent: (continent: Continent) => void;
  onSelectEvent: (event: EarthEvent) => void;
  onSelectIss: () => void;
}

export default function SceneControls({
  settings,
  landmarks,
  continents,
  events,
  activeLandmark,
  activeContinent,
  activeEvent,
  isIssSelected,
  utcLabel,
  onUpdate,
  onToggleAudio,
  onSelectLandmark,
  onSelectContinent,
  onSelectEvent,
  onSelectIss,
}: SceneControlsProps) {
  const [openDrawer, setOpenDrawer] = useState<"targets" | "layers" | null>(
    null,
  );

  const toggleDrawer = (drawer: "targets" | "layers") => {
    setOpenDrawer((prev) => (prev === drawer ? null : drawer));
  };

  const stepZoom = (delta: number) => {
    const next = Math.min(
      MAX_ZOOM_DISTANCE,
      Math.max(
        MIN_ZOOM_DISTANCE,
        Number((settings.zoomDistance + delta).toFixed(2)),
      ),
    );
    onUpdate({ zoomDistance: next });
  };

  const zoomPercent = Math.round(
    ((MAX_ZOOM_DISTANCE - settings.zoomDistance) /
      (MAX_ZOOM_DISTANCE - MIN_ZOOM_DISTANCE)) *
      100,
  );

  return (
    <div className="instrument-dock">
      {openDrawer === "targets" && (
        <div className="dock-popover" aria-label="Surface and orbital targets">
          <div className="dock-popover-section">
            <span className="dock-popover-title">Continents (Zoom In)</span>
            <div className="dock-layer-grid">
              {continents.map((continent) => (
                <button
                  key={continent.id}
                  type="button"
                  className={`dock-btn ${
                    activeContinent?.id === continent.id ? "is-active" : ""
                  }`}
                  onClick={() => {
                    onSelectContinent(continent);
                    setOpenDrawer(null);
                  }}
                >
                  {continent.name}
                </button>
              ))}
            </div>
          </div>

          <div className="dock-popover-section">
            <span className="dock-popover-title">Landmarks</span>
            <div className="dock-target-list">
              {landmarks.map((landmark) => (
                <button
                  key={landmark.id}
                  type="button"
                  className={`dock-target-item ${
                    activeLandmark?.id === landmark.id ? "is-selected" : ""
                  }`}
                  onClick={() => {
                    onSelectLandmark(landmark);
                    setOpenDrawer(null);
                  }}
                >
                  <span className="mono">{landmark.code}</span>
                  <span>{landmark.name}</span>
                </button>
              ))}
            </div>
          </div>

          {settings.showIss && (
            <div className="dock-popover-section">
              <span className="dock-popover-title">Orbital</span>
              <button
                type="button"
                className={`dock-target-item ${isIssSelected ? "is-selected" : ""}`}
                onClick={() => {
                  onSelectIss();
                  setOpenDrawer(null);
                }}
              >
                <span className="mono">ISS</span>
                <span>International Space Station</span>
              </button>
            </div>
          )}

          {settings.showEvents && events.length > 0 && (
            <div className="dock-popover-section">
              <span className="dock-popover-title">
                Active Earth Events (NASA EONET)
              </span>
              <div className="dock-target-list">
                {events.slice(0, 4).map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    className={`dock-target-item ${
                      activeEvent?.id === ev.id ? "is-selected" : ""
                    }`}
                    onClick={() => {
                      onSelectEvent(ev);
                      setOpenDrawer(null);
                    }}
                  >
                    <span className="mono">●</span>
                    <span>{ev.title}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {openDrawer === "layers" && (
        <div className="dock-popover" aria-label="Visual layers and solar time">
          <div className="dock-popover-section">
            <span className="dock-popover-title">Solar Illumination</span>
            <div className="dock-solar-row">
              <button
                type="button"
                className={`dock-btn ${settings.liveUtcSun ? "is-active" : ""}`}
                onClick={() => onUpdate({ liveUtcSun: !settings.liveUtcSun })}
              >
                {settings.liveUtcSun ? "Live UTC" : "Manual"}
              </button>
              <input
                type="range"
                min={0}
                max={24}
                step={0.25}
                value={settings.solarHourUtc}
                disabled={settings.liveUtcSun}
                onChange={(e) =>
                  onUpdate({
                    liveUtcSun: false,
                    solarHourUtc: Number(e.target.value),
                  })
                }
                aria-label="Manual UTC solar hour"
                className="dock-slider"
              />
              <span className="mono dock-solar-val">{utcLabel}</span>
            </div>
          </div>

          <div className="dock-popover-section">
            <span className="dock-popover-title">Scene Layers</span>
            <div className="dock-layer-grid">
              <button
                type="button"
                className={`dock-btn ${settings.showClouds ? "is-active" : ""}`}
                onClick={() => onUpdate({ showClouds: !settings.showClouds })}
              >
                Clouds
              </button>
              <button
                type="button"
                className={`dock-btn ${settings.showCityLights ? "is-active" : ""}`}
                onClick={() =>
                  onUpdate({ showCityLights: !settings.showCityLights })
                }
              >
                City Lights
              </button>
              <button
                type="button"
                className={`dock-btn ${settings.showMoon ? "is-active" : ""}`}
                onClick={() => onUpdate({ showMoon: !settings.showMoon })}
              >
                Moon
              </button>
              <button
                type="button"
                className={`dock-btn ${settings.showIss ? "is-active" : ""}`}
                onClick={() => onUpdate({ showIss: !settings.showIss })}
              >
                ISS Track
              </button>
              <button
                type="button"
                className={`dock-btn ${settings.showEvents ? "is-active" : ""}`}
                onClick={() => onUpdate({ showEvents: !settings.showEvents })}
              >
                EONET Events
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="dock-rail">
        <div className="dock-group">
          <button
            type="button"
            className="dock-zoom-btn"
            onClick={() => stepZoom(-0.55)}
            disabled={settings.zoomDistance <= MIN_ZOOM_DISTANCE}
            aria-label="Zoom in"
            title="Zoom in"
          >
            +
          </button>
          <span className="mono dock-zoom-readout" title="Zoom level">
            {zoomPercent}%
          </span>
          <button
            type="button"
            className="dock-zoom-btn"
            onClick={() => stepZoom(0.55)}
            disabled={settings.zoomDistance >= MAX_ZOOM_DISTANCE}
            aria-label="Zoom out"
            title="Zoom out"
          >
            −
          </button>

          <div className="dock-divider" />

          {ALTITUDE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`dock-btn ${
                Math.abs(settings.zoomDistance - preset.distance) < 0.25
                  ? "is-active"
                  : ""
              }`}
              onClick={() => onUpdate({ zoomDistance: preset.distance })}
              title={`Set view altitude to ${preset.altitudeLabel}`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="dock-divider" />

        <div className="dock-group">
          <button
            type="button"
            className={`dock-btn ${!settings.autoRotate ? "is-active" : ""}`}
            onClick={() => onUpdate({ autoRotate: !settings.autoRotate })}
            title="Toggle between real-time Earth rotation and fast demo spin"
          >
            {settings.autoRotate ? "Demo Spin" : "Real-Time"}
          </button>

          <button
            type="button"
            className={`dock-btn ${openDrawer === "targets" ? "is-active" : ""}`}
            onClick={() => toggleDrawer("targets")}
          >
            Targets
          </button>

          <button
            type="button"
            className={`dock-btn ${openDrawer === "layers" ? "is-active" : ""}`}
            onClick={() => toggleDrawer("layers")}
          >
            Environment
          </button>

          <button
            type="button"
            className={`dock-btn ${settings.audioEnabled ? "is-active" : ""}`}
            onClick={onToggleAudio}
          >
            {settings.audioEnabled ? "Sound On" : "Sound Off"}
          </button>
        </div>
      </div>
    </div>
  );
}
