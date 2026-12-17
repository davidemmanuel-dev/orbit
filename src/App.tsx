import { lazy, Suspense, useState } from "react";
import Navigation from "./components/Navigation";
import HeroContent from "./components/HeroContent";
import ExploreSection from "./components/ExploreSection";
import SceneBoundary from "./components/SceneBoundary";
import { LANDMARKS, type Landmark } from "./experience/landmarksData";

const SpaceScene = lazy(() => import("./experience/SpaceScene"));

function App() {
  const [activeLandmark, setActiveLandmark] = useState<Landmark | null>(null);

  const handleSelectLandmark = (landmark: Landmark) => {
    setActiveLandmark((current) =>
      current?.id === landmark.id ? null : landmark,
    );
  };

  return (
    <main className="orbit-app">
      <div className="space-background">
        <SceneBoundary>
          <Suspense
            fallback={<div className="scene-fallback" aria-hidden="true" />}
          >
            <SpaceScene
              activeLandmarkId={activeLandmark?.id ?? null}
              onSelectLandmark={handleSelectLandmark}
            />
          </Suspense>
        </SceneBoundary>
      </div>

      <div className="interface-layer">
        <Navigation />
        <HeroContent
          landmarks={LANDMARKS}
          activeLandmark={activeLandmark}
          onSelectLandmark={handleSelectLandmark}
          onClearLandmark={() => setActiveLandmark(null)}
        />
      </div>

      <ExploreSection />
    </main>
  );
}

export default App;
