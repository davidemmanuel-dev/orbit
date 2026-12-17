import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const STAR_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aPhase;

  uniform float uTime;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float twinkle = 0.78 + 0.22 * sin(uTime * 0.9 + aPhase);

    vColor = aColor;
    vTwinkle = twinkle;

    gl_PointSize = aSize * uPixelRatio * (34.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    float core = exp(-dist * dist * 26.0);
    float halo = exp(-dist * dist * 7.5) * 0.35;
    float alpha = (core + halo) * vTwinkle;

    gl_FragColor = vec4(vColor, alpha);
  }
`;

const STAR_PALETTE = [
  [0.86, 0.92, 1.0],
  [1.0, 1.0, 1.0],
  [0.74, 0.86, 1.0],
  [1.0, 0.93, 0.82],
];

function createStarData(count = 2000) {
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const radius = 9 + Math.random() * 14;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = radius * Math.cos(phi);

    // Most stars are small; a small fraction are brighter hero stars.
    const magnitude = Math.random();
    sizes[i] = magnitude > 0.94 ? 3.4 + Math.random() * 2.2 : 1.1 + magnitude * 1.8;

    const palette = STAR_PALETTE[Math.floor(Math.random() * STAR_PALETTE.length)];
    const brightness = 0.65 + Math.random() * 0.35;
    colors[i * 3] = palette[0] * brightness;
    colors[i * 3 + 1] = palette[1] * brightness;
    colors[i * 3 + 2] = palette[2] * brightness;

    phases[i] = Math.random() * Math.PI * 2;
  }

  return { positions, sizes, colors, phases };
}

const STAR_DATA = createStarData();

export default function Stars() {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 1.5) : 1 },
    }),
    [],
  );

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <points frustumCulled={false} renderOrder={1}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[STAR_DATA.positions, 3]}
        />
        <bufferAttribute attach="attributes-aSize" args={[STAR_DATA.sizes, 1]} />
        <bufferAttribute
          attach="attributes-aColor"
          args={[STAR_DATA.colors, 3]}
        />
        <bufferAttribute
          attach="attributes-aPhase"
          args={[STAR_DATA.phases, 1]}
        />
      </bufferGeometry>

      <shaderMaterial
        ref={materialRef}
        vertexShader={STAR_VERTEX_SHADER}
        fragmentShader={STAR_FRAGMENT_SHADER}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
