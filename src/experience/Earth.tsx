import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

import EarthEvents from "./EarthEvents";
import IssTracker from "./IssTracker";
import Landmarks from "./Landmarks";
import { type Continent, type Landmark } from "./landmarksData";
import Moon from "./Moon";
import {
  type CameraTelemetry,
  type SceneSettings,
} from "./sceneConfig";
import { type EarthEvent } from "../hooks/useEonetEvents";
import { type IssTelemetry } from "../hooks/useIssPosition";
import { computeSolarState, vectorToLatLon } from "../utils/solarMath";

const AXIAL_TILT_RAD = THREE.MathUtils.degToRad(-23.4);

const EARTH_SURFACE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldTangent;
  varying vec3 vWorldBitangent;
  varying vec3 vWorldPosition;

  void main() {
    vUv = uv;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    vec3 worldNormal = normalize(mat3(modelMatrix) * normal);
    vWorldNormal = worldNormal;

    vec3 up = abs(worldNormal.y) < 0.999 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 tangent = normalize(cross(up, worldNormal));
    vWorldTangent = tangent;
    vWorldBitangent = cross(worldNormal, tangent);

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const EARTH_SURFACE_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uEarthMap;
  uniform sampler2D uNightMap;
  uniform sampler2D uNormalMap;
  uniform sampler2D uSpecularMap;
  uniform sampler2D uCloudMap;
  uniform vec3 uSunDirection;
  uniform float uCloudPhase;
  uniform float uShowClouds;
  uniform float uShowCityLights;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldTangent;
  varying vec3 vWorldBitangent;
  varying vec3 vWorldPosition;

  void main() {
    vec3 geoNormal = normalize(vWorldNormal);
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    vec3 sunDir = normalize(uSunDirection);

    // Analytical tangent-space terrain relief from normal map
    vec3 mapN = texture2D(uNormalMap, vUv).xyz * 2.0 - 1.0;
    mapN.xy *= 0.85;
    mat3 tbn = mat3(
      normalize(vWorldTangent),
      normalize(vWorldBitangent),
      geoNormal
    );
    vec3 shadedNormal = normalize(tbn * mapN);

    float geoSunDot = dot(geoNormal, sunDir);
    float reliefSunDot = max(dot(shadedNormal, sunDir), 0.0);

    vec3 dayAlbedo = texture2D(uEarthMap, vUv).rgb;
    float oceanMask = texture2D(uSpecularMap, vUv).r;

    // Cloud shadow projection onto terrain/oceans
    float cloudShadow = 1.0;
    if (uShowClouds > 0.5) {
      vec2 cloudUv = vec2(fract(vUv.x - uCloudPhase - 0.004), clamp(vUv.y - 0.002, 0.001, 0.999));
      float cloudDensity = smoothstep(0.12, 0.9, texture2D(uCloudMap, cloudUv).r);
      float shadowStrength = smoothstep(0.0, 0.45, geoSunDot);
      cloudShadow = 1.0 - cloudDensity * 0.42 * shadowStrength;
    }

    // Terminator twilight warmth & day/night blend
    float dayMix = smoothstep(-0.14, 0.22, geoSunDot);
    float twilightBand = smoothstep(-0.22, 0.02, geoSunDot) * (1.0 - smoothstep(0.02, 0.26, geoSunDot));
    vec3 twilightTint = vec3(1.0, 0.55, 0.28) * twilightBand * 0.16;

    // Subtle deep-space earthshine / starlight ambient on the night hemisphere
    vec3 nightBase = dayAlbedo * vec3(0.015, 0.025, 0.05);
    vec3 dayLit = dayAlbedo * (0.04 + 1.16 * reliefSunDot) * cloudShadow + twilightTint;
    vec3 color = mix(nightBase, dayLit, dayMix);

    // Ocean sun-glint (Blinn-Phong + grazing Fresnel)
    vec3 halfVec = normalize(sunDir + viewDir);
    float specBase = pow(max(dot(shadedNormal, halfVec), 0.0), 42.0);
    float fresnel = pow(1.0 - clamp(dot(geoNormal, viewDir), 0.0, 1.0), 3.2);
    float oceanSpec = specBase * oceanMask * smoothstep(0.0, 0.35, geoSunDot) * (0.45 + 0.55 * fresnel);
    color += vec3(1.0, 0.95, 0.88) * oceanSpec * 0.72 * cloudShadow;

    // Real NASA Black Marble night-side city lights
    if (uShowCityLights > 0.5) {
      float nightMask = smoothstep(0.06, -0.22, geoSunDot);
      if (nightMask > 0.001) {
        vec3 nightLights = texture2D(uNightMap, vUv).rgb;
        float lightLuma = dot(nightLights, vec3(0.299, 0.587, 0.114));
        float cleanMask = smoothstep(0.04, 0.35, lightLuma);
        float cloudAtten = mix(1.0, 0.55, 1.0 - cloudShadow);
        color += nightLights * (1.45 * cleanMask * nightMask * cloudAtten);
      }
    }

    // Aerial perspective: Rayleigh sky haze near the grazing limb
    float limbHaze = pow(1.0 - clamp(dot(geoNormal, viewDir), 0.0, 1.0), 2.8);
    float dayAtmosphereMask = smoothstep(-0.25, 0.45, geoSunDot);
    vec3 hazeColor = mix(vec3(0.04, 0.08, 0.18), vec3(0.28, 0.58, 0.96), dayAtmosphereMask);
    color = mix(color, hazeColor, limbHaze * (0.14 + 0.36 * dayAtmosphereMask));

    gl_FragColor = vec4(color, 1.0);
  }
`;

const CLOUDS_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;

  void main() {
    vUv = uv;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const CLOUDS_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uCloudMap;
  uniform vec3 uSunDirection;

  varying vec2 vUv;
  varying vec3 vWorldNormal;

  void main() {
    float density = smoothstep(0.08, 0.9, texture2D(uCloudMap, vUv).r);
    if (density < 0.01) discard;

    vec3 normal = normalize(vWorldNormal);
    float sunDot = dot(normal, normalize(uSunDirection));

    float dayMix = smoothstep(-0.18, 0.28, sunDot);
    float sunset = smoothstep(-0.22, 0.02, sunDot) * (1.0 - smoothstep(0.02, 0.28, sunDot));

    vec3 nightCloud = vec3(0.03, 0.05, 0.10);
    vec3 dayCloud = vec3(0.96, 0.98, 1.0);
    vec3 sunsetCloud = vec3(1.0, 0.62, 0.38);

    vec3 cloudColor = mix(nightCloud, dayCloud, dayMix);
    cloudColor = mix(cloudColor, sunsetCloud, sunset * 0.45);

    float alpha = density * (0.14 + 0.52 * dayMix);
    gl_FragColor = vec4(cloudColor, alpha);
  }
`;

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
    float sunDot = dot(normal, normalize(uSunDirection));
    float dayMask = smoothstep(-0.3, 0.55, sunDot);
    float twilight = smoothstep(-0.35, 0.05, sunDot) * (1.0 - smoothstep(0.05, 0.45, sunDot));

    vec3 dayColor = vec3(0.28, 0.64, 1.0);
    vec3 twilightColor = vec3(0.96, 0.48, 0.25);
    vec3 glowColor = mix(dayColor, twilightColor, twilight * 0.4);

    float alpha = fresnel * (0.08 + 0.72 * dayMask);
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

    float limb = smoothstep(0.0, 0.38, dot(normal, -viewDir));
    float rim = pow(limb, 2.1);
    float dayMask = smoothstep(-0.35, 0.6, dot(normal, normalize(uSunDirection)));

    vec3 haloColor = vec3(0.22, 0.58, 1.0);
    float alpha = rim * (0.05 + 0.46 * dayMask);
    gl_FragColor = vec4(haloColor, alpha);
  }
