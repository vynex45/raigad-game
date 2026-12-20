import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ASCENT_ROUTES,
  STEPS_ROUTE_WAYPOINTS,
  TREK_ROUTE_WAYPOINTS,
  computeAscentProgress,
  detectClosestRoute,
} from './ascent';
import {
  COLLECTIBLES,
  INFO_BOARDS,
  REST_POINTS,
  findCollectiblePickup,
  findNearestInfoBoard,
  findNearestRestPoint,
  resolveSurfaceType,
  updateStaminaState,
} from './gameplay';
import { ACHIEVEMENTS, LAKE_DEFS, LANDMARKS, RAIGAD_SPAWN } from './landmarks';
import { formatTimeClock, getStrings } from './localization';
import { FORT_NPCS, findNearestNpc } from './npcs';
import { PILGRIMAGE_QUESTS, evaluateQuestProgress } from './quests';
import {
  createDefaultSave,
  evaluateAchievements,
  getCompletionPercent,
  getNextUndiscoveredLandmark,
  parseSaveData,
  recordLandmarkDiscovery,
} from './progression';
import {
  formatCoords,
  getBearingDeg,
  getCompassHeadingDeg,
  getElevationMeters,
  getNearestLandmark,
  getTerrainHeight,
  isWalkable,
  resolvePlayerPosition,
  worldToLatLng,
  worldToMinimap,
} from './terrain';

test('all 19 real Raigad landmarks exist with valid GPS coords and Marathi/English copy', () => {
  assert.equal(LANDMARKS.length, 19);
  const ids = new Set<string>();
  for (const lm of LANDMARKS) {
    assert.ok(!ids.has(lm.id), `duplicate landmark id ${lm.id}`);
    ids.add(lm.id);
    assert.ok(lm.name.en.trim().length > 0);
    assert.ok(lm.name.mr.trim().length > 0);
    assert.ok(lm.description.en.trim().length > 20);
    assert.ok(lm.description.mr.trim().length > 20);
    assert.ok(lm.architectureNote.en.trim().length > 10);
    assert.ok(lm.architectureNote.mr.trim().length > 10);
    assert.ok(lm.lat > 18.22 && lm.lat < 18.25, `lat out of Raigad range for ${lm.id}: ${lm.lat}`);
    assert.ok(lm.lng > 73.43 && lm.lng < 73.45, `lng out of Raigad range for ${lm.id}: ${lm.lng}`);
    assert.ok(isWalkable(lm.visitX, lm.visitZ), `visit point for ${lm.id} must be walkable`);
  }
});

test('localization tables share identical keys across English and Marathi', () => {
  const enKeys = Object.keys(getStrings('en')).sort();
  const mrKeys = Object.keys(getStrings('mr')).sort();
  assert.deepEqual(enKeys, mrKeys);
  for (const key of enKeys) {
    assert.ok(getStrings('mr')[key as keyof ReturnType<typeof getStrings>].length > 0);
  }
});

test('spawn starts down at Raigad Village road touch below Chit Darwaja and Maha Darwaja', () => {
  assert.ok(isWalkable(RAIGAD_SPAWN.x, RAIGAD_SPAWN.z));
  const hSpawn = getTerrainHeight(RAIGAD_SPAWN.x, RAIGAD_SPAWN.z);
  const village = LANDMARKS.find((l) => l.id === 'raigad_village')!;
  const chit = LANDMARKS.find((l) => l.id === 'chit_darwaja')!;
  const maha = LANDMARKS.find((l) => l.id === 'maha_darwaja')!;
  const hChit = getTerrainHeight(chit.x, chit.z);
  const hMaha = getTerrainHeight(maha.x, maha.z);

  assert.ok(hSpawn < hChit, `expected village spawn (${hSpawn}) below Chit Darwaja (${hChit})`);
  assert.ok(hChit < hMaha, `expected Chit Darwaja (${hChit}) below Maha Darwaja (${hMaha})`);
  assert.equal(getElevationMeters(hSpawn), 350);

  const bearing = getBearingDeg(RAIGAD_SPAWN.x, RAIGAD_SPAWN.z, village.x, village.z);
  assert.ok(Math.abs(bearing) < 2 || Math.abs(bearing - 360) < 2, `expected North bearing, got ${bearing}`);
});

