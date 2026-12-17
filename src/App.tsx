import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import Navigation from "./components/Navigation";
import HeroContent from "./components/HeroContent";
import ExploreSection from "./components/ExploreSection";
import SceneBoundary from "./components/SceneBoundary";
import {
  CONTINENTS,
  type Continent,
  LANDMARKS,
  type Landmark,
} from "./experience/landmarksData";
import {
  type CameraTelemetry,
  DEFAULT_SCENE_SETTINGS,
  type SceneSettings,
} from "./experience/sceneConfig";
import { type EarthEvent, useEonetEvents } from "./hooks/useEonetEvents";
import { useIssPosition } from "./hooks/useIssPosition";
import { computeSolarState } from "./utils/solarMath";
import { spaceAudio } from "./utils/spaceAudio";

const SpaceScene = lazy(() => import("./experience/SpaceScene"));

function App() {
  const [settings, setSettings] = useState<SceneSettings>(DEFAULT_SCENE_SETTINGS);
  const [activeLandmark, setActiveLandmark] = useState<Landmark | null>(null);
  const [activeContinent, setActiveContinent] = useState<Continent | null>(null);
  const [activeEvent, setActiveEvent] = useState<EarthEvent | null>(null);
  const [isIssSelected, setIsIssSelected] = useState(false);
  const [cameraTelemetry, setCameraTelemetry] = useState<CameraTelemetry>({
    lat: 18.4,
    lon: -14.2,
    altitudeKm: 22400,
  });
  const [now, setNow] = useState(() => new Date());

  const captureFnRef = useRef<(() => void) | null>(null);

  const issTelemetry = useIssPosition(settings.showIss);
  const eonetEvents = useEonetEvents(settings.showEvents);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 10000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.key === "h" || e.key === "H") {
        setSettings((prev) => ({ ...prev, zenMode: !prev.zenMode }));
      } else if (e.key === "Escape") {
        setActiveLandmark(null);
        setActiveContinent(null);
        setActiveEvent(null);
        setIsIssSelected(false);
        setSettings((prev) => (prev.zenMode ? { ...prev, zenMode: false } : prev));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    return () => {
      spaceAudio.stop();
    };
  }, []);

  const solarState = computeSolarState(
    now,
    settings.liveUtcSun ? null : settings.solarHourUtc,
  );

  const localTimeLabel = now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZoneName: "short",
  });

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

  const handleSelectLandmark = useCallback((landmark: Landmark) => {
    spaceAudio.playChime();
    setIsIssSelected(false);
    setActiveContinent(null);
    setActiveEvent(null);
    setActiveLandmark((current) => {
      const next = current?.id === landmark.id ? null : landmark;
      if (next) {
        setSettings((prev) => ({
          ...prev,
          zoomDistance: Math.min(prev.zoomDistance, 2.35),
        }));
      }
      return next;
    });
  }, []);

  const handleSelectContinent = useCallback((continent: Continent) => {
    spaceAudio.playChime();
    setIsIssSelected(false);
    setActiveLandmark(null);
    setActiveEvent(null);
    setActiveContinent((current) => {
      const next = current?.id === continent.id ? null : continent;
      setSettings((prev) => ({
        ...prev,
        zoomDistance: next ? 2.05 : 4.4,
      }));
      return next;
    });
  }, []);

  const handleSelectEvent = useCallback((event: EarthEvent) => {
    spaceAudio.playChime();
    setIsIssSelected(false);
    setActiveLandmark(null);
    setActiveContinent(null);
    setActiveEvent((current) => (current?.id === event.id ? null : event));
  }, []);

  const handleSelectIss = useCallback(() => {
    spaceAudio.playChime();
    setActiveLandmark(null);
    setActiveContinent(null);
    setActiveEvent(null);
    setIsIssSelected((current) => !current);
  }, []);

  const handleCameraTelemetry = useCallback((next: CameraTelemetry) => {
    setCameraTelemetry((prev) =>
      prev.lat === next.lat &&
      prev.lon === next.lon &&
      prev.altitudeKm === next.altitudeKm
        ? prev
        : next,
    );
  }, []);

  const handleClearSelection = () => {
    setActiveLandmark(null);
    setActiveContinent(null);
    setActiveEvent(null);
    setIsIssSelected(false);
  };

  const handleRegisterCapture = useCallback((fn: () => void) => {
    captureFnRef.current = fn;
  }, []);

  const handleCapture = () => {
    spaceAudio.playChime();
    captureFnRef.current?.();
  };

  return (
    <main className={`orbit-app ${settings.zenMode ? "is-zen" : ""}`}>
      <div className="space-background">
        <SceneBoundary>
          <Suspense
            fallback={<div className="scene-fallback" aria-hidden="true" />}
          >
            <SpaceScene
              settings={settings}
              solarDeclinationDeg={solarState.declinationDeg}
              issTelemetry={issTelemetry}
              events={eonetEvents}
              activeLandmark={activeLandmark}
              activeContinent={activeContinent}
              activeEvent={activeEvent}
              isIssSelected={isIssSelected}
              onSelectLandmark={handleSelectLandmark}
              onSelectEvent={handleSelectEvent}
              onSelectIss={handleSelectIss}
              onCameraTelemetry={handleCameraTelemetry}
              onRegisterCapture={handleRegisterCapture}
            />
          </Suspense>
        </SceneBoundary>
      </div>

      {settings.zenMode && (
        <button
          type="button"
          className="zen-exit-btn mono"
          onClick={() => handleUpdateSettings({ zenMode: false })}
        >
          Exit Zen · H
        </button>
      )}

      <div className="interface-layer">
        <Navigation
          cameraTelemetry={cameraTelemetry}
          utcLabel={solarState.utcLabel}
          localTimeLabel={localTimeLabel}
          onCapture={handleCapture}
          onToggleZen={() =>
            handleUpdateSettings({ zenMode: !settings.zenMode })
          }
        />
        <HeroContent
          landmarks={LANDMARKS}
          continents={CONTINENTS}
          events={eonetEvents}
          activeLandmark={activeLandmark}
          activeContinent={activeContinent}
          activeEvent={activeEvent}
          isIssSelected={isIssSelected}
          issTelemetry={issTelemetry}
          settings={settings}
          utcLabel={solarState.utcLabel}
          onSelectLandmark={handleSelectLandmark}
          onSelectContinent={handleSelectContinent}
          onSelectEvent={handleSelectEvent}
          onSelectIss={handleSelectIss}
          onClearSelection={handleClearSelection}
          onUpdateSettings={handleUpdateSettings}
          onToggleAudio={handleToggleAudio}
        />
      </div>

      {!settings.zenMode && (
        <ExploreSection
          solarDeclinationDeg={solarState.declinationDeg}
          subsolarLonDeg={solarState.subsolarLonDeg}
        />
      )}
    </main>
  );
}

export default App;
