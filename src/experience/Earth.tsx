import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

const SUN_DIRECTION = new THREE.Vector3(-5, 2.5, 4.5).normalize();
const AXIAL_TILT_RAD = THREE.MathUtils.degToRad(-23.4);

const ATMOSPHERE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vViewDirection;

  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDirection = normalize(cameraPosition - worldPosition.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const INNER_ATMOSPHERE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSunDirection;
  varying vec3 vWorldNormal;
  varying vec3 vViewDirection;

  void main() {
    vec3 normal = normalize(vWorldNormal);
    vec3 viewDir = normalize(vViewDirection);

    float fresnel = pow(1.0 - clamp(dot(viewDir, normal), 0.0, 1.0), 3.4);
    float sunDot = dot(normal, uSunDirection);
    float dayMask = smoothstep(-0.3, 0.55, sunDot);
    float twilight = smoothstep(-0.35, 0.05, sunDot) * (1.0 - smoothstep(0.05, 0.45, sunDot));

    vec3 dayColor = vec3(0.28, 0.64, 1.0);
    vec3 twilightColor = vec3(0.95, 0.48, 0.25);
    vec3 glowColor = mix(dayColor, twilightColor, twilight * 0.35);

    float alpha = fresnel * (0.1 + 0.72 * dayMask);
    gl_FragColor = vec4(glowColor, alpha);
  }
`;

const OUTER_HALO_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSunDirection;
  varying vec3 vWorldNormal;
  varying vec3 vViewDirection;

  void main() {
    vec3 normal = normalize(vWorldNormal);
    vec3 viewDir = normalize(vViewDirection);

    // BackSide normal points outward; dot(normal, -viewDir) is 0 at the outer edge
    // and ~0.34 at Earth's limb, fading the halo smoothly to zero at the outer boundary.
    float limb = smoothstep(0.0, 0.38, dot(normal, -viewDir));
    float rim = pow(limb, 2.0);
    float dayMask = smoothstep(-0.35, 0.6, dot(normal, uSunDirection));

    vec3 haloColor = vec3(0.2, 0.58, 1.0);
    float alpha = rim * (0.06 + 0.48 * dayMask);
    gl_FragColor = vec4(haloColor, alpha);
  }
`;

export default function Earth() {
  const earthGroup = useRef<THREE.Group>(null);
  const spinGroup = useRef<THREE.Group>(null);
  const cloudsMesh = useRef<THREE.Mesh>(null);
  const viewport = useThree((state) => state.viewport);
  const gl = useThree((state) => state.gl);

  const base = import.meta.env.BASE_URL;
  const maxAnisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());

  const [earthMap, normalMap, specularMap, cloudMap] = useTexture(
    [
      `${base}textures/earth.jpg`,
      `${base}textures/earth-normal.jpg`,
      `${base}textures/earth-specular.jpg`,
      `${base}textures/earth-clouds.png`,
    ],
    (textures) => {
      textures[0].colorSpace = THREE.SRGBColorSpace;
      textures[3].colorSpace = THREE.SRGBColorSpace;

      for (const tex of textures) {
        tex.anisotropy = maxAnisotropy;
        tex.needsUpdate = true;
      }
    },
  );

  const normalScale = useMemo(() => new THREE.Vector2(0.85, 0.85), []);
  const specularColor = useMemo(() => new THREE.Color("#5a96d8"), []);

  const atmosphereUniforms = useMemo(
    () => ({
      uSunDirection: { value: SUN_DIRECTION },
    }),
    [],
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
    if (!earthGroup.current || !spinGroup.current) return;

    const scrollProgress = Math.min(
      1,
      Math.max(0, window.scrollY / Math.max(1, window.innerHeight)),
    );

    const targetX = earthX + (isWideViewport ? -scrollProgress * 0.35 : 0);
    const floatY = Math.sin(state.clock.elapsedTime * 0.3) * 0.035;
    const targetY = baseY + floatY - scrollProgress * 0.12;
    const targetScale = earthScale * (1 + scrollProgress * 0.08);

    earthGroup.current.position.x = THREE.MathUtils.lerp(
      earthGroup.current.position.x,
      targetX,
      0.08,
    );
    earthGroup.current.position.y = THREE.MathUtils.lerp(
      earthGroup.current.position.y,
      targetY,
      0.08,
    );
    earthGroup.current.scale.setScalar(
      THREE.MathUtils.lerp(earthGroup.current.scale.x, targetScale, 0.08),
    );

    spinGroup.current.rotation.y += delta * 0.075;

    if (cloudsMesh.current) {
      cloudsMesh.current.rotation.y += delta * 0.018;
    }
  });

  return (
    <group ref={earthGroup} position={[earthX, baseY, 0]} scale={earthScale}>
      <group rotation={[0, 0, AXIAL_TILT_RAD]}>
        <group ref={spinGroup}>
          <mesh>
            <sphereGeometry args={[1, 96, 96]} />
            <meshPhongMaterial
              map={earthMap}
              normalMap={normalMap}
              normalScale={normalScale}
              specularMap={specularMap}
              specular={specularColor}
              shininess={22}
            />
          </mesh>

          <mesh ref={cloudsMesh}>
            <sphereGeometry args={[1.012, 96, 96]} />
            <meshPhongMaterial
              map={cloudMap}
              transparent
              opacity={0.48}
              depthWrite={false}
              shininess={2}
            />
          </mesh>
        </group>

        <mesh>
          <sphereGeometry args={[1.016, 96, 96]} />
          <shaderMaterial
            vertexShader={ATMOSPHERE_VERTEX_SHADER}
            fragmentShader={INNER_ATMOSPHERE_FRAGMENT_SHADER}
            uniforms={atmosphereUniforms}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        <mesh scale={1.065}>
          <sphereGeometry args={[1, 96, 96]} />
          <shaderMaterial
            vertexShader={ATMOSPHERE_VERTEX_SHADER}
            fragmentShader={OUTER_HALO_FRAGMENT_SHADER}
            uniforms={atmosphereUniforms}
            side={THREE.BackSide}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}
