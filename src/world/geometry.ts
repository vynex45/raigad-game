import * as THREE from 'three';
import { LAKE_DEFS, LANDMARKS, PATH_SEGMENTS } from '../game/landmarks';
import {
  getPathFactor,
  getPlateauHeight,
  getTerrainHeight,
  getTrekPathFactor,
  noise2D,
} from '../game/terrain';
import type { LandmarkId } from '../game/types';
import {
  buildRaigadVillage,
  buildVillageStepsAscent,
  buildVillageTrekAscent,
} from './ascentRoutes';
import {
  buildChitDarwaja,
  buildKadsariPinnacle,
  buildMenaDarwaja,
  buildReservoirLake,
  buildRopewayPoint,
  buildShirkaiDeviTemple,
  buildWaghDarwaja,
} from './realStructures';
import {
  buildGameplayProps,
  type CollectibleActor,
  type WaterfallActor,
} from './gameplayProps';
import type { RaigadMaterials } from './textures';

export interface AnimatedFlag {
  mesh: THREE.Mesh;
  basePositions: Float32Array;
  phase: number;
}

export interface TorchFlame {
  mesh: THREE.Mesh;
  halo: THREE.Mesh;
  phase: number;
  baseY: number;
}

export interface EagleActor {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  radius: number;
  speed: number;
  height: number;
  angle: number;
  cx: number;
  cz: number;
}

export interface LandmarkMarker {
  id: LandmarkId;
  ring: THREE.Mesh;
  pillar: THREE.Mesh;
}

export interface WorldBuildResult {
  group: THREE.Group;
  waterMesh: THREE.Mesh;
  flags: AnimatedFlag[];
  torches: TorchFlame[];
  eagles: EagleActor[];
  clouds: THREE.Group[];
  markers: LandmarkMarker[];
  torchLights: THREE.PointLight[];
  collectibles: CollectibleActor[];
  waterfalls: WaterfallActor[];
  mistMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Build the iconic fluttering swallowtail Bhagwa Dhwaj flag */
function createBhagwaFlag(
  mats: RaigadMaterials,
  height: number,
  flagLen: number,
  flagsOut: AnimatedFlag[],
  phase: number,
): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.1, height, 8),
    mats.teakWood,
  );
  pole.position.y = height / 2;
  pole.castShadow = true;
  g.add(pole);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), mats.brass);
  finial.position.y = height + 0.08;
  g.add(finial);

  // Swallowtail banner geometry
  const geo = new THREE.PlaneGeometry(flagLen, flagLen * 0.56, 8, 3);
  geo.translate(flagLen / 2, 0, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  // Taper right edge into traditional triangular Maratha pennant silhouette
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = x / flagLen;
    pos.setY(i, y * (1 - t * 0.88));
  }
  geo.computeVertexNormals();
  const basePositions = new Float32Array(pos.array.length);
  basePositions.set(pos.array);

  const flagMesh = new THREE.Mesh(geo, mats.saffronCloth);
  flagMesh.position.set(0.06, height - flagLen * 0.34, 0);
  flagMesh.castShadow = false;
  g.add(flagMesh);
  flagsOut.push({ mesh: flagMesh, basePositions, phase });

  return g;
}

/** Build a wrought-iron / stone torch brazier with animated flame */
function createTorchBrazier(
  mats: RaigadMaterials,
  torchesOut: TorchFlame[],
  phase: number,
): THREE.Group {
  const g = new THREE.Group();
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.38, 0.9, 8),
    mats.basaltDark,
  );
  ped.position.y = 0.45;
  ped.castShadow = true;
  g.add(ped);

  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.22, 0.28, 8),
    mats.brass,
  );
  bowl.position.y = 1.02;
  g.add(bowl);

  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.62, 6),
    mats.flame,
  );
  flame.position.y = 1.42;
  g.add(flame);

  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 8, 8),
    mats.torchLightMat,
  );
  halo.position.y = 1.4;
  g.add(halo);

  torchesOut.push({ mesh: flame, halo, phase, baseY: 1.42 });
  return g;
}

/** Place crenelated merlons along a wall span */
function addMerlons(
  parent: THREE.Group,
  mats: RaigadMaterials,
  length: number,
  y: number,
  z: number,
  spacing = 1.6,
  rotY = 0,
): void {
  const count = Math.max(2, Math.floor(length / spacing));
  const geo = new THREE.BoxGeometry(0.92, 0.95, 0.65);
  const holder = new THREE.Group();
  holder.rotation.y = rotY;
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : (i / (count - 1)) - 0.5;
    const m = new THREE.Mesh(geo, mats.basaltWall);
    m.position.set(t * (length - 0.9), y + 0.48, z);
    m.castShadow = true;
    m.receiveShadow = true;
    holder.add(m);
  }
  parent.add(holder);
}

/** Add delicate cusped Maratha kangura/trefoil cresting along a wall face (Photo 1 & 4) */
function addKanguraFrieze(
  parent: THREE.Group,
  mats: RaigadMaterials,
  length: number,
  y: number,
  z: number,
  spacing = 0.86,
  rotY = 0,
): void {
  const count = Math.max(2, Math.floor(length / spacing));
  const holder = new THREE.Group();
  holder.rotation.y = rotY;
  const shape = new THREE.Shape();
  shape.moveTo(-0.34, 0);
  shape.lineTo(-0.34, 0.24);
  shape.quadraticCurveTo(-0.28, 0.56, 0, 0.72);
  shape.quadraticCurveTo(0.28, 0.56, 0.34, 0.24);
  shape.lineTo(0.34, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.26, bevelEnabled: false });
  geo.translate(0, 0, -0.13);
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1) - 0.5;
    const mesh = new THREE.Mesh(geo, mats.carvedStone);
    mesh.position.set(t * (length - 0.7), y, z);
    holder.add(mesh);
  }
  parent.add(holder);
}

/** Add sculpted lotus-base fluted onion/melon dome via LatheGeometry (Photos 3, 4 & 5) */
function buildFlutedDome(
  mat: THREE.Material,
  collarMat: THREE.Material,
  radius: number,
  height: number,
  flutes = 14,
): THREE.Group {
  const g = new THREE.Group();

  // Lotus petal collar drum base
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.76, radius * 0.88, height * 0.14, flutes),
    collarMat,
  );
  collar.position.y = height * 0.07;
  g.add(collar);
  for (let i = 0; i < flutes; i++) {
    const a = (i / flutes) * Math.PI * 2;
    const petal = new THREE.Mesh(
      new THREE.ConeGeometry(radius * 0.19, height * 0.22, 5),
      collarMat,
    );
    petal.scale.set(1.0, 1.0, 0.45);
    petal.position.set(Math.cos(a) * radius * 0.8, height * 0.16, Math.sin(a) * radius * 0.8);
    petal.rotation.y = -a + Math.PI / 2;
    petal.rotation.x = 0.28;
    g.add(petal);
  }

  // Authentic Maratha bulbous dome lathe profile
  const pts: THREE.Vector2[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let r = 0;
    if (t < 0.35) {
      r = radius * (0.76 + Math.sin((t / 0.35) * Math.PI * 0.5) * 0.28);
    } else if (t < 0.86) {
      const k = (t - 0.35) / 0.51;
      r = radius * 1.04 * Math.pow(Math.cos(k * Math.PI * 0.5), 0.72);
    } else {
      const k = (t - 0.86) / 0.14;
      r = radius * (0.16 * (1 - k * 0.92));
    }
    pts.push(new THREE.Vector2(Math.max(0.015, r), height * 0.12 + t * height * 0.86));
  }
  const domeGeo = new THREE.LatheGeometry(pts, flutes * 2);
  // Subtle vertical melon fluting modulation
  const dp = domeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < dp.count; i++) {
    const vx = dp.getX(i);
    const vy = dp.getY(i);
    const vz = dp.getZ(i);
    const rad = Math.hypot(vx, vz);
    if (rad > 0.08 && vy < height * 0.9) {
      const ang = Math.atan2(vz, vx);
      const wave = 1 + Math.sin(ang * flutes) * 0.042;
      dp.setX(i, vx * wave);
      dp.setZ(i, vz * wave);
    }
  }
  domeGeo.computeVertexNormals();
  const domeMesh = new THREE.Mesh(domeGeo, mat);
  domeMesh.castShadow = true;
  domeMesh.receiveShadow = true;
  g.add(domeMesh);

  return g;
}

/**
 * 1. MAHA DARWAJA — Monumental twin battered basalt bastions, deep recessed portal wall,
 *    pointed Indo-Maratha arch, iron-studded teak double gates with rosette center seam,
 *    two carved lotus medallions, twin Sharabha relief plaques, trefoil kangura cresting,
 *    corbelled machicolation brackets, approach parapets, torches & Bhagwa flags (Photos 1 & 2).
 */
function buildMahaDarwaja(
  mats: RaigadMaterials,
  flags: AnimatedFlag[],
  torches: TorchFlame[],
  torchLights: THREE.PointLight[],
): THREE.Group {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(-22, 68);
  g.position.set(-22, baseY, 68);

  // Twin colossal battered D-shaped basalt bastions (~16m towering presence)
  [-7.4, 7.4].forEach((sx, idx) => {
    const tower = new THREE.Group();
    tower.position.set(sx, -2.5, 0);

    const lowerDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(3.9, 5.15, 14.5, 20),
      mats.basaltWall,
    );
    lowerDrum.position.y = 7.25;
    lowerDrum.castShadow = true;
    lowerDrum.receiveShadow = true;
    tower.add(lowerDrum);

    // Projecting carved drip-course ring & machicolation brackets (Photo 2)
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(4.28, 4.12, 0.52, 20),
      mats.carvedStone,
    );
    band.position.y = 12.65;
    tower.add(band);

    for (let cb = 0; cb < 12; cb++) {
      const a = (cb / 12) * Math.PI * 2;
      const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.65, 0.55), mats.basaltDark);
      corbel.position.set(Math.cos(a) * 4.02, 12.2, Math.sin(a) * 4.02);
      corbel.rotation.y = -a + Math.PI / 2;
      tower.add(corbel);
    }

    const parapet = new THREE.Mesh(
      new THREE.CylinderGeometry(4.24, 4.16, 1.8, 20),
      mats.basaltDark,
    );
    parapet.position.y = 13.75;
    parapet.castShadow = true;
    tower.add(parapet);

    // Circular merlons crowning each bastion with subtle gaps
    const merlonCount = 11;
    for (let m = 0; m < merlonCount; m++) {
      const a = (m / merlonCount) * Math.PI * 2;
      const merlon = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 1.05, 0.66),
        mats.basaltWall,
      );
      merlon.position.set(Math.cos(a) * 3.88, 15.1, Math.sin(a) * 3.88);
      merlon.rotation.y = -a + Math.PI / 2;
      merlon.castShadow = true;
      tower.add(merlon);
    }

    // Tall vertical musket/arrow slits matching Photo 1 & 2
    for (let s = 0; s < 4; s++) {
      const a = idx === 0 ? 0.6 + s * 0.45 : 1.7 + s * 0.45;
      const slit = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 2.1, 0.48),
        mats.ironGateMat,
      );
      slit.position.set(Math.sin(a) * 4.35, 9.2 + (s % 2) * 0.6, Math.cos(a) * 4.35);
      slit.rotation.y = a;
      tower.add(slit);
    }

    // Towering saffron Bhagwa Dhwaj on both bastions
    const flag = createBhagwaFlag(mats, 8.6, 5.0, flags, idx * 1.4);
    flag.position.set(idx === 0 ? -0.9 : 0.9, 14.65, 0.4);
    tower.add(flag);

    g.add(tower);
  });

  // Flanking inner bastion cheek walls forming the deep recessed gateway niche (Photo 1)
  [-4.35, 4.35].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(3.1, 13.4, 5.8), mats.basaltWall);
    pillar.position.set(px, 5.2, 0.25);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    g.add(pillar);
  });

  // Recessed upper portal wall behind the bastion shoulders (Photo 1!)
  const portalWall = new THREE.Mesh(new THREE.BoxGeometry(9.6, 6.2, 4.4), mats.basaltWall);
  portalWall.position.set(0, 9.8, -0.35);
  portalWall.castShadow = true;
  portalWall.receiveShadow = true;
  g.add(portalWall);

  // Pointed Indo-Maratha arch ring with beveled dark voussoir molding
  const archShape = new THREE.Shape();
  archShape.moveTo(-3.05, 0);
  archShape.lineTo(-3.05, 3.85);
  archShape.quadraticCurveTo(-2.65, 6.2, 0, 7.25);
  archShape.quadraticCurveTo(2.65, 6.2, 3.05, 3.85);
  archShape.lineTo(3.05, 0);
  archShape.lineTo(2.45, 0);
  archShape.lineTo(2.45, 3.72);
  archShape.quadraticCurveTo(2.1, 5.75, 0, 6.55);
  archShape.quadraticCurveTo(-2.1, 5.75, -2.45, 3.72);
  archShape.lineTo(-2.45, 0);
  archShape.closePath();
  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 4.85,
    bevelEnabled: true,
    bevelSize: 0.16,
    bevelThickness: 0.14,
    bevelSegments: 2,
  });
  archGeo.translate(0, 0, -2.42);
  const archMesh = new THREE.Mesh(archGeo, mats.carvedStone);
  archMesh.position.set(0, 0.02, -0.3);
  archMesh.castShadow = true;
  g.add(archMesh);

  // TWO CARVED CIRCULAR LOTUS MEDALLIONS flanking arch apex (exact Photo 1 placement!)
  [-2.05, 2.05].forEach((mx) => {
    const outerMed = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.52, 0.18, 16),
      mats.carvedStone,
    );
    outerMed.rotation.x = Math.PI / 2;
    outerMed.position.set(mx, 7.75, 1.92);
    g.add(outerMed);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 6, 12), mats.basaltDark);
    innerRing.position.set(mx, 7.75, 2.02);
    g.add(innerRing);
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mats.carvedStone);
    boss.scale.z = 0.5;
    boss.position.set(mx, 7.75, 2.03);
    g.add(boss);
  });

  // Lower projecting horizontal stone entablature/cornice above lotus medallions (Photo 1)
  const midEntablature = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.34, 4.9), mats.carvedStone);
  midEntablature.position.set(0, 8.55, -0.2);
  midEntablature.castShadow = true;
  g.add(midEntablature);

  // TWIN CARVED BASALT SHARABHA RELIEF PLAQUES (lion-eagle crest holding elephants — Photo 1!)
  const plaqueGeo = new THREE.BoxGeometry(1.55, 1.48, 0.2);
  const sharabhaL = new THREE.Mesh(plaqueGeo, [
    mats.carvedStone,
    mats.carvedStone,
    mats.carvedStone,
    mats.carvedStone,
    mats.sharabhaLeftMat,
    mats.carvedStone,
  ]);
  sharabhaL.position.set(-2.35, 9.52, 1.92);
  sharabhaL.castShadow = true;
  g.add(sharabhaL);

  const sharabhaR = new THREE.Mesh(plaqueGeo, [
    mats.carvedStone,
    mats.carvedStone,
    mats.carvedStone,
    mats.carvedStone,
    mats.sharabhaRightMat,
    mats.carvedStone,
  ]);
  sharabhaR.position.set(2.35, 9.52, 1.92);
  sharabhaR.castShadow = true;
  g.add(sharabhaR);

  // Upper projecting stone cornice + corbel brackets (Photos 1 & 2)
  const upperCornice = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.42, 5.2), mats.carvedStone);
  upperCornice.position.set(0, 10.65, -0.18);
  upperCornice.castShadow = true;
  g.add(upperCornice);
  for (let cb = -3.6; cb <= 3.6; cb += 1.2) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.48), mats.basaltDark);
    bracket.position.set(cb, 10.22, 2.15);
    g.add(bracket);
    const bracketB = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.48), mats.basaltDark);
    bracketB.position.set(cb, 10.22, -2.55);
    g.add(bracketB);
  }

  // Delicate cusped trefoil Maratha kangura frieze crowning the recessed wall (Photo 1!)
  addKanguraFrieze(g, mats, 8.2, 11.45, 1.88, 0.85);
  addMerlons(g, mats, 9.6, 12.6, 1.68, 1.6);
  addMerlons(g, mats, 9.6, 12.6, -2.25, 1.6);

  // Flanking lower guard alcoves (devdi) recessed inside the outer bastion plinths
  [-4.1, 4.1].forEach((ax) => {
    const alcoveFrame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.75, 0.46), mats.carvedStone);
    alcoveFrame.position.set(ax, 1.9, 3.05);
    g.add(alcoveFrame);
    const alcoveRecess = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.1, 0.5), mats.basaltDark);
    alcoveRecess.position.set(ax, 1.78, 3.07);
    g.add(alcoveRecess);
    const alcoveShelf = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.24, 0.62), mats.carvedStone);
    alcoveShelf.position.set(ax, 0.55, 3.12);
    g.add(alcoveShelf);
  });

  // Heavy iron-studded teak double gates with 5 forged iron straps, rosette seam & defensive spikes (Photo 1!)
  [-1, 1].forEach((side) => {
    const doorPivot = new THREE.Group();
    doorPivot.position.set(side * 2.45, 0.05, 0.1);
    // Slightly open inward so players glimpse the teak & ironwork immediately while keeping path clear
    doorPivot.rotation.y = side * -1.16;
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(2.38, 6.0, 0.28),
      mats.teakWood,
    );
    panel.position.set(-side * 1.19, 3.0, 0);
    panel.castShadow = true;
    doorPivot.add(panel);

    // 5 Forged iron horizontal cross-straps with hammered finish
    [0.85, 1.9, 2.95, 4.0, 5.05].forEach((ry) => {
      const brace = new THREE.Mesh(
        new THREE.BoxGeometry(2.34, 0.2, 0.34),
        mats.ironGateMat,
      );
      brace.position.set(-side * 1.19, ry, 0.03);
      doorPivot.add(brace);
    });

    // Heavy iron rosette-studded central vertical meeting strip
    const seamStrip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 6.0, 0.36), mats.ironGateMat);
    seamStrip.position.set(-side * 2.28, 3.0, 0.05);
    doorPivot.add(seamStrip);
    for (let rz = 0; rz < 10; rz++) {
      const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.09, 8), mats.brass);
      rosette.rotation.x = Math.PI / 2;
      rosette.position.set(-side * 2.28, 0.55 + rz * 0.56, 0.24);
      doorPivot.add(rosette);
    }

    // Dense rows of forged iron defensive spikes/studs between straps (Photo 1!)
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 4; c++) {
        const stud = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.22, 6), mats.ironGateMat);
        stud.rotation.x = Math.PI / 2;
        stud.position.set(-side * (0.34 + c * 0.52), 0.9 + r * 1.04, 0.23);
        doorPivot.add(stud);
      }
    }

    // Ornate forged brass/iron ring knocker
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.036, 8, 16), mats.brass);
    ring.position.set(-side * 1.72, 2.45, 0.22);
    doorPivot.add(ring);

    g.add(doorPivot);
  });

  // Deeply anchored cliffside wing walls & buttresses plunging cleanly into the Sahyadri rock slope
  [-7.2, 7.2].forEach((wx) => {
    const isRight = wx > 0;
    const wingGroup = new THREE.Group();
    wingGroup.position.set(isRight ? wx + 9.2 : wx - 9.2, -5.8, -1.8);
    wingGroup.rotation.y = isRight ? -0.4 : 0.4;

    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(19, 27, 3.4),
      mats.basaltWall,
    );
    wing.castShadow = true;
    wing.receiveShadow = true;
    wingGroup.add(wing);

    // Tall narrow arrow slits along the fortification wing wall (Photo 2!)
    for (let s = -6; s <= 6; s += 3) {
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.9, 0.42), mats.ironGateMat);
      slit.position.set(s, 11.2, 1.62);
      wingGroup.add(slit);
    }

    addMerlons(wingGroup, mats, 17.5, 13.5, 1.25, 2.0, 0);
    g.add(wingGroup);

    const endBastion = new THREE.Mesh(
      new THREE.CylinderGeometry(2.9, 4.4, 27, 14),
      mats.basaltDark,
    );
    endBastion.position.set(isRight ? wx + 17.2 : wx - 17.2, -5.8, 1.6);
    endBastion.castShadow = true;
    endBastion.receiveShadow = true;
    g.add(endBastion);
  });

  // Grand stone steps descending from Maha Darwaja toward Chit Darwaja enclosed by sloping basalt parapet (Photo 2!)
  for (let i = 0; i < 18; i++) {
    const stepZ = 3.2 + i * 1.25;
    const stepWorldY = getTerrainHeight(-22, 68 + stepZ);
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.68, 1.44),
      mats.cobblePath,
    );
    step.position.set(0, stepWorldY - baseY - 0.14, stepZ);
    step.receiveShadow = true;
    g.add(step);
  }

  // Tall sloping ashlar basalt retaining parapet flanking upper approach (iconic Photo 2 angle!)
  [-4.45, 4.45].forEach((bx) => {
    for (let i = 0; i < 7; i++) {
      const bz = 4.2 + i * 3.1;
      const by = getTerrainHeight(-22 + bx, 68 + bz) - baseY;
      const wallH = bx < 0 ? 2.85 : 1.75; // Tall dramatic cliffside rampart on western outer flank
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, wallH, 3.25),
        mats.basaltWall,
      );
      rail.position.set(bx, by + wallH * 0.42, bz);
      rail.castShadow = true;
      rail.receiveShadow = true;
      g.add(rail);
    }
  });

  // Warm welcoming torch braziers framing the great arch
  [-3.85, 3.85].forEach((tx, idx) => {
    const brazier = createTorchBrazier(mats, torches, idx * 2.1);
    brazier.position.set(tx, 0.02, 4.2);
    g.add(brazier);
  });

  const gateLight = new THREE.PointLight(0xff9c44, 18, 22, 1.8);
  gateLight.position.set(0, 3.6, 3.6);
  g.add(gateLight);
  torchLights.push(gateLight);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.25, 11.2), mats.cobblePath);
  apron.position.set(0, -0.05, 0);
  apron.receiveShadow = true;
  g.add(apron);

  return g;
}

