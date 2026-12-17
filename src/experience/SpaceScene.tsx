import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useProgress } from "@react-three/drei";

import Earth from "./Earth";
import { type Landmark } from "./landmarksData";
import Stars from "./Stars";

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

interface SpaceSceneProps {
  activeLandmarkId: string | null;
  onSelectLandmark: (landmark: Landmark) => void;
}

export default function SpaceScene({
  activeLandmarkId,
  onSelectLandmark,
}: SpaceSceneProps) {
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
          position={[-5, 2.5, 4.5]}
          intensity={3.0}
          color="#fff7eb"
        />

        <pointLight position={[4, -2, -4]} intensity={0.45} color="#2b7fff" />

        <Stars />
        <Suspense fallback={null}>
          <Earth
            activeLandmarkId={activeLandmarkId}
            onSelectLandmark={onSelectLandmark}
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
