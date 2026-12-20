import * as THREE from 'three';
import type { RaigadMaterials } from './textures';

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Helper to create a potted lush Konkani terracotta garden plant for the Padvi ledge & steps.
 */
function buildPottedPlant(
  mats: RaigadMaterials,
  potGeo: THREE.LatheGeometry,
  leafMat: THREE.Material,
  scale = 1,
  seed = 1,
): THREE.Group {
  const rand = seeded(seed);
  const g = new THREE.Group();
  const pot = new THREE.Mesh(potGeo, mats.mangaloreTile);
  pot.scale.setScalar(scale);
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);

  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.14 * scale, 0.05 * scale, 8),
    mats.lateriteEarth,
  );
  soil.position.y = 0.34 * scale;
  g.add(soil);

  // Lush cluster of layered rounded leaves
  const puffCount = 5 + Math.floor(rand() * 3);
  for (let i = 0; i < puffCount; i++) {
    const a = (i / puffCount) * Math.PI * 2 + rand() * 0.4;
    const rad = (0.08 + rand() * 0.09) * scale;
    const puff = new THREE.Mesh(
      new THREE.DodecahedronGeometry((0.11 + rand() * 0.06) * scale, 1),
      i % 2 === 0 ? leafMat : mats.foliageDark,
    );
    puff.position.set(
      Math.cos(a) * rad,
      (0.46 + rand() * 0.18) * scale,
      Math.sin(a) * rad,
    );
    puff.scale.set(1.1, 0.85, 1.0);
    puff.castShadow = true;
    g.add(puff);
  }
  return g;
}

/**
 * Helper to place a carved wooden Konkani Padvi column:
 * octagonal laterite pedestal (kumbhi) -> squared teak base -> turned tapered shaft ->
 * collar rings -> flared potika lotus corbel brackets under the veranda beam.
 */
function buildPadviPillar(mats: RaigadMaterials, height: number): THREE.Group {
  const g = new THREE.Group();
  // Dressed laterite pedestal base (kumbhi)
  const kumbhi = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.28, 8), mats.jambhaStone);
  kumbhi.position.y = 0.14;
  kumbhi.castShadow = true;
  kumbhi.receiveShadow = true;
  g.add(kumbhi);

  // Lower carved square teak dado block
  const sqBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.22), mats.darkTeak);
  sqBase.position.y = 0.46;
  sqBase.castShadow = true;
  g.add(sqBase);

  // Turned tapered cylindrical shaft
  const shaftH = Math.max(0.9, height - 0.94);
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.088, 0.106, shaftH, 10),
    mats.darkTeak,
  );
  shaft.position.y = 0.64 + shaftH / 2;
  shaft.castShadow = true;
  g.add(shaft);

  // Decorative turned neck collar rings
  [0.68, 0.64 + shaftH * 0.58, 0.64 + shaftH - 0.08].forEach((ry) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.02, 6, 12), mats.darkTeak);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    g.add(ring);
  });

  // Flared carved potika lotus corbel bracket supporting the main lintel beam
  const capY = height - 0.28;
  const abacus = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.32), mats.darkTeak);
  abacus.position.y = capY + 0.04;
  g.add(abacus);
  const bracketX = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.18), mats.darkTeak);
  bracketX.position.y = capY + 0.15;
  bracketX.castShadow = true;
  g.add(bracketX);
  const bracketZ = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.56), mats.darkTeak);
  bracketZ.position.y = capY + 0.15;
  bracketZ.castShadow = true;
  g.add(bracketZ);
  // Subtle rounded lotus scroll drops at bracket tips
  [-0.28, 0.28].forEach((bx) => {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), mats.darkTeak);
    drop.position.set(bx, capY + 0.08, 0);
    g.add(drop);
  });
  return g;
}

/** Build a traditional slatted dark teak Konkani veranda armchair / bench */
function buildVerandaBench(mats: RaigadMaterials, width = 1.15): THREE.Group {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(width, 0.07, 0.52), mats.darkTeak);
  seat.position.y = 0.44;
  seat.castShadow = true;
  g.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(width, 0.46, 0.06), mats.darkTeak);
  back.position.set(0, 0.72, -0.24);
  back.rotation.x = -0.14;
  g.add(back);

  const lx = width * 0.44;
  [-lx, lx].forEach((px) => {
    [-0.2, 0.2].forEach((pz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.06), mats.darkTeak);
      leg.position.set(px, 0.22, pz);
      g.add(leg);
    });
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.52), mats.darkTeak);
    arm.position.set(px, 0.64, 0.0);
    g.add(arm);
    const armPost = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.05), mats.darkTeak);
    armPost.position.set(px, 0.54, 0.21);
    g.add(armPost);
  });
  return g;
}

