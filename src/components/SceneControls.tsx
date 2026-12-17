import { useState } from "react";
import {
  MAX_ZOOM_DISTANCE,
  MIN_ZOOM_DISTANCE,
  type SceneSettings,
} from "../experience/sceneConfig";

interface SceneControlsProps {
  settings: SceneSettings;
  onUpdate: (patch: Partial<SceneSettings>) => void;
  onToggleAudio: () => void;
}

export default function SceneControls({
  settings,
  onUpdate,
  onToggleAudio,
}: SceneControlsProps) {
  const [isOpen, setIsOpen] = useState(false);

  const stepZoom = (delta: number) => {
    const next = Math.min(
      MAX_ZOOM_DISTANCE,
      Math.max(MIN_ZOOM_DISTANCE, Number((settings.zoomDistance + delta).toFixed(2))),
    );
    onUpdate({ zoomDistance: next });
  };

  return (
    <div className="scene-controls-dock">
      {isOpen && (
        <div className="scene-controls-panel" aria-label="Scene settings">
          <div className="control-row">
            <span className="control-label">ORBIT</span>
            <div className="control-group">
              <button
                type="button"
                className={`control-chip ${settings.autoRotate ? "is-on" : ""}`}
                onClick={() => onUpdate({ autoRotate: !settings.autoRotate })}
              >
                {settings.autoRotate ? "AUTO" : "PAUSED"}
              </button>
              <button
                type="button"
                className="control-icon-btn"
                onClick={() => stepZoom(-0.45)}
                disabled={settings.zoomDistance <= MIN_ZOOM_DISTANCE}
                aria-label="Zoom in"
              >
                +
              </button>
              <button
                type="button"
                className="control-icon-btn"
                onClick={() => stepZoom(0.45)}
                disabled={settings.zoomDistance >= MAX_ZOOM_DISTANCE}
                aria-label="Zoom out"
              >
                −
              </button>
            </div>
          </div>

          <div className="control-row">
            <label className="control-label" htmlFor="solar-angle">
              SOLAR PHASE
            </label>
            <input
              id="solar-angle"
              type="range"
              min={0}
              max={360}
              value={settings.solarAngleDeg}
              onChange={(e) =>
                onUpdate({ solarAngleDeg: Number(e.target.value) })
              }
              className="control-slider"
            />
          </div>

          <div className="control-row">
            <span className="control-label">LAYERS</span>
            <div className="control-group">
              <button
                type="button"
                className={`control-chip ${settings.showClouds ? "is-on" : ""}`}
                onClick={() => onUpdate({ showClouds: !settings.showClouds })}
              >
                CLOUDS
              </button>
              <button
                type="button"
                className={`control-chip ${settings.showCityLights ? "is-on" : ""}`}
                onClick={() =>
                  onUpdate({ showCityLights: !settings.showCityLights })
                }
              >
                LIGHTS
              </button>
              <button
                type="button"
                className={`control-chip ${settings.showMoon ? "is-on" : ""}`}
                onClick={() => onUpdate({ showMoon: !settings.showMoon })}
              >
                MOON
              </button>
              <button
                type="button"
                className={`control-chip ${settings.showIss ? "is-on" : ""}`}
                onClick={() => onUpdate({ showIss: !settings.showIss })}
              >
                ISS
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="scene-controls-bar">
        <button
          type="button"
          className={`control-chip ${settings.audioEnabled ? "is-on" : ""}`}
          onClick={onToggleAudio}
          aria-pressed={settings.audioEnabled}
        >
          {settings.audioEnabled ? "AUDIO · ON" : "AUDIO · OFF"}
        </button>

        <button
          type="button"
          className={`control-chip ${isOpen ? "is-on" : ""}`}
          onClick={() => setIsOpen((v) => !v)}
          aria-expanded={isOpen}
        >
          {isOpen ? "CLOSE CONTROLS" : "SCENE CONTROLS"}
        </button>
      </div>
    </div>
  );
}