/** 2. PALKHI DARWAJA — Citadel inner palanquin gateway */
function buildPalkhiDarwaja(mats: RaigadMaterials, torches: TorchFlame[]): THREE.Group {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(-11, 4);
  g.position.set(-11, baseY, 4);
  g.rotation.y = 0;

  [-3.8, 3.8].forEach((px) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(3.4, 7.2, 3.4), mats.basaltWall);
    wall.position.set(px, 2.8, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    g.add(wall);
  });

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(11.2, 2.8, 3.6), mats.basaltWall);
  lintel.position.set(0, 6.4, 0);
  lintel.castShadow = true;
  g.add(lintel);

  const archShape = new THREE.Shape();
  archShape.moveTo(-2.1, 0);
  archShape.lineTo(-2.1, 3.2);
  archShape.quadraticCurveTo(0, 5.4, 2.1, 3.2);
  archShape.lineTo(2.1, 0);
  archShape.lineTo(1.75, 0);
  archShape.lineTo(1.75, 3.1);
  archShape.quadraticCurveTo(0, 4.9, -1.75, 3.1);
  archShape.lineTo(-1.75, 0);
  archShape.closePath();
  const arch = new THREE.Mesh(
    new THREE.ExtrudeGeometry(archShape, { depth: 3.9, bevelEnabled: false }).translate(0, 0, -1.95),
    mats.carvedStone,
  );
  arch.position.y = 0;
  g.add(arch);

  addMerlons(g, mats, 10.6, 7.8, 1.4, 1.7);

  // Compact flanking Balekilla walls tying into Rani Vasa (West) & Raj Sabha (East)
  const sideWingL = new THREE.Mesh(new THREE.BoxGeometry(5.5, 5.2, 1.8), mats.basaltDark);
  sideWingL.position.set(-7.8, 2.2, 0);
  sideWingL.castShadow = true;
  g.add(sideWingL);

  const sideWingR = new THREE.Mesh(new THREE.BoxGeometry(4.5, 5.2, 1.8), mats.basaltDark);
  sideWingR.position.set(7.2, 2.2, 0);
  sideWingR.castShadow = true;
  g.add(sideWingR);

  const b = createTorchBrazier(mats, torches, 3.2);
  b.position.set(2.9, 0, 2.4);
  g.add(b);

  return g;
}

/** 3. RAJ SABHA — Grand coronation courtyard, Sinhasan throne dais, colonnade & Nagarkhana */
function buildRajSabha(
  mats: RaigadMaterials,
  flags: AnimatedFlag[],
  torches: TorchFlame[],
  torchLights: THREE.PointLight[],
): THREE.Group {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(0, 4);
  g.position.set(0, baseY, 4);
  // Real orientation: Meghadambari / Throne sits WEST facing EAST toward Nagarkhana at (16, 4)
  g.rotation.y = Math.PI / 2;

  // Expansive stone assembly courtyard floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(26, 0.65, 22), mats.cobblePath);
  floor.position.y = -0.22;
  floor.receiveShadow = true;
  g.add(floor);

  // Elevated stepped side viewing galleries enclosing the court
  [-12.6, 12.6].forEach((wx) => {
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 20.4), mats.carvedStone);
    basePlinth.position.set(wx > 0 ? wx - 0.8 : wx + 0.8, 0.38, 0);
    basePlinth.receiveShadow = true;
    g.add(basePlinth);
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.6, 20), mats.basaltWall);
    w.position.set(wx, 1.35, 0);
    w.castShadow = true;
    w.receiveShadow = true;
    g.add(w);
    addMerlons(g, mats, 19, 2.6, wx, 2.6, Math.PI / 2);
  });

  // Carved stone lotus medallion inlaid in center of the royal assembly court
  const centerDisc = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.3, 0.08, 24), mats.carvedStone);
  centerDisc.position.set(0, 0.14, 0.8);
  centerDisc.receiveShadow = true;
  g.add(centerDisc);
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.08, 6, 24), mats.brass);
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.set(0, 0.19, 0.8);
  g.add(innerRing);

  // Axial colonnade pillars (authentic Maratha assembly hall bases, octagonal shafts & capitals)
  for (let row = -1; row <= 1; row += 2) {
    for (let i = -3; i <= 3; i++) {
      const colX = row * 8.2;
      const colZ = i * 2.8;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.58, 1.22), mats.carvedStone);
      plinth.position.set(colX, 0.32, colZ);
      plinth.castShadow = true;
      g.add(plinth);
      const shaftH = 2.8 + ((Math.abs(i) % 2) * 1.45);
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.38, shaftH, 8),
        mats.basaltWall,
      );
      shaft.position.set(colX, 0.6 + shaftH / 2, colZ);
      shaft.castShadow = true;
      g.add(shaft);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 0.95), mats.carvedStone);
      cap.position.set(colX, 0.6 + shaftH, colZ);
      g.add(cap);
    }
  }

  // Elevated Royal Sinhasan (Throne Dais) at northern end (-Z)
  const daisBase = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.85, 5.6), mats.carvedStone);
  daisBase.position.set(0, 0.48, -7.2);
  daisBase.castShadow = true;
  daisBase.receiveShadow = true;
  g.add(daisBase);

  const daisTop = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.72, 4.0), mats.basaltDark);
  daisTop.position.set(0, 1.24, -7.4);
  daisTop.castShadow = true;
  g.add(daisTop);

  // Ornamental golden-brass royal Meghadambari canopy with corner ribs & hanging brass bells
  [-2.1, 2.1].forEach((px) => {
    [-1.3, 1.3].forEach((pz) => {
      const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.4, 0.46), mats.brass);
      pBase.position.set(px, 1.75, -7.4 + pz);
      g.add(pBase);
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.17, 4.2, 8),
        mats.carvedStone,
      );
      pillar.position.set(px, 3.85, -7.4 + pz);
      pillar.castShadow = true;
      g.add(pillar);
      // Small hanging ceremonial brass bell under eaves
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.24, 8), mats.brass);
      bell.position.set(px * 0.96, 5.55, -7.4 + pz * 0.96);
      g.add(bell);
    });
  });

  // Curved projecting eaves (chhajja) + ornate ribbed brass dome
  const canopyEave = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.28, 3.6), mats.carvedStone);
  canopyEave.position.set(0, 5.88, -7.4);
  canopyEave.castShadow = true;
  g.add(canopyEave);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.36, 3.0), mats.brass);
  canopy.position.set(0, 6.18, -7.4);
  canopy.castShadow = true;
  g.add(canopy);

  const canopyDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.85, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    mats.carvedStone,
  );
  canopyDome.scale.set(1.22, 1.0, 0.92);
  canopyDome.position.set(0, 6.32, -7.4);
  canopyDome.castShadow = true;
  g.add(canopyDome);

  // Decorative brass ribs crowning the Meghadambari dome
  for (let r = 0; r < 4; r++) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(1.68, 0.055, 6, 16, Math.PI),
      mats.brass,
    );
    rib.rotation.y = (r / 4) * Math.PI;
    rib.position.set(0, 6.36, -7.4);
    g.add(rib);
  }

  const kalash = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 10), mats.brass);
  kalash.position.set(0, 8.48, -7.4);
  g.add(kalash);

  // Ceremonial throne seat & back framed with marigold garland
  const throneSeat = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.72, 1.18), mats.brass);
  throneSeat.position.set(0, 1.92, -7.5);
  g.add(throneSeat);
  const throneBack = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.48, 0.26), mats.brass);
  throneBack.position.set(0, 2.66, -8.02);
  g.add(throneBack);
  const throneArch = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.08, 8, 16, Math.PI), mats.marigold);
  throneArch.position.set(0, 3.38, -8.02);
  g.add(throneArch);

  // Stepped dais front stairs
  for (let s = 0; s < 3; s++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 0.55), mats.carvedStone);
    st.position.set(0, 0.14 + s * 0.28, -4.1 - s * 0.48);
    g.add(st);
  }

  // Monumental Nagarkhana gateway with upper arched viewing gallery & twin domed chhatri turrets
  [-3.9, 3.9].forEach((nx) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(3.4, 9.8, 2.8), mats.basaltWall);
    pier.position.set(nx, 4.7, 10.6);
    pier.castShadow = true;
    g.add(pier);

    // Corner domed turret (chhatri) crowning each Nagarkhana pier
    const turretBase = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 1.9, 8), mats.carvedStone);
    turretBase.position.set(nx, 10.55, 10.6);
    turretBase.castShadow = true;
    g.add(turretBase);
    const turretDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.22, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      mats.limePlaster,
    );
    turretDome.position.set(nx, 11.45, 10.6);
    g.add(turretDome);
    const turretFinial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.72, 8), mats.brass);
    turretFinial.position.set(nx, 12.88, 10.6);
    g.add(turretFinial);
  });

  const nagarTop = new THREE.Mesh(new THREE.BoxGeometry(11.2, 3.0, 2.95), mats.basaltWall);
  nagarTop.position.set(0, 8.2, 10.6);
  nagarTop.castShadow = true;
  g.add(nagarTop);

  // Upper Nagarkhana carved cornice & open central balcony arch
  const nagarCornice = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.36, 3.55), mats.carvedStone);
  nagarCornice.position.set(0, 9.65, 10.6);
  g.add(nagarCornice);
  const balconyVoid = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 3.08), mats.basaltDark);
  balconyVoid.position.set(0, 8.15, 10.6);
  g.add(balconyVoid);

  // Tall ceremonial saffron flag beside the royal dais
  const royalFlag = createBhagwaFlag(mats, 9.8, 5.2, flags, 0.4);
  royalFlag.position.set(5.6, 0.1, -8.6);
  g.add(royalFlag);

  [-3.2, 3.2].forEach((tx, idx) => {
    const t = createTorchBrazier(mats, torches, idx * 1.6);
    t.position.set(tx, 0.05, -4.3);
    g.add(t);
  });

  const courtLight = new THREE.PointLight(0xffb562, 18, 26, 1.8);
  courtLight.position.set(0, 4.2, -6.5);
  g.add(courtLight);
  torchLights.push(courtLight);

  return g;
}

