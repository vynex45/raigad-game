import * as THREE from 'three';
import type { LakeDef } from '../game/landmarks';
import { getTerrainHeight } from '../game/terrain';
import type { RaigadMaterials } from './textures';
import type { AnimatedFlag, TorchFlame } from './geometry';

function makeLocalFlag(
  mats: RaigadMaterials,
  poleH: number,
  flagLen: number,
  flags: AnimatedFlag[],
  phase: number,
): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, poleH, 8), mats.teakWood);
  pole.position.y = poleH / 2;
  g.add(pole);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), mats.brass);
  finial.position.y = poleH + 0.08;
  g.add(finial);

  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(flagLen, -0.2);
  shape.lineTo(flagLen * 0.65, -0.78);
  shape.lineTo(flagLen * 0.94, -1.35);
  shape.lineTo(0, -1.65);
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape, 8);
  const basePositions = new Float32Array(geo.attributes.position.array);
  const mesh = new THREE.Mesh(geo, mats.saffronCloth);
  mesh.position.set(0, poleH - 0.1, 0);
  g.add(mesh);
  flags.push({ mesh, basePositions, phase });
  return g;
}

function makeLocalTorch(mats: RaigadMaterials, torches: TorchFlame[], phase: number): THREE.Group {
  const g = new THREE.Group();
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 1.85, 8), mats.basaltDark);
  stand.position.y = 0.92;
  g.add(stand);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.2, 0.32, 8), mats.brass);
  bowl.position.y = 1.9;
  g.add(bowl);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 6), mats.flame);
  flame.position.y = 2.38;
  g.add(flame);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), mats.torchLightMat);
  halo.position.y = 2.38;
  g.add(halo);
  torches.push({ mesh: flame, halo, phase, baseY: 2.38 });
  return g;
}

function addLocalMerlons(
  parent: THREE.Group,
  mats: RaigadMaterials,
  length: number,
  y: number,
  z: number,
  spacing = 1.8,
): void {
  const count = Math.max(2, Math.floor(length / spacing));
  const geo = new THREE.BoxGeometry(0.88, 0.9, 0.62);
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1) - 0.5;
    const m = new THREE.Mesh(geo, mats.basaltWall);
    m.position.set(t * (length - 0.9), y + 0.45, z);
    m.castShadow = true;
    parent.add(m);
  }
}

/** CHIT DARWAJA — Real foothill trekking start gate at (-24, 96) */
export function buildChitDarwaja(
  mats: RaigadMaterials,
  flags: AnimatedFlag[],
  torches: TorchFlame[],
  torchLights: THREE.PointLight[],
): THREE.Group {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(-24, 96);
  g.position.set(-24, baseY, 96);

  // Twin stout stone gate piers framing the downside ascent
  [-4.4, 4.4].forEach((px, idx) => {
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 11.5, 12), mats.basaltWall);
    pier.position.set(px, 2.2, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    g.add(pier);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(11, 8.2, 2.2), mats.basaltDark);
    wing.position.set(px > 0 ? px + 6.5 : px - 6.5, 0.8, 0.2);
    wing.rotation.y = idx === 0 ? 0.22 : -0.22;
    wing.castShadow = true;
    wing.receiveShadow = true;
    g.add(wing);
  });

  // Lintel & pointed arch gateway
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(10.8, 2.6, 3.4), mats.basaltWall);
  lintel.position.set(0, 6.2, 0);
  lintel.castShadow = true;
  g.add(lintel);

  const archShape = new THREE.Shape();
  archShape.moveTo(-2.4, 0);
  archShape.lineTo(-2.4, 3.4);
  archShape.quadraticCurveTo(0, 5.5, 2.4, 3.4);
  archShape.lineTo(2.4, 0);
  archShape.lineTo(1.9, 0);
  archShape.lineTo(1.9, 3.2);
  archShape.quadraticCurveTo(0, 4.9, -1.9, 3.2);
  archShape.lineTo(-1.9, 0);
  archShape.closePath();
  const arch = new THREE.Mesh(
    new THREE.ExtrudeGeometry(archShape, { depth: 3.6, bevelEnabled: false }).translate(0, 0, -1.8),
    mats.carvedStone,
  );
  arch.position.y = 0;
  g.add(arch);

  addLocalMerlons(g, mats, 10.6, 7.5, 1.35, 1.6);

  // Welcoming downside stone plinth steps
  for (let i = 0; i < 10; i++) {
    const stepZ = 2.8 + i * 1.45;
    const wy = getTerrainHeight(-24, 96 + stepZ);
    const step = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.65, 1.55), mats.cobblePath);
    step.position.set(0, wy - baseY - 0.14, stepZ);
    step.receiveShadow = true;
    g.add(step);
  }

  // Flag & welcoming torches
  const flag = makeLocalFlag(mats, 7.2, 3.8, flags, 0.9);
  flag.position.set(4.4, 7.9, 0);
  g.add(flag);

  [-3.2, 3.2].forEach((tx, idx) => {
    const t = makeLocalTorch(mats, torches, 1.4 + idx * 1.9);
    t.position.set(tx, 0.05, 2.8);
    g.add(t);
  });

  const light = new THREE.PointLight(0xffa04a, 16, 20, 1.8);
  light.position.set(0, 3.2, 2.6);
  g.add(light);
  torchLights.push(light);

  return g;
}

