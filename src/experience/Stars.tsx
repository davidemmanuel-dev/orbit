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
  [0.88, 0.93, 1.0],
  [1.0, 1.0, 1.0],
  [0.72, 0.85, 1.0],
  [1.0, 0.91, 0.78],
];

// Tilted galactic plane normal for Milky Way band
const GALACTIC_AXIS = new THREE.Vector3(0.45, 0.78, -0.42).normalize();
const GALACTIC_U = new THREE.Vector3(1, 0, 0).cross(GALACTIC_AXIS).normalize();
const GALACTIC_V = GALACTIC_AXIS.clone().cross(GALACTIC_U).normalize();

function createStarData(count = 1500) {
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const phases = new Float32Array(count);

  const dir = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    const radius = 11 + Math.random() * 14;
    const isGalactic = i < count * 0.45;

    if (isGalactic) {
      const lon = Math.random() * Math.PI * 2;
      // Gaussian-like concentration near galactic equator
      const spread = (Math.random() + Math.random() + Math.random() - 1.5) * 0.24;
      dir
        .copy(GALACTIC_U)
        .multiplyScalar(Math.cos(lon))
        .addScaledVector(GALACTIC_V, Math.sin(lon))
        .addScaledVector(GALACTIC_AXIS, spread)
        .normalize();
    } else {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      dir.set(
        Math.sin(phi) * Math.cos(theta),
        Math.sin(phi) * Math.sin(theta),
        Math.cos(phi),
      );
    }

    positions[i * 3] = dir.x * radius;
    positions[i * 3 + 1] = dir.y * radius;
    positions[i * 3 + 2] = dir.z * radius;

    const magnitude = Math.random();
    if (isGalactic) {
      sizes[i] = magnitude > 0.96 ? 2.9 + Math.random() * 1.6 : 0.8 + magnitude * 1.3;
    } else {
      sizes[i] = magnitude > 0.94 ? 3.2 + Math.random() * 2.0 : 1.0 + magnitude * 1.6;
    }

    const palette = STAR_PALETTE[Math.floor(Math.random() * STAR_PALETTE.length)];
    const brightness = isGalactic
      ? 0.45 + Math.random() * 0.45
      : 0.6 + Math.random() * 0.4;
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
      uPixelRatio: { value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 1.25) : 1 },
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
