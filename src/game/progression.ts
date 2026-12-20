import { ACHIEVEMENTS, LANDMARKS, RAIGAD_SPAWN } from './landmarks';
import type { GameSettings, LandmarkId, SaveData } from './types';

export const SAVE_STORAGE_KEY = 'raigad_swarajya_save_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  language: 'en',
  timeOfDay: 7.4, // Golden Sahyadri morning mist
  weather: 'mist',
  graphicsQuality: 'high',
  mouseSensitivity: 1.0,
  muted: false,
  volume: 0.7,
  dynamicCycle: false,
};

export function createDefaultSave(settings: GameSettings = DEFAULT_SETTINGS): SaveData {
  return {
    version: 1,
    discoveredIds: [],
    unlockedAchievements: [],
    collectedIds: [],
    talkedNpcIds: [],
    completedQuestIds: [],
    playerX: RAIGAD_SPAWN.x,
    playerZ: RAIGAD_SPAWN.z,
    playerYaw: RAIGAD_SPAWN.yaw,
    settings: { ...settings },
    savedAt: new Date().toISOString(),
  };
}

export function evaluateAchievements(discoveredIds: LandmarkId[]): string[] {
  const set = new Set<LandmarkId>(discoveredIds);
  const unlocked: string[] = [];
  for (let i = 0; i < ACHIEVEMENTS.length; i++) {
    const ach = ACHIEVEMENTS[i];
    if (ach.requiredLandmarks.every((req) => set.has(req))) {
      unlocked.push(ach.id);
    }
  }
  return unlocked;
}

export function recordLandmarkDiscovery(
  save: SaveData,
  landmarkId: LandmarkId,
): {
  nextSave: SaveData;
  newlyDiscovered: boolean;
  newAchievementIds: string[];
} {
  const alreadyHas = save.discoveredIds.includes(landmarkId);
  const discoveredIds = alreadyHas ? save.discoveredIds : [...save.discoveredIds, landmarkId];
  const prevAch = new Set(save.unlockedAchievements);
  const allUnlocked = evaluateAchievements(discoveredIds);
  const newAchievementIds = allUnlocked.filter((id) => !prevAch.has(id));

  const nextSave: SaveData = {
    ...save,
    discoveredIds,
    unlockedAchievements: allUnlocked,
    savedAt: new Date().toISOString(),
  };

  return {
    nextSave,
    newlyDiscovered: !alreadyHas,
    newAchievementIds,
  };
}

export function getCompletionPercent(discoveredIds: LandmarkId[]): number {
  const unique = new Set(discoveredIds);
  return Math.round((unique.size / LANDMARKS.length) * 100);
}

/** Returns the next undiscovered landmark following the historic Raigad pilgrimage order. */
export function getNextUndiscoveredLandmark(discoveredIds: LandmarkId[]) {
  const set = new Set<LandmarkId>(discoveredIds);
  const ordered = [...LANDMARKS].sort((a, b) => a.order - b.order);
  return ordered.find((lm) => !set.has(lm.id)) ?? null;
}

const VALID_LANDMARK_IDS = new Set<string>(LANDMARKS.map((l) => l.id));

export function parseSaveData(raw: string | null): SaveData | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (!parsed || parsed.version !== 1) return null;
    const discoveredIds = Array.isArray(parsed.discoveredIds)
      ? parsed.discoveredIds.filter((id): id is LandmarkId => typeof id === 'string' && VALID_LANDMARK_IDS.has(id))
      : [];
    const unlockedAchievements = evaluateAchievements(discoveredIds);
    const s = parsed.settings;
    const settings: GameSettings = {
      language: s?.language === 'mr' ? 'mr' : 'en',
      timeOfDay: typeof s?.timeOfDay === 'number' && Number.isFinite(s.timeOfDay)
        ? ((s.timeOfDay % 24) + 24) % 24
        : DEFAULT_SETTINGS.timeOfDay,
      weather: s?.weather === 'clear' || s?.weather === 'mist' || s?.weather === 'monsoon'
        ? s.weather
        : DEFAULT_SETTINGS.weather,
      graphicsQuality: s?.graphicsQuality === 'low' || s?.graphicsQuality === 'medium' || s?.graphicsQuality === 'high'
        ? s.graphicsQuality
        : DEFAULT_SETTINGS.graphicsQuality,
      mouseSensitivity: typeof s?.mouseSensitivity === 'number'
        ? Math.min(2.0, Math.max(0.4, s.mouseSensitivity))
        : DEFAULT_SETTINGS.mouseSensitivity,
      muted: Boolean(s?.muted),
      volume: typeof s?.volume === 'number'
        ? Math.min(1, Math.max(0, s.volume))
        : DEFAULT_SETTINGS.volume,
      dynamicCycle: Boolean(s?.dynamicCycle),
    };
    const collectedIds = Array.isArray(parsed.collectedIds)
      ? parsed.collectedIds.filter((id): id is string => typeof id === 'string')
      : [];
    const talkedNpcIds = Array.isArray(parsed.talkedNpcIds)
      ? parsed.talkedNpcIds.filter((id): id is string => typeof id === 'string')
      : [];
    const completedQuestIds = Array.isArray(parsed.completedQuestIds)
      ? parsed.completedQuestIds.filter((id): id is string => typeof id === 'string')
      : [];
    return {
      version: 1,
      discoveredIds: Array.from(new Set(discoveredIds)),
      unlockedAchievements,
      collectedIds: Array.from(new Set(collectedIds)),
      talkedNpcIds: Array.from(new Set(talkedNpcIds)),
      completedQuestIds: Array.from(new Set(completedQuestIds)),
      playerX: typeof parsed.playerX === 'number' && Number.isFinite(parsed.playerX) ? parsed.playerX : RAIGAD_SPAWN.x,
      playerZ: typeof parsed.playerZ === 'number' && Number.isFinite(parsed.playerZ) ? parsed.playerZ : RAIGAD_SPAWN.z,
      playerYaw: typeof parsed.playerYaw === 'number' && Number.isFinite(parsed.playerYaw) ? parsed.playerYaw : RAIGAD_SPAWN.yaw,
      settings,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function loadSaveFromStorage(): SaveData | null {
  try {
    return parseSaveData(window.localStorage.getItem(SAVE_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function writeSaveToStorage(save: SaveData): void {
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearSaveStorage(): void {
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