/**
 * Helper to create a sloped roof panel with clean world-scaled UVs and
 * 3D fluted Mangalore tile eave ribs + exposed dark teak rafter tails underneath.
 */
function buildTiledRoofPlane(
  mats: RaigadMaterials,
  width: number,
  slopeLen: number,
  pitchRad: number,
  thickness: number,
  addRafters: boolean,
  rafterSpacing = 0.44,
): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.BoxGeometry(width, thickness, slopeLen);
  // Scale UVs proportionally so handmade Mangalore tiles keep crisp real-world dimensions
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * (width / 3.4), uv.getY(i) * (slopeLen / 2.2));
  }
  const slab = new THREE.Mesh(geo, mats.mangaloreTile);
  slab.position.set(0, thickness / 2, slopeLen / 2);
  slab.castShadow = true;
  slab.receiveShadow = true;
  g.add(slab);

  // Sculpted scalloped front eave drip edge (individual curved tile ends)
  const capCount = Math.max(8, Math.round(width / 0.28));
  const capGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.26, 6);
  capGeo.rotateX(Math.PI / 2);
  const capInst = new THREE.InstancedMesh(capGeo, mats.mangaloreTile, capCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < capCount; i++) {
    const t = capCount === 1 ? 0 : i / (capCount - 1) - 0.5;
    dummy.position.set(t * (width - 0.16), thickness * 0.58, slopeLen - 0.02);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1.0, 0.72, 1.0);
    dummy.updateMatrix();
    capInst.setMatrixAt(i, dummy.matrix);
  }
  capInst.instanceMatrix.needsUpdate = true;
  g.add(capInst);

  // Subtle horizontal fluted ridge rib halfway down roof for depth shadow catch
  const ridgeSteps = Math.max(2, Math.floor(slopeLen / 1.1));
  for (let s = 1; s < ridgeSteps; s++) {
    const rz = (s / ridgeSteps) * slopeLen;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(width + 0.02, 0.045, 0.09), mats.mangaloreTile);
    rib.position.set(0, thickness + 0.01, rz);
    g.add(rib);
  }

  // Exposed dark teak rafters running visibly beneath the overhanging monsoon eaves
  if (addRafters) {
    const rCount = Math.max(4, Math.floor(width / rafterSpacing));
    const rafterGeo = new THREE.BoxGeometry(0.085, 0.14, slopeLen + 0.22);
    const rafterInst = new THREE.InstancedMesh(rafterGeo, mats.darkTeak, rCount);
    for (let i = 0; i < rCount; i++) {
      const t = rCount === 1 ? 0 : i / (rCount - 1) - 0.5;
      dummy.position.set(t * (width - 0.28), -0.07, slopeLen / 2 - 0.04);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rafterInst.setMatrixAt(i, dummy.matrix);
    }
    rafterInst.instanceMatrix.needsUpdate = true;
    g.add(rafterInst);

    // Carved dark teak eave fascia board (jhalar)
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.14, 0.06), mats.darkTeak);
    fascia.position.set(0, -0.04, slopeLen + 0.01);
    g.add(fascia);
  }

  g.rotation.x = pitchRad;
  return g;
}

/**
 * AUTHENTIC SINGLE-STOREY KONKANI-MAHARASHTRIAN VILLAGE HOUSE
 * Inspired directly by traditional Raigad, Mahad & Poladpur homes:
 * - Raised dressed laterite stone Chauthara plinth with broad steps & teak handrail
 * - Thick jambha laterite walls framing weathered chuna limewash inner Padvi wall
 * - Two-tier sloping Mangalore terracotta tile roof (steep upper gable + extended veranda eave)
 * - Exposed dark teak rafters, carved Padvi columns with potika lotus corbels
 * - Recessed crafted teak double entrance door & barred louvered windows (zero cartoon glow)
 * - Veranda teak bench, hanging brass kandil lantern & lush potted terracotta plants
 */
