export default function Navigation() {
  return (
    <nav className="orbit-navigation">
      <a href="/" className="orbit-logo">
        ORBIT<span>.</span>
      </a>

      <div className="nav-center">
        <span className="nav-indicator"></span>
        AN INTERACTIVE UNIVERSE
      </div>

      <div className="nav-right">
        <span className="nav-edition">EXPERIENCE 001</span>

        <a href="#explore" className="nav-explore">
          EXPLORE
          <span>↗</span>
        </a>
      </div>
    </nav>
  );
}