/** 4. RAJWADA — Iconic square basalt watchtower with triple-arched jharokha balcony, sunken court & chamber ruin grid (Photo image_87cbd7a4.png) */
function buildRajwada(mats: RaigadMaterials): THREE.Group {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(-18, 16);
  g.position.set(-18, baseY, 16);

  // Broad warm terracotta packed-earth royal plinth skirt
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(24, 0.55, 16.5), mats.lateriteEarth);
  skirt.position.set(0, -0.22, -0.5);
  skirt.receiveShadow = true;
  g.add(skirt);

  // WEST WING: Low ruined ashlar basalt royal chamber grid (Rani Vasa chambers — Photo image_87cbd7a4.png!)
  const westFloor = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.52, 11.2), mats.cobblePath);
  westFloor.position.set(-5.8, 0.14, -1.2);
  westFloor.receiveShadow = true;
  g.add(westFloor);

  const ruinWalls: { x: number; z: number; w: number; h: number; d: number }[] = [
    // Outer perimeter low walls
    { x: -5.8, z: -6.5, w: 11.4, h: 1.55, d: 0.68 },
    { x: -5.8, z: 4.1, w: 11.4, h: 1.15, d: 0.68 },
    { x: -11.2, z: -1.2, w: 0.68, h: 1.65, d: 11.2 },
    // Cross-grid interior chamber walls (varied ruined heights)
    { x: -7.5, z: -1.2, w: 0.55, h: 1.25, d: 10.6 },
    { x: -3.8, z: -1.2, w: 0.55, h: 1.4, d: 10.6 },
    { x: -5.8, z: -3.2, w: 10.8, h: 1.05, d: 0.55 },
    { x: -5.8, z: 0.9, w: 10.8, h: 1.22, d: 0.55 },
  ];
  ruinWalls.forEach((rw, idx) => {
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(rw.w, rw.h, rw.d),
      idx % 2 === 0 ? mats.basaltWall : mats.basaltDark,
    );
    wall.position.set(rw.x, 0.28 + rw.h * 0.5, rw.z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    g.add(wall);
    // Subtle rubble/lime mortar cap & sparse dry grass tuft
    if (idx % 2 === 0) {
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(rw.w * 0.55, 0.22, rw.d * 0.88),
        mats.limeRubbleMat,
      );
      cap.position.set(rw.x + (idx - 2) * 0.3, 0.32 + rw.h, rw.z);
      g.add(cap);
      const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), mats.foliageMid);
      tuft.scale.set(1.35, 0.36, 0.95);
      tuft.position.set(rw.x, 0.44 + rw.h, rw.z);
      g.add(tuft);
    }
  });

  // Small vaulted dark stone corner shrine at far NW corner (matching left edge of Photo image_87cbd7a4.png!)
  const shrine = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.35, 3.0), mats.basaltDark);
  shrine.position.set(-9.8, 1.45, -4.8);
  shrine.castShadow = true;
  g.add(shrine);
  const sRoof = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.36, 3.3), mats.limeRubbleMat);
  sRoof.position.set(-9.8, 2.75, -4.8);
  g.add(sRoof);

  // CENTERPIECE: Iconic flat-topped square dressed basalt watchtower with TRIPLE-ARCHED JHAROKHA BALCONY!
  const tx = 1.6;
  const tz = -1.2;
  const towerBody = new THREE.Mesh(new THREE.BoxGeometry(6.2, 7.6, 6.2), mats.basaltWall);
  towerBody.position.set(tx, 3.9, tz);
  towerBody.castShadow = true;
  towerBody.receiveShadow = true;
  g.add(towerBody);

  // Projecting upper stone cornice + cusped kangura cresting around flat roof
  const tCornice = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.38, 6.8), mats.carvedStone);
  tCornice.position.set(tx, 7.55, tz);
  tCornice.castShadow = true;
  g.add(tCornice);
  addKanguraFrieze(g, mats, 5.8, 8.15, tz + 3.0, 0.65, 0);
  addKanguraFrieze(g, mats, 5.8, 8.15, tz - 3.0, 0.65, 0);
  const kSide = new THREE.Group();
  kSide.position.set(tx, 0, tz);
  addKanguraFrieze(kSide, mats, 5.8, 8.15, 3.0, 0.65, Math.PI / 2);
  addKanguraFrieze(kSide, mats, 5.8, 8.15, -3.0, 0.65, Math.PI / 2);
  g.add(kSide);

  // Flanking arched dark windows on front face
  [-2.05, 2.05].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.55, 0.35), mats.ironGateMat);
    win.position.set(tx + wx, 5.1, tz + 3.05);
    g.add(win);
  });

  // Projecting triple-arched carved stone JHAROKHA balcony supported on 4 stepped corbel brackets
  const jBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.32, 1.25), mats.carvedStone);
  jBase.position.set(tx, 3.88, tz + 3.58);
  jBase.castShadow = true;
  g.add(jBase);
  const jParapet = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.48, 0.2), mats.carvedStone);
  jParapet.position.set(tx, 4.24, tz + 4.1);
  jParapet.castShadow = true;
  g.add(jParapet);
  [-1.2, -0.4, 0.4, 1.2].forEach((bx) => {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.65, 0.72), mats.basaltDark);
    bracket.position.set(tx + bx, 3.42, tz + 3.38);
    g.add(bracket);
  });
  [-1.42, -0.48, 0.48, 1.42].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.62, 6), mats.carvedStone);
    col.position.set(tx + px, 5.18, tz + 4.02);
    g.add(col);
  });
  const jLintel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 0.26), mats.carvedStone);
  jLintel.position.set(tx, 5.88, tz + 4.02);
  g.add(jLintel);
  const jBack = new THREE.Mesh(new THREE.BoxGeometry(2.75, 1.55, 0.22), mats.ironGateMat);
  jBack.position.set(tx, 5.12, tz + 3.16);
  g.add(jBack);
  const jEave = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.28, 1.55), mats.basaltDark);
  jEave.position.set(tx, 6.18, tz + 3.74);
  jEave.rotation.x = 0.22;
  jEave.castShadow = true;
  g.add(jEave);

  // EAST WING: Broad stepped sunken stone courtyard / bathing tank beside the tower (Photo image_87cbd7a4.png!)
  const eastX = 8.4;
  const eDeck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.15, 9.8), mats.carvedStone);
  eDeck.position.set(eastX, 0.45, tz);
  eDeck.receiveShadow = true;
  g.add(eDeck);
  const eRimN = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.48, 2.6), mats.basaltWall);
  eRimN.position.set(eastX, 1.15, tz - 3.6);
  g.add(eRimN);
  const eRimS = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.48, 2.6), mats.basaltWall);
  eRimS.position.set(eastX, 1.15, tz + 3.6);
  g.add(eRimS);
  const eRimE = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.48, 4.6), mats.basaltWall);
  eRimE.position.set(eastX + 2.5, 1.15, tz);
  g.add(eRimE);
  // Recessed inner square water basin matching photo
  const tankWater = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), mats.waterMat);
  tankWater.rotation.x = -Math.PI / 2;
  tankWater.position.set(eastX - 0.1, 1.06, tz);
  g.add(tankWater);

  // Stone entry steps ascending the south edge
  for (let s = 0; s < 3; s++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 0.56), mats.ochreFlagstoneMat);
    st.position.set(tx, 0.1 + s * 0.24, tz + 6.4 - s * 0.52);
    st.receiveShadow = true;
    g.add(st);
  }

  return g;
}

/** 6. HIRKANI BURUJ — Winding stepped ridge wall climbing into a cantilevered mossy circular cliff bastion (Photo image_c3468f31.png) */
function buildHirkaniBuruj(mats: RaigadMaterials, flags: AnimatedFlag[]): THREE.Group {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(-74, 8);
  g.position.set(-74, baseY, 8);

  // Iconic narrow winding stepped basalt ridge wall climbing along the western crest (Photo image_c3468f31.png!)
  for (let s = 0; s < 16; s++) {
    const rx = 24 - s * 1.15;
    const rz = Math.sin(s * 0.34) * 1.6;
    const ry = getTerrainHeight(-74 + rx, 8 + rz) - baseY;
    const tread = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.85, 3.2), mats.basaltWall);
    tread.position.set(rx, ry - 0.2, rz);
    tread.receiveShadow = true;
    g.add(tread);
    [-1.45, 1.45].forEach((sideZ) => {
      const pWall = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.25, 0.45), mats.basaltDark);
      pWall.position.set(rx, ry + 0.72, rz + sideZ);
      pWall.castShadow = true;
      g.add(pWall);
      if (s % 3 === 0) {
        const moss = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 5), mats.foliageMid);
        moss.scale.set(1.2, 0.5, 0.8);
        moss.position.set(rx, ry + 1.38, rz + sideZ);
        g.add(moss);
      }
    });
  }

  // Towering battered semi-circular bastion plunging down the sheer western cliff
  const bastion = new THREE.Mesh(
    new THREE.CylinderGeometry(7.2, 9.4, 22, 22),
    mats.basaltWall,
  );
  bastion.position.y = -10.5;
  bastion.castShadow = true;
  bastion.receiveShadow = true;
  g.add(bastion);

  // Projecting stone corbel drip-band encircling rim
  const band = new THREE.Mesh(new THREE.CylinderGeometry(7.52, 7.22, 0.48, 22), mats.carvedStone);
  band.position.y = -0.02;
  g.add(band);

  // Paved observation platform
  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(7.05, 7.05, 0.36, 22),
    mats.ochreFlagstoneMat,
  );
  deck.position.y = 0.25;
  deck.receiveShadow = true;
  g.add(deck);

  // Continuous curved crenelated parapet wall with arrow slits & moss tufts around cliff rim
  for (let i = 0; i < 14; i++) {
    const a = Math.PI * 0.28 + (i / 13) * Math.PI * 1.44;
    const block = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.55, 0.94), mats.basaltDark);
    block.position.set(Math.cos(a) * 6.48, 1.04, Math.sin(a) * 6.48);
    block.rotation.y = -a + Math.PI / 2;
    block.castShadow = true;
    g.add(block);
    if (i % 2 === 0 && i < 13) {
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 1.02), mats.ironGateMat);
      slit.position.set(Math.cos(a) * 6.52, 1.12, Math.sin(a) * 6.52);
      slit.rotation.y = -a + Math.PI / 2;
      g.add(slit);
    }
    if (i % 3 === 0) {
      const mossCap = new THREE.Mesh(new THREE.SphereGeometry(0.45, 7, 5), mats.foliageMid);
      mossCap.scale.set(1.5, 0.45, 0.9);
      mossCap.position.set(Math.cos(a) * 6.48, 1.85, Math.sin(a) * 6.48);
      g.add(mossCap);
    }
  }

  // Commemorative basalt lookout plinth
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.65, 0.55), mats.carvedStone);
  plaque.position.set(2.4, 0.98, 2.2);
  plaque.rotation.y = -0.6;
  g.add(plaque);

  // Flag billowing high over the swirling valley clouds
  const flag = createBhagwaFlag(mats, 9.2, 4.6, flags, 2.3);
  flag.position.set(-2.4, 0.35, 0);
  g.add(flag);

  return g;
}

/** 7. BAZAAR PETH — 22 ruined masonry shop plinths, warm ochre flagstones, lime-mortar rubble gable & weeds (Photo image_8da3a178.png) */
function buildBazaarPeth(mats: RaigadMaterials): THREE.Group {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(34, -26);
  g.position.set(34, baseY, -26);
  g.rotation.y = -0.22;

  const rand = seededRand(7741);

  // Wide central warm ochre-tan flagstone market street with proper square UV tiling
  const roadGeo = new THREE.BoxGeometry(9.2, 0.32, 44);
  const roadUv = roadGeo.attributes.uv;
  for (let i = 0; i < roadUv.count; i++) {
    roadUv.setXY(i, roadUv.getX(i) * 2.2, roadUv.getY(i) * 10.5);
  }
  const road = new THREE.Mesh(roadGeo, mats.ochreFlagstoneMat);
  road.position.y = -0.04;
  road.receiveShadow = true;
  g.add(road);
  [-3.95, 3.95].forEach((gx) => {
    const gutter = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 43.8), mats.basaltDark);
    gutter.position.set(gx, 0.08, 0);
    g.add(gutter);
  });

  // Dramatic tall jagged lime-mortar rubble core gable ruin framing the market entrance (Photo image_8da3a178.png!)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.4, 0);
  gableShape.lineTo(2.4, 0);
  gableShape.lineTo(2.15, 2.2);
  gableShape.lineTo(1.25, 3.4);
  gableShape.lineTo(0.15, 4.35);
  gableShape.lineTo(-1.1, 3.7);
  gableShape.lineTo(-2.05, 2.65);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.72, bevelEnabled: false });
  gableGeo.translate(0, 0, -0.36);
  const gableMesh = new THREE.Mesh(gableGeo, mats.limeRubbleMat);
  gableMesh.position.set(-7.1, 1.15, -14.2);
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  g.add(gableMesh);
  // Dark basalt lower facing blocks anchoring the crumbled gable
  const gableBase = new THREE.Mesh(new THREE.BoxGeometry(4.95, 1.25, 0.88), mats.basaltDark);
  gableBase.position.set(-7.1, 1.62, -14.2);
  gableBase.castShadow = true;
  g.add(gableBase);

  // Twin parallel rows of 11 masonry shop platforms (otta) = 22 historic market ruins!
  [-6.8, 6.8].forEach((sideX, sIdx) => {
    for (let i = -5; i <= 5; i++) {
      const stallZ = i * 3.75;
      const hVar = 1.12 + rand() * 0.28;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.1, hVar, 3.35), mats.basaltWall);
      plinth.position.set(sideX, hVar * 0.44, stallZ);
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      g.add(plinth);

      // Molded front stone ledge cap
      const lip = new THREE.Mesh(new THREE.BoxGeometry(4.25, 0.16, 3.45), mats.carvedStone);
      lip.position.set(sideX, hVar * 0.9, stallZ);
      g.add(lip);

      // Alternating horse-side entry step
      if (i % 2 === 0) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.52, 1.65), mats.ochreFlagstoneMat);
        step.position.set(sideX > 0 ? sideX - 2.38 : sideX + 2.38, 0.22, stallZ);
        g.add(step);
      }

      // Broken octagonal/square stone corner pillar stubs of varied height
      if (rand() > 0.25) {
        const stubH = 0.85 + rand() * 1.95;
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.44, stubH, 0.44), mats.carvedStone);
        pil.position.set(
          sideX > 0 ? sideX - 1.45 : sideX + 1.45,
          hVar + stubH * 0.46,
          stallZ + (rand() - 0.5) * 2.0,
        );
        pil.castShadow = true;
        g.add(pil);
      }

      // Irregular crumbling rear ruin wall + lime mortar rubble mound
      const wallH = 0.75 + rand() * 1.65;
      const back = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, wallH, 3.3),
        rand() > 0.38 ? mats.basaltDark : mats.limeRubbleMat,
      );
      back.position.set(sideX > 0 ? sideX + 1.78 : sideX - 1.78, hVar * 0.95 + wallH * 0.48, stallZ);
      back.castShadow = true;
      g.add(back);

      // Scattered fallen stone rubble blocks along plinth tops & market edges
      if (rand() > 0.35) {
        const rubble = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.28 + rand() * 0.22, 0),
          rand() > 0.4 ? mats.basaltDark : mats.limeRubbleMat,
        );
        rubble.scale.set(1.2, 0.65, 1.0);
        rubble.position.set(sideX + (rand() - 0.5) * 2.2, hVar + 0.14, stallZ + (rand() - 0.5) * 1.6);
        rubble.rotation.y = rand() * Math.PI;
        g.add(rubble);
      }

      // Natural dark/mid Sahyadri moss tufts sprouting along ruined stone edges
      if (rand() > 0.32) {
        const tuft = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.24 + rand() * 0.14, 0),
          rand() > 0.45 ? mats.foliageMid : mats.foliageDark,
        );
        tuft.scale.set(1.4, 0.36, 0.95);
        tuft.position.set(
          sideX + (rand() - 0.5) * 1.8,
          hVar * 0.98 + wallH * (rand() > 0.55 ? 0.92 : 0.08),
          stallZ + (rand() - 0.5) * 1.5,
        );
        g.add(tuft);
      }

      // Weathered clay merchant storage jar on select plinths
      if ((Math.abs(i) + sIdx) % 3 === 0) {
        const jar = new THREE.Mesh(
          new THREE.LatheGeometry([
            new THREE.Vector2(0.0, 0),
            new THREE.Vector2(0.3, 0.05),
            new THREE.Vector2(0.4, 0.34),
            new THREE.Vector2(0.22, 0.64),
            new THREE.Vector2(0.28, 0.74),
          ], 10),
          mats.teakWood,
        );
        jar.position.set(sideX, hVar * 0.96, stallZ + 0.65);
        jar.castShadow = true;
        g.add(jar);
      }
    }
  });

  return g;
}

/**
 * 8. JAGDISHWAR TEMPLE — Authentic fortified basalt courtyard enclosure, eastern gopura gateway
 *    & western Ganeshpatti doorway (Photo 5), stark cubic Garbhagriha sanctuary with corbelled eaves,
 *    continuous cusped kangura parapet, 4 slender corner finials (guldasta), scalloped lotus-base
 *    fluted rust-ochre dome (Photos 3, 4 & 5), and open sculpted basalt Nandi bull!
 */
