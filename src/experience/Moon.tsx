import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const MOON_ORBIT_RADIUS = 1.72;
const MOON_ORBIT_INCLINATION = THREE.MathUtils.degToRad(14);

const MOON_VERTEX_SHADER = /* glsl */ `
  varying vec3 vLocalPosition;
  varying vec3 vWorldNormal;

  void main() {
    vLocalPosition = normalize(position);
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const MOON_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSunDirection;

  varying vec3 vLocalPosition;
  varying vec3 vWorldNormal;

  float hash31(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);

    return mix(
      mix(
        mix(hash31(i + vec3(0, 0, 0)), hash31(i + vec3(1, 0, 0)), f.x),
        mix(hash31(i + vec3(0, 1, 0)), hash31(i + vec3(1, 1, 0)), f.x),
        f.y
      ),
      mix(
        mix(hash31(i + vec3(0, 0, 1)), hash31(i + vec3(1, 0, 1)), f.x),
        mix(hash31(i + vec3(0, 1, 1)), hash31(i + vec3(1, 1, 1)), f.x),
        f.y
      ),
      f.z
    );
  }

  float fbm(vec3 p) {
    float value = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      value += amp * noise3(p);
      p *= 2.05;
      amp *= 0.5;
    }
    return value;
  }

  void main() {
    vec3 dir = normalize(vLocalPosition);
    vec3 normal = normalize(vWorldNormal);

    float maria = fbm(dir * 2.8);
    float highlands = fbm(dir * 9.5);
    float craters = smoothstep(0.55, 0.85, noise3(dir * 22.0)) * 0.18;

    vec3 darkBasalt = vec3(0.32, 0.34, 0.38);
    vec3 regolith = vec3(0.74, 0.76, 0.8);
    vec3 albedo = mix(darkBasalt, regolith, smoothstep(0.34, 0.68, maria));
    albedo *= 0.84 + 0.32 * highlands - craters;

    // Lunar regolith has very little atmosphere scatter and sharp terminator falloff
    float sunDot = max(dot(normal, uSunDirection), 0.0);
    float diffuse = pow(sunDot, 0.85);
    float earthshine = 0.03;

    vec3 finalColor = albedo * (diffuse * 1.12 + earthshine);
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

  const uniforms = useMemo(
    () => ({
      uSunDirection: { value: new THREE.Vector3(-5, 2.5, 4.5).normalize() },
    }),
    [],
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