`;

interface EarthProps {
  settings: SceneSettings;
  sunDirection: THREE.Vector3;
  issTelemetry: IssTelemetry;
  events: EarthEvent[];
  activeLandmark: Landmark | null;
  activeContinent: Continent | null;
  activeEvent: EarthEvent | null;
  isIssSelected: boolean;
  onSelectLandmark: (landmark: Landmark) => void;
  onSelectEvent: (event: EarthEvent) => void;
  onSelectIss: () => void;
  onCameraTelemetry: (telemetry: CameraTelemetry) => void;
}

export default function Earth({
  settings,
  sunDirection,
  issTelemetry,
  events,
  activeLandmark,
  activeContinent,
  activeEvent,
  isIssSelected,
  onSelectLandmark,
  onSelectEvent,
  onSelectIss,
  onCameraTelemetry,
}: EarthProps) {
  const earthGroup = useRef<THREE.Group>(null);
  const spinGroup = useRef<THREE.Group>(null);
  const cloudsMesh = useRef<THREE.Mesh>(null);
  const earthSurfaceMat = useRef<THREE.ShaderMaterial>(null);
  const cloudsMat = useRef<THREE.ShaderMaterial>(null);
  const innerAtmoMat = useRef<THREE.ShaderMaterial>(null);
  const outerHaloMat = useRef<THREE.ShaderMaterial>(null);
  const lastTelemetryRef = useRef(0);
  const lastUtcSyncRef = useRef(-10);
  const camSubpointVec = useRef(new THREE.Vector3());

  const viewport = useThree((state) => state.viewport);
  const gl = useThree((state) => state.gl);

  const base = import.meta.env.BASE_URL;
  const maxAnisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());

  const [earthMap, nightMap, normalMap, specularMap, cloudMap] = useTexture(
    [
      `${base}textures/earth.jpg`,
      `${base}textures/earth-night.jpg`,
      `${base}textures/earth-normal.jpg`,
      `${base}textures/earth-specular.jpg`,
      `${base}textures/earth-clouds.jpg`,
    ],
    (textures) => {
      textures[0].colorSpace = THREE.SRGBColorSpace;
      textures[1].colorSpace = THREE.SRGBColorSpace;

      for (const tex of textures) {
        tex.anisotropy = maxAnisotropy;
        tex.needsUpdate = true;
      }
    },
  );

  const earthSurfaceUniforms = useMemo(
    () => ({
      uEarthMap: { value: earthMap },
      uNightMap: { value: nightMap },
      uNormalMap: { value: normalMap },
      uSpecularMap: { value: specularMap },
      uCloudMap: { value: cloudMap },
      uSunDirection: { value: new THREE.Vector3(-5, 2.5, 4.5).normalize() },
      uCloudPhase: { value: 0 },
      uShowClouds: { value: 1 },
      uShowCityLights: { value: 1 },
    }),
    [earthMap, nightMap, normalMap, specularMap, cloudMap],
  );

  const cloudsUniforms = useMemo(
    () => ({
      uCloudMap: { value: cloudMap },
      uSunDirection: { value: new THREE.Vector3(-5, 2.5, 4.5).normalize() },
    }),
    [cloudMap],
  );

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

  const isWideViewport = viewport.width >= 4.8;
  const earthScale = isWideViewport
    ? 1.12
    : Math.min(1.0, Math.max(0.62, viewport.width * 0.34));
  const earthX = isWideViewport
    ? 1.55
    : viewport.width >= 3.0
      ? viewport.width * 0.22
      : 0;
  const baseY = viewport.width < 3.0 ? -0.1 : 0;

  useFrame((state, delta) => {
    if (!earthGroup.current || !spinGroup.current) return;

    if (earthSurfaceMat.current) {
      earthSurfaceMat.current.uniforms.uSunDirection.value.copy(sunDirection);
      earthSurfaceMat.current.uniforms.uShowClouds.value = settings.showClouds
        ? 1
        : 0;
      earthSurfaceMat.current.uniforms.uShowCityLights.value =
        settings.showCityLights ? 1 : 0;
      if (cloudsMesh.current) {
        earthSurfaceMat.current.uniforms.uCloudPhase.value =
          cloudsMesh.current.rotation.y / (Math.PI * 2);
      }
    }

    if (cloudsMat.current) {
      cloudsMat.current.uniforms.uSunDirection.value.copy(sunDirection);
    }
    if (innerAtmoMat.current) {
      innerAtmoMat.current.uniforms.uSunDirection.value.copy(sunDirection);
    }
    if (outerHaloMat.current) {
      outerHaloMat.current.uniforms.uSunDirection.value.copy(sunDirection);
    }

    const scrollRatio = Math.max(
      0,
      window.scrollY / Math.max(1, window.innerHeight),
    );
    const chapter1 = Math.min(1, scrollRatio);
    const chapter2 = Math.min(1, Math.max(0, scrollRatio - 1));
    const chapter3 = Math.min(1, Math.max(0, scrollRatio - 2));

    // Smoothly center Earth on screen when zooming in close to inspect continents
    const closeZoomCenter = 1 - THREE.MathUtils.smoothstep(settings.zoomDistance, 2.1, 3.4);
    const dynamicEarthX = THREE.MathUtils.lerp(earthX, 0, closeZoomCenter * 0.72);

    const targetX =
      dynamicEarthX +
      (isWideViewport
        ? -chapter1 * 0.28 + chapter2 * 0.22 - chapter3 * 0.14
        : 0);
    const floatY = Math.sin(state.clock.elapsedTime * 0.28) * 0.03;
    const targetY = baseY + floatY - chapter1 * 0.08 + chapter2 * 0.12;
    const targetScale =
      earthScale * (1 + chapter1 * 0.07 - chapter2 * 0.04 + chapter3 * 0.04);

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

    const targetTiltX = activeContinent
      ? THREE.MathUtils.degToRad(THREE.MathUtils.clamp(activeContinent.lat * 0.65, -45, 45))
      : 0;
    earthGroup.current.rotation.x = THREE.MathUtils.lerp(
      earthGroup.current.rotation.x,
      targetTiltX,
      0.06,
    );

    const focusLon = isIssSelected
      ? issTelemetry.lon
      : activeEvent
        ? activeEvent.lon
        : activeContinent
          ? activeContinent.lon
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
      spinGroup.current.rotation.y += delta * 0.065;
    } else if (state.clock.elapsedTime - lastUtcSyncRef.current > 1.0) {
      lastUtcSyncRef.current = state.clock.elapsedTime;
      const utcSolar = computeSolarState(
        new Date(),
        settings.liveUtcSun ? null : settings.solarHourUtc,
      );
      const subsolarPhi = THREE.MathUtils.degToRad(utcSolar.subsolarLonDeg + 180);
      const worldSunAzimuth = Math.atan2(sunDirection.z, -sunDirection.x);
      spinGroup.current.rotation.y = worldSunAzimuth - subsolarPhi;
    }

    if (cloudsMesh.current && settings.showClouds) {
      cloudsMesh.current.rotation.y += delta * 0.015;
    }

    // Update live sub-camera geographic coordinates at ~2 Hz to keep React idle
    const elapsed = state.clock.elapsedTime;
    if (elapsed - lastTelemetryRef.current > 0.5) {
      lastTelemetryRef.current = elapsed;
      const localCamDir = camSubpointVec.current.copy(state.camera.position);
      spinGroup.current.worldToLocal(localCamDir);
      const { lat, lon } = vectorToLatLon(localCamDir);
      const dist = state.camera.position.distanceTo(earthGroup.current.position);
      const altitudeKm = Math.round(
        Math.max(380, (dist - earthScale) * 9800),
      );
      onCameraTelemetry({
        lat: Number(lat.toFixed(1)),
        lon: Number(lon.toFixed(1)),
        altitudeKm,
      });
    }
  });

  return (
    <group ref={earthGroup} position={[earthX, baseY, 0]} scale={earthScale}>
      <group rotation={[0, 0, AXIAL_TILT_RAD]}>
        <group ref={spinGroup}>
          <mesh>
            <sphereGeometry args={[1, 64, 64]} />
            <shaderMaterial
              ref={earthSurfaceMat}
              vertexShader={EARTH_SURFACE_VERTEX_SHADER}
              fragmentShader={EARTH_SURFACE_FRAGMENT_SHADER}
              uniforms={earthSurfaceUniforms}
            />
          </mesh>

          {settings.showClouds && (
            <mesh ref={cloudsMesh}>
              <sphereGeometry args={[1.011, 64, 64]} />
              <shaderMaterial
                ref={cloudsMat}
                vertexShader={CLOUDS_VERTEX_SHADER}
                fragmentShader={CLOUDS_FRAGMENT_SHADER}
                uniforms={cloudsUniforms}
                transparent
                depthWrite={false}
              />
            </mesh>
          )}

          <Landmarks
            activeLandmarkId={activeLandmark?.id ?? null}
            onSelectLandmark={onSelectLandmark}
          />

          {settings.showEvents && (
            <EarthEvents
              events={events}
              activeEventId={activeEvent?.id ?? null}
              onSelectEvent={onSelectEvent}
            />
          )}

          {settings.showIss && (
            <IssTracker
              telemetry={issTelemetry}
              isActive={isIssSelected}
              onSelect={onSelectIss}
            />
          )}
        </group>

        <mesh>
          <sphereGeometry args={[1.016, 64, 64]} />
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

        <mesh scale={1.068}>
          <sphereGeometry args={[1, 64, 64]} />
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