function buildJagdishwarTemple(
  mats: RaigadMaterials,
  torches: TorchFlame[],
  torchLights: THREE.PointLight[],
): THREE.Group {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(62, -28);
  g.position.set(62, baseY, -28);

  // Broad raised rectangular basalt courtyard platform
  const courtW = 22.8;
  const courtD = 17.6;
  const court = new THREE.Mesh(new THREE.BoxGeometry(courtW, 3.0, courtD), mats.cobblePath);
  court.position.y = -1.25;
  court.receiveShadow = true;
  g.add(court);

  // Fortified perimeter basalt enclosure walls with narrow arched slits & golden grass tufts (Photos 3 & 4)
  const wallH = 3.8;
  const wallThick = 1.15;
  const addEnclosureSpan = (x: number, z: number, len: number, rotY: number) => {
    const span = new THREE.Group();
    span.position.set(x, 0, z);
    span.rotation.y = rotY;
    const wMesh = new THREE.Mesh(new THREE.BoxGeometry(len, wallH, wallThick), mats.basaltWall);
    wMesh.position.y = wallH * 0.5 + 0.1;
    wMesh.castShadow = true;
    wMesh.receiveShadow = true;
    span.add(wMesh);

    const coping = new THREE.Mesh(new THREE.BoxGeometry(len + 0.1, 0.28, wallThick + 0.14), mats.basaltDark);
    coping.position.y = wallH + 0.18;
    span.add(coping);

    // Narrow arched arrow slits piercing the outer fort wall
    const slitCount = Math.max(1, Math.floor(len / 4.2));
    for (let i = 0; i < slitCount; i++) {
      const t = slitCount === 1 ? 0 : (i / (slitCount - 1)) - 0.5;
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.35, wallThick + 0.1), mats.ironGateMat);
      slit.position.set(t * (len - 2.6), 2.15, 0);
      span.add(slit);
    }

    // Authentic dry golden Sahyadri grass tufts along weathered stone wall tops (Photo 4!)
    const tuftCount = Math.max(2, Math.floor(len / 3.4));
    for (let i = 0; i < tuftCount; i++) {
      const t = (i / (tuftCount - 1)) - 0.5;
      const tuft = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.26, 0),
        i % 2 === 0 ? mats.foliageMid : mats.foliageDark,
      );
      tuft.scale.set(1.45, 0.34, 0.92);
      tuft.position.set(t * (len - 1.6), wallH + 0.38, ((i % 2) - 0.5) * 0.22);
      span.add(tuft);
    }

    g.add(span);
  };

  // North & South solid fortified walls
  addEnclosureSpan(0, -courtD / 2 + 0.5, courtW, 0);
  addEnclosureSpan(0, courtD / 2 - 0.5, courtW, 0);
  // Inner low cloister verandah plinths (dalan) lining North & South walls
  [-courtD / 2 + 2.1, courtD / 2 - 2.1].forEach((vz) => {
    const dalan = new THREE.Mesh(new THREE.BoxGeometry(courtW - 3.6, 0.65, 2.0), mats.carvedStone);
    dalan.position.set(0, 0.5, vz);
    dalan.receiveShadow = true;
    g.add(dalan);
  });

  // East wall split around the monumental Gopura-style gateway facing Samadhi (+X)
  addEnclosureSpan(courtW / 2 - 0.5, -5.8, 5.8, Math.PI / 2);
  addEnclosureSpan(courtW / 2 - 0.5, 5.8, 5.8, Math.PI / 2);

  // West wall split around the carved Ganeshpatti doorway (Photo 5!) facing Bazaar Peth approach (-X)
  addEnclosureSpan(-courtW / 2 + 0.5, -5.2, 6.8, Math.PI / 2);
  addEnclosureSpan(-courtW / 2 + 0.5, 5.2, 6.8, Math.PI / 2);

  // MONUMENTAL EASTERN GATEWAY facing Shivaji Maharaj Samadhi (Photos 3 & 4!)
  const eastGate = new THREE.Group();
  eastGate.position.set(courtW / 2 - 0.2, 0.2, 0);
  eastGate.rotation.y = Math.PI / 2;
  [-2.25, 2.25].forEach((px) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.75, 5.95, 2.65), mats.basaltDark);
    pier.position.set(px, 2.97, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    eastGate.add(pier);
  });
  // Solid spandrel masonry block with clean pointed arch cutout — zero hollow gap above the arch!
  const egWallShape = new THREE.Shape();
  egWallShape.moveTo(-1.42, 0);
  egWallShape.lineTo(-1.42, 2.25);
  egWallShape.quadraticCurveTo(0, 3.85, 1.42, 2.25);
  egWallShape.lineTo(1.42, 0);
  egWallShape.lineTo(1.68, 0);
  egWallShape.lineTo(1.68, 4.42);
  egWallShape.lineTo(-1.68, 4.42);
  egWallShape.lineTo(-1.68, 0);
  egWallShape.closePath();
  const egSpandrel = new THREE.Mesh(
    new THREE.ExtrudeGeometry(egWallShape, { depth: 2.6, bevelEnabled: false }).translate(0, 0, -1.3),
    mats.basaltDark,
  );
  egSpandrel.castShadow = true;
  egSpandrel.receiveShadow = true;
  eastGate.add(egSpandrel);
  // Subtle recessed carved voussoir trim hugging the pointed arch opening
  const egArch = new THREE.Shape();
  egArch.moveTo(-1.42, 0);
  egArch.lineTo(-1.42, 2.25);
  egArch.quadraticCurveTo(0, 3.85, 1.42, 2.25);
  egArch.lineTo(1.42, 0);
  egArch.lineTo(1.22, 0);
  egArch.lineTo(1.22, 2.15);
  egArch.quadraticCurveTo(0, 3.52, -1.22, 2.15);
  egArch.lineTo(-1.22, 0);
  egArch.closePath();
  eastGate.add(
    new THREE.Mesh(
      new THREE.ExtrudeGeometry(egArch, { depth: 2.74, bevelEnabled: false }).translate(0, 0, -1.37),
      mats.carvedStone,
    ),
  );
  const eCornice = new THREE.Mesh(new THREE.BoxGeometry(6.55, 0.34, 3.12), mats.carvedStone);
  eCornice.position.set(0, 4.42, 0);
  eCornice.castShadow = true;
  eastGate.add(eCornice);
  const eTop = new THREE.Mesh(new THREE.BoxGeometry(6.25, 1.78, 2.72), mats.basaltWall);
  eTop.position.set(0, 5.45, 0);
  eTop.castShadow = true;
  eTop.receiveShadow = true;
  eastGate.add(eTop);
  const eCap = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.28, 2.95), mats.basaltDark);
  eCap.position.set(0, 6.42, 0);
  eastGate.add(eCap);
  g.add(eastGate);

  // WESTERN CARVED TRIPLE-RECESSED DOORWAY with Ganeshpatti keystone (exact match to Photo 5!)
  const westDoor = new THREE.Group();
  westDoor.position.set(-courtW / 2 + 0.5, 0.2, 0);
  westDoor.rotation.y = -Math.PI / 2;
  [-1.32, 1.32].forEach((px) => {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.92, 3.8, 1.42), mats.basaltDark);
    jamb.position.set(px, 1.9, 0);
    jamb.castShadow = true;
    westDoor.add(jamb);
  });
  const wLintel = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.05, 1.5), mats.basaltDark);
  wLintel.position.set(0, 3.55, 0);
  wLintel.castShadow = true;
  westDoor.add(wLintel);
  // Subtle recessed inner molding step matching Photo 5
  const wTrimTop = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.2, 1.56), mats.carvedStone);
  wTrimTop.position.set(0, 3.05, 0);
  westDoor.add(wTrimTop);
  // Ganeshpatti relief plaque centered flush on western lintel (Photo 5!)
  const gPlaque = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.82, 0.24), mats.ganeshpattiMat);
  gPlaque.position.set(0, 3.35, 0.7);
  westDoor.add(gPlaque);
  g.add(westDoor);

  // TALL CUBIC GARBHAGRIHA SANCTUARY (iconic Raigad box + fluted rust-ochre dome — Photos 3, 4 & 5!)
  const sx = -1.6;
  const jagati = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.92, 8.6), mats.carvedStone);
  jagati.position.set(sx, 0.65, 0);
  jagati.castShadow = true;
  jagati.receiveShadow = true;
  g.add(jagati);

  const sanctum = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.9, 7.2), mats.basaltWall);
  sanctum.position.set(sx, 4.05, 0);
  sanctum.castShadow = true;
  sanctum.receiveShadow = true;
  g.add(sanctum);

  // Upper projecting stone chhajja cornice + carved corbel brackets around all 4 sides
  const chhajja = new THREE.Mesh(new THREE.BoxGeometry(8.05, 0.36, 8.05), mats.carvedStone);
  chhajja.position.set(sx, 6.72, 0);
  chhajja.castShadow = true;
  g.add(chhajja);
  for (let i = -3; i <= 3; i += 1.5) {
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.48, 0.42), mats.basaltDark);
    c1.position.set(sx + i, 6.32, 3.72);
    g.add(c1);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.48, 0.42), mats.basaltDark);
    c2.position.set(sx + i, 6.32, -3.72);
    g.add(c2);
    const c3 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.28), mats.basaltDark);
    c3.position.set(sx + 3.72, 6.32, i);
    g.add(c3);
    const c4 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.28), mats.basaltDark);
    c4.position.set(sx - 3.72, 6.32, i);
    g.add(c4);
  }

  // Upper parapet band + continuous cusped kangura cresting around flat roof (Photos 4 & 5!)
  const roofParapet = new THREE.Mesh(new THREE.BoxGeometry(7.35, 0.72, 7.35), mats.basaltDark);
  roofParapet.position.set(sx, 7.26, 0);
  g.add(roofParapet);
  addKanguraFrieze(g, mats, 6.8, 7.58, 3.55, 0.76, 0);
  addKanguraFrieze(g, mats, 6.8, 7.58, -3.55, 0.76, 0);
  const kEast = new THREE.Group();
  kEast.position.set(sx, 0, 0);
  addKanguraFrieze(kEast, mats, 6.8, 7.58, 3.55, 0.76, Math.PI / 2);
  addKanguraFrieze(kEast, mats, 6.8, 7.58, -3.55, 0.76, Math.PI / 2);
  g.add(kEast);

  // 4 SLENDER OCTAGONAL CORNER FINIALS (guldasta) crowning the sanctuary corners (Photos 3, 4 & 5!)
  [-3.25, 3.25].forEach((fx) => {
    [-3.25, 3.25].forEach((fz) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.45, 8), mats.carvedStone);
      col.position.set(sx + fx, 8.2, fz);
      col.castShadow = true;
      g.add(col);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), mats.basaltDark);
      cap.scale.y = 1.15;
      cap.position.set(sx + fx, 9.02, fz);
      g.add(cap);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 6), mats.brass);
      tip.position.set(sx + fx, 9.52, fz);
      g.add(tip);
    });
  });

  // Central square dome drum + ICONIC SCALLOPED LOTUS FLUTED RUST-OCHRE DOME (Photos 4 & 5!)
  const domeDrum = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.9, 3.8), mats.basaltDark);
  domeDrum.position.set(sx, 8.0, 0);
  g.add(domeDrum);
  const centralDome = buildFlutedDome(mats.rustDomeMat, mats.basaltWall, 1.72, 3.35, 14);
  centralDome.position.set(sx, 8.42, 0);
  g.add(centralDome);
  const kalash = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.15, 8), mats.brass);
  kalash.position.set(sx, 12.15, 0);
  g.add(kalash);

  // Carved doorway facing EAST (+X) toward Samadhi & Nandi bull + brass threshold lamps (samai)
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.0, 2.2), mats.carvedStone);
  doorFrame.position.set(sx + 3.62, 2.6, 0);
  g.add(doorFrame);
  const doorVoid = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.35, 1.35), mats.ironGateMat);
  doorVoid.position.set(sx + 3.64, 2.28, 0);
  g.add(doorVoid);
  // Hanging ritual brass temple bell (ghanta) suspended on an iron chain before the east threshold
  const bellArm = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 0.1), mats.ironGateMat);
  bellArm.position.set(sx + 3.98, 3.72, 0);
  g.add(bellArm);
  const bellChain = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 6), mats.ironGateMat);
  bellChain.position.set(sx + 4.28, 3.34, 0);
  g.add(bellChain);
  const bellCap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mats.brass);
  bellCap.position.set(sx + 4.28, 2.98, 0);
  g.add(bellCap);
  const bellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.24, 0.34, 14), mats.brass);
  bellBody.position.set(sx + 4.28, 2.8, 0);
  bellBody.castShadow = true;
  g.add(bellBody);
  const bellLip = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 6, 14), mats.brass);
  bellLip.rotation.x = Math.PI / 2;
  bellLip.position.set(sx + 4.28, 2.63, 0);
  g.add(bellLip);
  const bellClapper = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), mats.ironGateMat);
  bellClapper.position.set(sx + 4.28, 2.57, 0);
  g.add(bellClapper);
  [-1.4, 1.4].forEach((sz) => {
    const samai = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 1.05, 8), mats.brass);
    samai.position.set(sx + 4.35, 1.5, sz);
    g.add(samai);
    const diyaFlame = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), mats.flame);
    diyaFlame.position.set(sx + 4.35, 2.08, sz);
    g.add(diyaFlame);
  });

  // Secondary doorway on west face (-X) so western visitors see sanctuary face directly
  const wDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.75, 1.95), mats.carvedStone);
  wDoorFrame.position.set(sx - 3.62, 2.45, 0);
  g.add(wDoorFrame);
  const wDoorVoid = new THREE.Mesh(new THREE.BoxGeometry(0.52, 2.15, 1.2), mats.ironGateMat);
  wDoorVoid.position.set(sx - 3.64, 2.15, 0);
  g.add(wDoorVoid);

  // OPEN SCULPTED BLACK BASALT NANDI BULL facing sanctum directly on low pedestal (no white cone roof — Photos 3 & 4!)
  const nandiGroup = new THREE.Group();
  nandiGroup.position.set(sx + 6.4, 0.25, 0);
  nandiGroup.rotation.y = Math.PI; // Faces West (-X) straight into the Garbhagriha doorway
  const nPed = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.45, 1.45), mats.carvedStone);
  nPed.position.y = 0.22;
  nPed.receiveShadow = true;
  nandiGroup.add(nPed);
  const nBody = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.72, 0.84), mats.basaltDark);
  nBody.position.set(0, 0.82, 0);
  nBody.castShadow = true;
  nandiGroup.add(nBody);
  const nHump = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mats.basaltDark);
  nHump.position.set(0.32, 1.22, 0);
  nandiGroup.add(nHump);
  const nHead = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.4), mats.basaltDark);
  nHead.position.set(0.92, 1.06, 0);
  nandiGroup.add(nHead);
  [-0.17, 0.17].forEach((hz) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 6), mats.carvedStone);
    horn.position.set(0.84, 1.38, hz);
    horn.rotation.z = -0.35;
    nandiGroup.add(horn);
  });
  const nGarland = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.05, 6, 12), mats.marigold);
  nGarland.rotation.y = Math.PI / 2;
  nGarland.position.set(0.65, 1.0, 0);
  nandiGroup.add(nGarland);
  g.add(nandiGroup);

  // Connecting paved basalt ceremonial apron leading directly East to Samadhi chhatri terrace!
  const bridgeApron = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.9, 6.2), mats.cobblePath);
  bridgeApron.position.set(courtW / 2 + 2.8, -0.15, 0.4);
  bridgeApron.receiveShadow = true;
  g.add(bridgeApron);

  // Traditional Deepmala oil-lamp pillar just outside western doorway approach
  const deepBase = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.72, 1.4), mats.carvedStone);
  deepBase.position.set(-courtW / 2 - 2.0, 0.36, 4.2);
  g.add(deepBase);
  const deepTower = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.56, 5.2, 8), mats.basaltWall);
  deepTower.position.set(-courtW / 2 - 2.0, 3.25, 4.2);
  deepTower.castShadow = true;
  g.add(deepTower);
  for (let tier = 0; tier < 4; tier++) {
    const ty = 1.65 + tier * 1.05;
    const tr = 0.55 - tier * 0.07;
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + tier * 0.4;
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), mats.flame);
      glow.position.set(-courtW / 2 - 2.0 + Math.cos(a) * (tr + 0.14), ty, 4.2 + Math.sin(a) * (tr + 0.14));
      g.add(glow);
    }
  }

  const t = createTorchBrazier(mats, torches, 4.4);
  t.position.set(sx + 5.2, 0.25, 2.8);
  g.add(t);

  const templeLight = new THREE.PointLight(0xffa947, 16, 22, 1.8);
  templeLight.position.set(sx + 4.8, 2.6, 0);
  g.add(templeLight);
  torchLights.push(templeLight);

  return g;
}

/**
 * 9. SHIVAJI MAHARAJ SAMADHI — Authentic elevated octagonal terrace, access stairs, solid octagonal
 *    parapet wall, open 8-pillared stone chhatri pavilion with pointed Maratha arches, projecting
 *    chhajja eaves, pale weathered bulbous dome (Photos 3 & 4), and black basalt Samadhi plinth!
 */
