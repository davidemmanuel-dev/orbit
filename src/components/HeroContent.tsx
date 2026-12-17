export default function HeroContent() {
  return (
    <section className="hero-content">
      <div className="hero-topline">
        <span>PLANET 003 — EARTH</span>
        <span>THE BLUE PLANET</span>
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