export function buildKonkaniHouse(
  mats: RaigadMaterials,
  w: number,
  d: number,
  h: number,
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'KonkaniHouse';

  const plinthH = 0.72;
  const padviDepth = 1.95;
  const plinthW = w + 1.05;
  const plinthD = d + padviDepth + 0.55;
  const plinthCenterZ = padviDepth * 0.5;

  // Shared terracotta pot geometry reused across veranda ledge plants
  const potGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.14, 0.02),
      new THREE.Vector2(0.2, 0.24),
      new THREE.Vector2(0.22, 0.34),
      new THREE.Vector2(0.19, 0.38),
    ],
    10,
  );

  // Dark recessed interior box material (subtle warm lamp depth, NO glowing flat box!)
  const interiorDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1a120c,
    roughness: 0.96,
    metalness: 0,
  });
  const warmDepthGlowMat = new THREE.MeshStandardMaterial({
    color: 0x5c3c22,
    emissive: 0x9c5b1e,
    emissiveIntensity: 0.38,
    roughness: 0.85,
  });

  // 1. Raised Chauthara Foundation Plinth (dressed Jambha laterite stone anchored below valley grade)
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(plinthW, 2.4 + plinthH, plinthD),
    mats.jambhaStone,
  );
  plinth.position.set(0, plinthH - (2.4 + plinthH) / 2, plinthCenterZ);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Cantilevered laterite coping stone ledge crowning Chauthara edge
  const coping = new THREE.Mesh(
    new THREE.BoxGeometry(plinthW + 0.22, 0.14, plinthD + 0.2),
    mats.jambhaStone,
  );
  coping.position.set(0, plinthH - 0.02, plinthCenterZ);
  coping.receiveShadow = true;
  g.add(coping);

  // Veranda (Padvi) warm red-laterite tiled floor surface
  const padviFloor = new THREE.Mesh(
    new THREE.BoxGeometry(plinthW - 0.08, 0.06, padviDepth + 0.3),
    mats.lateritePaver,
  );
  padviFloor.position.set(0, plinthH + 0.03, d / 2 + padviDepth * 0.48);
  padviFloor.receiveShadow = true;
  g.add(padviFloor);

  // Broad dressed natural laterite stone steps descending straight from Padvi entrance
  const stepWidth = 2.15;
  const frontEdgeZ = plinthCenterZ + plinthD / 2;
  for (let s = 0; s < 3; s++) {
    const stepH = (plinthH - s * 0.2) + 0.15;
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(stepWidth, stepH, 0.42),
      mats.jambhaStone,
    );
    step.position.set(0, stepH / 2 - 0.15, frontEdgeZ + 0.2 + s * 0.38);
    step.castShadow = true;
    step.receiveShadow = true;
    g.add(step);
  }
  // Low stepped laterite side cheek walls & carved dark teak newel handrail on right flank
  [-stepWidth / 2 - 0.14, stepWidth / 2 + 0.14].forEach((cx, ci) => {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.24, plinthH + 0.28, 1.32), mats.jambhaStone);
    cheek.position.set(cx, (plinthH + 0.28) / 2 - 0.14, frontEdgeZ + 0.56);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    g.add(cheek);

    if (ci === 1) {
      const newel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 0.14), mats.darkTeak);
      newel.position.set(cx, plinthH + 0.42, frontEdgeZ + 1.04);
      newel.castShadow = true;
      g.add(newel);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), mats.darkTeak);
      finial.position.set(cx, plinthH + 0.92, frontEdgeZ + 1.04);
      g.add(finial);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.24), mats.darkTeak);
      rail.position.set(cx, plinthH + 0.78, frontEdgeZ + 0.5);
      rail.rotation.x = 0.28;
      g.add(rail);
    }
  });

  // 2. Hybrid Laterite Stone + Weathered Chuna Limewash Walls (signature Konkani contrast!)
  // Inner house mass in warm weathered off-white chuna plaster
  const mainWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.chunaPlaster);
  mainWall.position.set(0, plinthH + h / 2, 0);
  mainWall.castShadow = true;
  mainWall.receiveShadow = true;
  g.add(mainWall);

  // Exposed thick porous laterite (jambha) outer dado skirt, side walls & corner quoins
  const sideThick = 0.28;
  [-w / 2 - 0.06, w / 2 + 0.06].forEach((sx) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(sideThick, h + 0.02, d + 0.18), mats.jambhaStone);
    sideWall.position.set(sx, plinthH + h / 2, 0);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    g.add(sideWall);
  });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, h + 0.02, 0.24), mats.jambhaStone);
  backWall.position.set(0, plinthH + h / 2, -d / 2 - 0.04);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  g.add(backWall);

  // Front laterite lower dado band & corner stone pilasters framing the inner Padvi plaster wall
  const frontDado = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.68, 0.14), mats.jambhaStone);
  frontDado.position.set(0, plinthH + 0.34, d / 2 + 0.04);
  frontDado.receiveShadow = true;
  g.add(frontDado);
  [-w / 2 + 0.06, w / 2 - 0.06].forEach((qx) => {
    const quoin = new THREE.Mesh(new THREE.BoxGeometry(0.42, h, 0.22), mats.jambhaStone);
    quoin.position.set(qx, plinthH + h / 2, d / 2 + 0.05);
    quoin.castShadow = true;
    g.add(quoin);
  });

  // 3. Carved Dark Teak Padvi Veranda Support Pillars & Heavy Lintel Beam
  const padviColZ = d / 2 + padviDepth - 0.12;
  const padviBeamH = h * 0.8;
  const postCount = Math.max(4, Math.round(w / 2.1) + 1);
  for (let i = 0; i < postCount; i++) {
    const t = postCount === 1 ? 0 : i / (postCount - 1) - 0.5;
    const pillar = buildPadviPillar(mats, padviBeamH);
    pillar.position.set(t * (w + 0.22), plinthH + 0.04, padviColZ);
    g.add(pillar);
  }

  // Heavy horizontal carved dark teak Padvi eaves beam spanning all pillars
  const lintelBeam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.95, 0.22, 0.24), mats.darkTeak);
  lintelBeam.position.set(0, plinthH + padviBeamH + 0.08, padviColZ);
  lintelBeam.castShadow = true;
  g.add(lintelBeam);

  // Subtle carved teak tie-beams connecting inner wall back to outer lintel beam
  for (let i = 0; i < postCount; i++) {
    const t = postCount === 1 ? 0 : i / (postCount - 1) - 0.5;
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, padviDepth + 0.15), mats.darkTeak);
    tie.position.set(t * (w + 0.22), plinthH + padviBeamH + 0.02, d / 2 + padviDepth * 0.45);
    g.add(tie);
  }

  // 4. Two-Tier Traditional Sloping Mangalore Tile Roof (Exact Raigad-Konkan silhouette!)
  const roofOverhangX = 0.95;
  const upperW = w + roofOverhangX * 2;
  const upperApexY = plinthH + h + 2.38;
  const upperPitch = 0.56; // ~32 deg monsoon shedding pitch
  const upperSlopeLen = (d * 0.5 + 0.85) / Math.cos(upperPitch);

  // Upper main front slope
  const upperFront = buildTiledRoofPlane(mats, upperW, upperSlopeLen, upperPitch, 0.14, true, 0.46);
  upperFront.position.set(0, upperApexY, -0.05);
  g.add(upperFront);

  // Upper main back slope (extended deeper to shield back jambha wall)
  const backPivot = new THREE.Group();
  backPivot.position.set(0, upperApexY, -0.05);
  backPivot.rotation.y = Math.PI;
  const upperBack = buildTiledRoofPlane(mats, upperW, upperSlopeLen + 0.48, upperPitch, 0.14, true, 0.48);
  backPivot.add(upperBack);
  g.add(backPivot);

  // Lower gentler extended Padvi veranda apron roof (signature stepped Konkani eave!)
  const lowerW = w + roofOverhangX * 2 + 0.28;
  const lowerPitch = 0.34; // ~19.5 deg veranda pitch
  const lowerSlopeLen = padviDepth + 1.05;
  const lowerStartY = plinthH + h + 0.08;
  const lowerVerandaRoof = buildTiledRoofPlane(mats, lowerW, lowerSlopeLen, lowerPitch, 0.13, true, 0.42);
  lowerVerandaRoof.position.set(0, lowerStartY, d / 2 - 0.18);
  g.add(lowerVerandaRoof);

  // Scalloped barrel ridge-cap terracotta tiles crowning apex + carved Konkani finial ornament
  const ridgeCapGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.54, 8);
  ridgeCapGeo.rotateZ(Math.PI / 2);
  const ridgeCount = Math.ceil(upperW / 0.52);
  for (let i = 0; i < ridgeCount; i++) {
    const rx = -upperW / 2 + 0.28 + i * 0.52;
    const cap = new THREE.Mesh(ridgeCapGeo, mats.mangaloreTile);
    cap.position.set(rx, upperApexY + 0.14, -0.05);
    cap.castShadow = true;
    g.add(cap);
  }
  // Tiny traditional terracotta ridge finial (kalash)
  const finialBase = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.26, 8), mats.mangaloreTile);
  finialBase.position.set(0, upperApexY + 0.36, -0.05);
  g.add(finialBase);
  const finialTip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mats.jambhaStone);
  finialTip.position.set(0, upperApexY + 0.52, -0.05);
  g.add(finialTip);

  // Gable triangular end walls filled with jambha laterite stone & dark teak attic vents
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-d / 2 - 0.05, 0);
  gableShape.lineTo(0, 2.38);
  gableShape.lineTo(d / 2 + 0.05, 0);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.28, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  [-w / 2 - 0.18, w / 2 - 0.08].forEach((gx, gi) => {
    const gable = new THREE.Mesh(gableGeo, mats.jambhaStone);
    gable.position.set(gx, plinthH + h - 0.04, -0.05);
    gable.castShadow = true;
    gable.receiveShadow = true;
    g.add(gable);
    // Small slatted wooden attic vent
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.56), mats.darkTeak);
    vent.position.set(gx + (gi === 0 ? 0.12 : 0.16), plinthH + h + 0.96, -0.05);
    g.add(vent);
  });

  // Dressed laterite kitchen chulha chimney rising from rear roof slope
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.32, 0.54), mats.jambhaStone);
  chim.position.set(w * 0.26, upperApexY - 0.22, -d * 0.26);
  chim.castShadow = true;
  g.add(chim);
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.76), mats.mangaloreTile);
  chimCap.position.set(w * 0.26, upperApexY + 0.48, -d * 0.26);
  g.add(chimCap);

  // 5. Recessed Crafted Double Teak Entrance Door (no flat box, real depth + brass ring knockers!)
  const wallZ = d / 2 + 0.02;
  const threshold = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.18, 0.48), mats.jambhaStone);
  threshold.position.set(0, plinthH + 0.12, wallZ + 0.16);
  g.add(threshold);

  // Dark carved teak lintel & jamb door frame
  const doorOuter = new THREE.Mesh(new THREE.BoxGeometry(1.66, 2.28, 0.22), mats.darkTeak);
  doorOuter.position.set(0, plinthH + 1.24, wallZ + 0.04);
  g.add(doorOuter);
  const doorCrown = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.18, 0.28), mats.darkTeak);
  doorCrown.position.set(0, plinthH + 2.38, wallZ + 0.08);
  g.add(doorCrown);
  // Subtle dark hallway interior cavity inside doorway
  const doorVoid = new THREE.Mesh(new THREE.BoxGeometry(1.26, 2.02, 0.2), interiorDarkMat);
  doorVoid.position.set(0, plinthH + 1.15, wallZ + 0.05);
  g.add(doorVoid);
  const hallGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.5), warmDepthGlowMat);
  hallGlow.position.set(0, plinthH + 1.1, wallZ - 0.02);
  g.add(hallGlow);

  // Double carved teak door leaves (left leaf slightly ajar like the welcoming reference photo!)
  [-0.31, 0.31].forEach((dx, di) => {
    const leafGroup = new THREE.Group();
    const pivotX = di === 0 ? -0.61 : 0.61;
    leafGroup.position.set(pivotX, plinthH + 1.14, wallZ + 0.14);
    leafGroup.rotation.y = di === 0 ? -0.32 : 0.06;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.98, 0.07), mats.darkTeak);
    leaf.position.set(di === 0 ? 0.3 : -0.3, 0, 0);
    leaf.castShadow = true;
    leafGroup.add(leaf);
    // Brass ring knocker
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 10), mats.brass);
    ring.position.set(di === 0 ? 0.48 : -0.48, -0.04, 0.05);
    leafGroup.add(ring);
    // Raised carved wooden panels
    [-0.45, 0.38].forEach((py) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.62, 0.03), mats.teakWood);
      panel.position.set(di === 0 ? 0.3 : -0.3, py, 0.04);
      leafGroup.add(panel);
    });
    g.add(leafGroup);
  });

  // 6. Flanking Barred Wooden Windows with Open Hinged Louvered Shutters (zero yellow squares!)
  [-w * 0.3, w * 0.3].forEach((wx) => {
    const winY = plinthH + 1.66;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.16, 0.18), mats.darkTeak);
    frame.position.set(wx, winY, wallZ + 0.04);
    g.add(frame);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.11, 0.28), mats.jambhaStone);
    sill.position.set(wx, winY - 0.62, wallZ + 0.08);
    g.add(sill);
    const interior = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.16), interiorDarkMat);
    interior.position.set(wx, winY, wallZ + 0.055);
    g.add(interior);
    // Turned dark vertical wooden grill bars
    for (let b = -2; b <= 2; b++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 6), mats.darkTeak);
      bar.position.set(wx + b * 0.17, winY, wallZ + 0.13);
      g.add(bar);
    }
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.04, 0.04), mats.darkTeak);
    cross.position.set(wx, winY, wallZ + 0.13);
    g.add(cross);
    // Open hinged wooden shutters flanking window
    [-0.72, 0.72].forEach((sx) => {
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.06, 0.05), mats.darkTeak);
      shutter.position.set(wx + sx, winY, wallZ + 0.16);
      shutter.rotation.y = sx > 0 ? -0.45 : 0.45;
      shutter.castShadow = true;
      g.add(shutter);
    });
  });

  // 7. Padvi Living Details: Wooden Veranda Bench, Hanging Brass Kandil Lantern & Potted Plants!
  const bench = buildVerandaBench(mats, Math.min(1.35, w * 0.22));
  bench.position.set(w * 0.24, plinthH + 0.06, d / 2 + 0.56);
  g.add(bench);

  const chair = buildVerandaBench(mats, 0.72);
  chair.position.set(-w * 0.26, plinthH + 0.06, d / 2 + 0.62);
  chair.rotation.y = 0.28;
  g.add(chair);

  // Hanging brass oil lantern under Padvi veranda eaves
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.46, 5), mats.ironGateMat);
  chain.position.set(0, plinthH + padviBeamH - 0.18, d / 2 + 1.15);
  g.add(chain);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.24, 6), mats.brass);
  lamp.position.set(0, plinthH + padviBeamH - 0.46, d / 2 + 1.15);
  g.add(lamp);
  const lampCore = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), mats.flame);
  lampCore.position.set(0, plinthH + padviBeamH - 0.46, d / 2 + 1.15);
  g.add(lampCore);

  // Lush row of terracotta potted plants lining the raised Chauthara ledge (straight from photo!)
  const potOffsets = [
    { x: -w * 0.42, z: frontEdgeZ - 0.18, s: 1.05 },
    { x: -w * 0.26, z: frontEdgeZ - 0.18, s: 0.9 },
    { x: stepWidth * 0.5 + 0.55, z: frontEdgeZ - 0.18, s: 1.0 },
    { x: w * 0.34, z: frontEdgeZ - 0.18, s: 1.12 },
    { x: w * 0.48, z: frontEdgeZ - 0.18, s: 0.85 },
  ];
  potOffsets.forEach((po, idx) => {
    const pp = buildPottedPlant(mats, potGeo, mats.foliageMid, po.s, 400 + idx * 17);
    pp.position.set(po.x, plinthH + 0.04, po.z);
    g.add(pp);
  });

  // Subtle green monsoon moss cushions tucked at base of plinth edges
  [-w * 0.38, w * 0.36, 0.0].forEach((mx, mi) => {
    const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 + (mi % 2) * 0.1, 0), mats.foliageDark);
    moss.scale.set(1.8, 0.34, 0.85);
    moss.position.set(mx, 0.06, frontEdgeZ + 0.18 + (mi === 2 ? 0.95 : 0));
    g.add(moss);
  });

  return g;
}