function buildSamadhi(
  mats: RaigadMaterials,
  flags: AnimatedFlag[],
  torches: TorchFlame[],
  torchLights: THREE.PointLight[],
): THREE.Group {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(82, -26);
  g.position.set(82, baseY, -26);

  // Elevated octagonal paved stone terrace anchoring cleanly into hillside (Photo 3!)
  const terrace = new THREE.Mesh(new THREE.CylinderGeometry(8.4, 9.2, 2.2, 8), mats.basaltWall);
  terrace.position.y = -0.82;
  terrace.rotation.y = Math.PI / 8;
  terrace.receiveShadow = true;
  g.add(terrace);

  const floor = new THREE.Mesh(new THREE.CylinderGeometry(8.15, 8.15, 0.22, 8), mats.cobblePath);
  floor.position.y = 0.24;
  floor.rotation.y = Math.PI / 8;
  floor.receiveShadow = true;
  g.add(floor);

  // Broad carved basalt access staircases approaching from West (temple) & South (Photo 3!)
  [Math.PI, Math.PI * 0.5].forEach((dirAngle) => {
    const stairGroup = new THREE.Group();
    stairGroup.rotation.y = -dirAngle + Math.PI / 2;
    for (let s = 0; s < 5; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 0.68), mats.carvedStone);
      step.position.set(0, -0.8 + s * 0.25, 9.6 - s * 0.58);
      step.receiveShadow = true;
      stairGroup.add(step);
    }
    g.add(stairGroup);
  });

  // Solid octagonal carved basalt parapet wall encircling terrace (with entry gaps facing Temple & South!)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    // Open bays facing West (-X, toward Jagadishwar Temple) and South (+Z)
    if (i === 4 || i === 2) continue;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.35, 0.62), mats.basaltDark);
    seg.position.set(Math.cos(a) * 7.2, 1.0, Math.sin(a) * 7.2);
    seg.rotation.y = -a + Math.PI / 2;
    seg.castShadow = true;
    g.add(seg);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.2, 0.78), mats.carvedStone);
    cap.position.set(Math.cos(a) * 7.2, 1.72, Math.sin(a) * 7.2);
    cap.rotation.y = -a + Math.PI / 2;
    g.add(cap);
  }

  // CHHATRI PAVILION: Stepped octagonal plinth base
  const chhatriPlinth = new THREE.Mesh(new THREE.CylinderGeometry(4.35, 4.75, 0.95, 8), mats.carvedStone);
  chhatriPlinth.position.y = 0.78;
  chhatriPlinth.rotation.y = Math.PI / 8;
  chhatriPlinth.castShadow = true;
  chhatriPlinth.receiveShadow = true;
  g.add(chhatriPlinth);

  // 8 carved octagonal stone columns supporting pointed arched bays & corbelled eaves (Photos 3 & 4!)
  const colR = 3.55;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const cx = Math.cos(a) * colR;
    const cz = Math.sin(a) * colR;
    const cBase = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.45, 0.66), mats.basaltDark);
    cBase.position.set(cx, 1.48, cz);
    g.add(cBase);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 3.65, 8), mats.basaltWall);
    col.position.set(cx, 3.45, cz);
    col.castShadow = true;
    g.add(col);
    const cCap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.3, 0.7), mats.carvedStone);
    cCap.position.set(cx, 5.38, cz);
    g.add(cCap);

    // Connecting lintel beam & delicate arched spandrel between adjacent columns
    const midA = a + Math.PI / 8;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.86, 0.52), mats.basaltDark);
    lintel.position.set(Math.cos(midA) * (colR - 0.14), 5.65, Math.sin(midA) * (colR - 0.14));
    lintel.rotation.y = -midA + Math.PI / 2;
    lintel.castShadow = true;
    g.add(lintel);
  }

  // Projecting octagonal chhajja sloping eaves overhanging all 8 bays (Photos 3 & 4!)
  const eave = new THREE.Mesh(new THREE.CylinderGeometry(4.45, 5.15, 0.55, 8), mats.basaltDark);
  eave.position.y = 6.18;
  eave.rotation.y = Math.PI / 8;
  eave.castShadow = true;
  g.add(eave);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.85, 0.88, 12), mats.carvedStone);
  drum.position.y = 6.72;
  g.add(drum);

  // Iconic PALE WEATHERED LIME-PLASTERED BULBOUS CHHATRI DOME (exact match to Photos 3 & 4!)
  const samadhiDome = buildFlutedDome(mats.agedDomePlaster, mats.basaltDark, 3.15, 4.15, 16);
  samadhiDome.position.y = 6.95;
  g.add(samadhiDome);

  const kalash = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.35, 10), mats.brass);
  kalash.position.y = 11.45;
  g.add(kalash);

  // Sacred black basalt Samadhi memorial plinth centered inside the open 8-pillared pavilion
  const innerBase = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 2.0, 0.72, 8), mats.basaltDark);
  innerBase.position.y = 1.6;
  g.add(innerBase);
  const innerTop = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.52, 0.52, 8), mats.carvedStone);
  innerTop.position.y = 2.18;
  g.add(innerTop);

  // Marigold garland rings honoring Chhatrapati Shivaji Maharaj
  const garland = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.14, 8, 24), mats.marigold);
  garland.rotation.x = Math.PI / 2;
  garland.position.y = 2.0;
  g.add(garland);
  const innerGarland = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.11, 8, 20), mats.marigold);
  innerGarland.rotation.x = Math.PI / 2;
  innerGarland.position.y = 2.48;
  g.add(innerGarland);

  // Ceremonial brass lamps flanking the West entrance facing Jagadishwar Temple
  [-2.5, 2.5].forEach((lz, i) => {
    const b = createTorchBrazier(mats, torches, 5.2 + i);
    b.position.set(-5.2, 0.35, lz);
    g.add(b);
  });

  // Tall reverent saffron flag watching over the eastern Sahyadri skyline
  const flag = createBhagwaFlag(mats, 9.2, 4.8, flags, 3.1);
  flag.position.set(5.4, 0.35, -4.1);
  g.add(flag);

  const samadhiLight = new THREE.PointLight(0xffb857, 16, 22, 1.8);
  samadhiLight.position.set(0, 3.6, 0);
  g.add(samadhiLight);
  torchLights.push(samadhiLight);

  return g;
}

/**
 * 10. TAKMAK TOK — Authentic narrow curving red-laterite dirt & stratified basalt rock spur trail
 *     flanked on BOTH sides by rustic double-rail iron cliff safety fences jutting over the clouds.
 */
function buildTakmakTok(mats: RaigadMaterials, flags: AnimatedFlag[]): THREE.Group {
  const g = new THREE.Group();
  const ox = -36;
  const oz = -84;
  const baseY = getTerrainHeight(ox, oz);
  g.position.set(ox, baseY, oz);

  const rand = seededRand(16745);

  // Curving ridge spine in local coords leading from southern approach (+X,+Z) out to cliff prow (0, -7.8)
  const spine: Array<{ x: number; z: number; w: number; dy: number }> = [
    { x: 10.2, z: 14.5, w: 3.8, dy: 0.05 },
    { x: 7.4, z: 10.8, w: 3.4, dy: -0.05 },
    { x: 4.5, z: 7.2, w: 3.1, dy: 0.08 },
    { x: 2.0, z: 3.6, w: 2.85, dy: 0.18 },
    { x: 0.5, z: 0.2, w: 2.7, dy: 0.12 },
    { x: -0.2, z: -3.1, w: 2.9, dy: 0.25 },
    { x: -0.5, z: -6.2, w: 3.3, dy: 0.36 },
    { x: -0.2, z: -8.6, w: 3.0, dy: 0.28 },
  ];

  // Dramatic layered Deccan basalt crag cliff massif plunging steeply into the valley clouds
  const cragSpecs = [
    { x: -0.4, z: -5.8, rt: 4.6, rb: 2.6, h: 26, rx: 0.04, rz: -0.05 },
    { x: -2.8, z: -3.0, rt: 3.4, rb: 2.0, h: 22, rx: 0.06, rz: 0.12 },
    { x: 2.7, z: -2.4, rt: 3.5, rb: 1.9, h: 23, rx: -0.05, rz: -0.1 },
    { x: 1.6, z: 2.8, rt: 4.2, rb: 2.8, h: 20, rx: 0.03, rz: 0.05 },
    { x: 5.8, z: 8.6, rt: 4.8, rb: 3.5, h: 17, rx: 0.02, rz: -0.04 },
    { x: -0.6, z: -8.4, rt: 3.1, rb: 1.5, h: 28, rx: -0.06, rz: 0.03 },
  ];
  cragSpecs.forEach((c) => {
    const crag = new THREE.Mesh(
      new THREE.CylinderGeometry(c.rt, c.rb, c.h, 9),
      mats.basaltDark,
    );
    crag.position.set(c.x, -c.h * 0.5 - 0.85, c.z);
    crag.rotation.set(c.rx, rand() * Math.PI, c.rz);
    crag.castShadow = true;
    crag.receiveShadow = true;
    g.add(crag);
  });

  // Helper to place a continuous oriented iron bar between two 3D points
  const addFenceBar = (p1: THREE.Vector3, p2: THREE.Vector3, radius: number, mat: THREE.Material) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    if (len < 0.05) return;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 6), mat);
    bar.position.copy(p1).add(p2).multiplyScalar(0.5);
    bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    bar.castShadow = true;
    g.add(bar);
  };

  // Compute left/right cliff rim edge points for trail slabs & double-rail iron safety fences
  const leftEdges: THREE.Vector3[] = [];
  const rightEdges: THREE.Vector3[] = [];
  for (let i = 0; i < spine.length; i++) {
    const cur = spine[i];
    const prev = spine[Math.max(0, i - 1)];
    const next = spine[Math.min(spine.length - 1, i + 1)];
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const tlen = Math.hypot(tx, tz) || 1;
    // Left normal when walking along tangent (towards -Z cliff prow)
    const nx = -tz / tlen;
    const nz = tx / tlen;
    const groundY = Math.max(getTerrainHeight(ox + cur.x, oz + cur.z) - baseY, -0.3) + cur.dy;
    const halfW = cur.w * 0.5;
    leftEdges.push(new THREE.Vector3(cur.x + nx * halfW, groundY, cur.z + nz * halfW));
    rightEdges.push(new THREE.Vector3(cur.x - nx * halfW, groundY, cur.z - nz * halfW));
  }

  for (let i = 0; i < spine.length - 1; i++) {
    const a = spine[i];
    const b = spine[i + 1];
    const ya = (leftEdges[i].y + rightEdges[i].y) * 0.5;
    const yb = (leftEdges[i + 1].y + rightEdges[i + 1].y) * 0.5;
    const midX = (a.x + b.x) * 0.5;
    const midZ = (a.z + b.z) * 0.5;
    const midY = (ya + yb) * 0.5;
    const segLen = Math.hypot(b.x - a.x, b.z - a.z) + 0.65;
    const segW = (a.w + b.w) * 0.5;
    const yaw = Math.atan2(b.x - a.x, b.z - a.z);
    const pitch = Math.atan2(yb - ya, Math.hypot(b.x - a.x, b.z - a.z));

    // Red-laterite earthen spur trail surface
    const trailDeck = new THREE.Mesh(
      new THREE.BoxGeometry(segW + 0.5, 0.72, segLen),
      mats.lateriteEarth,
    );
    trailDeck.position.set(midX, midY - 0.36, midZ);
    trailDeck.rotation.set(-pitch, yaw, 0, 'YXZ');
    trailDeck.receiveShadow = true;
    trailDeck.castShadow = true;
    g.add(trailDeck);

    // Grassy/mossy basalt cliff shoulders bulging beneath both sides of the spur
    [-1, 1].forEach((side) => {
      const shoulder = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 0.95, segLen * 0.98),
        mats.foliageMid,
      );
      const sx = midX + Math.cos(yaw) * side * (segW * 0.5 + 0.55);
      const sz = midZ - Math.sin(yaw) * side * (segW * 0.5 + 0.55);
      shoulder.position.set(sx, midY - 0.72 - rand() * 0.14, sz);
      shoulder.rotation.set(-pitch, yaw, side * -0.22, 'YXZ');
      shoulder.receiveShadow = true;
      g.add(shoulder);

      // Exposed rock outcrops along the path tread
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.32 + rand() * 0.25, 0),
        mats.basaltDark,
      );
      rock.scale.set(1.5, 0.34, 1.1);
      rock.position.set(
        midX + (rand() - 0.5) * (segW * 0.6),
        midY - 0.04,
        midZ + (rand() - 0.5) * 1.4,
      );
      rock.rotation.y = rand() * Math.PI;
      rock.receiveShadow = true;
      g.add(rock);
    });
  }

  // Rustic double-rail iron cliff safety fences along BOTH sides of the narrow spur
  const railHeights = [0.56, 1.06];
  [leftEdges, rightEdges].forEach((edges) => {
    for (let i = 0; i < edges.length; i++) {
      const p = edges[i];
      // Vertical steel/iron post anchored in rock shoulder
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 1.24, 6), mats.ironGateMat);
      post.position.set(p.x, p.y + 0.52, p.z);
      post.castShadow = true;
      g.add(post);

      if (i < edges.length - 1) {
        const next = edges[i + 1];
        // Mid-span post for authentic tightly spaced Takmak Tok safety fencing
        const midPostPos = new THREE.Vector3().addVectors(p, next).multiplyScalar(0.5);
        const midPost = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.06, 1.2, 6), mats.ironGateMat);
        midPost.position.set(midPostPos.x, midPostPos.y + 0.5, midPostPos.z);
        midPost.castShadow = true;
        g.add(midPost);

        railHeights.forEach((rh) => {
          addFenceBar(
            new THREE.Vector3(p.x, p.y + rh, p.z),
            new THREE.Vector3(next.x, next.y + rh, next.z),
            0.036,
            mats.ironGateMat,
          );
        });
      }
    }
  });

  // Closing prow turnaround fence connecting left & right cliff tips above the clouds
  const tipL = leftEdges[leftEdges.length - 1];
  const tipR = rightEdges[rightEdges.length - 1];
  const tipMid = new THREE.Vector3().addVectors(tipL, tipR).multiplyScalar(0.5);
  tipMid.z -= 1.0;
  const prowPost = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.07, 1.26, 6), mats.ironGateMat);
  prowPost.position.set(tipMid.x, tipMid.y + 0.52, tipMid.z);
  g.add(prowPost);
  railHeights.forEach((rh) => {
    addFenceBar(
      new THREE.Vector3(tipL.x, tipL.y + rh, tipL.z),
      new THREE.Vector3(tipMid.x, tipMid.y + rh, tipMid.z),
      0.038,
      mats.ironGateMat,
    );
    addFenceBar(
      new THREE.Vector3(tipMid.x, tipMid.y + rh, tipMid.z),
      new THREE.Vector3(tipR.x, tipR.y + rh, tipR.z),
      0.038,
      mats.ironGateMat,
    );
  });

  // Stone warning plinth & wind-whipped Bhagwa flag on the northern precipice tip
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.45, 0.95), mats.carvedStone);
  pillar.position.set(tipR.x - 0.85, tipR.y + 0.55, tipR.z + 1.8);
  pillar.castShadow = true;
  g.add(pillar);

  const flag = createBhagwaFlag(mats, 6.8, 3.6, flags, 5.1);
  flag.position.set(tipMid.x - 0.3, tipMid.y + 0.05, tipMid.z + 0.35);
  g.add(flag);

  return g;
}

/**
 * Helper: Builds a multi-tier octagonal black basalt ruined watchtower matching Raigad's
 * iconic twin arcade towers (arched gallery windows, projecting corbel drip bands,
 * crumbling roofless moss-topped upper arches).
 */
