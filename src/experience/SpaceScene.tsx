import { Suspense, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useProgress } from "@react-three/drei";
import * as THREE from "three";

import Earth from "./Earth";
import { type Landmark } from "./landmarksData";
import { type SceneSettings } from "./sceneConfig";
import Stars from "./Stars";
import { type IssTelemetry } from "../hooks/useIssPosition";

function SceneLoader() {
  const { active, progress } = useProgress();

  return (
    <div
      className={`scene-loader ${active ? "is-loading" : "is-ready"}`}
      aria-hidden={!active}
    >
      <div className="scene-loader-track">
        <div
          className="scene-loader-bar"
          style={{ width: `${Math.min(100, Math.round(progress))}%` }}
        />
      </div>
      <span>LOADING TELEMETRY · {Math.round(progress)}%</span>
    </div>
  );
}

function CameraRig({ zoomDistance }: { zoomDistance: number }) {
  const camera = useThree((state) => state.camera);

  useFrame(() => {
    const currentDist = camera.position.length();
    if (Math.abs(currentDist - zoomDistance) > 0.005) {
      const nextDist = THREE.MathUtils.lerp(currentDist, zoomDistance, 0.09);
      camera.position.setLength(nextDist);
    }
  });

  return null;
}

interface SpaceSceneProps {
  settings: SceneSettings;
  issTelemetry: IssTelemetry;
  activeLandmark: Landmark | null;
  isIssSelected: boolean;
  onSelectLandmark: (landmark: Landmark) => void;
  onSelectIss: () => void;
}

export default function SpaceScene({
  settings,
  issTelemetry,
  activeLandmark,
  isIssSelected,
  onSelectLandmark,
  onSelectIss,
}: SpaceSceneProps) {
  const { sunPosition, sunDirection } = useMemo(() => {
    const rad = THREE.MathUtils.degToRad(settings.solarAngleDeg);
    const pos: [number, number, number] = [
      Math.cos(rad) * 6.7,
      2.5,
      Math.sin(rad) * 6.7,
    ];
    const dir = new THREE.Vector3(...pos).normalize();
    return { sunPosition: pos, sunDirection: dir };
  }, [settings.solarAngleDeg]);

  return (
    <>
      <SceneLoader />

      <Canvas
        camera={{ position: [0, 0, 4.5], fov: 45 }}
        dpr={[1, 1.5]}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMappingExposure: 1.05,
        }}
      >
        <color attach="background" args={["#02040a"]} />

        <ambientLight intensity={0.14} />

        <directionalLight
          position={sunPosition}
          intensity={3.0}
          color="#fff7eb"
        />

        <pointLight position={[4, -2, -4]} intensity={0.45} color="#2b7fff" />

        <CameraRig zoomDistance={settings.zoomDistance} />
        <Stars />
        <Suspense fallback={null}>
          <Earth
            settings={settings}
            sunDirection={sunDirection}
            issTelemetry={issTelemetry}
            activeLandmark={activeLandmark}
            isIssSelected={isIssSelected}
            onSelectLandmark={onSelectLandmark}
            onSelectIss={onSelectIss}
          />
        </Suspense>

        <OrbitControls
          enablePan={false}
          enableZoom={false}
          enableDamping
          dampingFactor={0.05}
        />
      </Canvas>
    </>
  );
}
