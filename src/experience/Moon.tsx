import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

const MOON_ORBIT_RADIUS = 1.72;
const MOON_ORBIT_INCLINATION = THREE.MathUtils.degToRad(14);

const MOON_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;

  void main() {
    vUv = uv;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const MOON_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMoonMap;
  uniform vec3 uSunDirection;

  varying vec2 vUv;
  varying vec3 vWorldNormal;

  void main() {
    vec3 albedo = texture2D(uMoonMap, vUv).rgb;
    vec3 normal = normalize(vWorldNormal);

    float sunDot = max(dot(normal, normalize(uSunDirection)), 0.0);
    float diffuse = pow(sunDot, 0.85);
    float earthshine = 0.025;

    vec3 finalColor = albedo * (diffuse * 1.15 + earthshine);
    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

function createOrbitGeometry(radius: number, segments = 128) {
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

const ORBIT_LINE_GEOMETRY = createOrbitGeometry(MOON_ORBIT_RADIUS);

interface MoonProps {
  sunDirection: THREE.Vector3;
}

export default function Moon({ sunDirection }: MoonProps) {
  const moonMesh = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const base = import.meta.env.BASE_URL;

  const moonMap = useTexture(`${base}textures/moon.jpg`, (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
  });

  const uniforms = useMemo(
    () => ({
      uMoonMap: { value: moonMap },
      uSunDirection: { value: new THREE.Vector3(-5, 2.5, 4.5).normalize() },
    }),
    [moonMap],
  );

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uSunDirection.value.copy(sunDirection);
    }

    if (!moonMesh.current) return;

    const angle = state.clock.elapsedTime * 0.14 + 0.7;
    moonMesh.current.position.set(
      Math.cos(angle) * MOON_ORBIT_RADIUS,
      0,
      Math.sin(angle) * MOON_ORBIT_RADIUS,
    );
    // Tidally locked rotation facing Earth
    moonMesh.current.rotation.y = -angle;
  });

  return (
    <group rotation={[MOON_ORBIT_INCLINATION, 0, -0.18]}>
      <lineLoop geometry={ORBIT_LINE_GEOMETRY}>
        <lineBasicMaterial color="#cbd8ec" transparent opacity={0.055} />
      </lineLoop>

      <mesh ref={moonMesh} position={[MOON_ORBIT_RADIUS, 0, 0]}>
        <sphereGeometry args={[0.14, 48, 48]} />
        <shaderMaterial
          ref={materialRef}
          vertexShader={MOON_VERTEX_SHADER}
          fragmentShader={MOON_FRAGMENT_SHADER}
          uniforms={uniforms}
        />
      </mesh>
    </group>
  );
}
