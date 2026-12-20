import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Camera, Droplets, Eye, Pause, Route, Settings, User, Volume2, VolumeX } from 'lucide-react';
import { ArchiveModal } from './components/ArchiveModal';
import { Compass } from './components/Compass';
import { EmblemSvg } from './components/EmblemSvg';
import { InfoBoardModal } from './components/InfoBoardModal';
import { LandmarkModal } from './components/LandmarkModal';
import { Minimap } from './components/Minimap';
import { NpcDialogueModal } from './components/NpcDialogueModal';
import { PhotoModeOverlay } from './components/PhotoModeOverlay';
import { RouteAnalysisModal } from './components/RouteAnalysisModal';
import { SettingsModal } from './components/SettingsModal';
import { ASCENT_ROUTES, computeAscentProgress, detectClosestRoute } from './game/ascent';
import { COLLECTIBLES, INFO_BOARDS, type InfoBoardId } from './game/gameplay';
import { ACHIEVEMENTS, LANDMARKS, RAIGAD_SPAWN, getLandmarkById } from './game/landmarks';
import { formatTimeClock, getStrings, getWeatherLabel } from './game/localization';
import { getNpcById, type NpcId } from './game/npcs';
import { PILGRIMAGE_QUESTS, evaluateQuestProgress } from './game/quests';
import { formatCoords } from './game/terrain';
import {
  DEFAULT_SETTINGS,
  clearSaveStorage,
  createDefaultSave,
  getNextUndiscoveredLandmark,
  loadSaveFromStorage,
  recordLandmarkDiscovery,
  writeSaveToStorage,
} from './game/progression';
import type {
  AscentRouteId,
  GameMode,
  GameSettings,
  HudSnapshot,
  LandmarkData,
  LandmarkId,
  OverlayPanel,
  SaveData,
} from './game/types';
import { RaigadEngine } from './world/RaigadEngine';
import { narration } from './world/narration';

