import { useEffect, useRef, useState } from "react";

interface ChapterData {
  id?: string;
  label: string;
  headlineTop: string;
  headlineAccent: string;
  body: string;
  stats: { value: string; caption: string }[];
}

const CHAPTERS: ChapterData[] = [
  {
    id: "explore",
    label: "01 / THE BLUE PLANET",
    headlineTop: "MORE THAN",
    headlineAccent: "A PLACE TO LIVE.",
    body: "Earth is a dynamic world of oceans, continents, atmosphere and life. Every system is connected. Every detail tells a story.",
    stats: [
      { value: "12,742", caption: "DIAMETER · KM" },
      { value: "365.25", caption: "ORBITAL PERIOD · DAYS" },
      { value: "9.8", caption: "SURFACE GRAVITY · m/s²" },
    ],
  },
  {
    label: "02 / ATMOSPHERE & CLIMATE",
    headlineTop: "A FRAGILE",
    headlineAccent: "PROTECTIVE VEIL.",
    body: "A razor-thin envelope of nitrogen and oxygen scatters blue sunlight across our skies, shields life from solar radiation, and drives global weather.",
    stats: [
      { value: "78%", caption: "NITROGEN · N₂" },
      { value: "21%", caption: "OXYGEN · O₂" },
      { value: "10,000", caption: "EXOSPHERE · KM" },
    ],
  },
  {
    label: "03 / EARTH & MOON",
    headlineTop: "LOCKED IN",
    headlineAccent: "GRAVITATIONAL DANCE.",
    body: "Tilted 23.4° on its axis and stabilized by our Moon, Earth cycles through seasons and ocean tides while racing around the Sun.",
    stats: [
      { value: "23.4°", caption: "AXIAL TILT" },
      { value: "384,400", caption: "LUNAR DISTANCE · KM" },
      { value: "29.78", caption: "ORBITAL VELOCITY · KM/S" },
    ],
  },
];

function ExploreChapter({ chapter }: { chapter: ChapterData }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(section);

    return () => observer.disconnect();
  }, []);

  return (
    <section id={chapter.id} ref={sectionRef} className="explore-section">
      <div className={`explore-inner ${isVisible ? "is-visible" : ""}`}>
        <span className="explore-label">{chapter.label}</span>

        <h2>
          {chapter.headlineTop}
          <br />
          <span>{chapter.headlineAccent}</span>
        </h2>

        <p>{chapter.body}</p>

        <div className="explore-stats">
          {chapter.stats.map((stat) => (
            <div key={stat.caption}>
              <strong>{stat.value}</strong>
              <span>{stat.caption}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function ExploreSection() {
  return (
    <div className="explore-chapters">
      {CHAPTERS.map((chapter) => (
        <ExploreChapter key={chapter.label} chapter={chapter} />
      ))}

      <footer className="orbit-footer">
        <span>ORBIT — EXPERIENCE 001</span>
        <div className="orbit-footer-links">
          <a
            href="https://github.com/davidemmanuel-dev/orbit"
            target="_blank"
            rel="noreferrer"
          >
            GITHUB ↗
          </a>
          <a href="#">BACK TO TOP ↑</a>
        </div>
      </footer>
    </div>
  );
}
