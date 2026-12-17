import { lazy, Suspense } from "react";
import Navigation from "./components/Navigation";
import HeroContent from "./components/HeroContent";
import ExploreSection from "./components/ExploreSection";
import SceneBoundary from "./components/SceneBoundary";

const SpaceScene = lazy(() => import("./experience/SpaceScene"));

function App() {
  return (
    <main className="orbit-app">
      <div className="space-background">
        <SceneBoundary>
          <Suspense fallback={<div className="scene-fallback" aria-hidden="true" />}>
            <SpaceScene />
          </Suspense>
        </SceneBoundary>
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
