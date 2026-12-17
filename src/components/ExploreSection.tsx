import { useEffect, useRef, useState } from "react";

export default function ExploreSection() {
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
    <section id="explore" ref={sectionRef} className="explore-section">
      <div className={`explore-inner ${isVisible ? "is-visible" : ""}`}>
        <span className="explore-label">01 / THE BLUE PLANET</span>

        <h2>
          MORE THAN
          <br />
          <span>A PLACE TO LIVE.</span>
        </h2>

        <p>
          Earth is a dynamic world of oceans, continents, atmosphere and life.
          Every system is connected. Every detail tells a story.
        </p>

        <div className="explore-stats">
          <div>
            <strong>12,742</strong>
            <span>DIAMETER · KM</span>
          </div>

          <div>
            <strong>365.25</strong>
            <span>ORBITAL PERIOD · DAYS</span>
          </div>

          <div>
            <strong>9.8</strong>
            <span>SURFACE GRAVITY · m/s²</span>
          </div>
        </div>
      </div>
    </section>
  );
}
