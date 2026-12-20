export type Language = 'en' | 'mr';

export type WeatherMode = 'clear' | 'mist' | 'monsoon';

export type GameMode = 'title' | 'playing' | 'paused';

export type OverlayPanel = 'none' | 'archive' | 'settings' | 'landmark' | 'routes' | 'npc';

export type AscentRouteId = 'steps' | 'trek';

export type CameraView = 'third' | 'first';

export type SurfaceType = 'stone' | 'mud' | 'wet';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type LandmarkId =
  | 'raigad_village'
  | 'chit_darwaja'
  | 'maha_darwaja'
  | 'mena_darwaja'
  | 'palkhi_darwaja'
  | 'rajwada'
  | 'raj_sabha'
  | 'nagarkhana'
  | 'ropeway_point'
  | 'gangasagar'
  | 'shirkai_devi'
  | 'hatti_talav'
  | 'hirkani_buruj'
  | 'bazaar_peth'
  | 'kolimb_lake'
  | 'jagdishwar_temple'
  | 'samadhi'
  | 'takmak_tok'
  | 'wagh_darwaja';

export interface BilingualText {
  en: string;
  mr: string;
}

export interface LandmarkData {
  id: LandmarkId;
  order: number;
  name: BilingualText;
  subtitle: BilingualText;
  period: BilingualText;
  elevationMeters: number;
  /** Real-world WGS84 GPS latitude (North) */
  lat: number;
  /** Real-world WGS84 GPS longitude (East) */
  lng: number;
  x: number;
  z: number;
  triggerRadius: number;
  flatRadius: number;
  description: BilingualText;
  architectureNote: BilingualText;
  category: 'gate' | 'royal' | 'sacred' | 'water' | 'bastion' | 'market';
  /** Spawn point when fast-traveling from the Historical Archive */
  visitX: number;
  visitZ: number;
  visitYaw: number;
}

export interface AchievementData {
  id: string;
  title: BilingualText;
  description: BilingualText;
  requiredLandmarks: LandmarkId[];
}

export interface GameSettings {
  language: Language;
  timeOfDay: number; // 0..24 hours
  weather: WeatherMode;
  graphicsQuality: GraphicsQuality;
  mouseSensitivity: number; // 0.4..2.0
  muted: boolean;
  volume: number; // 0..1
  dynamicCycle: boolean;
}

export interface SaveData {
  version: 1;
  discoveredIds: LandmarkId[];
  unlockedAchievements: string[];
  collectedIds?: string[];
  talkedNpcIds?: string[];
  completedQuestIds?: string[];
  playerX: number;
  playerZ: number;
  playerYaw: number;
  settings: GameSettings;
  savedAt: string;
}

export interface HudSnapshot {
  playerX: number;
  playerY: number;
  playerZ: number;
  lat: number;
  lng: number;
  playerYaw: number;
  cameraYaw: number;
  headingDeg: number;
  altitudeMeters: number;
  isRunning: boolean;
  isCrouching: boolean;
  isClimbing: boolean;
  cameraView: CameraView;
  surfaceType: SurfaceType;
  stamina: number; // 0..100
  waterSips: number; // 0..4
  maxWaterSips: number;
  atRestPoint: boolean;
  restPointNameId: string | null;
  nearWaterRefill: boolean;
  hydrationBoostActive: boolean;
  nearestLandmarkId: LandmarkId | null;
  nearestInfoBoardId: string | null;
  nearestNpcId: string | null;
  nearestDistance: number;
  regionNameId: LandmarkId | null;
}

export interface PathSegment {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  width: number;
}
