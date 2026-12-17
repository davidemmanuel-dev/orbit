import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";

import { type EarthEvent } from "../hooks/useEonetEvents";
import { latLonToPosition } from "./landmarksData";

const UP_AXIS = new THREE.Vector3(0, 0, 1);

interface EventPinProps {
  event: EarthEvent;
  isActive: boolean;
  onSelect: (event: EarthEvent) => void;
}

function EventPin({ event, isActive, onSelect }: EventPinProps) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const dotMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const ringMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const [hovered, setHovered] = useState(false);

  const worldPosVec = useMemo(() => new THREE.Vector3(), []);
  const earthCenterVec = useMemo(() => new THREE.Vector3(), []);
  const normalVec = useMemo(() => new THREE.Vector3(), []);
  const toCameraVec = useMemo(() => new THREE.Vector3(), []);

  const { position, quaternion } = useMemo(() => {
    const pos = latLonToPosition(event.lat, event.lon, 1.019);
    const normal = pos.clone().normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(UP_AXIS, normal);
    return { position: pos, quaternion: quat };
  }, [event.lat, event.lon]);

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
      1 + Math.sin(state.clock.elapsedTime * 2.6 + event.lon) * 0.2;
    const baseScale = isActive ? 1.45 : hovered ? 1.25 : 1.0;
    ringRef.current.scale.setScalar(baseScale * pulse);

    if (dotMatRef.current) {
      dotMatRef.current.opacity = visibility * (isActive ? 1.0 : 0.85);
    }
    if (ringMatRef.current) {
      ringMatRef.current.opacity = visibility * (isActive ? 0.9 : 0.5);
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(event);
  };

  const color = isActive ? "#ffffff" : hovered ? "#ffd49e" : "#f5a25d";

  return (
    <group ref={groupRef} position={position} quaternion={quaternion}>
      <mesh
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <sphereGeometry args={[0.07, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <mesh>
        <sphereGeometry args={[isActive ? 0.018 : 0.013, 12, 12]} />
        <meshBasicMaterial
          ref={dotMatRef}
          color={color}
          transparent
          opacity={0.85}
          depthWrite={false}
        />
      </mesh>

      <mesh ref={ringRef}>
        <ringGeometry args={[0.024, 0.032, 24]} />
        <meshBasicMaterial
          ref={ringMatRef}
          color={color}
          side={THREE.DoubleSide}
          transparent
          opacity={0.5}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

interface EarthEventsProps {
  events: EarthEvent[];
  activeEventId: string | null;
  onSelectEvent: (event: EarthEvent) => void;
}

export default function EarthEvents({
  events,
  activeEventId,
  onSelectEvent,
}: EarthEventsProps) {
  return (
    <group>
      {events.map((event) => (
        <EventPin
          key={event.id}
          event={event}
          isActive={event.id === activeEventId}
          onSelect={onSelectEvent}
        />
      ))}
    </group>
  );
}