/**
 * Small open four-pillared hipped Mangalore-tiled Konkani garden pavilion (Mandap / Ota)
 * echoing the background gazebo in the user's reference photo.
 */
export function buildKonkaniGazebo(mats: RaigadMaterials): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.35, 3.8), mats.jambhaStone);
  base.position.y = -0.35;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 3.6), mats.lateritePaver);
  floor.position.y = 0.35;
  floor.receiveShadow = true;
  g.add(floor);

  [-1.42, 1.42].forEach((px) => {
    [-1.42, 1.42].forEach((pz) => {
      const p = buildPadviPillar(mats, 2.25);
      p.position.set(px, 0.38, pz);
      g.add(p);
    });
  });

  // Four-sided hipped Mangalore-tile pyramid roof
  const roofGeo = new THREE.ConeGeometry(3.45, 1.65, 4);
  roofGeo.rotateY(Math.PI / 4);
  const uv = roofGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * 1.4, uv.getY(i) * 1.4);
  }
  const roof = new THREE.Mesh(roofGeo, mats.mangaloreTile);
  roof.position.y = 3.42;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // Scalloped ridge beam finial
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.34, 8), mats.mangaloreTile);
  cap.position.y = 4.32;
  g.add(cap);
  return g;
}

/** Traditional stepped carved laterite Tulsi Vrindavan pedestal outside Konkani entrance */
export function buildTulsiVrindavan(mats: RaigadMaterials): THREE.Group {
  const g = new THREE.Group();
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.28, 1.18), mats.jambhaStone);
  base1.position.y = 0.14;
  base1.castShadow = true;
  base1.receiveShadow = true;
  g.add(base1);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.76), mats.chunaPlaster);
  body.position.y = 0.64;
  body.castShadow = true;
  g.add(body);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.1, 0.84), mats.jambhaStone);
  belt.position.y = 0.62;
  g.add(belt);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.16, 0.94), mats.jambhaStone);
  rim.position.y = 1.06;
  rim.castShadow = true;
  g.add(rim);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 1), i % 2 === 0 ? mats.foliageMid : mats.foliageDark);
    tuft.position.set(Math.cos(a) * 0.16, 1.28 + (i % 2) * 0.1, Math.sin(a) * 0.16);
    g.add(tuft);
  }
  return g;
}

