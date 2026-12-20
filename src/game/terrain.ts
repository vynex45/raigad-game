import { TREK_ROUTE_WAYPOINTS, distanceToPolyline } from './ascent';
import {
  BASE_ALTITUDE_METERS,
  LAKE_DEFS,
  LANDMARKS,
  PATH_SEGMENTS,
  RAIGAD_GPS_DATUM,
} from './landmarks';
import type { LandmarkData, LandmarkId } from './types';

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Deterministic smooth value noise for Sahyadri ridges and plateau relief */
function hash2(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function noise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uz);
}

export function fbm(x: number, z: number): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 3; i++) {
    value += amp * noise2D(x * freq, z * freq);
    freq *= 2.02;
    amp *= 0.48;
  }
  return value;
}

/** Distance from point (px, pz) to line segment (ax, az)-(bx, bz) */
export function pointToSegmentDistance(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const apx = px - ax;
  const apz = pz - az;
  const abLenSq = abx * abx + abz * abz;
  if (abLenSq < 1e-6) return Math.hypot(apx, apz);
  const t = clamp((apx * abx + apz * abz) / abLenSq, 0, 1);
  const cx = ax + abx * t;
  const cz = az + abz * t;
  return Math.hypot(px - cx, pz - cz);
}

/** True when (x, z) sits on one of the main stone fort pathways or trekking stairways */
export function getPathFactor(x: number, z: number): number {
  let best = 0;
  for (let i = 0; i < PATH_SEGMENTS.length; i++) {
    const s = PATH_SEGMENTS[i];
    const d = pointToSegmentDistance(x, z, s.ax, s.az, s.bx, s.bz);
    const halfW = s.width * 0.5;
    const f = 1 - smoothstep(halfW * 0.65, halfW * 1.45, d);
    if (f > best) best = f;
  }
  return best;
}

/** True when (x, z) sits on the rugged eastern village trekking switchback trail */
export function getTrekPathFactor(x: number, z: number): number {
  if (z < 66 || z > 142) return 0;
  const { dist } = distanceToPolyline(x, z, TREK_ROUTE_WAYPOINTS);
  return 1 - smoothstep(1.8, 4.2, dist);
}

/** True when player is on the southern stone-stepped ascent from Raigad Village to Mena Darwaja */
export function isOnStairway(x: number, z: number): boolean {
  const d = Math.min(
    pointToSegmentDistance(x, z, -24, 154, -24, 120),
    pointToSegmentDistance(x, z, -24, 120, -24, 96),
    pointToSegmentDistance(x, z, -24, 96, -22, 68),
    pointToSegmentDistance(x, z, -22, 68, -18, 42),
  );
  return d < 5.5;
}

/**
 * Pure mathematical heightmap matching Raigad Fort's real satellite plateau:
 * - Downside trekking spur from Chit Darwaja (z=108) up Maha Darwaja (z=68) -> Mena Darwaja (z=42)
 * - Broad central citadel, Gangasagar, Shirkai Devi, Hatti Talav, Bazaar Peth, Jagdishwar & Samadhi
 * - Western spur to Hirkani Buruj, NW spur to Takmak Tok, SE spur to Wagh Darwaja
 * - Three carved reservoir basins (Gangasagar, Hatti Talav, Kolimb Lake)
 */