const INITIAL_HUD: HudSnapshot = {
  playerX: RAIGAD_SPAWN.x,
  playerY: -18.5,
  playerZ: RAIGAD_SPAWN.z,
  lat: 18.2287,
  lng: 73.4397,
  playerYaw: RAIGAD_SPAWN.yaw,
  cameraYaw: RAIGAD_SPAWN.yaw,
  headingDeg: 0,
  altitudeMeters: 350,
  isRunning: false,
  isCrouching: false,
  isClimbing: true,
  cameraView: 'third',
  surfaceType: 'stone',
  stamina: 100,
  waterSips: 4,
  maxWaterSips: 4,
  atRestPoint: true,
  restPointNameId: 'village_arch',
  nearWaterRefill: true,
  hydrationBoostActive: false,
  nearestLandmarkId: 'raigad_village',
  nearestInfoBoardId: null,
  nearestNpcId: null,
  nearestDistance: 6,
  regionNameId: 'raigad_village',
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RaigadEngine | null>(null);

  const [savedExists, setSavedExists] = useState<boolean>(() => Boolean(loadSaveFromStorage()));
  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveFromStorage() ?? createDefaultSave());
  const [settings, setSettings] = useState<GameSettings>(
    () => loadSaveFromStorage()?.settings ?? DEFAULT_SETTINGS,
  );
  const [mode, setMode] = useState<GameMode>('title');
  const [overlay, setOverlay] = useState<OverlayPanel>('none');
  const [activeLandmarkId, setActiveLandmarkId] = useState<LandmarkId | null>(null);
  const [activeBoardId, setActiveBoardId] = useState<InfoBoardId | null>(null);
  const [activeNpcId, setActiveNpcId] = useState<NpcId | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [toast, setToast] = useState<{ title: string; subtitle: string } | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [photoMode, setPhotoMode] = useState(false);
  const [photoFov, setPhotoFov] = useState(52);
  const [activeRoute, setActiveRoute] = useState<AscentRouteId>('steps');

  const saveRef = useRef(saveData);
  const settingsRef = useRef(settings);
  const modeRef = useRef(mode);
  const overlayRef = useRef(overlay);

  useEffect(() => {
    saveRef.current = saveData;
  }, [saveData]);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);
  useEffect(() => {
    modeRef.current = mode;
    document.body.dataset.state = mode === 'paused' ? 'paused' : mode;
    engineRef.current?.setMode(mode);
    if (mode !== 'playing') {
      setPhotoMode(false);
      narration.stop();
    }
  }, [mode]);
  useEffect(() => {
    overlayRef.current = overlay;
    engineRef.current?.setModalOpen(overlay !== 'none');
    if (overlay !== 'none') {
      setPhotoMode(false);
    }
    if (overlay !== 'landmark') {
      narration.stop();
    }
  }, [overlay]);
  useEffect(() => {
    engineRef.current?.setPhotoMode(photoMode);
    if (photoMode) {
      setPhotoFov(52);
      engineRef.current?.setFov(52);
    }
  }, [photoMode]);

  const showToast = useCallback((title: string, subtitle: string) => {
    setToast({ title, subtitle });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3400);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Mount Three.js engine once cleanly
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const initialSave = loadSaveFromStorage();
    const initialPos = initialSave
      ? { x: initialSave.playerX, z: initialSave.playerZ, yaw: initialSave.playerYaw }
      : RAIGAD_SPAWN;

    const engine = new RaigadEngine(container, initialSave?.settings ?? DEFAULT_SETTINGS, initialPos, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onInteract: (landmarkId) => {
        const lm = getLandmarkById(landmarkId);
        if (!lm) return;
        const prevCompleted = new Set(saveRef.current.completedQuestIds ?? []);
        const result = recordLandmarkDiscovery(saveRef.current, landmarkId);
        const talkedIds = saveRef.current.talkedNpcIds ?? [];
        const qEval = evaluateQuestProgress(result.nextSave.discoveredIds, talkedIds);
        const newlyDoneQuest = qEval.completedQuestIds.find((id) => !prevCompleted.has(id));
        const pos = engineRef.current?.getPlayerTransform();
        const persisted: SaveData = {
          ...result.nextSave,
          talkedNpcIds: talkedIds,
          completedQuestIds: qEval.completedQuestIds,
          playerX: pos?.x ?? result.nextSave.playerX,
          playerZ: pos?.z ?? result.nextSave.playerZ,
          playerYaw: pos?.yaw ?? result.nextSave.playerYaw,
          settings: settingsRef.current,
        };
        setSaveData(persisted);
        setSavedExists(true);
        writeSaveToStorage(persisted);
        engineRef.current?.setDiscoveredIds(persisted.discoveredIds);

        const lang = settingsRef.current.language;
        const s = getStrings(lang);
        if (newlyDoneQuest) {
          const ch = PILGRIMAGE_QUESTS.find((q) => q.id === newlyDoneQuest);
          if (ch && ch.completionCue !== 'none') {
            engineRef.current?.playNpcSound(ch.completionCue);
          } else {
            engineRef.current?.playDiscoverySound();
          }
          if (ch) showToast(s.questCompleteToast, ch.title[lang]);
        } else {
          engineRef.current?.playDiscoverySound();
          if (result.newAchievementIds.length > 0) {
            const ach = ACHIEVEMENTS.find((a) => a.id === result.newAchievementIds[0]);
            if (ach) showToast(s.achievementToast, ach.title[lang]);
          } else if (result.newlyDiscovered) {
            showToast(s.discoveredToast, lm.name[lang]);
          }
        }

        setActiveLandmarkId(landmarkId);
        setActiveBoardId(null);
        setActiveNpcId(null);
        setOverlay('landmark');
      },
      onTalkNpc: (npcId) => {
        const npc = getNpcById(npcId);
        if (!npc) return;
        const prevTalked = saveRef.current.talkedNpcIds ?? [];
        const prevCompleted = new Set(saveRef.current.completedQuestIds ?? []);
        const nextTalked = prevTalked.includes(npcId) ? prevTalked : [...prevTalked, npcId];
        const qEval = evaluateQuestProgress(saveRef.current.discoveredIds, nextTalked);
        const newlyDoneQuest = qEval.completedQuestIds.find((id) => !prevCompleted.has(id));
        const pos = engineRef.current?.getPlayerTransform();
        const persisted: SaveData = {
          ...saveRef.current,
          talkedNpcIds: nextTalked,
          completedQuestIds: qEval.completedQuestIds,
          playerX: pos?.x ?? saveRef.current.playerX,
          playerZ: pos?.z ?? saveRef.current.playerZ,
          playerYaw: pos?.yaw ?? saveRef.current.playerYaw,
          settings: settingsRef.current,
        };
        setSaveData(persisted);
        setSavedExists(true);
        writeSaveToStorage(persisted);

        const lang = settingsRef.current.language;
        const s = getStrings(lang);
        if (newlyDoneQuest) {
          const ch = PILGRIMAGE_QUESTS.find((q) => q.id === newlyDoneQuest);
          if (ch && ch.completionCue !== 'none') {
            engineRef.current?.playNpcSound(ch.completionCue);
          } else if (npc.soundCue !== 'none') {
            engineRef.current?.playNpcSound(npc.soundCue);
          }
          if (ch) showToast(s.questCompleteToast, ch.title[lang]);
        } else if (npc.soundCue !== 'none') {
          engineRef.current?.playNpcSound(npc.soundCue);
        }

        setActiveNpcId(npcId);
        setActiveBoardId(null);
        setActiveLandmarkId(null);
        setOverlay('npc');
      },
      onReadInfoBoard: (boardId) => {
        setActiveBoardId(boardId);
        setActiveLandmarkId(null);
        setActiveNpcId(null);
        setOverlay('landmark');
      },
      onCollectRelic: (collectibleId) => {
        const def = COLLECTIBLES.find((c) => c.id === collectibleId);
        if (!def) return;
        const prev = saveRef.current.collectedIds ?? [];
        if (prev.includes(collectibleId)) return;
        const nextCollected = [...prev, collectibleId];
        const persisted: SaveData = {
          ...saveRef.current,
          collectedIds: nextCollected,
          settings: settingsRef.current,
        };
        setSaveData(persisted);
        setSavedExists(true);
        writeSaveToStorage(persisted);
        engineRef.current?.setCollectedIds(nextCollected);
        const lang = settingsRef.current.language;
        const s = getStrings(lang);
        showToast(`${s.relicCollectedToast} (${nextCollected.length}/${COLLECTIBLES.length})`, def.title[lang]);
      },
      onWaterRefill: () => {
        const s = getStrings(settingsRef.current.language);
        showToast(s.waterBottleLabel, s.bottleRefilled);
      },
      onWaterEmpty: () => {
        const s = getStrings(settingsRef.current.language);
        showToast(s.waterBottleLabel, s.bottleEmpty);
      },
      onTogglePause: () => {
        if (overlayRef.current !== 'none') {
          setOverlay('none');
          return;
        }
        setMode((prev) => (prev === 'playing' ? 'paused' : 'playing'));
      },
      onTogglePhotoMode: () => {
        if (modeRef.current !== 'playing' || overlayRef.current !== 'none') return;
        setPhotoMode((prev) => !prev);
      },
      onPhotoFovChange: (fov) => {
        setPhotoFov(fov);
      },
      onTimeTick: (hour) => {
        setSettings((prev) => ({ ...prev, timeOfDay: hour }));
      },
      onContextLost: () => {
        setContextLost(true);
      },
    });

    engineRef.current = engine;
    if (initialSave) {
      engine.setDiscoveredIds(initialSave.discoveredIds);
      engine.setCollectedIds(initialSave.collectedIds ?? []);
    }
    engine.setNextLandmarkId(getNextUndiscoveredLandmark(initialSave?.discoveredIds ?? [])?.id ?? null);

    // Honor ?autostart=1 for automated checks and direct entry
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      document.body.dataset.state = 'playing';
      setMode('playing');
      engine.setMode('playing');
    } else {
      document.body.dataset.state = 'title';
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [showToast]);

  // Keep engine synced with settings and discovered landmarks
  useEffect(() => {
    engineRef.current?.updateSettings(settings);
  }, [settings]);

  useEffect(() => {
    engineRef.current?.setDiscoveredIds(saveData.discoveredIds);
    const next = getNextUndiscoveredLandmark(saveData.discoveredIds);
    engineRef.current?.setNextLandmarkId(next?.id ?? null);
    const qEval = evaluateQuestProgress(saveData.discoveredIds, saveData.talkedNpcIds ?? []);
    engineRef.current?.setActiveQuestTargetNpcId(
      qEval.activeObjective?.kind === 'talk' ? qEval.activeObjective.targetId : null,
    );
  }, [saveData.discoveredIds, saveData.talkedNpcIds]);

  const startNewGame = useCallback(() => {
    const fresh = createDefaultSave(settingsRef.current);
    setSaveData(fresh);
    setSavedExists(true);
    writeSaveToStorage(fresh);
    engineRef.current?.setDiscoveredIds([]);
    engineRef.current?.setCollectedIds([]);
    engineRef.current?.setActiveQuestTargetNpcId('village_elder');
    engineRef.current?.teleportTo(RAIGAD_SPAWN.x, RAIGAD_SPAWN.z, RAIGAD_SPAWN.yaw);
    setActiveNpcId(null);
    setOverlay('none');
    setMode('playing');
    document.body.dataset.state = 'playing';
    (document.activeElement as HTMLElement | null)?.blur?.();
  }, []);

  const continueGame = useCallback(() => {
    const loaded = loadSaveFromStorage() ?? saveRef.current;
    setSaveData(loaded);
    engineRef.current?.setDiscoveredIds(loaded.discoveredIds);
    engineRef.current?.setCollectedIds(loaded.collectedIds ?? []);
    engineRef.current?.teleportTo(loaded.playerX, loaded.playerZ, loaded.playerYaw);
    setOverlay('none');
    setMode('playing');
    document.body.dataset.state = 'playing';
    (document.activeElement as HTMLElement | null)?.blur?.();
  }, []);

  const handleSaveProgress = useCallback(() => {
    const pos = engineRef.current?.getPlayerTransform();
    const next: SaveData = {
      ...saveRef.current,
      playerX: pos?.x ?? saveRef.current.playerX,
      playerZ: pos?.z ?? saveRef.current.playerZ,
      playerYaw: pos?.yaw ?? saveRef.current.playerYaw,
      settings: settingsRef.current,
      savedAt: new Date().toISOString(),
    };
    setSaveData(next);
    setSavedExists(true);
    writeSaveToStorage(next);
    showToast(getStrings(settingsRef.current.language).savedNotice, formatTimeClock(next.settings.timeOfDay));
  }, [showToast]);

  const handleSettingsChange = useCallback((next: GameSettings) => {
    setSettings(next);
    const updated: SaveData = { ...saveRef.current, settings: next };
    setSaveData(updated);
    writeSaveToStorage(updated);
  }, []);

  const handleResetProgress = useCallback(() => {
    clearSaveStorage();
    const fresh = createDefaultSave(settingsRef.current);
    setSaveData(fresh);
    setSavedExists(false);
    engineRef.current?.setDiscoveredIds([]);
    engineRef.current?.setCollectedIds([]);
    engineRef.current?.setActiveQuestTargetNpcId('village_elder');
    engineRef.current?.teleportTo(RAIGAD_SPAWN.x, RAIGAD_SPAWN.z, RAIGAD_SPAWN.yaw);
    setActiveNpcId(null);
  }, []);

  const handleVisitLandmark = useCallback((lm: LandmarkData) => {
    engineRef.current?.teleportTo(lm.visitX, lm.visitZ, lm.visitYaw);
    setOverlay('none');
    setMode('playing');
    document.body.dataset.state = 'playing';
  }, []);

  // Title-screen Enter/Space start handshake & global M mute key
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (modeRef.current === 'title' && overlayRef.current === 'none') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startNewGame();
        }
      }
      if (e.key === 'm' || e.key === 'M') {
        handleSettingsChange({ ...settingsRef.current, muted: !settingsRef.current.muted });
      }
      if ((e.key === 'r' || e.key === 'R') && modeRef.current === 'playing' && overlayRef.current === 'none') {
        e.preventDefault();
        setOverlay('routes');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [startNewGame, handleSettingsChange]);

  const handleStartRoute = useCallback(
    (routeId: AscentRouteId) => {
      setActiveRoute(routeId);
      const route = ASCENT_ROUTES[routeId];
      // Both routes begin down at Raigad Village Road Touch (-24, 152)
      const yaw = routeId === 'trek' ? -0.22 : route.spawnYaw;
      engineRef.current?.teleportTo(route.spawnX, route.spawnZ, yaw);
      setOverlay('none');
      setMode('playing');
      document.body.dataset.state = 'playing';
      showToast(route.name[settingsRef.current.language], route.startPoint[settingsRef.current.language]);
      (document.activeElement as HTMLElement | null)?.blur?.();
    },
    [showToast],
  );

  const handlePhotoFovChange = useCallback((fov: number) => {
    setPhotoFov(fov);
    engineRef.current?.setFov(fov);
  }, []);

  const handleCapturePhoto = useCallback(() => {
    const dataUrl = engineRef.current?.captureScreenshot();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `raigad-fort-${formatTimeClock(settingsRef.current.timeOfDay).replace(':', '')}.png`;
    link.click();
  }, []);

  const s = getStrings(settings.language);
  const activeLandmark = getLandmarkById(activeLandmarkId);
  const activeBoard = INFO_BOARDS.find((b) => b.id === activeBoardId) ?? null;
  const activeNpc = getNpcById(activeNpcId) ?? null;
  const nearLandmark = getLandmarkById(hud.nearestLandmarkId);
  const nearBoard = INFO_BOARDS.find((b) => b.id === hud.nearestInfoBoardId) ?? null;
  const nearNpc = getNpcById(hud.nearestNpcId) ?? null;
  const collectedCount = saveData.collectedIds?.length ?? 0;
  const questEval = evaluateQuestProgress(saveData.discoveredIds, saveData.talkedNpcIds ?? []);
  const regionLandmark = getLandmarkById(hud.regionNameId);
  const nextLandmark = getNextUndiscoveredLandmark(saveData.discoveredIds);
  const nextLandmarkDist = nextLandmark
    ? Math.round(Math.hypot(nextLandmark.visitX - hud.playerX, nextLandmark.visitZ - hud.playerZ))
    : 0;
  const detectedRoute = hud.playerZ > 64 ? detectClosestRoute(hud.playerX, hud.playerZ) : activeRoute;
  const effectiveRoute: AscentRouteId =
    hud.playerZ < 134 && detectedRoute === 'trek' ? 'trek' : activeRoute;
  const ascentProgress = computeAscentProgress(hud.playerX, hud.playerZ, effectiveRoute);

  return (
    <div
      className={`relative w-screen h-screen overflow-hidden bg-[#0d0e11] text-[#f2ede4] ${
        settings.language === 'mr' ? 'lang-mr' : ''
      }`}
    >
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full" />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d0e11]/95 text-center p-6">
          <div className="space-y-2 max-w-md">
            <h1 className="font-display-auto text-2xl">{s.gameTitle}</h1>
            <p className="text-sm text-[#d4c4a8]">WebGL rendering context paused. Please reload to resume exploration.</p>
          </div>
        </div>
      )}

      {/* ==================== TITLE SCREEN ==================== */}
      {mode === 'title' && (
        <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-6 sm:p-12">
          {/* Asymmetric left contrast scrim leaving the 3D Maha Darwaja showcase clear on right/center */}
          <div
            className="fixed inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(100deg, rgba(11,13,17,0.86) 0%, rgba(11,13,17,0.52) 38%, rgba(11,13,17,0.12) 70%, rgba(11,13,17,0.28) 100%)',
            }}
          />

          {/* Top language toggle */}
          <div className="relative z-10 flex items-center justify-end pointer-events-auto">
            <div className="inline-flex border border-[#f2ede4]/25 bg-[#0d0e11]/70">
              <button
                type="button"
                onClick={() => handleSettingsChange({ ...settings, language: 'en' })}
                className={`px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  settings.language === 'en'
                    ? 'bg-[#c99d4a] text-[#0d0e11]'
                    : 'text-[#d4c4a8] hover:text-[#f2ede4]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => handleSettingsChange({ ...settings, language: 'mr' })}
                className={`px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  settings.language === 'mr'
                    ? 'bg-[#c99d4a] text-[#0d0e11]'
                    : 'text-[#d4c4a8] hover:text-[#f2ede4]'
                }`}
              >
                मराठी
              </button>
            </div>
          </div>

          {/* Left-third Title Lockup & Menu Actions */}
          <div className="relative z-10 max-w-md space-y-8 my-auto pointer-events-auto">
            <div className="space-y-3">
              <EmblemSvg className="w-14 h-14" />
              <h1
                className="font-display-auto text-5xl sm:text-7xl font-bold tracking-[0.08em] text-[#f2ede4] leading-none"
                style={{ textShadow: '0 4px 24px rgba(0,0,0,0.65)' }}
              >
                {s.gameTitle}
              </h1>
              <p
                className="font-display-auto text-lg sm:text-xl text-[#d4c4a8] tracking-[0.14em]"
                style={{ textShadow: '0 2px 12px rgba(0,0,0,0.75)' }}
              >
                {s.gameSubtitle}
              </p>
            </div>

            <nav className="flex flex-col items-start gap-3" aria-label="Main menu">
              <button
                type="button"
                data-start="true"
                onClick={startNewGame}
                className="min-w-[220px] px-7 py-3 text-sm font-semibold tracking-wider bg-[#d96b27] text-[#f2ede4] hover:bg-[#eb8238] transition-colors text-left cursor-pointer shadow-lg"
              >
                {savedExists ? s.exploreRaigad : s.newGame}
              </button>

              {savedExists && (
                <button
                  type="button"
                  onClick={continueGame}
                  className="min-w-[220px] px-7 py-2.5 text-sm font-medium text-[#f2ede4] border border-[#c99d4a]/50 hover:border-[#eb8238] hover:bg-[#15171c]/80 transition-colors text-left cursor-pointer"
                  style={{ backgroundColor: 'rgba(13,14,17,0.55)' }}
                >
                  {s.continueGame}
                </button>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => handleStartRoute('steps')}
                  className="px-3.5 py-1.5 text-xs font-medium border border-[#ffd275]/55 text-[#ffd275] hover:bg-[#ffd275]/15 transition-colors cursor-pointer whitespace-nowrap"
                  style={{ backgroundColor: 'rgba(13,14,17,0.58)' }}
                >
                  {s.stepsRouteLabel} · 1,450
                </button>
                <button
                  type="button"
                  onClick={() => handleStartRoute('trek')}
                  className="px-3.5 py-1.5 text-xs font-medium border border-[#eb8238]/60 text-[#f2ede4] hover:bg-[#eb8238]/20 transition-colors cursor-pointer whitespace-nowrap"
                  style={{ backgroundColor: 'rgba(13,14,17,0.58)' }}
                >
                  {s.trekRouteLabel} · 1.38km
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-2">
                <button
                  type="button"
                  onClick={() => setOverlay('routes')}
                  className="text-sm font-medium text-[#ffd275] hover:text-[#f2ede4] border-b border-transparent hover:border-[#ffd275] pb-0.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {s.routeAnalysis}
                </button>
                <button
                  type="button"
                  onClick={() => setOverlay('archive')}
                  className="text-sm font-medium text-[#d4c4a8] hover:text-[#f2ede4] border-b border-transparent hover:border-[#c99d4a] pb-0.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {s.historicalArchive}
                </button>
                <button
                  type="button"
                  onClick={() => setOverlay('settings')}
                  className="text-sm font-medium text-[#d4c4a8] hover:text-[#f2ede4] border-b border-transparent hover:border-[#c99d4a] pb-0.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {s.settings}
                </button>
              </div>
            </nav>
          </div>

          {/* Flat quiet control hint line along bottom safe margin */}
          <div className="relative z-10 text-xs text-[#d4c4a8]/85 tracking-wide">
            {s.controlHint}
          </div>
        </div>
      )}

      {/* ==================== PLAYING HUD ==================== */}
      {mode === 'playing' && !photoMode && (
        <div className="fixed inset-0 z-10 pointer-events-none">
          {/* Top-Left: Subtle contrast scrim + Location, Discovery Counter & Next Pilgrimage Stop */}
          <div
            className="fixed top-0 left-0 w-[560px] h-40 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse at top left, rgba(10,11,14,0.72) 0%, rgba(10,11,14,0.34) 45%, transparent 76%)' }}
          />
          <div className="fixed top-5 left-5 space-y-1">
            <div
              className="font-display-auto text-lg sm:text-xl font-semibold text-[#f2ede4] tracking-wide"
              style={{ textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}
            >
              {regionLandmark ? regionLandmark.name[settings.language] : s.phaseLabel}
            </div>
            <div
              className="flex flex-wrap items-center gap-2 text-xs text-[#d4c4a8] tabular-nums"
              style={{ textShadow: '0 1px 6px rgba(0,0,0,0.95)' }}
            >
              <span>
                {saveData.discoveredIds.length}/{LANDMARKS.length} {s.landmarks}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#ffd275]">
                {collectedCount}/{COLLECTIBLES.length} {s.relicsLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {hud.altitudeMeters}{s.metersShort}
              </span>
              <span aria-hidden="true">·</span>
              <span>{formatCoords(hud.lat, hud.lng)}</span>
              <span aria-hidden="true">·</span>
              <span>{getWeatherLabel(settings.weather, settings.language)}</span>
              {hud.isCrouching && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#eb8238]">{s.crouching}</span>
                </>
              )}
            </div>
            <div
              className="text-xs text-[#ffd275] tabular-nums"
              style={{ textShadow: '0 1px 6px rgba(0,0,0,0.95)' }}
            >
              {nextLandmark
                ? `${s.nextStopLabel}: ${nextLandmark.name[settings.language]} · ${nextLandmarkDist}${s.metersShort}`
                : s.pilgrimageComplete}
            </div>
            {hud.playerZ > 64 && (
              <div
                className="text-[11px] text-[#f2ede4]/92 tabular-nums"
                style={{ textShadow: '0 1px 6px rgba(0,0,0,0.95)' }}
              >
                {effectiveRoute === 'steps'
                  ? `${s.stepsRouteLabel}: ${s.stepLabel} ${ascentProgress.currentStep.toLocaleString()}/${ascentProgress.totalSteps.toLocaleString()} · ${ascentProgress.stage.title[settings.language]} · ${ascentProgress.gradePct}% ${s.gradeLabel}`
                  : `${s.trekRouteLabel}: ${ascentProgress.distanceM.toLocaleString()}/${ascentProgress.totalDistanceM.toLocaleString()}${s.metersShort} · ${ascentProgress.stage.title[settings.language]} · ${ascentProgress.gradePct}% ${s.gradeLabel}`}
              </div>
            )}
            {/* Compact Guided Historical Pilgrimage Quest Tracker */}
            <div
              className="mt-2 max-w-[330px] border border-[#c99d4a]/45 px-3 py-1.5 space-y-0.5"
              style={{ backgroundColor: 'rgba(13, 14, 17, 0.78)' }}
            >
              <div className="flex items-center justify-between gap-2 text-[10px] tracking-wider uppercase text-[#c99d4a]">
                <span>{s.questHeading}</span>
                <span className="tabular-nums text-[#ffd275]">
                  {questEval.completedQuestIds.length}/{PILGRIMAGE_QUESTS.length} {s.chapterProgressLabel}
                </span>
              </div>
              {questEval.activeQuest ? (
                <>
                  <div className="text-xs font-medium text-[#f2ede4] leading-snug">
                    {questEval.activeQuest.title[settings.language]}
                  </div>
                  {questEval.activeObjective && (
                    <div className="text-[11px] text-[#d4c4a8] leading-snug">
                      • {questEval.activeObjective.label[settings.language]}
                    </div>
                  )}
                </>
              ) : (
                <div className="text-xs text-[#8bbf72]">{s.allQuestsDone}</div>
              )}
            </div>
          </div>

          {/* Top-Center: Minimal Compass with subtle sky/arch contrast scrim */}
          <div
            className="hidden md:block fixed top-0 left-1/2 -translate-x-1/2 w-[520px] h-20 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse at top, rgba(10,11,14,0.52) 0%, transparent 72%)' }}
          />
          <div className="hidden md:flex fixed top-4 left-1/2 -translate-x-1/2 justify-center">
            <Compass
              headingDeg={hud.headingDeg}
              playerX={hud.playerX}
              playerZ={hud.playerZ}
              discoveredIds={saveData.discoveredIds}
              nextLandmarkId={nextLandmark?.id ?? null}
              language={settings.language}
            />
          </div>

          {/* Top-Right: Utility Icon Buttons + Live Minimap */}
          <div className="fixed top-5 right-5 flex flex-col items-end gap-3">
            <div className="flex items-center gap-1.5 pointer-events-auto">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.toggleCameraView();
                }}
                aria-label={s.toggleViewLabel}
                title={hud.cameraView === 'first' ? s.firstPersonLabel : s.thirdPersonLabel}
                className={`w-9 h-9 flex items-center justify-center border transition-colors cursor-pointer ${
                  hud.cameraView === 'first'
                    ? 'border-[#eb8238] text-[#ffd275]'
                    : 'border-[#f2ede4]/25 text-[#f2ede4] hover:border-[#c99d4a]'
                }`}
                style={{ backgroundColor: 'rgba(13,14,17,0.75)' }}
              >
                {hud.cameraView === 'first' ? <Eye className="w-4 h-4" /> : <User className="w-4 h-4" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setOverlay('routes');
                }}
                aria-label={s.routeAnalysis}
                className="w-9 h-9 flex items-center justify-center border border-[#c99d4a]/55 text-[#ffd275] hover:border-[#eb8238] transition-colors cursor-pointer"
                style={{ backgroundColor: 'rgba(13,14,17,0.75)' }}
              >
                <Route className="w-4 h-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setPhotoMode(true);
                }}
                aria-label={s.photoMode}
                className="w-9 h-9 flex items-center justify-center border border-[#f2ede4]/25 text-[#f2ede4] hover:border-[#c99d4a] transition-colors cursor-pointer"
                style={{ backgroundColor: 'rgba(13,14,17,0.75)' }}
              >
                <Camera className="w-4 h-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleSettingsChange({ ...settings, muted: !settings.muted });
                }}
                aria-label={settings.muted ? s.unmute : s.mute}
                className="w-9 h-9 flex items-center justify-center border border-[#f2ede4]/25 text-[#f2ede4] hover:border-[#c99d4a] transition-colors cursor-pointer"
                style={{ backgroundColor: 'rgba(13,14,17,0.75)' }}
              >
                {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setOverlay('archive');
                }}
                aria-label={s.historicalArchive}
                className="w-9 h-9 flex items-center justify-center border border-[#f2ede4]/25 text-[#f2ede4] hover:border-[#c99d4a] transition-colors cursor-pointer"
                style={{ backgroundColor: 'rgba(13,14,17,0.75)' }}
              >
                <BookOpen className="w-4 h-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setOverlay('settings');
                }}
                aria-label={s.settings}
                className="w-9 h-9 flex items-center justify-center border border-[#f2ede4]/25 text-[#f2ede4] hover:border-[#c99d4a] transition-colors cursor-pointer"
                style={{ backgroundColor: 'rgba(13,14,17,0.75)' }}
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setMode('paused');
                }}
                aria-label={s.pauseTitle}
                className="w-9 h-9 flex items-center justify-center border border-[#f2ede4]/25 text-[#f2ede4] hover:border-[#c99d4a] transition-colors cursor-pointer"
                style={{ backgroundColor: 'rgba(13,14,17,0.75)' }}
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>

            <div className="hidden sm:block">
              <Minimap
                playerX={hud.playerX}
                playerZ={hud.playerZ}
                cameraYaw={hud.cameraYaw}
                discoveredIds={saveData.discoveredIds}
                nextLandmarkId={nextLandmark?.id ?? null}
              />
            </div>
          </div>

          {/* Center-Bottom: NPC Talk, History Info Board, or Landmark Interaction Prompt */}
          {nearNpc && overlay === 'none' ? (
            <div className="fixed bottom-12 left-1/2 -translate-x-1/2 pointer-events-auto">
              <button
                type="button"
                onClick={() => {
                  const prevTalked = saveRef.current.talkedNpcIds ?? [];
                  const prevCompleted = new Set(saveRef.current.completedQuestIds ?? []);
                  const nextTalked = prevTalked.includes(nearNpc.id) ? prevTalked : [...prevTalked, nearNpc.id];
                  const qEval = evaluateQuestProgress(saveRef.current.discoveredIds, nextTalked);
                  const newlyDoneQuest = qEval.completedQuestIds.find((id) => !prevCompleted.has(id));
                  const pos = engineRef.current?.getPlayerTransform();
                  const persisted: SaveData = {
                    ...saveRef.current,
                    talkedNpcIds: nextTalked,
                    completedQuestIds: qEval.completedQuestIds,
                    playerX: pos?.x ?? saveRef.current.playerX,
                    playerZ: pos?.z ?? saveRef.current.playerZ,
                    playerYaw: pos?.yaw ?? saveRef.current.playerYaw,
                    settings: settingsRef.current,
                  };
                  setSaveData(persisted);
                  setSavedExists(true);
                  writeSaveToStorage(persisted);
                  if (newlyDoneQuest) {
                    const ch = PILGRIMAGE_QUESTS.find((q) => q.id === newlyDoneQuest);
                    if (ch && ch.completionCue !== 'none') engineRef.current?.playNpcSound(ch.completionCue);
                    else if (nearNpc.soundCue !== 'none') engineRef.current?.playNpcSound(nearNpc.soundCue);
                    if (ch) showToast(s.questCompleteToast, ch.title[settings.language]);
                  } else if (nearNpc.soundCue !== 'none') {
                    engineRef.current?.playNpcSound(nearNpc.soundCue);
                  }
                  setActiveNpcId(nearNpc.id);
                  setActiveBoardId(null);
                  setActiveLandmarkId(null);
                  setOverlay('npc');
                }}
                className="inline-flex items-center gap-3 px-5 py-2.5 border border-[#c99d4a] text-[#f2ede4] hover:bg-[#1f222a] transition-colors cursor-pointer shadow-xl"
                style={{ backgroundColor: 'rgba(15, 17, 22, 0.9)' }}
              >
                <span className="inline-flex items-center justify-center w-6 h-6 bg-[#d96b27] text-xs font-bold text-[#f2ede4]">
                  E
                </span>
                <span className="text-sm font-medium whitespace-nowrap">
                  {s.talkPrompt}: {nearNpc.name[settings.language]}
                </span>
              </button>
            </div>
          ) : nearBoard && overlay === 'none' ? (
            <div className="fixed bottom-12 left-1/2 -translate-x-1/2 pointer-events-auto">
              <button
                type="button"
                onClick={() => {
                  setActiveBoardId(nearBoard.id);
                  setActiveLandmarkId(null);
                  setActiveNpcId(null);
                  setOverlay('landmark');
                }}
                className="inline-flex items-center gap-3 px-5 py-2.5 border border-[#c99d4a] text-[#f2ede4] hover:bg-[#1f222a] transition-colors cursor-pointer shadow-xl"
                style={{ backgroundColor: 'rgba(15, 17, 22, 0.9)' }}
              >
                <span className="inline-flex items-center justify-center w-6 h-6 bg-[#d96b27] text-xs font-bold text-[#f2ede4]">
                  E
                </span>
                <span className="text-sm font-medium whitespace-nowrap">
                  {s.readBoardPrompt}: {nearBoard.title[settings.language]}
                </span>
              </button>
            </div>
          ) : nearLandmark && overlay === 'none' ? (
            <div className="fixed bottom-12 left-1/2 -translate-x-1/2 pointer-events-auto">
              <button
                type="button"
                onClick={() => {
                  const lm = nearLandmark;
                  const prevCompleted = new Set(saveRef.current.completedQuestIds ?? []);
                  const result = recordLandmarkDiscovery(saveRef.current, lm.id);
                  const talkedIds = saveRef.current.talkedNpcIds ?? [];
                  const qEval = evaluateQuestProgress(result.nextSave.discoveredIds, talkedIds);
                  const newlyDoneQuest = qEval.completedQuestIds.find((id) => !prevCompleted.has(id));
                  const pos = engineRef.current?.getPlayerTransform();
                  const persisted: SaveData = {
                    ...result.nextSave,
                    talkedNpcIds: talkedIds,
                    completedQuestIds: qEval.completedQuestIds,
                    playerX: pos?.x ?? result.nextSave.playerX,
                    playerZ: pos?.z ?? result.nextSave.playerZ,
                    playerYaw: pos?.yaw ?? result.nextSave.playerYaw,
                    settings: settingsRef.current,
                  };
                  setSaveData(persisted);
                  setSavedExists(true);
                  writeSaveToStorage(persisted);
                  engineRef.current?.setDiscoveredIds(persisted.discoveredIds);
                  if (newlyDoneQuest) {
                    const ch = PILGRIMAGE_QUESTS.find((q) => q.id === newlyDoneQuest);
                    if (ch && ch.completionCue !== 'none') engineRef.current?.playNpcSound(ch.completionCue);
                    else engineRef.current?.playDiscoverySound();
                    if (ch) showToast(s.questCompleteToast, ch.title[settings.language]);
                  } else {
                    engineRef.current?.playDiscoverySound();
                    if (result.newlyDiscovered) {
                      showToast(s.discoveredToast, lm.name[settings.language]);
                    }
                  }
                  setActiveLandmarkId(lm.id);
                  setActiveBoardId(null);
                  setActiveNpcId(null);
                  setOverlay('landmark');
                }}
                className="inline-flex items-center gap-3 px-5 py-2.5 border border-[#c99d4a] text-[#f2ede4] hover:bg-[#1f222a] transition-colors cursor-pointer shadow-xl"
                style={{ backgroundColor: 'rgba(15, 17, 22, 0.9)' }}
              >
                <span className="inline-flex items-center justify-center w-6 h-6 bg-[#d96b27] text-xs font-bold text-[#f2ede4]">
                  E
                </span>
                <span className="text-sm font-medium whitespace-nowrap">
                  {s.inspectPrompt} {nearLandmark.name[settings.language]}
                </span>
              </button>
            </div>
          ) : null}

          {/* Bottom-Left: Compact Stamina Bar & Water Bottle Sip Gauge */}
          <div className="fixed bottom-10 left-5 flex items-end gap-3 pointer-events-auto">
            <div
              className="border border-[#c99d4a]/40 px-3 py-2 w-44 space-y-1.5"
              style={{ backgroundColor: 'rgba(13, 14, 17, 0.78)' }}
            >
              <div className="flex items-center justify-between text-[10px] tracking-wider uppercase tabular-nums">
                <span className={hud.atRestPoint ? 'text-[#8bbf72]' : 'text-[#d4c4a8]'}>
                  {hud.atRestPoint ? s.restingLabel : s.staminaLabel}
                </span>
                <span className="text-[#f2ede4]">{hud.stamina}%</span>
              </div>
              <div className="w-full h-1.5 bg-[#2a2d35] overflow-hidden">
                <div
                  className="h-full transition-all duration-150"
                  style={{
                    width: `${hud.stamina}%`,
                    backgroundColor:
                      hud.stamina < 25 ? '#d94d27' : hud.hydrationBoostActive ? '#5eb8d9' : hud.atRestPoint ? '#8bbf72' : '#eb8238',
                  }}
                />
              </div>
            </div>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                engineRef.current?.drinkWater();
              }}
              aria-label={s.drinkWater}
              className="border border-[#5eb8d9]/50 px-2.5 py-2 flex items-center gap-2 hover:bg-[#1e242c] transition-colors cursor-pointer"
              style={{ backgroundColor: 'rgba(13, 14, 17, 0.78)' }}
            >
              <Droplets className={`w-3.5 h-3.5 ${hud.waterSips > 0 ? 'text-[#7fd0ee]' : 'text-[#6c707a]'}`} />
              <div className="flex items-center gap-0.5">
                {Array.from({ length: hud.maxWaterSips }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`w-1.5 h-3.5 ${idx < hud.waterSips ? 'bg-[#5eb8d9]' : 'bg-[#2a2d35]'}`}
                  />
                ))}
              </div>
              <span className="text-[10px] font-semibold text-[#d4c4a8]">B</span>
            </button>
          </div>

          {/* Subtle bottom-left control reminder with measured scrim */}
          <div
            className="hidden sm:block fixed bottom-0 inset-x-0 h-12 pointer-events-none"
            style={{ background: 'linear-gradient(to top, rgba(10,11,14,0.65), transparent)' }}
          />
          <div
            className="hidden sm:block fixed bottom-3.5 left-5 text-[11px] text-[#f2ede4]/90"
            style={{ textShadow: '0 1px 4px rgba(0,0,0,0.95)' }}
          >
            {s.controlHint}
          </div>
        </div>
      )}

      {/* ==================== PHOTO MODE OVERLAY ==================== */}
      {mode === 'playing' && photoMode && overlay === 'none' && (
        <PhotoModeOverlay
          settings={settings}
          fov={photoFov}
          onChangeSettings={handleSettingsChange}
          onChangeFov={handlePhotoFovChange}
          onCapture={handleCapturePhoto}
          onExit={() => setPhotoMode(false)}
        />
      )}

      {/* ==================== PAUSE MODAL ==================== */}
      {mode === 'paused' && overlay === 'none' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-4 pointer-events-auto"
          style={{ backgroundColor: 'rgba(10, 11, 14, 0.72)' }}
          role="dialog"
          aria-modal="true"
          aria-label={s.pauseTitle}
        >
          <div
            className="w-full max-w-sm border border-[#c99d4a]/45 p-7 space-y-6 shadow-2xl"
            style={{ backgroundColor: '#15171c' }}
          >
            <div className="space-y-1 text-center">
              <h2 className="font-display-auto text-3xl font-semibold text-[#f2ede4]">
                {s.pauseTitle}
              </h2>
              <p className="text-xs text-[#d4c4a8] tabular-nums">
                {saveData.discoveredIds.length}/{LANDMARKS.length} {s.landmarks} · {saveData.unlockedAchievements.length}/{ACHIEVEMENTS.length} {s.achievements}
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setMode('playing')}
                className="w-full py-2.5 text-sm font-semibold bg-[#d96b27] text-[#f2ede4] hover:bg-[#eb8238] transition-colors cursor-pointer"
              >
                {s.resume}
              </button>
              <button
                type="button"
                onClick={handleSaveProgress}
                className="w-full py-2.5 text-sm font-medium border border-[#f2ede4]/20 text-[#f2ede4] hover:border-[#c99d4a] transition-colors cursor-pointer"
              >
                {s.saveProgress}
              </button>
              <button
                type="button"
                onClick={() => setOverlay('archive')}
                className="w-full py-2.5 text-sm font-medium border border-[#f2ede4]/20 text-[#f2ede4] hover:border-[#c99d4a] transition-colors cursor-pointer"
              >
                {s.historicalArchive}
              </button>
              <button
                type="button"
                onClick={() => setOverlay('settings')}
                className="w-full py-2.5 text-sm font-medium border border-[#f2ede4]/20 text-[#f2ede4] hover:border-[#c99d4a] transition-colors cursor-pointer"
              >
                {s.settings}
              </button>
              <button
                type="button"
                onClick={() => {
                  handleSaveProgress();
                  setMode('title');
                }}
                className="w-full py-2 text-xs text-[#d4c4a8] hover:text-[#f2ede4] transition-colors cursor-pointer mt-1"
              >
                {s.returnToTitle}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== OVERLAYS ==================== */}
      {overlay === 'landmark' && activeBoard && (
        <InfoBoardModal
          board={activeBoard}
          language={settings.language}
          onClose={() => {
            setActiveBoardId(null);
            setOverlay('none');
          }}
        />
      )}

      {overlay === 'landmark' && !activeBoard && activeLandmark && (
        <LandmarkModal
          landmark={activeLandmark}
          language={settings.language}
          onClose={() => setOverlay('none')}
        />
      )}

      {overlay === 'npc' && activeNpc && (
        <NpcDialogueModal
          npc={activeNpc}
          language={settings.language}
          onPlaySound={(cue) => engineRef.current?.playNpcSound(cue)}
          onClose={() => {
            setActiveNpcId(null);
            setOverlay('none');
          }}
        />
      )}

      {overlay === 'archive' && (
        <ArchiveModal
          language={settings.language}
          discoveredIds={saveData.discoveredIds}
          unlockedAchievements={saveData.unlockedAchievements}
          canTravel={mode !== 'title' || savedExists}
          onVisitLandmark={handleVisitLandmark}
          onClose={() => setOverlay('none')}
        />
      )}

      {overlay === 'settings' && (
        <SettingsModal
          settings={settings}
          onChange={handleSettingsChange}
          onResetProgress={handleResetProgress}
          onClose={() => setOverlay('none')}
        />
      )}

      {overlay === 'routes' && (
        <RouteAnalysisModal
          language={settings.language}
          activeRoute={activeRoute}
          playerX={hud.playerX}
          playerZ={hud.playerZ}
          onSelectRoute={setActiveRoute}
          onStartRoute={handleStartRoute}
          onClose={() => setOverlay('none')}
        />
      )}

      {/* Subtle corner discovery / achievement toast */}
      {toast && (
        <div
          className="fixed bottom-16 right-5 z-50 border border-[#c99d4a] px-5 py-3 shadow-xl pointer-events-none"
          style={{ backgroundColor: 'rgba(18, 20, 26, 0.94)' }}
          role="status"
        >
          <div className="text-[11px] font-semibold tracking-wider text-[#eb8238]">
            {toast.title}
          </div>
          <div className="font-display-auto text-base text-[#f2ede4]">{toast.subtitle}</div>
        </div>
      )}
    </div>
  );
}