function buildOctagonalRuinTower(
  mats: RaigadMaterials,
  radius: number,
  tiers: number,
  seed: number,
): THREE.Group {
  const tg = new THREE.Group();
  const rand = seededRand(seed);
  const sides = 8;

  // Stepped octagonal basalt plinth anchored deep into terrain slope
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(radius + 0.65, radius + 0.92, 4.4, sides),
    mats.basaltDark,
  );
  plinth.position.y = -1.6;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  tg.add(plinth);

  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(radius + 0.35, radius + 0.48, 0.38, sides),
    mats.carvedStone,
  );
  baseRing.position.y = 0.72;
  tg.add(baseRing);

  const tierH = 3.25;
  for (let t = 0; t < tiers; t++) {
    const r = radius - t * 0.28;
    const y0 = 0.9 + t * (tierH + 0.45);
    const isTopRuin = t === tiers - 1;
    const faceW = 2 * r * Math.sin(Math.PI / sides);

    // Dark hollow interior shaft behind arched openings for crisp architectural depth
    if (!isTopRuin) {
      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.72, r * 0.76, tierH, sides),
        mats.ironGateMat,
      );
      core.position.y = y0 + tierH * 0.5;
      tg.add(core);
    }

    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      const sideGroup = new THREE.Group();
      sideGroup.position.set(Math.sin(a) * (r * 0.92), y0, Math.cos(a) * (r * 0.92));
      sideGroup.rotation.y = a;

      // Crumbling gap variation on upper roofless tier
      const skipArch = isTopRuin && rand() < 0.28;
      const pillarH = isTopRuin ? tierH * (0.68 + rand() * 0.22) : tierH;

      // Left & right octagonal masonry piers flanking arched gallery window
      const pierW = faceW * 0.27;
      [-faceW * 0.36, faceW * 0.36].forEach((px) => {
        const pier = new THREE.Mesh(
          new THREE.BoxGeometry(pierW, pillarH, 0.58),
          t % 2 === 0 ? mats.basaltWall : mats.basaltDark,
        );
        pier.position.set(px, pillarH * 0.5, 0);
        pier.castShadow = true;
        pier.receiveShadow = true;
        sideGroup.add(pier);
      });

      // Lower window apron sill
      const sill = new THREE.Mesh(
        new THREE.BoxGeometry(faceW * 0.98, 0.72, 0.62),
        mats.basaltWall,
      );
      sill.position.set(0, 0.36, 0);
      sideGroup.add(sill);

      if (!skipArch) {
        // Pointed/rounded arch lintel spanning between piers
        const lintel = new THREE.Mesh(
          new THREE.BoxGeometry(faceW * 0.98, isTopRuin ? 0.62 : 0.78, 0.6),
          mats.basaltWall,
        );
        lintel.position.set(0, pillarH - 0.34, 0);
        lintel.castShadow = true;
        sideGroup.add(lintel);

        // Twin inner haunch stones simulating arched gallery top
        [-faceW * 0.16, faceW * 0.16].forEach((hx, hi) => {
          const haunch = new THREE.Mesh(
            new THREE.BoxGeometry(faceW * 0.22, 0.42, 0.56),
            mats.basaltDark,
          );
          haunch.position.set(hx, pillarH - 0.72, 0);
          haunch.rotation.z = hi === 0 ? -0.45 : 0.45;
          sideGroup.add(haunch);
        });
      }

      // Moss & rubble tufts crowning the ruined roofless arcade
      if (isTopRuin) {
        const moss = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.32 + rand() * 0.24, 0),
          rand() > 0.4 ? mats.foliageMid : mats.limeRubbleMat,
        );
        moss.scale.set(1.6, 0.48, 0.85);
        moss.position.set((rand() - 0.5) * faceW * 0.4, pillarH + 0.08, 0);
        sideGroup.add(moss);
      }

      tg.add(sideGroup);
    }

    // Projecting corbelled drip molding band separating tiers
    if (!isTopRuin) {
      const bandY = y0 + tierH + 0.22;
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(r + 0.38, r + 0.14, 0.42, sides),
        mats.carvedStone,
      );
      band.position.y = bandY;
      band.castShadow = true;
      tg.add(band);

      // Corbel dentil brackets under lower tier drip band (iconic Raigad tower detail)
      if (t === 0) {
        for (let b = 0; b < 16; b++) {
          const ba = (b / 16) * Math.PI * 2;
          const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 0.32), mats.basaltDark);
          bracket.position.set(Math.sin(ba) * (r + 0.18), bandY - 0.35, Math.cos(ba) * (r + 0.18));
          bracket.rotation.y = ba;
          tg.add(bracket);
        }
      }
    }
  }

  return tg;
}

/** Add strategic circular basalt watchtowers (buruj) + twin iconic octagonal ruined gallery towers */
function buildPerimeterWatchtowers(mats: RaigadMaterials, flags: AnimatedFlag[]): THREE.Group {
  const g = new THREE.Group();
  const towers = [
    { x: -58, z: 36, r: 3.9, h: 15, flag: true },
    { x: 24, z: 54, r: 4.1, h: 16, flag: true },
    { x: -64, z: -38, r: 3.8, h: 14, flag: false },
    { x: 74, z: -58, r: 3.6, h: 13, flag: false },
  ];

  towers.forEach((tw, idx) => {
    const by = getTerrainHeight(tw.x, tw.z);
    const tg = new THREE.Group();
    tg.position.set(tw.x, by, tw.z);
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(tw.r, tw.r * 1.24, tw.h, 16),
      mats.basaltWall,
    );
    body.position.y = -tw.h * 0.22;
    body.castShadow = true;
    body.receiveShadow = true;
    tg.add(body);

    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(tw.r + 0.22, tw.r + 0.08, 0.42, 16),
      mats.carvedStone,
    );
    ring.position.y = tw.h * 0.28;
    tg.add(ring);

    for (let m = 0; m < 8; m++) {
      const a = (m / 8) * Math.PI * 2;
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.88, 0.56), mats.basaltDark);
      merlon.position.set(Math.cos(a) * (tw.r - 0.12), tw.h * 0.31 + 0.42, Math.sin(a) * (tw.r - 0.12));
      merlon.rotation.y = -a + Math.PI / 2;
      tg.add(merlon);
    }

    if (tw.flag) {
      const f = createBhagwaFlag(mats, 6.2, 3.2, flags, 1.7 + idx * 1.3);
      f.position.set(0, tw.h * 0.31 + 0.35, 0);
      tg.add(f);
    }
    g.add(tg);
  });

  // Twin multi-tier octagonal black basalt ruined gallery watchtowers on the NW Balekilla bastion rim
  const tallOct = buildOctagonalRuinTower(mats, 3.35, 3, 16801);
  const tallY = getTerrainHeight(-38, 2);
  tallOct.position.set(-38, tallY, 2);
  g.add(tallOct);

  const shortOct = buildOctagonalRuinTower(mats, 2.85, 2, 16802);
  const shortY = getTerrainHeight(-45, -1);
  shortOct.position.set(-45, shortY, -1);
  g.add(shortOct);

  // Connecting crumbling basalt curtain bastion wall linking the twin octagonal watchtowers
  const wallMidX = -41.5;
  const wallMidZ = 0.5;
  const wallY = Math.min(tallY, shortY);
  const linkWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.2, 1.65), mats.basaltWall);
  linkWall.position.set(wallMidX, wallY + 1.8, wallMidZ);
  linkWall.rotation.y = Math.atan2(3, 7);
  linkWall.castShadow = true;
  linkWall.receiveShadow = true;
  g.add(linkWall);

  const linkCore = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.05, 1.1), mats.limeRubbleMat);
  linkCore.position.set(wallMidX, wallY + 4.7, wallMidZ);
  linkCore.rotation.y = Math.atan2(3, 7);
  g.add(linkCore);

  return g;
}

/**
 * WAGHYA DOG MEMORIAL — Authentic square weathered black basalt plinth, stepped cornice cap,
 * white marble Marathi inscription plaque, and sculpted dark bronze patina seated loyal hound statue
 * placed beside Chhatrapati Shivaji Maharaj Samadhi.
 */
function buildWaghyaMemorial(mats: RaigadMaterials): THREE.Group {
  const g = new THREE.Group();
  const wx = 92;
  const wz = -21;
  const baseY = getTerrainHeight(wx, wz);
  g.position.set(wx, baseY, wz);
  // Angled SW so Samadhi visitors approaching from (82, -12) see the Marathi plaque and hound profile clearly
  g.rotation.y = -0.35;

  // Low stepped basalt ground pad anchoring plinth cleanly into terrain
  const apron = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.55, 4.2), mats.ochreFlagstoneMat);
  apron.position.y = -0.1;
  apron.receiveShadow = true;
  g.add(apron);

  const footStep = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.34, 2.8), mats.basaltDark);
  footStep.position.y = 0.28;
  footStep.castShadow = true;
  footStep.receiveShadow = true;
  g.add(footStep);

  // Main weathered square black basalt pedestal shaft
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.25, 2.1), mats.basaltWall);
  plinth.position.y = 1.56;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Projecting stepped cornice cap & top die
  const corniceLower = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.2, 2.34), mats.carvedStone);
  corniceLower.position.y = 2.74;
  corniceLower.castShadow = true;
  g.add(corniceLower);

  const corniceUpper = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.22, 2.48), mats.basaltDark);
  corniceUpper.position.y = 2.94;
  corniceUpper.castShadow = true;
  g.add(corniceUpper);

  const statuePad = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.16, 1.78), mats.carvedStone);
  statuePad.position.y = 3.12;
  g.add(statuePad);

  // White marble Marathi inscription plaque inlaid on front (+Z) face
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.92, 0.08), mats.waghyaPlaqueMat);
  plaque.position.set(0, 1.62, 1.07);
  g.add(plaque);

  // Sculpted dark bronze patina seated loyal hound statue (Waghya)
  const dog = new THREE.Group();
  dog.position.set(0, 3.2, 0);

  // Base bronze integral plinth under paws
  const bronzePlate = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.1, 1.38), mats.bronzePatinaMat);
  bronzePlate.position.y = 0.05;
  dog.add(bronzePlate);

  // Seated haunches / hindquarters
  const haunches = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), mats.bronzePatinaMat);
  haunches.scale.set(0.95, 0.85, 1.15);
  haunches.position.set(0, 0.36, -0.26);
  haunches.castShadow = true;
  dog.add(haunches);

  // Angled muscular torso rising toward chest
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.35, 1.08, 12), mats.bronzePatinaMat);
  torso.position.set(0, 0.72, 0.02);
  torso.rotation.x = 0.42;
  torso.castShadow = true;
  dog.add(torso);

  // Deep proud chest
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), mats.bronzePatinaMat);
  chest.scale.set(0.96, 1.08, 0.9);
  chest.position.set(0, 1.06, 0.24);
  chest.castShadow = true;
  dog.add(chest);

  // Straight alert forelegs & paws
  [-0.17, 0.17].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.96, 8), mats.bronzePatinaMat);
    leg.position.set(lx, 0.56, 0.34);
    leg.rotation.x = -0.06;
    leg.castShadow = true;
    dog.add(leg);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mats.bronzePatinaMat);
    paw.scale.set(0.95, 0.55, 1.35);
    paw.position.set(lx, 0.11, 0.42);
    dog.add(paw);
  });

  // Upright neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.21, 0.42, 10), mats.bronzePatinaMat);
  neck.position.set(0, 1.34, 0.31);
  neck.rotation.x = 0.14;
  neck.castShadow = true;
  dog.add(neck);

  // Alert hound head, tapered snout & drooping ears
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), mats.bronzePatinaMat);
  head.scale.set(0.92, 0.9, 1.15);
  head.position.set(0, 1.58, 0.36);
  head.castShadow = true;
  dog.add(head);

  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.11, 0.32, 8), mats.bronzePatinaMat);
  snout.position.set(0, 1.54, 0.56);
  snout.rotation.x = Math.PI * 0.52;
  dog.add(snout);

  [-0.17, 0.17].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.15), mats.bronzePatinaMat);
    ear.position.set(ex, 1.48, 0.33);
    ear.rotation.z = ex > 0 ? -0.22 : 0.22;
    ear.rotation.x = 0.12;
    dog.add(ear);
  });

  // Curled tail resting along plinth side
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.042, 6, 12, Math.PI * 1.1), mats.bronzePatinaMat);
  tail.position.set(0.22, 0.28, -0.5);
  tail.rotation.y = Math.PI * 0.42;
  tail.rotation.x = Math.PI * 0.32;
  dog.add(tail);

  g.add(dog);

  // Marigold offering ring resting at front step
  const marigoldRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 6, 14), mats.marigold);
  marigoldRing.rotation.x = Math.PI / 2;
  marigoldRing.position.set(0, 3.24, 0.72);
  g.add(marigoldRing);

  return g;
}

/**
 * DHANYA KOTHAR (GRANARY RUINS) — Low vaulted royal grain storage chambers east of
 * Gangasagar Lake with thick weathered basalt walls, lime-mortar rubble caps, and weeds.
 */
function buildGranaryRuins(mats: RaigadMaterials): THREE.Group {
  const g = new THREE.Group();
  const gx = 19;
  const gz = -22;
  const baseY = getTerrainHeight(gx, gz);
  g.position.set(gx, baseY, gz);
  g.rotation.y = -0.14;

  const rand = seededRand(16748);

  // Common raised basalt foundation plinth holding 3 vaulted storage bays
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.1, 14.4), mats.basaltDark);
  plinth.position.y = 0.05;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  const floorDeck = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.2, 13.8), mats.ochreFlagstoneMat);
  floorDeck.position.y = 0.62;
  floorDeck.receiveShadow = true;
  g.add(floorDeck);

  // Back solid retaining wall (East face)
  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.82, 2.75, 13.9), mats.basaltWall);
  eastWall.position.set(2.8, 1.98, 0);
  eastWall.castShadow = true;
  eastWall.receiveShadow = true;
  g.add(eastWall);

  // 4 transverse dividing walls forming 3 ruined vaulted granary bays facing Gangasagar Lake
  [-6.6, -2.2, 2.2, 6.6].forEach((bz, bi) => {
    const wh = bi === 1 || bi === 2 ? 2.65 : 2.15;
    const divWall = new THREE.Mesh(new THREE.BoxGeometry(6.2, wh, 0.78), mats.basaltWall);
    divWall.position.set(0, 0.72 + wh * 0.5, bz);
    divWall.castShadow = true;
    divWall.receiveShadow = true;
    g.add(divWall);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.52, 0.62), mats.limeRubbleMat);
    cap.position.set(0.15, 0.72 + wh + 0.2, bz);
    g.add(cap);

    // Grass / moss clumps sprouting along rubble caps
    const weed = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.28 + rand() * 0.16, 0),
      mats.foliageMid,
    );
    weed.scale.set(1.7, 0.45, 0.9);
    weed.position.set(-1.2 + rand() * 2.5, 0.72 + wh + 0.42, bz);
    g.add(weed);
  });

  // Low crumbled vault ribs & fallen rubble inside bays
  [-4.4, 0, 4.4].forEach((cz, ci) => {
    const lintelRemnant = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.55, 4.2),
      ci === 1 ? mats.limeRubbleMat : mats.basaltDark,
    );
    lintelRemnant.position.set(-2.7, 2.55 - ci * 0.18, cz);
    lintelRemnant.castShadow = true;
    g.add(lintelRemnant);

    for (let r = 0; r < 3; r++) {
      const stone = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.28 + rand() * 0.2, 0),
        r % 2 === 0 ? mats.basaltDark : mats.limeRubbleMat,
      );
      stone.scale.set(1.2, 0.55, 0.9);
      stone.position.set(-1.6 + rand() * 3.0, 0.85, cz + (rand() - 0.5) * 2.6);
      stone.rotation.y = rand() * Math.PI;
      g.add(stone);
    }
  });

  return g;
}