/** MENA DARWAJA — Inner upper ascent gate at (-18, 42) */
export function buildMenaDarwaja(
  mats: RaigadMaterials,
  torches: TorchFlame[],
): THREE.Group {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(-18, 42);
  g.position.set(-18, baseY, 42);
  g.rotation.y = 0.16;

  [-3.8, 3.8].forEach((px) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 7.6, 3.2), mats.basaltWall);
    wall.position.set(px, 2.6, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    g.add(wall);
  });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(10.8, 2.6, 3.4), mats.basaltWall);
  lintel.position.set(0, 6.2, 0);
  g.add(lintel);

  const archShape = new THREE.Shape();
  archShape.moveTo(-2.1, 0);
  archShape.lineTo(-2.1, 3.2);
  archShape.quadraticCurveTo(0, 5.2, 2.1, 3.2);
  archShape.lineTo(2.1, 0);
  archShape.lineTo(1.72, 0);
  archShape.lineTo(1.72, 3.0);
  archShape.quadraticCurveTo(0, 4.7, -1.72, 3.0);
  archShape.lineTo(-1.72, 0);
  archShape.closePath();
  const arch = new THREE.Mesh(
    new THREE.ExtrudeGeometry(archShape, { depth: 3.6, bevelEnabled: false }).translate(0, 0, -1.8),
    mats.carvedStone,
  );
  g.add(arch);

  addLocalMerlons(g, mats, 10.4, 7.5, 1.35, 1.65);

  const t = makeLocalTorch(mats, torches, 4.2);
  t.position.set(2.8, 0.05, 2.2);
  g.add(t);

  return g;
}

/** RAIGAD ROPEWAY UPPER STATION — SW cliffside cable gantry at (-44, 36) */
export function buildRopewayPoint(mats: RaigadMaterials): THREE.Group {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(-44, 36);
  g.position.set(-44, baseY, 36);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.4, 9.5), mats.cobblePath);
  deck.position.y = -0.35;
  deck.receiveShadow = true;
  g.add(deck);

  // Small station shelter
  const house = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.2, 4.6), mats.limePlaster);
  house.position.set(1.8, 1.9, -1.2);
  house.castShadow = true;
  g.add(house);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 1.6, 4), mats.basaltDark);
  roof.rotation.y = Math.PI / 4;
  roof.position.set(1.8, 4.25, -1.2);
  g.add(roof);

  // Steel gantry pylon extending toward SW cliff valley
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.45, metalness: 0.72 });
  [-1.8, 1.8].forEach((pz) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.2, 0.45), steelMat);
    leg.position.set(-3.4, 3.5, pz);
    g.add(leg);
  });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 5.2), steelMat);
  beam.position.set(-3.4, 6.9, 0);
  g.add(beam);

  // Two descending steel haulage cables vanishing down the Konkan valley
  [-1.5, 1.5].forEach((cz) => {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 68, 6), steelMat);
    cable.position.set(-32, -16, cz + 14);
    cable.rotation.set(0.32, 0.44, 0.92);
    g.add(cable);
  });

  // Low stone cliff railing
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.95, 9.2), mats.basaltWall);
  rail.position.set(-5.3, 0.82, 0);
  g.add(rail);

  return g;
}

