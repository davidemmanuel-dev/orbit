import { useEffect, useRef, useState } from "react";

interface AtmosphereLayer {
  id: string;
  name: string;
  altitude: string;
  temp: string;
  summary: string;
  marker?: string;
}

const ATMOSPHERE_LAYERS: AtmosphereLayer[] = [
  {
    id: "exosphere",
    name: "Exosphere",
    altitude: "600 – 10,000 km",
    temp: "300 – 1,700 °C",
    summary:
      "Outermost tenuous boundary where hydrogen and helium atoms gradually escape into interplanetary space.",
  },
  {
    id: "thermosphere",
    name: "Thermosphere",
    altitude: "85 – 600 km",
    temp: "Up to 2,000 °C",
    marker: "ISS ORBIT · 408 KM",
    summary:
      "Home to aurora borealis, solar X-ray absorption, and the orbital corridor of the International Space Station.",
  },
  {
    id: "mesosphere",
    name: "Mesosphere",
    altitude: "50 – 85 km",
    temp: "Down to −90 °C",
    summary:
      "Coldest layer of Earth's atmosphere, where the vast majority of incoming meteoroids vaporize on entry.",
  },
  {
    id: "stratosphere",
    name: "Stratosphere",
    altitude: "12 – 50 km",
    temp: "−56 to −2 °C",
    summary:
      "Contains the stratospheric ozone layer, absorbing harmful ultraviolet radiation and stabilizing jet aviation.",
  },
  {
    id: "troposphere",
    name: "Troposphere",
    altitude: "0 – 12 km",
    temp: "+15 to −56 °C",
    summary:
      "Holds 75% of all atmospheric mass and nearly all water vapor—driving weather, clouds, and the biosphere.",
  },
];

const DOSSIER_ROWS = [
  { label: "Mean Diameter", value: "12,742 km" },
  { label: "Surface Gravity", value: "9.807 m/s²" },
  { label: "Axial Obliquity", value: "23.44°" },
  { label: "Sidereal Rotation", value: "23h 56m 04s" },
  { label: "Orbital Period", value: "365.256 days" },
  { label: "Mean Orbital Velocity", value: "29.78 km/s" },
  { label: "Escape Velocity", value: "11.186 km/s" },
];