/** Recessed mossy stone-rimmed village garden water-lily pond (matching reference photo foreground!) */
export function buildLotusPond(mats: RaigadMaterials): THREE.Group {
  const g = new THREE.Group();
  const w = 5.4;
  const d = 3.2;

  // Laterite coping border blocks framing dark reflective water
  const rimSpecs = [
    { x: 0, z: d / 2, bw: w + 0.5, bd: 0.42 },
    { x: 0, z: -d / 2, bw: w + 0.5, bd: 0.42 },
    { x: w / 2, z: 0, bw: 0.42, bd: d },
    { x: -w / 2, z: 0, bw: 0.42, bd: d },
  ];
  rimSpecs.forEach((r) => {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(r.bw, 0.36, r.bd), mats.jambhaStone);
    rim.position.set(r.x, 0.08, r.z);
    rim.receiveShadow = true;
    rim.castShadow = true;
    g.add(rim);
  });

  // Dark mossy basin bed + water surface
  const bed = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ color: 0x162216, roughness: 0.95 }),
  );
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = 0.02;
  g.add(bed);

  const water = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, d - 0.1), mats.waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.12;
  g.add(water);

  // Floating green lotus pads + tiny lotus flowers
  const padGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.02, 10, 1, false, 0, Math.PI * 1.84);
  const padMat = new THREE.MeshStandardMaterial({ color: 0x3b6e2f, roughness: 0.65 });
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xe68ea4, roughness: 0.55 });
  const rand = seeded(3031);
  for (let i = 0; i < 12; i++) {
    const px = (rand() - 0.5) * (w - 1.1);
    const pz = (rand() - 0.5) * (d - 0.9);
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(px, 0.145, pz);
    pad.rotation.y = rand() * Math.PI * 2;
    pad.scale.setScalar(0.75 + rand() * 0.65);
    g.add(pad);
    if (i % 4 === 0) {
      const bud = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.12, 6), lotusMat);
      bud.position.set(px, 0.2, pz);
      bud.rotation.x = Math.PI;
      g.add(bud);
    }
  }
  return g;
}