export function getPlateauHeight(x: number, z: number): number {
  // Core plateau footprint aligned to attached satellite overview
  const coreDist = Math.hypot((x - 18) / 86, (z + 18) / 62);
  const coreMask = 1 - smoothstep(0.84, 1.15, coreDist);

  // Eastern ridge carrying Jagdishwar Temple, Kolimb Lake, and Samadhi
  const eastMask =
    1 - smoothstep(0.82, 1.18, Math.hypot((x - 66) / 38, (z + 32) / 34));

  // Southern Balekilla & Ropeway shelf
  const citadelShelf =
    1 - smoothstep(0.84, 1.16, Math.hypot((x + 12) / 48, (z - 22) / 30));

  // Downside stone-stepped approach ridge (Raigad Village -> Chit Darwaja -> Maha Darwaja -> Mena Darwaja)
  const trekDist = Math.min(
    pointToSegmentDistance(x, z, -24, 162, -24, 138),
    pointToSegmentDistance(x, z, -24, 138, -24, 96),
    pointToSegmentDistance(x, z, -24, 96, -22, 68),
    pointToSegmentDistance(x, z, -22, 68, -18, 42),
  );
  const trekRidge = 1 - smoothstep(10, 26, trekDist);

  // Broad Raigad Village / Pachad road-touch valley floor
  const villageMask = 1 - smoothstep(0.75, 1.25, Math.hypot((x + 18) / 42, (z - 150) / 24));

  // Eastern natural trekking trail spur (Raigad Village Fork -> East Forest Switchbacks -> Maha Darwaja)
  const paywatProj = distanceToPolyline(x, z, TREK_ROUTE_WAYPOINTS);
  const paywatRidge = 1 - smoothstep(7.5, 22, paywatProj.dist);

  // Western spur for Hirkani Buruj (-74, 8)
  const hirkaniDist = pointToSegmentDistance(x, z, -26, 16, -74, 8);
  const hirkaniSpur = 1 - smoothstep(9, 20, hirkaniDist);

  // North-West narrow spur for Takmak Tok (-36, -84)
  const takmakDist = pointToSegmentDistance(x, z, -12, -54, -36, -84);
  const takmakSpur = 1 - smoothstep(7.5, 17, takmakDist);

  // South-East spur for Wagh Darwaja (42, 42)
  const waghDist = pointToSegmentDistance(x, z, 24, 22, 42, 42);
  const waghSpur = 1 - smoothstep(9, 19, waghSpurDist(x, z));

  const groundMask = Math.max(
    coreMask,
    eastMask * 0.96,
    citadelShelf * 0.96,
    trekRidge * 0.94,
    villageMask * 0.96,
    paywatRidge * 0.93,
    hirkaniSpur * 0.94,
    takmakSpur * 0.92,
    waghSpur * 0.92,
  );

  // Organic elevation across the plateau (slightly higher east toward Jagdishwar & Samadhi)
  let h =
    8.6 +
    smoothstep(18, 66, x) * 1.3 +
    (fbm(x * 0.02 + 2.4, z * 0.02 - 1.3) - 0.5) * 1.1;

  // Dramatic continuous climb from Raigad Village Road Touch (z=156 -> y=-18.5) up Chit (z=96 -> y=-7.2) -> Maha (z=68 -> y=0.6) -> Mena (z=42 -> y=5.8)
  if (z > 24) {
    const drop = smoothstep(24, 154, z);
    h -= drop * 27.1;
    // Keep eastern Wagh Darwaja ridge elevated relative to lower foothills
    if (x > 16) {
      const waghLift = smoothstep(16, 40, x) * (1 - smoothstep(48, 72, z));
      h += waghLift * 8.2;
    }
    // Keep western Ropeway shelf near fort level
    if (x < -30 && z < 52) {
      const ropeLift = smoothstep(-28, -42, x) * (1 - smoothstep(42, 58, z));
      h += ropeLift * 4.5;
    }
  }

  // Deep Sahyadri cliff drop-off outside the fort plateau, village valley & ascent ridges
  if (groundMask < 1) {
    const valleyNoise = (fbm(x * 0.015, z * 0.015) - 0.45) * 18;
    const cliffBase = -52 + valleyNoise;
    h = lerp(cliffBase, h, smoothstep(0.06, 0.94, groundMask));
  }

  // Flat comfortable road-touch valley floor around Raigad Village (-24, 150)
  if (villageMask > 0.02) {
    h = lerp(h, -18.5, smoothstep(0.15, 0.85, villageMask) * 0.92);
  }

  // Smooth the historic Stone Steps spine from Village Road Touch (-24,154) up to Citadel (-18,42)
  if (z >= 26 && z <= 160 && trekDist < 10.5) {
    let desiredY = -18.5;
    if (z > 138) {
      desiredY = lerp(-18.5, -15.8, smoothstep(154, 138, z));
    } else if (z > 96) {
      desiredY = lerp(-15.8, -7.2, (138 - z) / (138 - 96));
    } else if (z > 68) {
      desiredY = lerp(-7.2, 0.6, (96 - z) / (96 - 68));
    } else {
      desiredY = lerp(0.6, 8.2, (68 - z) / (68 - 26));
    }
    const f = 1 - smoothstep(3.8, 10.2, trekDist);
    h = lerp(h, desiredY, f * 0.9);
  }

  // Smooth the Eastern Trekking Switchback Trail (Paywat) right along its polyline
  if (z >= 68 && z <= 142 && paywatProj.dist < 10.5 && paywatProj.segIndex >= 1) {
    const wa = TREK_ROUTE_WAYPOINTS[paywatProj.segIndex];
    const wb = TREK_ROUTE_WAYPOINTS[paywatProj.segIndex + 1];
    const elevToWorldY = (e: number) => {
      if (e <= 448) return lerp(-18.5, -7.2, (e - 350) / (448 - 350));
      return lerp(-7.2, 0.6, (e - 448) / (748 - 448));
    };
    const targetTrekY = lerp(elevToWorldY(wa.elevM), elevToWorldY(wb.elevM), paywatProj.t);
    const tf = 1 - smoothstep(3.2, 10.0, paywatProj.dist);
    h = lerp(h, targetTrekY, tf * 0.88);
  }

  // Sculpt dedicated flat terraces for every landmark so architecture sits flush
  for (let i = 0; i < LANDMARKS.length; i++) {
    const lm = LANDMARKS[i];
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < lm.flatRadius + 9) {
      const targetH = getLandmarkGroundTarget(lm.id);
      const blend = 1 - smoothstep(lm.flatRadius * 0.68, lm.flatRadius + 8, d);
      h = lerp(h, targetH, blend);
    }
  }

  // Carve all three water reservoir basins cleanly
  for (let i = 0; i < LAKE_DEFS.length; i++) {
    const lake = LAKE_DEFS[i];
    const dx = (x - lake.x) / (lake.rx * 1.18);
    const dz = (z - lake.z) / (lake.rz * 1.18);
    const d = lake.shape === 'rect' ? Math.max(Math.abs(dx), Math.abs(dz)) : Math.hypot(dx, dz);
    if (d < 1.18) {
      const inner = 1 - smoothstep(0.68, 1.02, d);
      h = lerp(h, lake.bedLevel, inner);
    }
  }

  return h;
}

