import * as THREE from "three";

export interface SolarState {
  declinationDeg: number;
  subsolarLonDeg: number;
  direction: THREE.Vector3;
  utcLabel: string;
}

/**
 * Computes Earth's real-world solar declination and subsolar longitude
 * from a UTC timestamp, returning the sun direction vector in Earth-local space.
 *
 * Earth SphereGeometry mapping in this app:
 *   theta = degToRad(90 - lat), phi = degToRad(lon + 180)
 *   x = -cos(phi) * sin(theta), y = cos(theta), z = sin(phi) * sin(theta)
 */
export function computeSolarState(
  date: Date,
  utcHourOverride: number | null = null,
): SolarState {
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 1);
  const dayOfYear = Math.floor((date.getTime() - startOfYear) / 86_400_000) + 1;

  // Approximate solar declination in degrees (-23.44 to +23.44)
  const fractionalYear = ((2 * Math.PI) / 365) * (dayOfYear - 81);
  const declinationDeg = 23.44 * Math.sin(fractionalYear);

  const utcHours =
    utcHourOverride !== null
      ? utcHourOverride
      : date.getUTCHours() +
        date.getUTCMinutes() / 60 +
        date.getUTCSeconds() / 3600;

  // Sun is over 0° longitude at 12:00 UTC; moves westward 15°/hour
  const rawLon = (12 - utcHours) * 15;
  const subsolarLonDeg = ((rawLon + 540) % 360) - 180;

  const theta = THREE.MathUtils.degToRad(90 - declinationDeg);
  const phi = THREE.MathUtils.degToRad(subsolarLonDeg + 180);

  const direction = new THREE.Vector3(
    -Math.cos(phi) * Math.sin(theta),
    Math.cos(theta),
    Math.sin(phi) * Math.sin(theta),
  ).normalize();

  const hh = Math.floor(((utcHours % 24) + 24) % 24);
  const mm = Math.floor((utcHours - Math.floor(utcHours)) * 60);
  const utcLabel = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")} UTC`;

  return {
    declinationDeg,
    subsolarLonDeg,
    direction,
    utcLabel,
  };
}

export function vectorToLatLon(dir: THREE.Vector3): { lat: number; lon: number } {
  const n = dir.clone().normalize();
  const lat = 90 - THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(n.y, -1, 1)));
  // x = -cos(phi) * sin(theta), z = sin(phi) * sin(theta) => phi = atan2(z, -x)
  let phiDeg = THREE.MathUtils.radToDeg(Math.atan2(n.z, -n.x));
  if (phiDeg < 0) phiDeg += 360;
  const lon = ((phiDeg - 180 + 540) % 360) - 180;
  return { lat, lon };
}