/**
 * Tall authentic Konkan Coconut Palm tree (Naral) with curving ringed trunk,
 * green coconut cluster, and 13 gracefully arching pinnate fronds.
 */
export function buildCoconutPalm(
  mats: RaigadMaterials,
  height = 10.5,
  leanX = 1.4,
  leanZ = 0.6,
  seed = 7,
): THREE.Group {
  const rand = seeded(seed);
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6a5543, roughness: 0.95, metalness: 0 });
  const coconutMat = new THREE.MeshStandardMaterial({ color: 0x4f7426, roughness: 0.72, metalness: 0 });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.35, 0),
    new THREE.Vector3(leanX * 0.28, height * 0.34, leanZ * 0.28),
    new THREE.Vector3(leanX * 0.72, height * 0.68, leanZ * 0.68),
    new THREE.Vector3(leanX, height, leanZ),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 14, 0.2, 7, false);
  // Subtle taper from sturdy root crown up to slender palm top
  const pos = trunkGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const t = Math.max(0, Math.min(1, pos.getY(i) / height));
    const center = curve.getPointAt(t);
    const scale = 1.28 - t * 0.56;
    pos.setXYZ(
      i,
      center.x + (pos.getX(i) - center.x) * scale,
      pos.getY(i),
      center.z + (pos.getZ(i) - center.z) * scale,
    );
  }
  trunkGeo.computeVertexNormals();
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  g.add(trunk);

  // Crown group at palm apex
  const crown = new THREE.Group();
  crown.position.set(leanX, height, leanZ);
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2;
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 7), coconutMat);
    nut.position.set(Math.cos(a) * 0.2, -0.18, Math.sin(a) * 0.2);
    crown.add(nut);
  }

  // 13 arching pinnate coconut palm fronds (multi-segment drooping geometry catching sun)
  const frondShape = new THREE.Shape();
  frondShape.moveTo(0, 0);
  frondShape.quadraticCurveTo(1.2, 0.36, 2.5, 0.08);
  frondShape.quadraticCurveTo(3.4, -0.05, 4.15, -0.35);
  frondShape.quadraticCurveTo(3.2, -0.25, 2.4, -0.38);
  frondShape.quadraticCurveTo(1.1, -0.45, 0, -0.05);
  const frondGeo = new THREE.ShapeGeometry(frondShape, 6);
  const fPos = frondGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < fPos.count; i++) {
    const fx = fPos.getX(i);
    // Arch downward naturally along frond spine
    fPos.setZ(i, -(fx * fx) * 0.14);
  }
  frondGeo.computeVertexNormals();
  frondGeo.rotateX(-Math.PI / 2);

  for (let f = 0; f < 13; f++) {
    const yaw = (f / 13) * Math.PI * 2 + rand() * 0.22;
    const lift = f < 5 ? 0.55 : f < 9 ? 0.16 : -0.22;
    const frond = new THREE.Mesh(frondGeo, f % 2 === 0 ? mats.foliageMid : mats.foliageDark);
    frond.rotation.set(0, yaw, lift);
    frond.scale.setScalar(0.85 + rand() * 0.35);
    frond.castShadow = true;
    crown.add(frond);
  }
  g.add(crown);
  return g;
}

