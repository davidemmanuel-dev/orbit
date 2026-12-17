import { type CameraTelemetry } from "../experience/sceneConfig";

interface NavigationProps {
  cameraTelemetry: CameraTelemetry;
  utcLabel: string;
  localTimeLabel: string;
  onCapture: () => void;
  onToggleZen: () => void;
}

function formatAxis(val: number, pos: string, neg: string) {
  return `${Math.abs(val).toFixed(1)}°${val >= 0 ? pos : neg}`;
}

export default function Navigation({
  cameraTelemetry,
  utcLabel,
  localTimeLabel,
  onCapture,
  onToggleZen,
}: NavigationProps) {
  return (
    <nav className="orbit-navigation">
      <a href="#" className="orbit-logo">
        ORBIT
      </a>

      <div className="nav-telemetry" aria-label="Live orbital camera telemetry">
        <span>
          {formatAxis(cameraTelemetry.lat, "N", "S")}{" "}
          {formatAxis(cameraTelemetry.lon, "E", "W")}
        </span>
        <span className="nav-sep">/</span>
        <span>ALT {cameraTelemetry.altitudeKm.toLocaleString()} KM</span>
        <span className="nav-sep">/</span>
        <span>{localTimeLabel}</span>
        <span className="nav-sep">/</span>
        <span>{utcLabel}</span>
      </div>

      <div className="nav-right">
        <button
          type="button"
          className="nav-action-btn"
          onClick={onCapture}
          title="Save PNG snapshot"
        >
          Capture
        </button>

        <button
          type="button"
          className="nav-action-btn"
          onClick={onToggleZen}
          title="Hide interface (H)"
        >
          Zen
        </button>

        <a href="#explore" className="nav-explore">
          Index <span>↓</span>
        </a>
      </div>
    </nav>
  );
}
