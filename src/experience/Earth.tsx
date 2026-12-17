import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

import IssTracker from "./IssTracker";
import Landmarks from "./Landmarks";
import { type Landmark } from "./landmarksData";
import Moon from "./Moon";
import { type SceneSettings } from "./sceneConfig";
import { type IssTelemetry } from "../hooks/useIssPosition";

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

const CITY_LIGHTS_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;

  void main() {
    vUv = uv;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const CITY_LIGHTS_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uEarthMap;
  uniform sampler2D uSpecularMap;
  uniform vec3 uSunDirection;

  varying vec2 vUv;
  varying vec3 vWorldNormal;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);

    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));

    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  void main() {
    vec3 normal = normalize(vWorldNormal);
    float sunDot = dot(normal, uSunDirection);
    float nightMask = smoothstep(0.06, -0.22, sunDot);
    if (nightMask <= 0.001) discard;

    // Exclude oceans using specular map (oceans are bright in specularMap)
    float ocean = texture2D(uSpecularMap, vUv).r;
    float landMask = 1.0 - smoothstep(0.14, 0.42, ocean);

    // Exclude bright polar ice / high-albedo snow caps and extreme latitudes
    vec3 albedo = texture2D(uEarthMap, vUv).rgb;
    float minChannel = min(albedo.r, min(albedo.g, albedo.b));
    float notIce = 1.0 - smoothstep(0.56, 0.78, minChannel);
    float latMask = 1.0 - smoothstep(0.52, 0.80, abs(vUv.y * 2.0 - 1.0));

    // Boost city density near coastlines by sampling ocean proximity
    vec2 texel = vec2(0.0035, 0.007);
    float nearOcean = (
      texture2D(uSpecularMap, vUv + vec2(texel.x, 0.0)).r +
      texture2D(uSpecularMap, vUv - vec2(texel.x, 0.0)).r +
      texture2D(uSpecularMap, vUv + vec2(0.0, texel.y)).r +
      texture2D(uSpecularMap, vUv - vec2(0.0, texel.y)).r
    ) * 0.25;
    float coastalBoost = smoothstep(0.08, 0.55, nearOcean) * 0.55 + 0.45;

    // Multi-scale procedural urban clusters and pinpoint lights
    float regionNoise = valueNoise(vUv * vec2(52.0, 26.0));
    float clusterNoise = valueNoise(vUv * vec2(170.0, 85.0));
    float fineNoise = hash21(floor(vUv * vec2(720.0, 360.0)));

    float clusterMask = smoothstep(0.54, 0.84, regionNoise * 0.6 + clusterNoise * 0.4);
    float pinpoints = smoothstep(0.68, 0.99, fineNoise);
    float cityGlow = clusterMask * (0.28 + 0.95 * pinpoints) * coastalBoost;

    float intensity = cityGlow * landMask * notIce * latMask * nightMask;
    if (intensity <= 0.002) discard;

    vec3 warmAmber = vec3(1.0, 0.58, 0.20);
    vec3 brightCore = vec3(1.0, 0.88, 0.62);
    vec3 color = mix(warmAmber, brightCore, smoothstep(0.25, 0.9, intensity));

    gl_FragColor = vec4(color, clamp(intensity * 0.95, 0.0, 0.95));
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

interface EarthProps {
  settings: SceneSettings;
  sunDirection: THREE.Vector3;
  issTelemetry: IssTelemetry;
  activeLandmark: Landmark | null;
  isIssSelected: boolean;
  onSelectLandmark: (landmark: Landmark) => void;
  onSelectIss: () => void;
}

export default function Earth({
  settings,
  sunDirection,
  issTelemetry,
  activeLandmark,
  isIssSelected,
  onSelectLandmark,
  onSelectIss,
}: EarthProps) {
  const earthGroup = useRef<THREE.Group>(null);
  const spinGroup = useRef<THREE.Group>(null);
  const cloudsMesh = useRef<THREE.Mesh>(null);
  const cityLightsMat = useRef<THREE.ShaderMaterial>(null);
  const innerAtmoMat = useRef<THREE.ShaderMaterial>(null);
  const outerHaloMat = useRef<THREE.ShaderMaterial>(null);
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
      uSunDirection: { value: new THREE.Vector3(-5, 2.5, 4.5).normalize() },
    }),
    [],
  );

  const haloUniforms = useMemo(
    () => ({
      uSunDirection: { value: new THREE.Vector3(-5, 2.5, 4.5).normalize() },
    }),
    [],
  );

  const cityLightsUniforms = useMemo(
    () => ({
      uEarthMap: { value: earthMap },
      uSpecularMap: { value: specularMap },
      uSunDirection: { value: new THREE.Vector3(-5, 2.5, 4.5).normalize() },
    }),
    [earthMap, specularMap],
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
    if (cityLightsMat.current) {
      cityLightsMat.current.uniforms.uSunDirection.value.copy(sunDirection);
    }
    if (innerAtmoMat.current) {
      innerAtmoMat.current.uniforms.uSunDirection.value.copy(sunDirection);
    }
    if (outerHaloMat.current) {
      outerHaloMat.current.uniforms.uSunDirection.value.copy(sunDirection);
    }

    if (!earthGroup.current || !spinGroup.current) return;

    const scrollRatio = Math.max(
      0,
      window.scrollY / Math.max(1, window.innerHeight),
    );
    const chapter1 = Math.min(1, scrollRatio);
    const chapter2 = Math.min(1, Math.max(0, scrollRatio - 1));
    const chapter3 = Math.min(1, Math.max(0, scrollRatio - 2));

    const targetX =
      earthX +
      (isWideViewport
        ? -chapter1 * 0.3 + chapter2 * 0.22 - chapter3 * 0.15
        : 0);
    const floatY = Math.sin(state.clock.elapsedTime * 0.3) * 0.035;
    const targetY = baseY + floatY - chapter1 * 0.1 + chapter2 * 0.14;
    const targetScale =
      earthScale * (1 + chapter1 * 0.08 - chapter2 * 0.04 + chapter3 * 0.05);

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

    const focusLon = isIssSelected
      ? issTelemetry.lon
      : activeLandmark
        ? activeLandmark.lon
        : null;

    if (focusLon !== null) {
      const phi = THREE.MathUtils.degToRad(focusLon + 180);
      const camAzimuth = Math.atan2(
        state.camera.position.x,
        state.camera.position.z,
      );
      const desiredY = Math.PI / 2 - phi + camAzimuth;
      const currentY = spinGroup.current.rotation.y;
      const shortestDiff = Math.atan2(
        Math.sin(desiredY - currentY),
        Math.cos(desiredY - currentY),
      );
      spinGroup.current.rotation.y += shortestDiff * Math.min(1, delta * 3.2);
    } else if (settings.autoRotate) {
      spinGroup.current.rotation.y += delta * 0.075;
    }

    if (cloudsMesh.current && settings.showClouds) {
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

          {settings.showCityLights && (
            <mesh>
              <sphereGeometry args={[1.002, 96, 96]} />
              <shaderMaterial
                ref={cityLightsMat}
                vertexShader={CITY_LIGHTS_VERTEX_SHADER}
                fragmentShader={CITY_LIGHTS_FRAGMENT_SHADER}
                uniforms={cityLightsUniforms}
                transparent
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          )}

          {settings.showClouds && (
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
          )}

          <Landmarks
            activeLandmarkId={activeLandmark?.id ?? null}
            onSelectLandmark={onSelectLandmark}
          />

          {settings.showIss && (
            <IssTracker
              telemetry={issTelemetry}
              isActive={isIssSelected}
              onSelect={onSelectIss}
            />
          )}
        </group>

        <mesh>
          <sphereGeometry args={[1.016, 96, 96]} />
          <shaderMaterial
            ref={innerAtmoMat}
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
            ref={outerHaloMat}
            vertexShader={ATMOSPHERE_VERTEX_SHADER}
            fragmentShader={OUTER_HALO_FRAGMENT_SHADER}
            uniforms={haloUniforms}
            side={THREE.BackSide}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      {settings.showMoon && <Moon sunDirection={sunDirection} />}
    </group>
  );
}