function useChapterReveal() {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.16 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

interface ExploreSectionProps {
  solarDeclinationDeg: number;
  subsolarLonDeg: number;
}

export default function ExploreSection({
  solarDeclinationDeg,
  subsolarLonDeg,
}: ExploreSectionProps) {
  const ch1 = useChapterReveal();
  const ch2 = useChapterReveal();
  const ch3 = useChapterReveal();
  const [selectedLayerId, setSelectedLayerId] = useState("thermosphere");

  const activeLayer =
    ATMOSPHERE_LAYERS.find((l) => l.id === selectedLayerId) ??
    ATMOSPHERE_LAYERS[1];

  return (
    <div className="explore-chapters">
      {/* Chapter 01 — Asymmetric Planetary Dossier */}
      <section id="explore" ref={ch1.ref} className="explore-section">
        <div
          className={`chapter-shell chapter-grid ${ch1.visible ? "is-visible" : ""}`}
        >
          <div className="chapter-intro">
            <span className="chapter-index">01 — Planetary Dossier</span>
            <h2>
              Oceans, continents,
              <br />
              <em>and living equilibrium.</em>
            </h2>
            <p>
              Earth is the densest major body in the Solar System and the only
              known world sustaining liquid surface water, active plate
              tectonics, and a self-regulating biosphere.
            </p>
          </div>

          <dl className="dossier-table">
            {DOSSIER_ROWS.map((row) => (
              <div key={row.label} className="dossier-row">
                <dt>{row.label}</dt>
                <dd className="mono">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Chapter 02 — Interactive Atmospheric Altitude Profile */}
      <section ref={ch2.ref} className="explore-section">
        <div
          className={`chapter-shell chapter-grid ${ch2.visible ? "is-visible" : ""}`}
        >
          <div className="chapter-intro">
            <span className="chapter-index">02 — Atmospheric Stratification</span>
            <h2>
              Five shells
              <br />
              <em>between life and vacuum.</em>
            </h2>
            <p>
              Select an atmospheric band to inspect thermal gradients, altitude
              boundaries, and orbital phenomena across the 10,000 km envelope.
            </p>

            <div className="atmosphere-detail">
              <div className="atmosphere-detail-head">
                <span className="mono">{activeLayer.altitude}</span>
                <span className="mono">{activeLayer.temp}</span>
              </div>
              <h3>{activeLayer.name}</h3>
              <p>{activeLayer.summary}</p>
            </div>
          </div>

          <div
            className="atmosphere-stack"
            role="tablist"
            aria-label="Atmospheric layers"
          >
            {ATMOSPHERE_LAYERS.map((layer) => (
              <button
                key={layer.id}
                type="button"
                role="tab"
                aria-selected={layer.id === activeLayer.id}
                className={`atmosphere-band ${
                  layer.id === activeLayer.id ? "is-selected" : ""
                }`}
                onClick={() => setSelectedLayerId(layer.id)}
              >
                <div className="atmosphere-band-main">
                  <strong>{layer.name}</strong>
                  {layer.marker && (
                    <span className="mono atmosphere-marker">
                      {layer.marker}
                    </span>
                  )}
                </div>
                <span className="mono atmosphere-alt">{layer.altitude}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Chapter 03 — Earth-Moon Scale & Live Solar Geometry */}
      <section ref={ch3.ref} className="explore-section">
        <div
          className={`chapter-shell chapter-single ${ch3.visible ? "is-visible" : ""}`}
        >
          <span className="chapter-index">03 — Orbital Geometry</span>
          <h2>
            Thirty Earth diameters
            <br />
            <em>to our nearest neighbor.</em>
          </h2>
          <p className="chapter-subcopy">
            At a mean separation of 384,400 km, light takes 1.28 seconds to
            cross from Earth to the Moon—a vast expanse stabilized by tidal
            locking and a 23.4° axial tilt.
          </p>

          <div className="scale-diagram" aria-label="Earth to Moon scale">
            <div className="scale-node">
              <span className="scale-orb scale-orb-earth" />
              <span className="mono">EARTH · 12,742 KM</span>
            </div>

            <div className="scale-span">
              <span className="scale-line" />
              <span className="mono">384,400 KM · 1.28 LIGHT SECONDS</span>
            </div>

            <div className="scale-node">
              <span className="scale-orb scale-orb-moon" />
              <span className="mono">MOON · 3,474 KM</span>
            </div>
          </div>

          <div className="solar-readout-strip">
            <div>
              <span className="solar-readout-label">Live Solar Declination</span>
              <strong className="mono">
                {solarDeclinationDeg >= 0 ? "+" : ""}
                {solarDeclinationDeg.toFixed(2)}°
              </strong>
            </div>
            <div>
              <span className="solar-readout-label">Subsolar Longitude</span>
              <strong className="mono">
                {Math.abs(subsolarLonDeg).toFixed(1)}°{" "}
                {subsolarLonDeg >= 0 ? "E" : "W"}
              </strong>
            </div>
            <div>
              <span className="solar-readout-label">Atmospheric Composition</span>
              <strong className="mono">78% N₂ · 21% O₂ · 1% AR</strong>
            </div>
          </div>
        </div>
      </section>

      <footer className="orbit-footer">
        <span>ORBIT — Earth Observation Experience</span>
        <div className="orbit-footer-links">
          <a
            href="https://github.com/davidemmanuel-dev/orbit"
            target="_blank"
            rel="noreferrer"
          >
            GitHub ↗
          </a>
          <a href="#">Top ↑</a>
        </div>
      </footer>
    </div>
  );
}