/** Lush wide-crowned Konkan Mango tree (Amba) with spreading limbs */
export function buildMangoTree(mats: RaigadMaterials, scale = 1, seed = 21): THREE.Group {
  const rand = seeded(seed);
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28 * scale, 0.44 * scale, 3.2 * scale, 8),
    mats.darkTeak,
  );
  trunk.position.y = 1.45 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const clusters = [
    { x: 0, y: 3.8, z: 0, r: 2.2 },
    { x: 1.5, y: 3.2, z: 0.9, r: 1.55 },
    { x: -1.45, y: 3.3, z: -0.7, r: 1.65 },
    { x: 0.5, y: 3.1, z: -1.5, r: 1.5 },
    { x: -0.6, y: 3.15, z: 1.5, r: 1.5 },
    { x: 0.2, y: 4.9, z: 0.1, r: 1.55 },
  ];
  clusters.forEach((c, i) => {
    const lobe = new THREE.Mesh(
      new THREE.DodecahedronGeometry(c.r * scale, 1),
      i % 2 === 0 ? mats.foliageDark : mats.foliageMid,
    );
    lobe.position.set(
      (c.x + (rand() - 0.5) * 0.35) * scale,
      c.y * scale,
      (c.z + (rand() - 0.5) * 0.35) * scale,
    );
    lobe.scale.set(1.12, 0.78, 1.05);
    lobe.castShadow = true;
    lobe.receiveShadow = true;
    g.add(lobe);
  });
  return g;
}

