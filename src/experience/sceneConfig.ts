export interface SceneSettings {
  autoRotate: boolean;
  showClouds: boolean;
  showCityLights: boolean;
  showMoon: boolean;
  showIss: boolean;
  solarAngleDeg: number;
  zoomDistance: number;
  audioEnabled: boolean;
}

export const DEFAULT_SCENE_SETTINGS: SceneSettings = {
  autoRotate: true,
  showClouds: true,
  showCityLights: true,
  showMoon: true,
  showIss: true,
  solarAngleDeg: 138,
  zoomDistance: 4.5,
  audioEnabled: false,
};

export const MIN_ZOOM_DISTANCE = 2.8;
export const MAX_ZOOM_DISTANCE = 5.8;
