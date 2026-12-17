import * as THREE from "three";

export interface Landmark {
  id: string;
  code: string;
  name: string;
  region: string;
  coordinates: string;
  lat: number;
  lon: number;
  metric: string;
  summary: string;
}

export function latLonToPosition(lat: number, lon: number, radius: number) {
  const theta = THREE.MathUtils.degToRad(90 - lat);
  const phi = THREE.MathUtils.degToRad(lon + 180);

  return new THREE.Vector3(
    -radius * Math.cos(phi) * Math.sin(theta),
    radius * Math.cos(theta),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

export const LANDMARKS: Landmark[] = [
  {
    id: "kennedy",
    code: "01",
    name: "SPACE COAST",
    region: "FLORIDA, USA",
    coordinates: "28.57° N · 80.65° W",
    lat: 28.57,
    lon: -80.65,
    metric: "28.5° INCLINATION · LAUNCH CORRIDOR",
    summary:
      "Primary orbital launch corridor bridging Earth's surface with low-Earth orbit trajectories.",
  },
  {
    id: "amazon",
    code: "02",
    name: "AMAZON BASIN",
    region: "SOUTH AMERICA",
    coordinates: "3.47° S · 62.21° W",
    lat: -3.47,
    lon: -62.21,
    metric: "5.5M KM² · BIOSPHERE ENGINE",
    summary:
      "Earth's largest tropical rainforest regulating continental moisture cycles and carbon exchange.",
  },
  {
    id: "sahara",
    code: "03",
    name: "SAHARA BELT",
    region: "NORTH AFRICA",
    coordinates: "23.80° N · 11.29° E",
    lat: 23.8,
    lon: 11.29,
    metric: "9.2M KM² · SOLAR FLUX ZONE",
    summary:
      "Hyper-arid expanse whose mineral dust plumes fertilize Atlantic waters and the Amazon.",
  },
  {
    id: "himalayas",
    code: "04",
    name: "HIMALAYAN ARC",
    region: "ASIA",
    coordinates: "27.99° N · 86.93° E",
    lat: 27.99,
    lon: 86.93,
    metric: "8,849 M · TECTONIC RIDGE",
    summary:
      "High-altitude cryosphere feeding major river systems across half a continent.",
  },
  {
    id: "mariana",
    code: "05",
    name: "MARIANA TRENCH",
    region: "WESTERN PACIFIC",
    coordinates: "11.37° N · 142.59° E",
    lat: 11.37,
    lon: 142.59,
    metric: "10,984 M DEPTH · HADAL ZONE",
    summary:
      "Deepest oceanic subduction trench on Earth, enduring over 1,000 atmospheres of pressure.",
  },
];