/** SHREE SHIRKAI DEVI TEMPLE — Presiding deity shrine between Gangasagar & Hatti Talav at (-2, -36) */
export function buildShirkaiDeviTemple(
  mats: RaigadMaterials,
  torches: TorchFlame[],
): THREE.Group {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(-2, -36);
  g.position.set(-2, baseY, -36);
  g.rotation.y = Math.PI / 2; // Faces east toward the main trail

  const court = new THREE.Mesh(new THREE.BoxGeometry(11, 1.8, 9.5), mats.cobblePath);
  court.position.y = -0.65;
  court.receiveShadow = true;
  g.add(court);

  // Sanctuary masonry body
  const body = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.4, 6.0), mats.limePlaster);
  body.position.set(0, 1.9, -1.0);
  body.castShadow = true;
  g.add(body);

  // Traditional sloped coastal terracotta-red roof
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x9b452f,
    roughness: 0.88,
    metalness: 0.04,
    envMapIntensity: 0.28,
  });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 2.3, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.05, 1, 1.15);
  roof.position.set(0, 4.7, -1.0);
  roof.castShadow = true;
  g.add(roof);

  const kalash = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mats.brass);
  kalash.position.set(0, 5.95, -1.0);
  g.add(kalash);

  // Pillared entrance verandah (sabhamandapa)
  [-1.9, 1.9].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.8, 8), mats.carvedStone);
    col.position.set(px, 1.6, 2.7);
    g.add(col);
  });
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.3, 2.4), roofMat);
  porchRoof.position.set(0, 3.15, 2.6);
  g.add(porchRoof);

  // Warm shrine doorway glow & Tulsi vrindavan
  const doorGlow = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.1, 0.14), mats.flame);
  doorGlow.position.set(0, 1.35, 2.02);
  g.add(doorGlow);

  const vrindavan = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.95, 1.2), mats.carvedStone);
  vrindavan.position.set(3.4, 0.72, 2.6);
  g.add(vrindavan);
  const tulsi = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), mats.foliageMid);
  tulsi.position.set(3.4, 1.4, 2.6);
  g.add(tulsi);

  const lamp = makeLocalTorch(mats, torches, 2.7);
  lamp.position.set(-2.9, 0.25, 3.1);
  g.add(lamp);

  return g;
}