/** Clustered broad-leafed Konkani Banana plants (Keli) hugging village courtyards */
export function buildBananaClump(mats: RaigadMaterials, scale = 1, seed = 91): THREE.Group {
  const rand = seeded(seed);
  const g = new THREE.Group();
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x3b5926, roughness: 0.82 });
  const leafGeo = new THREE.PlaneGeometry(0.56, 2.05, 2, 5);
  const lp = leafGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < lp.count; i++) {
    const y = lp.getY(i);
    const t = (y + 1.025) / 2.05;
    lp.setZ(i, -(t * t) * 0.75);
  }
  leafGeo.computeVertexNormals();
  leafGeo.translate(0, 1.0, 0);

  const stems = [
    { x: 0, z: 0, h: 1.45 },
    { x: 0.42, z: 0.24, h: 1.05 },
    { x: -0.34, z: -0.2, h: 1.2 },
  ];
  stems.forEach((st, si) => {
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065 * scale, 0.145 * scale, st.h * scale, 7),
      stemMat,
    );
    stem.position.set(st.x * scale, (st.h * scale) / 2 - 0.1, st.z * scale);
    stem.castShadow = true;
    g.add(stem);

    for (let l = 0; l < 6; l++) {
      const a = (l / 6) * Math.PI * 2 + rand() * 0.4 + si;
      const leaf = new THREE.Mesh(leafGeo, l % 2 === 0 ? mats.foliageMid : mats.foliageDark);
      leaf.position.set(st.x * scale, st.h * scale * 0.86, st.z * scale);
      leaf.rotation.set(0.68 + rand() * 0.26, a, 0);
      leaf.scale.setScalar((0.76 + rand() * 0.26) * scale);
      leaf.castShadow = true;
      g.add(leaf);
    }
  });
  return g;
}
