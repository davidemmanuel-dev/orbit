import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

export default function Earth() {
  const earthGroup = useRef<THREE.Group>(null!);

  const [earthMap, normalMap, specularMap, cloudMap] = useTexture([
    "/textures/earth.jpg",
    "/textures/earth-normal.jpg",
    "/textures/earth-specular.jpg",
    "/textures/earth-clouds.png",
  ]);

  earthMap.colorSpace = THREE.SRGBColorSpace;
  cloudMap.colorSpace = THREE.SRGBColorSpace;

  useFrame((state, delta) => {
    earthGroup.current.rotation.y += delta * 0.08;

    earthGroup.current.position.y =
      Math.sin(state.clock.elapsedTime * 0.3) * 0.035;
  });

  return (
    <group ref={earthGroup} position={[1.65, 0, 0]} scale={1.1}>
      <mesh>
        <sphereGeometry args={[1, 96, 96]} />
        <meshPhongMaterial
          map={earthMap}
          normalMap={normalMap}
          specularMap={specularMap}
          shininess={12}
        />
      </mesh>

      <mesh>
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
