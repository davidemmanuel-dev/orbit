import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";

import { type IssTelemetry } from "../hooks/useIssPosition";
import { latLonToPosition } from "./landmarksData";

const ISS_ORBIT_RADIUS = 1.075;
const ISS_INCLINATION = THREE.MathUtils.degToRad(51.6);

function createIssOrbitGeometry(radius: number, segments = 128) {
  const positions = new Float32Array(segments * 3);
  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = 0;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return geometry;
}

const ISS_ORBIT_GEOMETRY = createIssOrbitGeometry(ISS_ORBIT_RADIUS);

interface IssTrackerProps {
  telemetry: IssTelemetry;
  isActive: boolean;
  onSelect: () => void;
}

export default function IssTracker({
  telemetry,
  isActive,
  onSelect,
}: IssTrackerProps) {
  const markerRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const targetPosition = useMemo(
    () => latLonToPosition(telemetry.lat, telemetry.lon, ISS_ORBIT_RADIUS),
    [telemetry.lat, telemetry.lon],
  );

  useEffect(() => {
    if (!hovered) return;
    document.body.style.cursor = "pointer";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hovered]);

  useFrame((state) => {
    if (markerRef.current) {
      markerRef.current.position.lerp(targetPosition, 0.12);
    }

    if (haloRef.current) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 4.2) * 0.25;
      const base = isActive ? 1.45 : hovered ? 1.25 : 1.0;
      haloRef.current.scale.setScalar(base * pulse);
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect();
  };

  const color = isActive ? "#ffffff" : "#5ef2d6";

  return (
    <group>
      <group rotation={[ISS_INCLINATION, 0.4, 0]}>
        <lineLoop geometry={ISS_ORBIT_GEOMETRY}>
          <lineBasicMaterial color="#cbd8ec" transparent opacity={0.075} />
        </lineLoop>
      </group>

      <group ref={markerRef} position={targetPosition}>
        <mesh
          onClick={handleClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={() => setHovered(false)}
        >
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        <mesh>
          <octahedronGeometry args={[isActive ? 0.024 : 0.018, 0]} />
          <meshBasicMaterial color={color} />
        </mesh>

        <mesh ref={haloRef}>
          <sphereGeometry args={[0.032, 16, 16]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={isActive ? 0.35 : 0.2}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}