test('both ascent routes start at Raigad Village, remain walkable, and reach Maha Darwaja', () => {
  assert.equal(STEPS_ROUTE_WAYPOINTS[0].x, RAIGAD_SPAWN.x);
  assert.equal(STEPS_ROUTE_WAYPOINTS[0].z, RAIGAD_SPAWN.z);
  assert.equal(TREK_ROUTE_WAYPOINTS[0].x, RAIGAD_SPAWN.x);
  assert.equal(TREK_ROUTE_WAYPOINTS[0].z, RAIGAD_SPAWN.z);

  for (const pt of STEPS_ROUTE_WAYPOINTS) {
    assert.ok(isWalkable(pt.x, pt.z), `steps waypoint (${pt.x}, ${pt.z}) must be walkable`);
  }
  for (const pt of TREK_ROUTE_WAYPOINTS) {
    assert.ok(isWalkable(pt.x, pt.z), `trek waypoint (${pt.x}, ${pt.z}) must be walkable`);
  }

  // Step analysis progress checks
  const baseSteps = computeAscentProgress(-24, 152, 'steps');
  assert.equal(baseSteps.currentStep, 0);
  assert.equal(baseSteps.elevationM, 350);

  const chitSteps = computeAscentProgress(-24, 96, 'steps');
  assert.equal(chitSteps.currentStep, 520);
  assert.equal(chitSteps.elevationM, 448);

  const mahaSteps = computeAscentProgress(-22, 68, 'steps');
  assert.equal(mahaSteps.currentStep, ASCENT_ROUTES.steps.totalSteps);
  assert.equal(mahaSteps.reachedMahaDarwaja, true);

  // Trekking trail detection & projection
  assert.equal(detectClosestRoute(10, 118), 'trek');
  assert.equal(detectClosestRoute(-24, 108), 'steps');
  const midTrek = computeAscentProgress(10, 118, 'trek');
  assert.equal(midTrek.distanceM, 540);
  assert.equal(midTrek.totalSteps, 0);
});

test('real satellite geography matches compass orientation relative to Meghadambari', () => {
  const rs = LANDMARKS.find((l) => l.id === 'raj_sabha')!;
  const nagar = LANDMARKS.find((l) => l.id === 'nagarkhana')!;
  const ganga = LANDMARKS.find((l) => l.id === 'gangasagar')!;
  const shirkai = LANDMARKS.find((l) => l.id === 'shirkai_devi')!;
  const hatti = LANDMARKS.find((l) => l.id === 'hatti_talav')!;
  const hirkani = LANDMARKS.find((l) => l.id === 'hirkani_buruj')!;
  const samadhi = LANDMARKS.find((l) => l.id === 'samadhi')!;

  assert.ok(nagar.x > rs.x, 'Nagarkhana must lie East of Meghadambari');
  assert.ok(ganga.z < rs.z, 'Gangasagar Lake must lie North of Meghadambari');
  assert.ok(shirkai.z < ganga.z, 'Shirkai Devi must lie North of Gangasagar Lake');
  assert.ok(hatti.z < shirkai.z, 'Hatti Talav must lie North of Shirkai Devi');
  assert.ok(hirkani.x < rs.x, 'Hirkani Buruj must lie far West of citadel');
  assert.ok(samadhi.x > nagar.x, 'Samadhi must lie East of Nagarkhana');
});

test('all three lakes block deep water while keeping their banks walkable', () => {
  for (const lake of LAKE_DEFS) {
    assert.equal(isWalkable(lake.x, lake.z), false, `${lake.id} center must block walking`);
    const lm = LANDMARKS.find((l) => l.id === lake.id)!;
    assert.equal(isWalkable(lm.visitX, lm.visitZ), true, `${lake.id} shore visit point must be walkable`);
    const clamped = resolvePlayerPosition(lm.visitX, lm.visitZ, lake.x, lake.z);
    assert.equal(clamped.blocked, true);
    assert.ok(isWalkable(clamped.x, clamped.z));
  }
});