function waghSpurDist(x: number, z: number): number {
  return pointToSegmentDistance(x, z, 24, 22, 42, 42);
}

export function getLandmarkGroundTarget(id: LandmarkId): number {
  switch (id) {
    case 'raigad_village':
      return -18.5;
    case 'chit_darwaja':
      return -7.2;
    case 'maha_darwaja':
      return 0.6;
    case 'mena_darwaja':
      return 5.8;
    case 'ropeway_point':
      return 7.6;
    case 'palkhi_darwaja':
      return 8.5;
    case 'rajwada':
      return 8.5;
    case 'raj_sabha':
      return 8.5;
    case 'nagarkhana':
      return 8.5;
    case 'gangasagar':
      return 8.6;
    case 'shirkai_devi':
      return 8.7;
    case 'hatti_talav':
      return 8.6;
    case 'hirkani_buruj':
      return 7.9;
    case 'bazaar_peth':
      return 8.9;
    case 'kolimb_lake':
      return 9.1;
    case 'jagdishwar_temple':
      return 9.7;
    case 'samadhi':
      return 9.7;
    case 'takmak_tok':
      return 7.9;
    case 'wagh_darwaja':
      return 7.2;
  }
}

export const GANGASAGAR_WATER_LEVEL = LAKE_DEFS[0].waterLevel;

export function getTerrainHeight(x: number, z: number): number {
  return getPlateauHeight(x, z);
}

