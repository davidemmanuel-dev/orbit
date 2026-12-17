import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

export default function Earth() {
  const earthGroup = useRef<THREE.Group>(null);
  const cloudsMesh = useRef<THREE.Mesh>(null);
  const viewport = useThree((state) => state.viewport);

  const [earthMap, normalMap, specularMap, cloudMap] = useTexture(
    [
      "/textures/earth.jpg",
      "/textures/earth-normal.jpg",
      "/textures/earth-specular.jpg",
      "/textures/earth-clouds.png",
    ],
    (textures) => {
      textures[0].colorSpace = THREE.SRGBColorSpace;
      textures[0].needsUpdate = true;
      textures[3].colorSpace = THREE.SRGBColorSpace;
      textures[3].needsUpdate = true;
    },
  );

  const isWideViewport = viewport.width >= 4.8;
  const earthScale = isWideViewport
    ? 1.1
    : Math.min(1.0, Math.max(0.62, viewport.width * 0.34));
  const earthX = isWideViewport
    ? 1.65
    : viewport.width >= 3.0
      ? viewport.width * 0.22
      : 0;
  const baseY = viewport.width < 3.0 ? -0.1 : 0;

  useFrame((state, delta) => {
    if (!earthGroup.current) return;

    earthGroup.current.rotation.y += delta * 0.08;
    earthGroup.current.position.y =
      baseY + Math.sin(state.clock.elapsedTime * 0.3) * 0.035;

    if (cloudsMesh.current) {
      cloudsMesh.current.rotation.y += delta * 0.015;
    }
  });

  return (
    <group ref={earthGroup} position={[earthX, baseY, 0]} scale={earthScale}>
      <mesh>
        <sphereGeometry args={[1, 96, 96]} />
        <meshPhongMaterial
          map={earthMap}
          normalMap={normalMap}
          specularMap={specularMap}
          shininess={12}
        />
      </mesh>

      <mesh ref={cloudsMesh}>
        <sphereGeometry args={[1.012, 96, 96]} />
        <meshPhongMaterial
          map={cloudMap}
          transparent
          opacity={0.42}
          depthWrite={false}
          shininess={5}
        />
      </mesh>

      <mesh scale={1.045}>
        <sphereGeometry args={[1, 96, 96]} />
        <meshBasicMaterial
          color="#168cff"
          transparent
          opacity={0.16}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
