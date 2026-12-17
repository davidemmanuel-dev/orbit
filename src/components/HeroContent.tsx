import { type Landmark } from "../experience/landmarksData";

interface HeroContentProps {
  landmarks: Landmark[];
  activeLandmark: Landmark | null;
  onSelectLandmark: (landmark: Landmark) => void;
  onClearLandmark: () => void;
}

export default function HeroContent({
  landmarks,
  activeLandmark,
  onSelectLandmark,
  onClearLandmark,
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
                onClick={onClearLandmark}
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

        <a href="#explore" className="hero-cta">
          <span className="cta-circle">↗</span>
          <span>BEGIN EXPLORATION</span>
        </a>
      </div>

      <div className="hero-footer">
        <span>THIRD PLANET FROM THE SUN</span>
        <span>THE SOLAR SYSTEM</span>
        <span>SCROLL TO DISCOVER ↓</span>
      </div>
    </section>
  );
}