test('landmark discovery tracks achievements and persists cleanly via JSON', () => {
  let save = createDefaultSave();
  assert.equal(getCompletionPercent(save.discoveredIds), 0);

  save = recordLandmarkDiscovery(save, 'raigad_village').nextSave;
  save = recordLandmarkDiscovery(save, 'chit_darwaja').nextSave;
  save = recordLandmarkDiscovery(save, 'maha_darwaja').nextSave;
  const res3 = recordLandmarkDiscovery(save, 'mena_darwaja');
  assert.ok(res3.newAchievementIds.includes('gatekeeper'));
  save = res3.nextSave;

  // Discover all 19
  for (const lm of LANDMARKS) {
    save = recordLandmarkDiscovery(save, lm.id).nextSave;
  }
  assert.equal(getCompletionPercent(save.discoveredIds), 100);
  assert.equal(evaluateAchievements(save.discoveredIds).length, ACHIEVEMENTS.length);

  const parsed = parseSaveData(JSON.stringify(save));
  assert.ok(parsed);
  assert.equal(parsed!.discoveredIds.length, 19);
  assert.equal(parseSaveData('{invalid json'), null);
});

test('GPS projection, compass, minimap bounds, and guided pilgrimage order work accurately', () => {
  const gps = worldToLatLng(0, 4);
  assert.ok(Math.abs(gps.lat - 18.2347) < 0.0005);
  assert.ok(Math.abs(gps.lng - 73.4408) < 0.0005);
  assert.equal(formatCoords(18.2347, 73.4408), '18.2347° N, 73.4408° E');

  assert.equal(getCompassHeadingDeg(0), 0);
  assert.equal(Math.round(getCompassHeadingDeg(-Math.PI / 2)), 90);
  assert.equal(formatTimeClock(7.5), '07:30');

  const near = getNearestLandmark(-24, 98, true);
  assert.equal(near.landmark?.id, 'chit_darwaja');

  const uv = worldToMinimap(0, 4);
  assert.ok(uv.u > 0.3 && uv.u < 0.7);
  assert.ok(uv.v > 0.2 && uv.v < 0.7);

  assert.equal(getNextUndiscoveredLandmark([])?.id, 'raigad_village');
  assert.equal(getNextUndiscoveredLandmark(['raigad_village'])?.id, 'chit_darwaja');
  assert.equal(getNextUndiscoveredLandmark(['raigad_village', 'chit_darwaja'])?.id, 'maha_darwaja');
  assert.equal(getNextUndiscoveredLandmark(LANDMARKS.map((l) => l.id)), null);
});

test('Step 3 stamina, hydration boost, rest points, and footstep surfaces behave deterministically', () => {
  // Running on stairs drains stamina faster than standing at a rest point recovers it
  const climbing = updateStaminaState({
    stamina: 80,
    hydrationBoostTimer: 0,
    isMoving: true,
    isRunning: true,
    isClimbing: true,
    isCrouching: false,
    isAtRestPoint: false,
    dt: 0.25,
  });
  assert.ok(climbing.stamina < 80);

  const hydratedClimb = updateStaminaState({
    stamina: 80,
    hydrationBoostTimer: 8,
    isMoving: true,
    isRunning: true,
    isClimbing: true,
    isCrouching: false,
    isAtRestPoint: false,
    dt: 0.25,
  });
  assert.ok(hydratedClimb.stamina > climbing.stamina);

  const resting = updateStaminaState({
    stamina: 40,
    hydrationBoostTimer: 0,
    isMoving: false,
    isRunning: false,
    isClimbing: false,
    isCrouching: false,
    isAtRestPoint: true,
    dt: 0.25,
  });
  assert.ok(resting.stamina > 48);

  // Surface type mapping: monsoon -> wet, stairs/path -> stone, off-path -> mud
  assert.equal(resolveSurfaceType(true, 0.9, 'monsoon', 20), 'wet');
  assert.equal(resolveSurfaceType(false, 0.0, 'clear', 1.5), 'wet');
  assert.equal(resolveSurfaceType(true, 0.2, 'clear', 20), 'stone');
  assert.equal(resolveSurfaceType(false, 0.8, 'mist', 20), 'stone');
  assert.equal(resolveSurfaceType(false, 0.1, 'clear', 20), 'mud');
});

