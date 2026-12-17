import { lazy, Suspense, useEffect, useState } from "react";
import Navigation from "./components/Navigation";
import HeroContent from "./components/HeroContent";
import ExploreSection from "./components/ExploreSection";
import SceneBoundary from "./components/SceneBoundary";
import { LANDMARKS, type Landmark } from "./experience/landmarksData";
import {
  DEFAULT_SCENE_SETTINGS,
  type SceneSettings,
} from "./experience/sceneConfig";
import { useIssPosition } from "./hooks/useIssPosition";
import { spaceAudio } from "./utils/spaceAudio";

const SpaceScene = lazy(() => import("./experience/SpaceScene"));

function App() {
  const [settings, setSettings] = useState<SceneSettings>(DEFAULT_SCENE_SETTINGS);
  const [activeLandmark, setActiveLandmark] = useState<Landmark | null>(null);
  const [isIssSelected, setIsIssSelected] = useState(false);

  const issTelemetry = useIssPosition(settings.showIss);

  useEffect(() => {
    return () => {
      spaceAudio.stop();
    };
  }, []);

  const handleUpdateSettings = (patch: Partial<SceneSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleAudio = () => {
    setSettings((prev) => {
      const nextAudio = !prev.audioEnabled;
      if (nextAudio) {
        spaceAudio.start();
        spaceAudio.playChime();
      } else {
        spaceAudio.stop();
      }
      return { ...prev, audioEnabled: nextAudio };
    });
  };

  const handleSelectLandmark = (landmark: Landmark) => {
    spaceAudio.playChime();
    setIsIssSelected(false);
    setActiveLandmark((current) =>
      current?.id === landmark.id ? null : landmark,
    );
  };

  const handleSelectIss = () => {
    spaceAudio.playChime();
    setActiveLandmark(null);
    setIsIssSelected((current) => !current);
  };

  const handleClearSelection = () => {
    setActiveLandmark(null);
    setIsIssSelected(false);
  };

  return (
    <main className="orbit-app">
      <div className="space-background">
        <SceneBoundary>
          <Suspense
            fallback={<div className="scene-fallback" aria-hidden="true" />}
          >
            <SpaceScene
              settings={settings}
              issTelemetry={issTelemetry}
              activeLandmark={activeLandmark}
              isIssSelected={isIssSelected}
              onSelectLandmark={handleSelectLandmark}
              onSelectIss={handleSelectIss}
            />
          </Suspense>
        </SceneBoundary>
      </div>

      <div className="interface-layer">
        <Navigation />
        <HeroContent
          landmarks={LANDMARKS}
          activeLandmark={activeLandmark}
          isIssSelected={isIssSelected}
          issTelemetry={issTelemetry}
          settings={settings}
          onSelectLandmark={handleSelectLandmark}
          onSelectIss={handleSelectIss}
          onClearSelection={handleClearSelection}
          onUpdateSettings={handleUpdateSettings}
          onToggleAudio={handleToggleAudio}
        />
      </div>

      <ExploreSection />
    </main>
  );
}

export default App;