/** Build the Raigad plateau terrain mesh with slope/elevation/strata splat blending (Deccan basalt cliffs, golden rim grass, lush monsoon turf, laterite mud paths) */
function buildTerrainMesh(mats: RaigadMaterials): THREE.Mesh {
  const size = 360;
  const segs = 160;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, 36);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const cMoss = new THREE.Color(0x3a4d2c);
  const cGrass = new THREE.Color(0x566436);
  const cDryGrass = new THREE.Color(0x8a7d4a);
  const cEarth = new THREE.Color(0x784e30);
  const cLaterite = new THREE.Color(0x964527);
  const cBasalt = new THREE.Color(0x322f2a);
  const cStrataLight = new THREE.Color(0x524d43);
  const cAbyss = new THREE.Color(0x27352e);
  const cPath = new THREE.Color(0x897d68);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    let y = getPlateauHeight(x, z);

    // Subtle stratified basalt ledge steps on steep non-path cliffs (matches Sahyadri rock bands)
    const pf = getPathFactor(x, z);
    const tf = getTrekPathFactor(x, z);
    if (pf < 0.05 && tf < 0.05) {
      const nFine = noise2D(x * 0.16, z * 0.16);
      const nCrag = noise2D(x * 0.34 + 17, z * 0.34 - 11);
      const roughCheck =
        Math.hypot(getPlateauHeight(x + 2, z) - y, getPlateauHeight(x, z + 2) - y) / 2;
      if (roughCheck > 0.55) {
        const strataOffset = Math.sin(y * 1.45 + nFine * 3.0) * 0.42;
        y += strataOffset + (nCrag - 0.5) * 0.65;
      } else if (y < -20 || (z < 130 && Math.abs(x + 23) > 10)) {
        y += (nFine - 0.5) * 0.24;
      }
    }
    pos.setY(i, y);

    // Compute slope for authentic Deccan trap rock splat blending
    const hx = getPlateauHeight(x + 1.5, z) - getPlateauHeight(x, z);
    const hz = getPlateauHeight(x, z + 1.5) - getPlateauHeight(x, z);
    const slope = Math.hypot(hx, hz) / 1.5;

    const n = noise2D(x * 0.075, z * 0.075);
    const n2 = noise2D(x * 0.21 + 41, z * 0.21 - 29);

    // Authentic Raigad plateau warm red-ochre laterite earth (murum) zones matching reference photos:
    // Rajwada/Rani Vasa courtyard, Bazaar Peth market floor, Takmak Tok spur, Hirkani Buruj crest
    const inRajwadaPlaza =
      Math.max(0, 1 - Math.hypot((x + 6) / 28, (z - 12) / 22)) * (0.65 + n2 * 0.35);
    const inBazaarFloor =
      Math.max(0, 1 - Math.hypot((x - 29) / 20, (z + 18) / 22)) * (0.6 + n * 0.4);
    const inTakmakRidge =
      z < -48 && z > -94 && x < -4 && x > -46
        ? Math.max(0, 1 - Math.hypot((x + 26 + (z + 68) * 0.42) / 11, (z + 70) / 24))
        : 0;
    const inHirkaniRidge =
      x < -28 && x > -78 && z > 0 && z < 22
        ? Math.max(0, 1 - Math.hypot((x + 54) / 24, (z - 10) / 9.5))
        : 0;
    const lateriteZone = Math.min(
      1,
      Math.max(inRajwadaPlaza, inBazaarFloor * 0.88, inTakmakRidge * 0.92, inHirkaniRidge * 0.65),
    );

    if (y < -21.8) {
      c.copy(cAbyss).lerp(cMoss, Math.max(0, Math.min(1, (y + 44) / 22)) * 0.45);
    } else if (slope > 0.48) {
      // Dramatic layered Deccan trap basalt cliffs with horizontal weathered shelves & moss
      const band = Math.sin(y * 2.15 + n * 3.1) * 0.5 + 0.5;
      c.copy(cBasalt).lerp(cStrataLight, band * 0.62);
      if (slope < 0.78 && band > 0.65) c.lerp(cDryGrass, 0.32);
      if (n2 > 0.56) c.lerp(cMoss, 0.34);
    } else if (tf > 0.12) {
      c.copy(cGrass).lerp(cLaterite, Math.min(1, tf * 1.15));
      c.lerp(cEarth, (n2 - 0.5) * 0.25);
    } else if (pf > 0.12) {
      c.copy(cEarth).lerp(cPath, Math.min(1, pf * 1.1));
      c.lerp(cLaterite, 0.22);
    } else {
      c.copy(cMoss).lerp(cGrass, n * 0.85);
      // Golden dry Sahyadri plateau grass along sunny ridges & cliff rims
      const rimFactor = Math.max(0, Math.min(1, (slope - 0.18) * 2.4));
      c.lerp(cDryGrass, Math.max(0, n2 - 0.4) * 0.78 + rimFactor * 0.45);
      if (lateriteZone > 0.14) {
        c.lerp(cLaterite, Math.min(0.88, lateriteZone * 0.92));
        c.lerp(cEarth, (n2 - 0.45) * 0.28);
      } else if (n > 0.68) {
        c.lerp(cEarth, (n - 0.68) * 1.25);
      }
    }

    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mats.terrain);
  mesh.receiveShadow = true;
  return mesh;
}

/** Build flat stone path slabs hugging the terrain along the main exploration routes */
function buildPathRibbons(mats: RaigadMaterials): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < PATH_SEGMENTS.length; i++) {
    // Skip downside sculpted stone steps segments (built explicitly by buildVillageStepsAscent)
    if (i <= 3) continue;
    const s = PATH_SEGMENTS[i];
    // Skip final Takmak Tok spur trail segment (built explicitly as curving laterite ridge in buildTakmakTok)
    if (s.bx === -36 && s.bz === -84) continue;
    const len = Math.hypot(s.bx - s.ax, s.bz - s.az);
    const steps = Math.max(3, Math.floor(len / 3.2));
    const dx = (s.bx - s.ax) / steps;
    const dz = (s.bz - s.az) / steps;
    const rotY = Math.atan2(s.bx - s.ax, s.bz - s.az);

    for (let k = 0; k < steps; k++) {
      const cx = s.ax + dx * (k + 0.5);
      const cz = s.az + dz * (k + 0.5);
      // Skip slabs crossing inside Rajwada's broad packed-earth royal skirt or Takmak Tok's ridge deck
      if (cx > -29 && cx < -8.5 && cz > 9.5 && cz < 24.5) continue;
      if (cx < -22 && cz < -67) continue;
      const cy = getTerrainHeight(cx, cz);
      const nextY = getTerrainHeight(cx + dx * 0.4, cz + dz * 0.4);
      const prevY = getTerrainHeight(cx - dx * 0.4, cz - dz * 0.4);
      const segLen = Math.hypot(dx, dz) + 0.35;
      const slopeAngle = Math.atan2(nextY - prevY, Math.hypot(dx, dz) * 0.8);

      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(s.width * 0.72, 0.24, segLen),
        mats.cobblePath,
      );
      slab.position.set(cx, cy - 0.06, cz);
      slab.rotation.set(-slopeAngle, rotY, 0, 'YXZ');
      slab.receiveShadow = true;
      g.add(slab);
    }
  }
  return g;
}

/** Build dramatic 3-layer 360° Sahyadri Western Ghats terraced tableland mesas & craggy basalt ridges */
function buildSahyadriRange(mats: RaigadMaterials): THREE.Group {
  const g = new THREE.Group();
  const layers = [
    { dist: 195, baseH: 32, amp: 28, topCol: 0x566959, cliffCol: 0x4b5352, hazeCol: 0x8da0a6, segs: 128, depth: 72 },
    { dist: 278, baseH: 54, amp: 44, topCol: 0x6c8086, cliffCol: 0x65757d, hazeCol: 0xaabcc4, segs: 144, depth: 92 },
    { dist: 365, baseH: 76, amp: 58, topCol: 0x8fa3ae, cliffCol: 0x8ea0ac, hazeCol: 0xc8d5dc, segs: 128, depth: 112 },
  ];

  const cTop = new THREE.Color();
  const cCliff = new THREE.Color();
  const cHaze = new THREE.Color();
  const cOut = new THREE.Color();

  layers.forEach((layer, li) => {
    const geo = new THREE.PlaneGeometry(layer.dist * Math.PI * 2, layer.depth, layer.segs, 14);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    cTop.setHex(layer.topCol);
    cCliff.setHex(layer.cliffCol);
    cHaze.setHex(layer.hazeCol);

    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) / (layer.dist * Math.PI * 2) + 0.5;
      const v = pos.getY(i) / layer.depth + 0.5; // 0 valley floor -> 1 ridge crest
      const angle = u * Math.PI * 2;
      const n1 = Math.sin(angle * 6 + li * 2.1) * 0.5 + 0.5;
      const n2 = Math.cos(angle * 13 - li * 1.4) * 0.35 + 0.35;
      const n3 = noise2D(Math.cos(angle) * 5 + li * 11, Math.sin(angle) * 5);
      const n4 = noise2D(Math.cos(angle) * 12 - li * 7, Math.sin(angle) * 12 + li * 3);
      // Terraced Deccan plateau shaping (distinctive flat-top Sahyadri mesas!)
      const raw = n1 * 0.42 + n2 * 0.24 + n3 * 0.34 + n4 * 0.16;
      const stepped = Math.round(raw * 3.8) / 3.8;
      const ridgeProfile = raw * 0.52 + stepped * 0.48;
      const crestH = layer.baseH + Math.min(1.05, ridgeProfile) * layer.amp;
      const radial = layer.dist + (1 - v) * (40 + li * 10) - Math.sin(angle * 9 + li) * 12 + (n4 - 0.5) * 14;
      // Steep basalt face stepping near upper third
      const vertCurve = Math.pow(v, 0.72) + Math.sin(v * Math.PI * 6 + n3 * 2.5) * 0.025;
      const y = -66 + vertCurve * (crestH + 66);

      pos.setXYZ(i, Math.cos(angle) * radial, y, Math.sin(angle) * radial);

      // Vertex color blending: misty valley haze -> stratified cliff -> olive plateau crest
      const strata = Math.sin(y * 0.28 + n3 * 3.0) * 0.5 + 0.5;
      cOut.copy(cHaze).lerp(cCliff, Math.min(1, v * 1.45));
      cOut.lerp(cTop, Math.max(0, (v - 0.62) / 0.38));
      cOut.offsetHSL(0, 0, (strata - 0.5) * 0.055 * (1 - li * 0.25));
      cols[i * 3] = cOut.r;
      cols[i * 3 + 1] = cOut.g;
      cols[i * 3 + 2] = cOut.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    const mat = mats.terrain.clone();
    mat.vertexColors = true;
    mat.normalScale = new THREE.Vector2(0.42, 0.42);
    mat.roughness = 0.96;
    mat.side = THREE.DoubleSide;
    mat.envMapIntensity = 0.16;
    const mesh = new THREE.Mesh(geo, mat);
    g.add(mesh);
  });

  return g;
}

/** Build organic leaf-cluster geometry for realistic non-blob teak/banyan canopies */
function buildLeafClusterGeometry(seed: number): THREE.BufferGeometry {
  const rand = seededRand(seed);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vertOffset = 0;

  // Build 11 angled overlapping irregular faceted foliage boughs
  const puffs = [
    { x: 0, y: 3.6, z: 0, rx: 1.9, ry: 0.9, rz: 1.8 },
    { x: 1.15, y: 3.25, z: 0.75, rx: 1.35, ry: 0.78, rz: 1.28 },
    { x: -1.18, y: 3.15, z: 0.65, rx: 1.4, ry: 0.72, rz: 1.3 },
    { x: 0.72, y: 3.35, z: -1.05, rx: 1.32, ry: 0.76, rz: 1.25 },
    { x: -0.82, y: 3.2, z: -0.95, rx: 1.35, ry: 0.72, rz: 1.22 },
    { x: 0.15, y: 4.35, z: 0.1, rx: 1.45, ry: 0.78, rz: 1.35 },
    { x: 0.95, y: 4.05, z: -0.25, rx: 1.05, ry: 0.65, rz: 1.0 },
    { x: -0.95, y: 3.95, z: 0.25, rx: 1.08, ry: 0.62, rz: 1.02 },
  ];

  for (const p of puffs) {
    // Indexed SphereGeometry keeps vertex normals smooth (no harsh crystal facets)
    const g = new THREE.SphereGeometry(1, 10, 8);
    const pa = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) {
      let vx = pa.getX(i);
      let vy = pa.getY(i);
      let vz = pa.getZ(i);
      // Organic ruffled bough displacement
      const jitter = 0.8 + noise2D(vx * 2.6 + p.x * 2, vz * 2.6 + p.z * 2) * 0.36 + (rand() - 0.5) * 0.08;
      vx = vx * p.rx * jitter + p.x;
      vy = vy * p.ry * jitter + p.y;
      vz = vz * p.rz * jitter + p.z;
      pa.setXYZ(i, vx, vy, vz);
    }
    g.computeVertexNormals();
    const na = g.attributes.normal as THREE.BufferAttribute;
    const ua = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) {
      positions.push(pa.getX(i), pa.getY(i), pa.getZ(i));
      normals.push(na.getX(i), na.getY(i), na.getZ(i));
      uvs.push(ua ? ua.getX(i) : 0, ua ? ua.getY(i) : 0);
    }
    const idx = g.index;
    if (idx) {
      for (let i = 0; i < idx.count; i++) indices.push(idx.getX(i) + vertOffset);
    } else {
      for (let i = 0; i < pa.count; i++) indices.push(i + vertOffset);
    }
    vertOffset += pa.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  merged.setIndex(indices);
  return merged;
}

