import { memo, Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useProgress } from "@react-three/drei";
import * as THREE from "three";

import Earth from "./Earth";
import { type Continent, type Landmark } from "./landmarksData";
import {
  type CameraTelemetry,
  MAX_ZOOM_DISTANCE,
  MIN_ZOOM_DISTANCE,
  type SceneSettings,
} from "./sceneConfig";
import Stars from "./Stars";
import { type EarthEvent } from "../hooks/useEonetEvents";
import { type IssTelemetry } from "../hooks/useIssPosition";

const SUN_CORONA_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SUN_CORONA_FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    float dist = length(vUv - vec2(0.5)) * 2.0;
    if (dist > 1.0) discard;

    float core = exp(-dist * dist * 42.0);
    float corona = exp(-dist * dist * 6.5) * 0.45;
    vec3 color = mix(vec3(1.0, 0.78, 0.52), vec3(1.0, 0.98, 0.92), core);
    gl_FragColor = vec4(color, core + corona);
  }
`;

function SolarCorona({ direction }: { direction: THREE.Vector3 }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const camera = useThree((state) => state.camera);

  useFrame(() => {
    if (!meshRef.current) return;
    meshRef.current.position.copy(direction).multiplyScalar(22);
    meshRef.current.quaternion.copy(camera.quaternion);
  });

  return (
    <mesh ref={meshRef}>
      <planeGeometry args={[5.5, 5.5]} />
      <shaderMaterial
        vertexShader={SUN_CORONA_VERTEX_SHADER}
        fragmentShader={SUN_CORONA_FRAGMENT_SHADER}
        transparent
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
}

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
      <span>SYNCING ORBITAL TEXTURES · {Math.round(progress)}%</span>
    </div>
  );
}

function SceneRig({
  zoomDistance,
  onRegisterCapture,
}: {
  zoomDistance: number;
  onRegisterCapture: (captureFn: () => void) => void;
}) {
  const { camera, gl, scene } = useThree();
  const targetZoomRef = useRef(zoomDistance);
  const isAnimatingZoomRef = useRef(false);

  useEffect(() => {
    if (Math.abs(targetZoomRef.current - zoomDistance) > 0.01) {
      targetZoomRef.current = zoomDistance;
      isAnimatingZoomRef.current = true;
    }
  }, [zoomDistance]);

  useEffect(() => {
    onRegisterCapture(() => {
      gl.render(scene, camera);
      const dataUrl = gl.domElement.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `orbit-earth-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.png`;
      link.href = dataUrl;
      link.click();
    });
  }, [camera, gl, scene, onRegisterCapture]);

  useFrame(() => {
    if (!isAnimatingZoomRef.current) return;

    const currentDist = camera.position.length();
    const diff = Math.abs(currentDist - targetZoomRef.current);
    if (diff < 0.008) {
      isAnimatingZoomRef.current = false;
      return;
    }
    const nextDist = THREE.MathUtils.lerp(
      currentDist,
      targetZoomRef.current,
      0.08,
    );
    camera.position.setLength(nextDist);
  });

  return null;
}

interface SpaceSceneProps {
  settings: SceneSettings;
  solarDeclinationDeg: number;
  issTelemetry: IssTelemetry;
  events: EarthEvent[];
  activeLandmark: Landmark | null;
  activeContinent: Continent | null;
  activeEvent: EarthEvent | null;
  isIssSelected: boolean;
  onSelectLandmark: (landmark: Landmark) => void;
  onSelectEvent: (event: EarthEvent) => void;
  onSelectIss: () => void;
  onCameraTelemetry: (telemetry: CameraTelemetry) => void;
  onRegisterCapture: (captureFn: () => void) => void;
}

const SpaceScene = memo(function SpaceScene({
  settings,
  solarDeclinationDeg,
  issTelemetry,
  events,
  activeLandmark,
  activeContinent,
  activeEvent,
  isIssSelected,
  onSelectLandmark,
  onSelectEvent,
  onSelectIss,
  onCameraTelemetry,
  onRegisterCapture,
}: SpaceSceneProps) {
  const sunDirection = useMemo(() => {
    if (settings.liveUtcSun) {
      // Keep cinematic 3/4 sun lighting in world space while Earth aligns to real UTC time
      return new THREE.Vector3(-5, 2.4, 4.5).normalize();
    }

    // When manually scrubbing solar hour, rotate sun azimuth around Earth
    const rad = THREE.MathUtils.degToRad((settings.solarHourUtc / 24) * 360 + 138);
    const decY = Math.sin(THREE.MathUtils.degToRad(solarDeclinationDeg)) * 2.5;
    return new THREE.Vector3(
      Math.cos(rad) * 6.5,
      decY,
      Math.sin(rad) * 6.5,
    ).normalize();
  }, [settings.liveUtcSun, settings.solarHourUtc, solarDeclinationDeg]);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // Allow two-finger touch pinch & trackpad pinch (ctrlKey) at all times,
    // while letting normal mouse-wheel scroll the page unless in Zen mode.
    const handleWheelCapture = (e: WheelEvent) => {
      if (!settings.zenMode && !e.ctrlKey && !e.metaKey) {
        e.stopPropagation();
      }
    };

    el.addEventListener("wheel", handleWheelCapture, { capture: true, passive: true });
    return () => {
      el.removeEventListener("wheel", handleWheelCapture, { capture: true });
    };
  }, [settings.zenMode]);

  return (
    <div ref={containerRef} style={{ width: "100%", height: "100%" }}>
      <SceneLoader />

      <Canvas
        camera={{ position: [0, 0, 4.4], fov: 44 }}
        dpr={[1, 1.25]}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMappingExposure: 1.06,
        }}
      >
        <color attach="background" args={["#02040a"]} />

        <SceneRig
          zoomDistance={settings.zoomDistance}
          onRegisterCapture={onRegisterCapture}
        />

        <SolarCorona direction={sunDirection} />
        <Stars />

        <Suspense fallback={null}>
          <Earth
            settings={settings}
            sunDirection={sunDirection}
            issTelemetry={issTelemetry}
            events={events}
            activeLandmark={activeLandmark}
            activeContinent={activeContinent}
            activeEvent={activeEvent}
            isIssSelected={isIssSelected}
            onSelectLandmark={onSelectLandmark}
            onSelectEvent={onSelectEvent}
            onSelectIss={onSelectIss}
            onCameraTelemetry={onCameraTelemetry}
          />
        </Suspense>

        <OrbitControls
          enablePan={false}
          enableZoom
          minDistance={MIN_ZOOM_DISTANCE}
          maxDistance={MAX_ZOOM_DISTANCE}
          enableDamping
          dampingFactor={0.05}
        />
      </Canvas>
    </div>
  );
});

export default SpaceScene;
