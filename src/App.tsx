import SpaceScene from "./experience/SpaceScene";
import Navigation from "./components/Navigation";
import HeroContent from "./components/HeroContent";
import ExploreSection from "./components/ExploreSection";

function App() {
  return (
    <main className="orbit-app">
      <div className="space-background">
        <SpaceScene />
      </div>

      <div className="interface-layer">
        <Navigation />
        <HeroContent />
      </div>

      <ExploreSection />
    </main>
  );
}

export default App;