test('Step 3 collectibles, bilingual info boards, rest points, and collectedIds persistence are valid', () => {
  assert.equal(COLLECTIBLES.length, 8);
  assert.equal(INFO_BOARDS.length, 6);
  assert.ok(REST_POINTS.length >= 6);

  for (const c of COLLECTIBLES) {
    assert.ok(c.title.en.length > 0 && c.title.mr.length > 0);
    assert.ok(c.story.en.length > 0 && c.story.mr.length > 0);
  }
  for (const b of INFO_BOARDS) {
    assert.ok(b.title.en.length > 0 && b.title.mr.length > 0);
    assert.ok(b.body.en.length > 0 && b.body.mr.length > 0);
    assert.ok(b.fact.en.length > 0 && b.fact.mr.length > 0);
  }

  assert.equal(findNearestRestPoint(-20, 146)?.hasWaterRefill, true);
  assert.equal(findNearestInfoBoard(-20.0, 150.2)?.id, 'board_village');
  assert.equal(findCollectiblePickup(-17, 138, new Set())?.id, 'hon_village');
  assert.equal(findCollectiblePickup(-17, 138, new Set(['hon_village'])), null);

  const save = createDefaultSave();
  save.collectedIds = ['hon_village', 'seal_raj_sabha'];
  const parsed = parseSaveData(JSON.stringify(save));
  assert.deepEqual(parsed?.collectedIds, ['hon_village', 'seal_raj_sabha']);
});

test('Phase C living fort NPCs have bilingual lore, walkable posts, and nearest lookup', () => {
  assert.equal(FORT_NPCS.length, 10);
  const ids = new Set<string>();
  for (const npc of FORT_NPCS) {
    assert.ok(!ids.has(npc.id), `duplicate npc id ${npc.id}`);
    ids.add(npc.id);
    assert.ok(npc.name.en.length > 0 && npc.name.mr.length > 0);
    assert.ok(npc.title.en.length > 0 && npc.title.mr.length > 0);
    assert.ok(npc.greeting.en.length > 10 && npc.greeting.mr.length > 10);
    assert.ok(npc.lore.en.length > 10 && npc.lore.mr.length > 10);
    assert.ok(isWalkable(npc.x, npc.z), `npc ${npc.id} at (${npc.x}, ${npc.z}) must be walkable`);
  }

  assert.equal(findNearestNpc(-25.8, 148.2)?.id, 'village_elder');
  assert.equal(findNearestNpc(19.2, 6.2)?.soundCue, 'nagara');
  assert.equal(findNearestNpc(-25.4, 75.8)?.soundCue, 'tutari');
  assert.equal(findNearestNpc(52.8, -25.2)?.soundCue, 'bell');
  assert.equal(findNearestNpc(0, 200), null);
});

test('Phase C pilgrimage quests advance deterministically and persist settings/progress', () => {
  assert.equal(PILGRIMAGE_QUESTS.length, 5);
  const q0 = evaluateQuestProgress([], []);
  assert.equal(q0.activeQuest?.id, 'quest_village_call');
  assert.equal(q0.activeObjective?.kind, 'talk');
  assert.equal(q0.completedQuestIds.length, 0);

  const q1 = evaluateQuestProgress(['chit_darwaja'], ['village_elder']);
  assert.deepEqual(q1.completedQuestIds, ['quest_village_call']);
  assert.equal(q1.activeQuest?.id, 'quest_gates_citadel');
  assert.equal(q1.allComplete, false);

  const allLandmarks = LANDMARKS.map((l) => l.id);
  const allNpcs = FORT_NPCS.map((n) => n.id);
  const qAll = evaluateQuestProgress(allLandmarks, allNpcs);
  assert.equal(qAll.completedQuestIds.length, 5);
  assert.equal(qAll.allComplete, true);
  assert.equal(qAll.activeQuest, null);

  const save = createDefaultSave();
  save.settings.graphicsQuality = 'medium';
  save.talkedNpcIds = ['village_elder', 'maha_captain'];
  save.completedQuestIds = ['quest_village_call'];
  const parsed = parseSaveData(JSON.stringify(save));
  assert.equal(parsed?.settings.graphicsQuality, 'medium');
  assert.deepEqual(parsed?.talkedNpcIds, ['village_elder', 'maha_captain']);
  assert.deepEqual(parsed?.completedQuestIds, ['quest_village_call']);
});