/** Generalized reservoir builder used for Gangasagar Lake, Hatti Talav, and Kolimb Lake */
export function buildReservoirLake(
  def: LakeDef,
  mats: RaigadMaterials,
): { group: THREE.Group; waterMesh: THREE.Mesh } {
  const g = new THREE.Group();
  g.position.set(def.x, 0, def.z);

  if (def.shape === 'rect') {
    const waterGeo = new THREE.PlaneGeometry(def.rx * 2.04, def.rz * 2.04, 1, 1);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMesh = new THREE.Mesh(waterGeo, mats.waterMat);
    waterMesh.position.y = def.waterLevel;
    waterMesh.receiveShadow = true;
    g.add(waterMesh);

    for (let tier = 0; tier < 3; tier++) {
      const padX = def.rx * 2.04 + tier * 2.0;
      const padZ = def.rz * 2.04 + tier * 2.0;
      const y = def.waterLevel + 0.1 + tier * 0.56;
      const thick = 1.2;

      const north = new THREE.Mesh(new THREE.BoxGeometry(padX, 0.7, thick), mats.basaltWall);
      north.position.set(0, y, -padZ / 2);
      g.add(north);
      const south = new THREE.Mesh(new THREE.BoxGeometry(padX, 0.7, thick), mats.basaltWall);
      south.position.set(0, y, padZ / 2);
      g.add(south);
      const west = new THREE.Mesh(new THREE.BoxGeometry(thick, 0.7, padZ), mats.basaltWall);
      west.position.set(-padX / 2, y, 0);
      g.add(west);
      const east = new THREE.Mesh(new THREE.BoxGeometry(thick, 0.7, padZ), mats.basaltWall);
      east.position.set(padX / 2, y, 0);
      g.add(east);
    }

    // Centered stone ghat stairways dipping into Gangasagar water on all 4 banks
    const addGhat = (x: number, z: number, ry: number) => {
      const gh = new THREE.Group();
      gh.position.set(x, def.waterLevel, z);
      gh.rotation.y = ry;
      for (let s = 0; s < 5; s++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.3, 0.65), mats.carvedStone);
        step.position.set(0, -0.25 + s * 0.32, s * 0.52);
        step.receiveShadow = true;
        gh.add(step);
      }
      g.add(gh);
    };
    addGhat(0, def.rz * 1.01, 0);
    addGhat(0, -def.rz * 1.01, Math.PI);
    addGhat(def.rx * 1.01, 0, Math.PI / 2);
    addGhat(-def.rx * 1.01, 0, -Math.PI / 2);

    // Carved corner basalt lamp bollards anchoring the embankment
    [-1, 1].forEach((sx) => {
      [-1, 1].forEach((sz) => {
        const bx = sx * (def.rx * 1.02 + 1.8);
        const bz = sz * (def.rz * 1.02 + 1.8);
        const bollard = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.55, 1.1), mats.carvedStone);
        bollard.position.set(bx, def.waterLevel + 1.35, bz);
        bollard.castShadow = true;
        g.add(bollard);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), mats.brass);
        cap.position.set(bx, def.waterLevel + 2.28, bz);
        g.add(cap);
      });
    });

    return { group: g, waterMesh };
  }

  // Round natural-and-stone bund reservoirs (Hatti Talav & Kolimb Lake)
  const waterGeo = new THREE.PlaneGeometry(def.rx * 2.12, def.rz * 2.12, 1, 1);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(waterGeo, mats.waterRoundMat);
  waterMesh.position.y = def.waterLevel;
  g.add(waterMesh);

  for (let tier = 0; tier < 2; tier++) {
    const segs = 24;
    const rx = def.rx * 1.02 + tier * 1.15;
    const rz = def.rz * 1.02 + tier * 1.15;
    const y = def.waterLevel + 0.15 + tier * 0.55;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.35, 1.45), mats.basaltWall);
      b.position.set(Math.cos(a) * rx, y, Math.sin(a) * rz);
      b.rotation.y = -a + Math.PI / 2;
      b.castShadow = true;
      b.receiveShadow = true;
      g.add(b);
    }
  }

  return { group: g, waterMesh };
}

/** WAGH DARWAJA — Secret SE cliff escape gate at (42, 42) */
export function buildWaghDarwaja(
  mats: RaigadMaterials,
  flags: AnimatedFlag[],
): THREE.Group {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(42, 42);
  g.position.set(42, baseY, 42);
  g.rotation.y = -Math.PI * 0.78;

  const base = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 8.8, 16, 14), mats.basaltWall);
  base.position.y = -7.6;
  g.add(base);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(11, 0.45, 9), mats.cobblePath);
  deck.position.y = 0.2;
  g.add(deck);

  [-3.2, 3.2].forEach((px) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(2.6, 6.2, 2.8), mats.basaltDark);
    pier.position.set(px, 3.2, 1.5);
    g.add(pier);
  });
  const top = new THREE.Mesh(new THREE.BoxGeometry(9.0, 2.1, 3.0), mats.basaltWall);
  top.position.set(0, 6.4, 1.5);
  g.add(top);

  addLocalMerlons(g, mats, 8.8, 7.45, 2.6, 1.5);

  const flag = makeLocalFlag(mats, 7.8, 4.0, flags, 6.1);
  flag.position.set(3.2, 7.4, 1.4);
  g.add(flag);

  return g;
}

/** Distant dramatic eastern Sahyadri pinnacle (Kadsari Linganyacha Pahara) from wide satellite map */
export function buildKadsariPinnacle(mats: RaigadMaterials): THREE.Group {
  const g = new THREE.Group();
  g.position.set(148, -18, 12);
  const spireMat = mats.terrain.clone();
  spireMat.vertexColors = false;
  spireMat.color = new THREE.Color(0x474a45);
  spireMat.roughness = 0.96;
  spireMat.envMapIntensity = 0.18;

  const peak = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 22, 68, 11), spireMat);
  peak.position.y = 22;
  g.add(peak);

  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(11, 28, 40, 10), spireMat);
  shoulder.position.set(-14, 4, 16);
  g.add(shoulder);
  return g;
}