/** Build instanced cross-blade wild Sahyadri grass tuft geometry */
function buildGrassTuftGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const blades = 5;
  for (let b = 0; b < blades; b++) {
    const a = (b / blades) * Math.PI * 2 + 0.3;
    const r = 0.08 + (b % 2) * 0.08;
    const h = 0.42 + (b % 3) * 0.14;
    const w = 0.11;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const base = positions.length / 3;
    const lean = 0.18 + (b % 2) * 0.1;
    positions.push(
      cos * r - sin * w, 0, sin * r + cos * w,
      cos * r + sin * w, 0, sin * r - cos * w,
      cos * (r + lean), h, sin * (r + lean),
    );
    uvs.push(0, 0, 1, 0, 0.5, 1);
    indices.push(base, base + 1, base + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Instanced Sahyadri monsoon teak/banyan trees, low shrubs, wild golden grass tufts, and basalt boulders */
function buildVegetationAndRocks(mats: RaigadMaterials): THREE.Group {
  const g = new THREE.Group();
  const rand = seededRand(2026);

  const treeTransforms: { x: number; y: number; z: number; s: number; tint: number }[] = [];
  const shrubTransforms: { x: number; y: number; z: number; s: number; tint: number }[] = [];
  const grassTransforms: { x: number; y: number; z: number; s: number; tint: number }[] = [];
  const flowerTransforms: { x: number; y: number; z: number; s: number; tint: number }[] = [];
  const rockTransforms: { x: number; y: number; z: number; s: number; ry: number }[] = [];

  for (let i = 0; i < 2250; i++) {
    const x = -92 + rand() * 194;
    const z = -92 + rand() * 258;
    const y = getTerrainHeight(x, z);
    if (y < -20.5) continue;

    let inLake = false;
    for (const lake of LAKE_DEFS) {
      if (Math.hypot((x - lake.x) / (lake.rx * 1.45), (z - lake.z) / (lake.rz * 1.45)) < 1.0) {
        inLake = true;
        break;
      }
    }
    if (inLake) continue;
    // Skip Raigad Village road-touch strip & houses
    if (z > 134 && x > -52 && x < 18) continue;
    // Skip downside stone-stepped approach lane (Village -> Chit -> Maha -> Mena)
    if (z > 36 && Math.abs(x + 23) < 12) continue;
    // Skip trekking switchback trail corridor
    if (getTrekPathFactor(x, z) > 0.08) continue;
    // Skip steep cliff abysses below plateau north of village
    if (y < 5.0 && z < 36) continue;
    if (getPathFactor(x, z) > 0.08) continue;

    let tooClose = false;
    for (const lm of LANDMARKS) {
      const clearR =
        lm.id === 'raj_sabha' || lm.id === 'nagarkhana'
          ? 15
          : lm.id === 'maha_darwaja' || lm.id === 'chit_darwaja'
            ? 18
            : lm.id === 'bazaar_peth'
              ? 18
              : lm.id === 'jagdishwar_temple'
                ? 14
                : lm.flatRadius * 1.05;
      const camBackX = lm.visitX + Math.sin(lm.visitYaw) * 7.5;
      const camBackZ = lm.visitZ + Math.cos(lm.visitYaw) * 7.5;
      if (
        Math.hypot(x - lm.x, z - lm.z) < clearR ||
        Math.hypot(x - lm.visitX, z - lm.visitZ) < 6.5 ||
        Math.hypot(x - camBackX, z - camBackZ) < 5.6
      ) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;
    // Keep Waghya Dog Memorial, Dhanya Kothar granary ruins, and twin octagonal watchtowers unobstructed
    if (
      Math.hypot(x - 92, z - -21) < 10.5 ||
      Math.hypot(x - 89, z - -14) < 7.5 ||
      Math.hypot(x - 19, z - -22) < 7.8 ||
      Math.hypot(x - -38, z - 2) < 6.2 ||
      Math.hypot(x - -45, z - -1) < 5.8
    ) {
      continue;
    }

    const r = rand();
    if (treeTransforms.length < 240 && r < 0.22) {
      treeTransforms.push({ x, y, z, s: 0.72 + rand() * 0.76, tint: rand() });
    } else if (shrubTransforms.length < 260 && r < 0.44) {
      shrubTransforms.push({ x, y, z, s: 0.45 + rand() * 0.65, tint: rand() });
    } else if (grassTransforms.length < 760 && r < 0.79) {
      grassTransforms.push({ x, y, z, s: 0.85 + rand() * 1.05, tint: rand() });
    } else if (flowerTransforms.length < 220 && y > 6.5 && r < 0.91) {
      flowerTransforms.push({ x, y, z, s: 0.65 + rand() * 0.6, tint: rand() });
    } else if (rockTransforms.length < 150) {
      rockTransforms.push({ x, y, z, s: 0.62 + rand() * 1.25, ry: rand() * Math.PI * 2 });
    }
  }

  // Branching Teak/Banyan trunk + curved secondary limbs (single merged geometry for low draw calls)
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.36, 3.1, 7);
  trunkGeo.translate(0, 1.45, 0);
  const b1 = new THREE.CylinderGeometry(0.08, 0.14, 1.8, 5);
  b1.rotateZ(-0.55);
  b1.translate(0.55, 2.75, 0.18);
  const b2 = new THREE.CylinderGeometry(0.07, 0.13, 1.65, 5);
  b2.rotateZ(0.52);
  b2.rotateY(1.1);
  b2.translate(-0.45, 2.68, -0.22);

  const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.teakWood, treeTransforms.length);
  const branch1Inst = new THREE.InstancedMesh(b1, mats.teakWood, treeTransforms.length);
  const branch2Inst = new THREE.InstancedMesh(b2, mats.teakWood, treeTransforms.length);

  // Realistic organic layered foliage crowns (with wind-sway vertex shader from mats.foliageDark/Mid)
  const crownGeoA = buildLeafClusterGeometry(4109);
  const shrubGeo = new THREE.SphereGeometry(0.95, 9, 7);
  const sp = shrubGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) {
    const vx = sp.getX(i);
    const vy = sp.getY(i);
    const vz = sp.getZ(i);
    const j = 0.78 + noise2D(vx * 2.2 + 3, vz * 2.2 - 5) * 0.36;
    sp.setXYZ(i, vx * 1.25 * j, Math.max(0.02, (vy * 0.62 + 0.35) * j), vz * 1.15 * j);
  }
  shrubGeo.computeVertexNormals();

  const crownInst = new THREE.InstancedMesh(crownGeoA, mats.foliageDark, treeTransforms.length);
  const shrubInst = new THREE.InstancedMesh(shrubGeo, mats.foliageMid, shrubTransforms.length);
  const grassGeo = buildGrassTuftGeometry();
  const grassInst = new THREE.InstancedMesh(grassGeo, mats.grassTuft, grassTransforms.length);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  treeTransforms.forEach((t, i) => {
    dummy.position.set(t.x, t.y - 0.16, t.z);
    dummy.rotation.set((t.tint - 0.5) * 0.08, t.tint * Math.PI * 2, (t.tint - 0.5) * 0.08);
    dummy.scale.set(t.s * (0.9 + t.tint * 0.22), t.s, t.s * (0.92 + (1 - t.tint) * 0.18));
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    branch1Inst.setMatrixAt(i, dummy.matrix);
    branch2Inst.setMatrixAt(i, dummy.matrix);
    crownInst.setMatrixAt(i, dummy.matrix);

    // Authentic Sahyadri teak foliage tint variation (multiplied gently against leafy albedo map)
    color.setHSL(0.24 + (t.tint - 0.5) * 0.06, 0.22, 0.78 + t.tint * 0.28);
    crownInst.setColorAt(i, color);
  });

  shrubTransforms.forEach((st, i) => {
    dummy.position.set(st.x, st.y - 0.08, st.z);
    dummy.rotation.set(0, st.tint * Math.PI * 2, 0);
    dummy.scale.set(st.s * 1.1, st.s * 0.78, st.s);
    dummy.updateMatrix();
    shrubInst.setMatrixAt(i, dummy.matrix);
    color.setHSL(0.22 + (st.tint - 0.5) * 0.07, 0.24, 0.76 + st.tint * 0.26);
    shrubInst.setColorAt(i, color);
  });

  grassTransforms.forEach((gt, i) => {
    dummy.position.set(gt.x, gt.y - 0.04, gt.z);
    dummy.rotation.set(0, gt.tint * Math.PI * 2, 0);
    dummy.scale.set(gt.s, gt.s * (0.85 + gt.tint * 0.4), gt.s);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);
    // Mix dry golden Sahyadri grass & lush green tufts
    color.setHSL(0.14 + gt.tint * 0.12, 0.34, 0.36 + gt.tint * 0.16);
    grassInst.setColorAt(i, color);
  });

  [trunkInst, branch1Inst, branch2Inst, crownInst, shrubInst, grassInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
  });
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;

  trunkInst.castShadow = true;
  crownInst.castShadow = true;
  crownInst.receiveShadow = true;
  shrubInst.receiveShadow = true;
  g.add(trunkInst, branch1Inst, branch2Inst, crownInst, shrubInst, grassInst);

  // Wild Sahyadri flowering weeds (monsoon purple-violet karvi & golden wild marigolds)
  if (flowerTransforms.length > 0) {
    const flowerGeo = new THREE.DodecahedronGeometry(0.14, 0);
    const flowerMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.02,
      envMapIntensity: 0.28,
    });
    const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerTransforms.length);
    flowerTransforms.forEach((ft, i) => {
      dummy.position.set(ft.x, ft.y + 0.24 * ft.s, ft.z);
      dummy.rotation.set(0, ft.tint * Math.PI * 2, 0);
      dummy.scale.set(ft.s, ft.s * 0.75, ft.s);
      dummy.updateMatrix();
      flowerInst.setMatrixAt(i, dummy.matrix);
      // Alternate subtle violet-blue Karvi & warm yellow wildflower accents
      if (ft.tint < 0.55) {
        color.setHex(0x886eb8).offsetHSL(0, (ft.tint - 0.25) * 0.15, (ft.tint - 0.25) * 0.12);
      } else {
        color.setHex(0xdcb448).offsetHSL(0, 0, (ft.tint - 0.75) * 0.14);
      }
      flowerInst.setColorAt(i, color);
    });
    flowerInst.instanceMatrix.needsUpdate = true;
    if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
    flowerInst.computeBoundingSphere();
    g.add(flowerInst);
  }

  // Wild Sahyadri flowering weeds (monsoon purple-violet karvi & golden wild marigolds)
  if (flowerTransforms.length > 0) {
    const flowerGeo = new THREE.DodecahedronGeometry(0.14, 0);
    const flowerMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.02,
      envMapIntensity: 0.28,
    });
    const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerTransforms.length);
    flowerTransforms.forEach((ft, i) => {
      dummy.position.set(ft.x, ft.y + 0.24 * ft.s, ft.z);
      dummy.rotation.set(0, ft.tint * Math.PI * 2, 0);
      dummy.scale.set(ft.s, ft.s * 0.75, ft.s);
      dummy.updateMatrix();
      flowerInst.setMatrixAt(i, dummy.matrix);
      // Alternate subtle violet-blue Karvi & warm yellow wildflower accents
      if (ft.tint < 0.55) {
        color.setHex(0x886eb8).offsetHSL(0, (ft.tint - 0.25) * 0.15, (ft.tint - 0.25) * 0.12);
      } else {
        color.setHex(0xdcb448).offsetHSL(0, 0, (ft.tint - 0.75) * 0.14);
      }
      flowerInst.setColorAt(i, color);
    });
    flowerInst.instanceMatrix.needsUpdate = true;
    if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
    flowerInst.computeBoundingSphere();
    g.add(flowerInst);
  }

  // Instanced Sahyadri natural volcanic basalt boulders (using terrain normal map, zero brick joints)
  const rockGeo = new THREE.DodecahedronGeometry(0.95, 1);
  const rp = rockGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < rp.count; i++) {
    const vx = rp.getX(i);
    const vy = rp.getY(i);
    const vz = rp.getZ(i);
    const j = 0.78 + noise2D(vx * 1.9 + 7, vz * 1.9 - 3) * 0.38;
    rp.setXYZ(i, vx * j, vy * j, vz * j);
  }
  rockGeo.computeVertexNormals();
  const naturalRockMat = mats.terrain.clone();
  naturalRockMat.vertexColors = false;
  naturalRockMat.color = new THREE.Color(0x413e38);
  naturalRockMat.roughness = 0.94;
  naturalRockMat.metalness = 0.04;
  naturalRockMat.normalScale = new THREE.Vector2(1.0, 1.0);
  naturalRockMat.envMapIntensity = 0.24;
  const rockInst = new THREE.InstancedMesh(rockGeo, naturalRockMat, rockTransforms.length);
  rockTransforms.forEach((r, i) => {
    dummy.position.set(r.x, r.y + r.s * 0.16, r.z);
    dummy.rotation.set(r.ry * 0.4, r.ry, 0.12);
    dummy.scale.set(r.s * 1.2, r.s * 0.68, r.s * 0.98);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
  });
  rockInst.instanceMatrix.needsUpdate = true;
  rockInst.computeBoundingSphere();
  rockInst.receiveShadow = true;
  rockInst.castShadow = true;
  g.add(rockInst);

  return g;
}

/** Build subtle golden discovery beacon rings floating gently at each landmark */
function buildLandmarkMarkers(): LandmarkMarker[] {
  const markers: LandmarkMarker[] = [];
  const ringGeo = new THREE.RingGeometry(1.1, 1.38, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const pillarGeo = new THREE.CylinderGeometry(0.08, 0.28, 4.2, 10, 1, true);
  pillarGeo.translate(0, 2.1, 0);

  for (const lm of LANDMARKS) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xe68b33,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    const py = getTerrainHeight(lm.visitX, lm.visitZ);
    const yLift = lm.id === 'maha_darwaja' ? 0.62 : 0.24;
    ring.position.set(lm.visitX, py + yLift, lm.visitZ);

    // Align beacon ring gently to local terrain slope (prevents clipping on steps)
    const hN = getTerrainHeight(lm.visitX, lm.visitZ - 1.2);
    const hS = getTerrainHeight(lm.visitX, lm.visitZ + 1.2);
    const hE = getTerrainHeight(lm.visitX + 1.2, lm.visitZ);
    const hW = getTerrainHeight(lm.visitX - 1.2, lm.visitZ);
    const slopeX = Math.atan2(hS - hN, 2.4);
    const slopeZ = Math.atan2(hW - hE, 2.4);
    ring.rotation.set(-slopeX * 0.85, 0, -slopeZ * 0.85);

    const pillarMat = new THREE.MeshBasicMaterial({
      color: 0xf4c46b,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(lm.visitX, py + yLift, lm.visitZ);

    markers.push({ id: lm.id, ring, pillar });
  }
  return markers;
}

/** Build soaring Sahyadri eagles circling high above the citadel cliffs */
function buildEagles(): EagleActor[] {
  const eagles: EagleActor[] = [];
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2d231b, roughness: 0.8 });
  for (let i = 0; i < 6; i++) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9, 5), bodyMat);
    body.rotation.x = Math.PI / 2;
    group.add(body);

    const wingGeoL = new THREE.BoxGeometry(1.35, 0.05, 0.36);
    wingGeoL.translate(-0.68, 0, 0);
    const leftWing = new THREE.Mesh(wingGeoL, bodyMat);
    group.add(leftWing);

    const wingGeoR = new THREE.BoxGeometry(1.35, 0.05, 0.36);
    wingGeoR.translate(0.68, 0, 0);
    const rightWing = new THREE.Mesh(wingGeoR, bodyMat);
    group.add(rightWing);

    eagles.push({
      group,
      leftWing,
      rightWing,
      radius: 26 + i * 11,
      speed: 0.2 + (i % 3) * 0.08,
      height: 26 + (i % 4) * 5.5,
      angle: i * 1.1,
      cx: (i - 2.5) * 14,
      cz: -10 + (i % 2) * 26,
    });
  }
  return eagles;
}

/** Build softly feathered drifting Sahyadri valley & cloud-level mist ribbons */
function buildValleyClouds(mats: RaigadMaterials): {
  clouds: THREE.Group[];
  mistMat: THREE.MeshBasicMaterial;
} {
  const clouds: THREE.Group[] = [];
  const mistMat = new THREE.MeshBasicMaterial({
    map: mats.mistTex,
    color: 0xeaf1f4,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const planeGeo = new THREE.PlaneGeometry(1, 1);
  const rand = seededRand(9011);

  // Lower valley mist deck wrapping Raigad's base & outer cliffs
  for (let i = 0; i < 20; i++) {
    const c = new THREE.Group();
    const angle = (i / 20) * Math.PI * 2;
    const dist = 108 + rand() * 88;
    c.position.set(
      Math.cos(angle) * dist,
      -26 + rand() * 14,
      Math.sin(angle) * dist + 16,
    );
    const layers = 2 + Math.floor(rand() * 2);
    for (let p = 0; p < layers; p++) {
      const m = new THREE.Mesh(planeGeo, mistMat);
      m.rotation.x = -Math.PI / 2 + (rand() - 0.5) * 0.14;
      m.rotation.z = rand() * Math.PI;
      m.position.set((p - 0.8) * 18, (rand() - 0.5) * 4.5, (rand() - 0.5) * 14);
      const sx = 68 + rand() * 52;
      const sy = 38 + rand() * 32;
      m.scale.set(sx, sy, 1);
      c.add(m);
    }
    clouds.push(c);
  }

  // Elevated "cloud-level" drifting sea-of-clouds hugging Takmak Tok, Hirkani Buruj & plateau cliffs (Photos 4, 5 & 6!)
  const rimSpots = [
    { x: -64, y: 1.5, z: -96, s: 1.25 },
    { x: -24, y: 2.2, z: -118, s: 1.35 },
    { x: 24, y: 0.8, z: -114, s: 1.3 },
    { x: 96, y: -1.5, z: -72, s: 1.25 },
    { x: 118, y: -2.0, z: -18, s: 1.3 },
    { x: -102, y: 2.5, z: -38, s: 1.28 },
    { x: -108, y: 1.2, z: 16, s: 1.32 },
    { x: -88, y: -3.5, z: 54, s: 1.15 },
    { x: 88, y: -3.0, z: 46, s: 1.2 },
    { x: 108, y: 1.8, z: -48, s: 1.18 },
    { x: -58, y: -2.8, z: -64, s: 1.12 },
    { x: 4, y: -3.2, z: -104, s: 1.2 },
  ];
  rimSpots.forEach((spot) => {
    const c = new THREE.Group();
    c.position.set(spot.x, spot.y + (rand() - 0.5) * 3.5, spot.z);
    for (let p = 0; p < 2; p++) {
      const m = new THREE.Mesh(planeGeo, mistMat);
      m.rotation.x = -Math.PI / 2 + (rand() - 0.5) * 0.16;
      m.rotation.z = rand() * Math.PI;
      m.position.set((p - 0.5) * 16, p * 2.1, (rand() - 0.5) * 12);
      m.scale.set((54 + rand() * 34) * spot.s, (36 + rand() * 24) * spot.s, 1);
      c.add(m);
    }
    clouds.push(c);
  });

  return { clouds, mistMat };
}

export function buildRaigadWorld(mats: RaigadMaterials): WorldBuildResult {
  const group = new THREE.Group();
  const flags: AnimatedFlag[] = [];
  const torches: TorchFlame[] = [];
  const torchLights: THREE.PointLight[] = [];

  // Terrain & Sahyadri mountain range
  group.add(buildTerrainMesh(mats));
  group.add(buildPathRibbons(mats));
  group.add(buildSahyadriRange(mats));
  group.add(buildVegetationAndRocks(mats));

  // Raigad Village Road Touch + both ascent routes up to Maha Darwaja
  group.add(buildRaigadVillage(mats, flags, torches, torchLights));
  group.add(buildVillageStepsAscent(mats, torches));
  group.add(buildVillageTrekAscent(mats));

  // All 19 real Raigad Fort landmarks laid out matching satellite imagery
  group.add(buildChitDarwaja(mats, flags, torches, torchLights));
  group.add(buildMahaDarwaja(mats, flags, torches, torchLights));
  group.add(buildMenaDarwaja(mats, torches));
  group.add(buildRopewayPoint(mats));
  group.add(buildPalkhiDarwaja(mats, torches));
  group.add(buildRajSabha(mats, flags, torches, torchLights));
  group.add(buildRajwada(mats));
  group.add(buildShirkaiDeviTemple(mats, torches));
  group.add(buildHirkaniBuruj(mats, flags));
  group.add(buildBazaarPeth(mats));
  group.add(buildJagdishwarTemple(mats, torches, torchLights));
  group.add(buildSamadhi(mats, flags, torches, torchLights));
  group.add(buildWaghyaMemorial(mats));
  group.add(buildGranaryRuins(mats));
  group.add(buildTakmakTok(mats, flags));
  group.add(buildWaghDarwaja(mats, flags));
  group.add(buildPerimeterWatchtowers(mats, flags));
  group.add(buildKadsariPinnacle(mats));

  // Build all three reservoirs (Gangasagar Lake, Hatti Talav, Kolimb Lake)
  const gangaRes = buildReservoirLake(LAKE_DEFS[0], mats);
  group.add(gangaRes.group);
  group.add(buildReservoirLake(LAKE_DEFS[1], mats).group);
  group.add(buildReservoirLake(LAKE_DEFS[2], mats).group);
  const waterMesh = gangaRes.waterMesh;

  const markers = buildLandmarkMarkers();
  markers.forEach((m) => {
    group.add(m.ring);
    group.add(m.pillar);
  });

  const eagles = buildEagles();
  eagles.forEach((e) => group.add(e.group));

  const cloudPack = buildValleyClouds(mats);
  cloudPack.clouds.forEach((c) => group.add(c));

  const gameplayProps = buildGameplayProps(mats);
  group.add(gameplayProps.group);

  return {
    group,
    waterMesh,
    flags,
    torches,
    eagles,
    clouds: cloudPack.clouds,
    markers,
    torchLights,
    collectibles: gameplayProps.collectibles,
    waterfalls: gameplayProps.waterfalls,
    mistMat: cloudPack.mistMat,
    dispose: () => {
      gameplayProps.dispose();
      cloudPack.mistMat.dispose();
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
        }
      });
    },
  };
}