/** Approximate terrain normal using finite differences */
export function getTerrainNormal(x: number, z: number): [number, number, number] {
  const e = 0.5;
  const hl = getTerrainHeight(x - e, z);
  const hr = getTerrainHeight(x + e, z);
  const hd = getTerrainHeight(x, z - e);
  const hu = getTerrainHeight(x, z + e);
  const nx = hl - hr;
  const ny = 2 * e;
  const nz = hd - hu;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

/** Prevent player from walking into deep water or falling off lethal Sahyadri cliffs */
export function isWalkable(x: number, z: number): boolean {
  for (let i = 0; i < LAKE_DEFS.length; i++) {
    const lake = LAKE_DEFS[i];
    const dx = (x - lake.x) / lake.walkableBlockRx;
    const dz = (z - lake.z) / lake.walkableBlockRz;
    const d = lake.shape === 'rect' ? Math.max(Math.abs(dx), Math.abs(dz)) : Math.hypot(dx, dz);
    if (d < 0.92) return false;
  }

  const h = getPlateauHeight(x, z);
  // Raigad Village road-touch valley floor sits near y = -18.5; plateau sits around y = 6..11
  if (h < -21.5) return false;
  return true;
}

export function resolvePlayerPosition(
  prevX: number,
  prevZ: number,
  nextX: number,
  nextZ: number,
): { x: number; z: number; blocked: boolean } {
  const clampedX = clamp(nextX, -88, 96);
  const clampedZ = clamp(nextZ, -92, 160);

  if (isWalkable(clampedX, clampedZ)) {
    return { x: clampedX, z: clampedZ, blocked: false };
  }
  if (isWalkable(clampedX, prevZ)) {
    return { x: clampedX, z: prevZ, blocked: true };
  }
  if (isWalkable(prevX, clampedZ)) {
    return { x: prevX, z: clampedZ, blocked: true };
  }
  return { x: prevX, z: prevZ, blocked: true };
}

export function getNearestLandmark(
  x: number,
  z: number,
  withinTriggerOnly = false,
): { landmark: LandmarkData | null; distance: number } {
  let best: LandmarkData | null = null;
  let bestDist = Infinity;
  for (let i = 0; i < LANDMARKS.length; i++) {
    const lm = LANDMARKS[i];
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < bestDist) {
      if (!withinTriggerOnly || d <= lm.triggerRadius) {
        best = lm;
        bestDist = d;
      }
    }
  }
  return { landmark: best, distance: bestDist };
}

/** Convert Three.js world position to real-world WGS84 GPS coordinates anchored at Meghadambari */
export function worldToLatLng(x: number, z: number): { lat: number; lng: number } {
  const lat = RAIGAD_GPS_DATUM.lat - (z - RAIGAD_GPS_DATUM.worldZ) * RAIGAD_GPS_DATUM.latPerUnit;
  const lng = RAIGAD_GPS_DATUM.lng + (x - RAIGAD_GPS_DATUM.worldX) * RAIGAD_GPS_DATUM.lngPerUnit;
  return { lat, lng };
}

export function formatCoords(lat: number, lng: number): string {
  return `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`;
}

/** Convert Three.js yaw (0 = facing -Z North, increasing CCW) to compass degrees [0, 360) */
export function getCompassHeadingDeg(yaw: number): number {
  const deg = ((-yaw * 180) / Math.PI) % 360;
  return (deg + 360) % 360;
}

/** Bearing in degrees clockwise from North (-Z) from player to target point */
export function getBearingDeg(fromX: number, fromZ: number, toX: number, toZ: number): number {
  const dx = toX - fromX;
  const dz = toZ - fromZ;
  const angleRad = Math.atan2(dx, -dz);
  return (((angleRad * 180) / Math.PI) % 360 + 360) % 360;
}

/** World coordinate -> normalized [0..1] minimap coordinate matching full satellite footprint + village road touch */
export const MINIMAP_BOUNDS = {
  minX: -94,
  maxX: 102,
  minZ: -98,
  maxZ: 168,
};

export function worldToMinimap(x: number, z: number): { u: number; v: number } {
  const u = (x - MINIMAP_BOUNDS.minX) / (MINIMAP_BOUNDS.maxX - MINIMAP_BOUNDS.minX);
  const v = (z - MINIMAP_BOUNDS.minZ) / (MINIMAP_BOUNDS.maxZ - MINIMAP_BOUNDS.minZ);
  return { u: clamp(u, 0, 1), v: clamp(v, 0, 1) };
}

export function getElevationMeters(worldY: number): number {
  // Real-world calibrated mapping:
  //   y = -18.5 (Raigad Village Road Touch) -> 350m
  //   y = -7.2  (Chit Darwaja)              -> 448m
  //   y =  0.6  (Maha Darwaja)              -> 748m
  //   y =  8.5  (Raj Sabha / Citadel)       -> 820m
  if (worldY <= -18.5) {
    return 350;
  }
  if (worldY < -7.2) {
    return Math.round(lerp(350, 448, (worldY + 18.5) / 11.3));
  }
  if (worldY < 0.6) {
    return Math.round(lerp(448, 748, (worldY + 7.2) / 7.8));
  }
  if (worldY < 8.5) {
    return Math.round(lerp(748, 820, (worldY - 0.6) / 7.9));
  }
  return Math.round(BASE_ALTITUDE_METERS + worldY);
}
