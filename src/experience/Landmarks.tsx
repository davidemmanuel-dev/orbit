import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";

import { LANDMARKS, type Landmark } from "./landmarksData";

const UP_AXIS = new THREE.Vector3(0, 0, 1);

function latLonToPosition(lat: number, lon: number, radius: number) {
  const theta = THREE.MathUtils.degToRad(90 - lat);
  const phi = THREE.MathUtils.degToRad(lon + 180);

  return new THREE.Vector3(
    -radius * Math.cos(phi) * Math.sin(theta),
    radius * Math.cos(theta),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

interface BeaconProps {
  landmark: Landmark;
  isActive: boolean;
  onSelect: (landmark: Landmark) => void;
}

function LandmarkBeacon({ landmark, isActive, onSelect }: BeaconProps) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const coreMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const ringMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const [hovered, setHovered] = useState(false);

  const worldPosVec = useMemo(() => new THREE.Vector3(), []);
  const earthCenterVec = useMemo(() => new THREE.Vector3(), []);
  const normalVec = useMemo(() => new THREE.Vector3(), []);
  const toCameraVec = useMemo(() => new THREE.Vector3(), []);

  const { position, quaternion } = useMemo(() => {
    const pos = latLonToPosition(landmark.lat, landmark.lon, 1.018);
    const normal = pos.clone().normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(UP_AXIS, normal);
    return { position: pos, quaternion: quat };
  }, [landmark.lat, landmark.lon]);

  useEffect(() => {
    if (!hovered) return;
    document.body.style.cursor = "pointer";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hovered]);

  useFrame((state) => {
    if (!groupRef.current || !ringRef.current) return;

    groupRef.current.getWorldPosition(worldPosVec);
    if (groupRef.current.parent) {
      groupRef.current.parent.getWorldPosition(earthCenterVec);
    }

    normalVec.copy(worldPosVec).sub(earthCenterVec).normalize();
    toCameraVec.copy(state.camera.position).sub(worldPosVec).normalize();

    const facing = normalVec.dot(toCameraVec);
    const visibility = THREE.MathUtils.smoothstep(facing, 0.05, 0.35);

    const pulse =
      1 + Math.sin(state.clock.elapsedTime * 3.0 + landmark.lat) * 0.22;
    const baseScale = isActive ? 1.45 : hovered ? 1.25 : 1.0;
    ringRef.current.scale.setScalar(baseScale * pulse);

    if (coreMatRef.current) {
      coreMatRef.current.opacity = visibility * (isActive ? 1.0 : 0.88);
    }
    if (ringMatRef.current) {
      ringMatRef.current.opacity = visibility * (isActive ? 0.92 : 0.55);
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(landmark);
  };

  const accentColor = isActive ? "#ffffff" : hovered ? "#a8d3ff" : "#65b6ff";

  return (
    <group ref={groupRef} position={position} quaternion={quaternion}>
      {/* Invisible hit target for easy clicking */}
      <mesh
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <sphereGeometry args={[0.075, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <mesh>
        <sphereGeometry args={[isActive ? 0.022 : 0.016, 16, 16]} />
        <meshBasicMaterial
          ref={coreMatRef}
          color={accentColor}
          transparent
          opacity={0.9}
          depthWrite={false}
        />
      </mesh>

      <mesh ref={ringRef}>
        <ringGeometry args={[0.028, 0.038, 32]} />
        <meshBasicMaterial
          ref={ringMatRef}
          color={accentColor}
          side={THREE.DoubleSide}
          transparent
          opacity={0.6}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

interface LandmarksProps {
  activeLandmarkId: string | null;
  onSelectLandmark: (landmark: Landmark) => void;
}

export default function Landmarks({
  activeLandmarkId,
  onSelectLandmark,
}: LandmarksProps) {
  return (
    <group>
      {LANDMARKS.map((landmark) => (
        <LandmarkBeacon
          key={landmark.id}
          landmark={landmark}
          isActive={landmark.id === activeLandmarkId}
          onSelect={onSelectLandmark}
        />
      ))}
    </group>
  );
}
