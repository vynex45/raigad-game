import * as THREE from 'three';
import { TREK_ROUTE_WAYPOINTS } from '../game/ascent';
import { getTerrainHeight } from '../game/terrain';
import type { AnimatedFlag, TorchFlame } from './geometry';
import type { RaigadMaterials } from './textures';

/** Helper to paint a crisp bilingual canvas signpost plaque (zero external assets). */
function createSignTexture(title: string, subtitle: string, accent = '#d96b27'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1d1b18';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = '#c99d4a';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
    ctx.fillStyle = accent;
    ctx.fillRect(22, 22, 16, c.height - 44);
    ctx.fillStyle = '#f2ede4';
    ctx.font = 'bold 44px sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 56, 74, c.width - 78);
    ctx.fillStyle = '#ffd275';
    ctx.font = '600 30px sans-serif';
    ctx.fillText(subtitle, 56, 130, c.width - 78);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Build a traditional Konkani-Maratha tiled village house with verandah pillars. */
function buildVillageHouse(
  mats: RaigadMaterials,
  w: number,
  d: number,
  h: number,
  roofMat: THREE.Material,
  warmWindowMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();

  // Solid basalt plinth anchored below valley floor
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 2.6, d + 2.2), mats.basaltDark);
  plinth.position.set(0, -0.75, 0.5);
  plinth.receiveShadow = true;
  g.add(plinth);

  // Lime-plastered walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.limePlaster);
  walls.position.set(0, 0.55 + h / 2, 0);
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  // Front verandah teak columns
  const postCount = Math.max(2, Math.round(w / 2.6) + 1);
  for (let i = 0; i < postCount; i++) {
    const t = postCount === 1 ? 0 : i / (postCount - 1) - 0.5;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, h * 0.92, 0.18), mats.teakWood);
    post.position.set(t * (w - 0.5), 0.55 + h * 0.46, d / 2 + 1.1);
    g.add(post);
  }

  // Sloped terracotta Mangalore-tile gable roof
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-(d / 2 + 1.6), 0);
  roofShape.lineTo(0, 1.9);
  roofShape.lineTo(d / 2 + 1.8, -0.15);
  roofShape.lineTo(d / 2 + 1.8, -0.42);
  roofShape.lineTo(0, 1.62);
  roofShape.lineTo(-(d / 2 + 1.6), -0.25);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: w + 1.2, bevelEnabled: false });
  roofGeo.rotateY(Math.PI / 2);
  roofGeo.translate(-(w + 1.2) / 2, 0.55 + h - 0.1, 0);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // Scalloped barrel ridge-cap tiles crowning Mangalore gable apex
  for (let rx = -w / 2 - 0.35; rx <= w / 2 + 0.35; rx += 0.58) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.54, 8), mats.terracottaRoof);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(rx, 0.55 + h + 1.78, 0);
    g.add(cap);
  }

  // Timber eave fascia boards framing the overhanging verandah roof
  const fasciaF = new THREE.Mesh(new THREE.BoxGeometry(w + 1.24, 0.18, 0.08), mats.teakWood);
  fasciaF.position.set(0, 0.55 + h - 0.35, d / 2 + 1.78);
  g.add(fasciaF);
  const fasciaB = new THREE.Mesh(new THREE.BoxGeometry(w + 1.24, 0.18, 0.08), mats.teakWood);
  fasciaB.position.set(0, 0.55 + h - 0.35, -(d / 2 + 1.58));
  g.add(fasciaB);

  // Subtle clay-capped basalt kitchen chimney on Konkani roof slope
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.15, 0.48), mats.basaltWall);
  chimney.position.set(w * 0.28, 0.55 + h + 1.4, -d * 0.22);
  chimney.castShadow = true;
  g.add(chimney);
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.68), mats.basaltDark);
  chimCap.position.set(w * 0.28, 0.55 + h + 2.02, -d * 0.22);
  g.add(chimCap);

  // Recessed stone entrance step, dark door frame, teak door & iron latch bar
  const entryStep = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.26, 0.65), mats.carvedStone);
  entryStep.position.set(0, 0.58, d / 2 + 0.35);
  entryStep.receiveShadow = true;
  g.add(entryStep);
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 2.18, 0.16), mats.basaltDark);
  doorFrame.position.set(0, 1.62, d / 2 + 0.02);
  g.add(doorFrame);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.98, 0.14), mats.teakWood);
  door.position.set(0, 1.54, d / 2 + 0.06);
  g.add(door);
  const latch = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.06), mats.ironGateMat);
  latch.position.set(0.3, 1.48, d / 2 + 0.14);
  g.add(latch);

  // Framed windows with projecting sill ledges & open hinged louvered shutters
  [-w * 0.3, w * 0.3].forEach((wx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.94, 0.12), mats.teakWood);
    frame.position.set(wx, 2.05, d / 2 + 0.02);
    g.add(frame);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.1, 0.22), mats.carvedStone);
    sill.position.set(wx, 1.56, d / 2 + 0.08);
    g.add(sill);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.7, 0.12), warmWindowMat);
    win.position.set(wx, 2.05, d / 2 + 0.06);
    g.add(win);
    [-0.48, 0.48].forEach((sx) => {
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.76, 0.05), mats.teakWood);
      shutter.position.set(wx + sx, 2.05, d / 2 + 0.13);
      shutter.rotation.y = sx > 0 ? -0.34 : 0.34;
      g.add(shutter);
    });
  });

  // Grounded Konkani village props: terracotta clay water pot (matka) & stacked firewood beside plinth
  const potGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.18, 0.04),
      new THREE.Vector2(0.24, 0.22),
      new THREE.Vector2(0.14, 0.42),
      new THREE.Vector2(0.18, 0.48),
    ],
    10,
  );
  const pot = new THREE.Mesh(potGeo, mats.terracottaRoof);
  pot.position.set(-w * 0.38, 0.56, d / 2 + 0.92);
  pot.castShadow = true;
  g.add(pot);

  for (let l = 0; l < 3; l++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.92, 6), mats.teakWood);
    log.rotation.z = Math.PI / 2;
    log.position.set(w * 0.32, 0.64 + (l === 2 ? 0.14 : 0), d / 2 + 0.85 + (l === 1 ? 0.16 : 0));
    g.add(log);
  }

  return g;
}

/** Build a small brass-capped footpath lantern post. */
function makePathLantern(mats: RaigadMaterials, torches: TorchFlame[], phase: number): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 1.9, 6), mats.basaltDark);
  pole.position.y = 0.95;
  g.add(pole);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.18, 6), mats.brass);
  cap.position.y = 1.95;
  g.add(cap);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 6), mats.flame);
  flame.position.y = 2.18;
  g.add(flame);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 6), mats.torchLightMat);
  halo.position.y = 2.18;
  g.add(halo);
  torches.push({ mesh: flame, halo, phase, baseY: 2.18 });
  return g;
}

/** Build a small fluttering village welcome pennant. */
function makeVillageFlag(
  mats: RaigadMaterials,
  poleH: number,
  len: number,
  flags: AnimatedFlag[],
  phase: number,
): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, poleH, 8), mats.teakWood);
  pole.position.y = poleH / 2;
  g.add(pole);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), mats.brass);
  finial.position.y = poleH + 0.06;
  g.add(finial);
  const geo = new THREE.PlaneGeometry(len, len * 0.5, 6, 2);
  geo.translate(len / 2, 0, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getX(i) / len;
    pos.setY(i, pos.getY(i) * (1 - t * 0.85));
  }
  geo.computeVertexNormals();
  const basePositions = new Float32Array(pos.array.length);
  basePositions.set(pos.array);
  const mesh = new THREE.Mesh(geo, mats.saffronCloth);
  mesh.position.set(0.05, poleH - len * 0.3, 0);
  g.add(mesh);
  flags.push({ mesh, basePositions, phase });
  return g;
}

/**
 * RAIGAD VILLAGE (PACHAD ROAD TOUCH) — Starting hub at the base valley floor (z ≈ 140..160)
 * featuring the asphalt approach road, Konkani-Maratha village homes, stone well, and
 * dual-route trailhead arch splitting into Stone Steps (North) and Trekking Trail (East).
 */
export function buildRaigadVillage(
  mats: RaigadMaterials,
  flags: AnimatedFlag[],
  torches: TorchFlame[],
  torchLights: THREE.PointLight[],
): THREE.Group {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(-24, 152);

  // Reuse procedural PBR asphalt, scalloped Mangalore roof tiles, and subtle amber window glow
  const asphaltMat = mats.asphaltRoad;
  const laneLineMat = new THREE.MeshStandardMaterial({ color: 0xd9cfc0, roughness: 0.92 });
  const roofMat = mats.terracottaRoof;
  const warmWindowMat = new THREE.MeshStandardMaterial({
    color: 0xffd082,
    emissive: 0xd98026,
    emissiveIntensity: 0.55,
    roughness: 0.48,
  });

  // 1. Konkan-Sahyadri Asphalt Approach Road Touch running East–West at z = 158
  const road = new THREE.Mesh(new THREE.BoxGeometry(82, 1.4, 7.6), asphaltMat);
  road.position.set(-18, baseY - 0.66, 158);
  road.receiveShadow = true;
  g.add(road);

  // Stone curbing shoulders flanking road
  [-4.1, 4.1].forEach((dz) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(82, 0.35, 0.7), mats.basaltDark);
    curb.position.set(-18, baseY + 0.04, 158 + dz);
    g.add(curb);
  });

  // Painted center dashed road stripes
  for (let i = -36; i <= 16; i += 6) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.04, 0.22), laneLineMat);
    dash.position.set(i - 4, baseY + 0.06, 158);
    g.add(dash);
  }

  // Road-touch stone apron plaza leading from road up to spawn (-24, 152)
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(12, 1.0, 9.5), mats.cobblePath);
  plaza.position.set(-24, baseY - 0.45, 151.5);
  plaza.receiveShadow = true;
  g.add(plaza);

  // Roadside heritage milestone stone ("RAIGAD 350m")
  const stoneTex = createSignTexture('RAIGAD · BASE', '350m · Village Road');
  const milestone = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.35, 0.42),
    mats.carvedStone,
  );
  milestone.position.set(-17.8, baseY + 0.68, 154.2);
  g.add(milestone);
  const milestoneBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.85),
    new THREE.MeshBasicMaterial({ map: stoneTex }),
  );
  milestoneBoard.position.set(-17.8, baseY + 0.88, 154.44);
  g.add(milestoneBoard);

  // 2. Traditional Raigad Village (Pachad) Houses framing the approach lane
  const houseDefs = [
    { x: -35, z: 147, w: 6.8, d: 4.8, h: 2.9, ry: Math.PI * 0.48 },
    { x: -35.5, z: 138, w: 5.8, d: 4.4, h: 2.7, ry: Math.PI * 0.5 },
    { x: -12, z: 147.5, w: 7.2, d: 4.8, h: 2.9, ry: -Math.PI * 0.48 },
    { x: -1.5, z: 146, w: 6.2, d: 4.4, h: 2.8, ry: Math.PI },
    { x: -45, z: 151.5, w: 6.4, d: 4.6, h: 2.7, ry: Math.PI * 0.08 },
  ];
  for (const hd of houseDefs) {
    const hMesh = buildVillageHouse(mats, hd.w, hd.d, hd.h, roofMat, warmWindowMat);
    const hy = getTerrainHeight(hd.x, hd.z);
    hMesh.position.set(hd.x, hy, hd.z);
    hMesh.rotation.y = hd.ry;
    g.add(hMesh);
  }

  // Traditional Village Stone Well (Vihir) beside the lane
  const wellY = getTerrainHeight(-17.2, 144.5);
  const wellGroup = new THREE.Group();
  wellGroup.position.set(-17.2, wellY, 144.5);
  const wellWall = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.55, 1.25, 12), mats.basaltWall);
  wellWall.position.y = 0.45;
  wellGroup.add(wellWall);
  const wellWater = new THREE.Mesh(
    new THREE.CircleGeometry(1.1, 12),
    new THREE.MeshBasicMaterial({ color: 0x1b4e5a }),
  );
  wellWater.rotation.x = -Math.PI / 2;
  wellWater.position.y = 0.85;
  wellGroup.add(wellWater);
  [-1.2, 1.2].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), mats.teakWood);
    post.position.set(px, 1.5, 0);
    wellGroup.add(post);
  });
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.16, 0.18), mats.teakWood);
  crossBeam.position.set(0, 2.55, 0);
  wellGroup.add(crossBeam);
  g.add(wellGroup);

  // 3. Dual-Route Trailhead Fork Arch & Directional Signpost at (-24, 138)
  const forkY = getTerrainHeight(-24, 138);
  const forkGroup = new THREE.Group();
  forkGroup.position.set(-24, forkY, 138);

  [-4.2, 4.2].forEach((px, idx) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.3, 5.8, 1.3), mats.basaltWall);
    pillar.position.set(px, 2.6, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    forkGroup.add(pillar);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 1.6), mats.carvedStone);
    cap.position.set(px, 5.6, 0);
    forkGroup.add(cap);

    const lantern = makePathLantern(mats, torches, 0.4 + idx * 1.3);
    lantern.position.set(px * 0.84, 0, 1.6);
    forkGroup.add(lantern);
  });

  const beam = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.1, 0.9), mats.basaltWall);
  beam.position.set(0, 5.35, 0);
  forkGroup.add(beam);

  // Painted banner right on the village fork arch
  const archSignTex = createSignTexture('RAIGAD ASCENT', '↑ Steps (1,450)  ·  → Trek Trail');
  const archSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.6),
    new THREE.MeshBasicMaterial({ map: archSignTex, side: THREE.DoubleSide }),
  );
  archSign.position.set(0, 5.35, 0.52);
  forkGroup.add(archSign);

  const flag = makeVillageFlag(mats, 5.4, 3.0, flags, 0.3);
  flag.position.set(-4.2, 5.7, 0);
  forkGroup.add(flag);

  const forkLight = new THREE.PointLight(0xffa452, 18, 22, 1.8);
  forkLight.position.set(0, 4.2, 2.2);
  forkGroup.add(forkLight);
  torchLights.push(forkLight);

  g.add(forkGroup);

  // East Fork Directional Wooden Signpost pointing straight down the Trekking Trail
  const postY = getTerrainHeight(-15.8, 137.6);
  const signPost = new THREE.Group();
  signPost.position.set(-15.8, postY, 137.6);
  signPost.rotation.y = -0.25;
  const spPole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.9, 6), mats.teakWood);
  spPole.position.set(0, 1.45, -0.18);
  signPost.add(spPole);
  const trekTex = createSignTexture('TREK TRAIL →', 'Natural Ridge · 1.38 km', '#4f8240');
  const spBoard = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 1.0, 0.14),
    new THREE.MeshBasicMaterial({ map: trekTex }),
  );
  spBoard.position.set(1.05, 2.45, 0.04);
  signPost.add(spBoard);
  g.add(signPost);

  return g;
}

/** Helper to paint subtle white-chalk step numbers on basalt stair risers (Photo 2!) */
function createStepMarkTexture(label: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = 'rgba(235, 232, 224, 0.72)';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 64, 32);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Full continuous stone-stepped stairway (Paayri Marg — 1,450 steps to Maha Darwaja, ~1,737 total
 * to citadel) from Raigad Village Road Touch (z=154) -> Trailhead Arch (z=138) -> Chit Darwaja (z=96)
 * -> Maha Darwaja (z=68), with gentle winding bend, tall sloping basalt retaining parapet (Photo 2),
 * rest landings (katti), wrought-iron cliff handrails, chalked step markers & brass lanterns.
 */
export function buildVillageStepsAscent(
  mats: RaigadMaterials,
  torches: TorchFlame[],
): THREE.Group {
  const g = new THREE.Group();

  const buildFlight = (
    ax: number,
    az: number,
    bx: number,
    bz: number,
    steps: number,
    width: number,
    addBenches: boolean,
    phaseOffset: number,
    stepStartNum: number,
    stepEndNum: number,
    tallWall: boolean,
  ) => {
    const rotY = Math.atan2(bx - ax, bz - az);
    const segDist = Math.hypot(bx - ax, bz - az);
    const treadDepth = Math.max(0.95, (segDist / steps) * 1.18);
    let prevRailTop: THREE.Vector3 | null = null;
    const upAxis = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      // Subtle authentic winding curve mid-flight matching mountain spur topography
      const sway = tallWall ? Math.sin(t * Math.PI) * 0.85 : 0;
      const sx = ax + (bx - ax) * t + sway;
      const sz = az + (bz - az) * t;
      const sy = getTerrainHeight(sx, sz);

      // Every 10th tread forms a wider resting landing (katti)
      const isLanding = i > 0 && i % 10 === 0 && i < steps - 3;
      const stepW = isLanding ? width + 2.2 : width;
      const stepD = isLanding ? treadDepth * 1.9 : treadDepth;

      const tread = new THREE.Mesh(
        new THREE.BoxGeometry(stepW, 0.72, stepD),
        isLanding ? mats.carvedStone : mats.cobblePath,
      );
      tread.position.set(sx, sy - 0.16, sz);
      tread.rotation.y = rotY;
      tread.receiveShadow = true;
      g.add(tread);

      // Periodic white-chalk painted step number facing descending/approaching climber (Photo 2!)
      if (i % 6 === 0 && stepEndNum > 0) {
        const displayNum = Math.round(stepStartNum + (stepEndNum - stepStartNum) * t);
        const decalTex = createStepMarkTexture(String(displayNum));
        const decalMat = new THREE.MeshBasicMaterial({
          map: decalTex,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        });
        const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.42), decalMat);
        decal.position.set(sx - 0.15, sy + 0.22, sz + stepD * 0.24);
        decal.rotation.order = 'YXZ';
        decal.rotation.x = -Math.PI / 2;
        decal.rotation.z = Math.atan2(-(bx - ax), -(bz - az));
        g.add(decal);
      }

      // Flanking basalt parapet rails (tall sloping ashlar wall on steep upper flights — Photo 2!)
      const perpX = Math.cos(rotY);
      const perpZ = -Math.sin(rotY);
      [-1, 1].forEach((side) => {
        const kx = sx + perpX * side * (stepW * 0.5 + 0.28);
        const kz = sz + perpZ * side * (stepW * 0.5 + 0.28);
        const kerbH = tallWall && side === -1 ? 2.15 : isLanding ? 1.18 : 0.96;
        const kerbY = sy + kerbH * 0.42 - 0.12;
        const kerbTopY = kerbY + kerbH * 0.5;
        const kerb = new THREE.Mesh(
          new THREE.BoxGeometry(tallWall && side === -1 ? 0.78 : 0.56, kerbH, stepD + 0.16),
          tallWall && side === -1 ? mats.basaltWall : mats.basaltDark,
        );
        kerb.position.set(kx, kerbY, kz);
        kerb.rotation.y = rotY;
        kerb.castShadow = tallWall;
        g.add(kerb);

        // Weathered wrought-iron safety handrail post + sloped continuous top bar on exposed edge
        if (tallWall && side === 1 && !isLanding && i % 3 === 0) {
          const postH = 0.85;
          const post = new THREE.Mesh(
            new THREE.CylinderGeometry(0.044, 0.052, postH, 6),
            mats.ironGateMat,
          );
          post.position.set(kx, kerbTopY + postH * 0.42, kz);
          g.add(post);

          const curTop = new THREE.Vector3(kx, kerbTopY + postH * 0.9, kz);
          if (prevRailTop) {
            const delta = new THREE.Vector3().subVectors(curTop, prevRailTop);
            const segLen = delta.length();
            if (segLen > 0.1 && segLen < 7.5) {
              const bar = new THREE.Mesh(
                new THREE.CylinderGeometry(0.036, 0.036, segLen, 6),
                mats.ironGateMat,
              );
              bar.position.copy(prevRailTop).addScaledVector(delta, 0.5);
              bar.quaternion.setFromUnitVectors(upAxis, delta.normalize());
              g.add(bar);
            }
          }
          prevRailTop = curTop;
        }
      });

      // Rest landing seating bench + warm lantern post
      if (isLanding && addBenches) {
        const bxPos = sx + perpX * (stepW * 0.5 - 0.48);
        const bzPos = sz + perpZ * (stepW * 0.5 - 0.48);
        const bench = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 2.2), mats.carvedStone);
        bench.position.set(bxPos, sy + 0.42, bzPos);
        bench.rotation.y = rotY;
        g.add(bench);

        const lxPos = sx - perpX * (stepW * 0.5 + 0.25);
        const lzPos = sz - perpZ * (stepW * 0.5 + 0.25);
        const lantern = makePathLantern(mats, torches, phaseOffset + i * 0.4);
        lantern.position.set(lxPos, sy + 0.45, lzPos);
        g.add(lantern);
      }
    }
  };

  // Village approach lane -> Trailhead Arch (Steps 1–110)
  buildFlight(-24, 152, -24, 138, 12, 6.4, false, 0.2, 1, 110, false);
  // Trailhead Arch -> Lower Rest -> Chit Darwaja (Steps 111–520)
  buildFlight(-24, 138, -24, 108, 28, 5.8, true, 1.1, 111, 520, false);
  // Chit Darwaja steep winding flight -> Maha Darwaja apron (Steps 521–1,450; citadel total ~1,737)
  buildFlight(-24, 93, -22, 71, 24, 5.8, true, 2.7, 521, 1450, true);

  return g;
}

/**
 * Natural rugged trekking trail (Paywat) branching east from Raigad Village Fork (-24, 138)
 * across forested switchbacks, stone cairns, trail-blaze boulders, and rocky ridge steps
 * before rejoining Maha Darwaja at (-22, 72).
 */
export function buildVillageTrekAscent(mats: RaigadMaterials): THREE.Group {
  const g = new THREE.Group();

  const earthMat = mats.lateriteEarth;
  const blazeMat = new THREE.MeshBasicMaterial({ color: 0xf08c32 });
  const blazeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf2ede4 });
  const rockMat = mats.terrain.clone();
  rockMat.vertexColors = false;
  rockMat.color = new THREE.Color(0x46413b);
  rockMat.roughness = 0.95;
  rockMat.envMapIntensity = 0.24;

  const pts = TREK_ROUTE_WAYPOINTS;
  for (let s = 1; s < pts.length - 1; s++) {
    const a = pts[s];
    const b = pts[s + 1];
    const segLen = Math.hypot(b.x - a.x, b.z - a.z);
    const count = Math.max(4, Math.floor(segLen / 1.8));
    const rotY = Math.atan2(b.x - a.x, b.z - a.z);
    const perpX = Math.cos(rotY);
    const perpZ = -Math.sin(rotY);

    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const jitter = Math.sin(s * 7 + i * 2.3) * 0.4;
      const px = a.x + (b.x - a.x) * t + perpX * jitter;
      const pz = a.z + (b.z - a.z) * t + perpZ * jitter;
      const py = getTerrainHeight(px, pz);

      const nextX = a.x + (b.x - a.x) * Math.min(1, t + 0.06);
      const nextZ = a.z + (b.z - a.z) * Math.min(1, t + 0.06);
      const slope = Math.atan2(getTerrainHeight(nextX, nextZ) - py, segLen * 0.06);

      // Rugged packed dirt trail tread
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.5, Math.max(1.8, segLen / count + 0.45)),
        earthMat,
      );
      pad.position.set(px, py - 0.16, pz);
      pad.rotation.set(-slope, rotY, 0, 'YXZ');
      pad.receiveShadow = true;
      g.add(pad);

      // Occasional embedded natural stepping boulder on steeper upper switchbacks
      if (i % 3 === 0) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), rockMat);
        rock.scale.set(1.6, 0.42, 1.15);
        rock.position.set(px + (i % 2 === 0 ? -0.5 : 0.5), py + 0.02, pz);
        rock.rotation.y = i * 1.1;
        g.add(rock);
      }
    }

    // Stacked stone trail cairn + orange/white trail blaze marker at each switchback vertex
    if (s >= 2) {
      const cy = getTerrainHeight(a.x, a.z);
      const cairn = new THREE.Group();
      cairn.position.set(a.x + 2.3, cy, a.z);
      [
        { r: 0.52, y: 0.22, s: 0.65 },
        { r: 0.36, y: 0.62, s: 0.68 },
        { r: 0.24, y: 0.94, s: 0.72 },
      ].forEach((st, idx) => {
        const stone = new THREE.Mesh(
          new THREE.DodecahedronGeometry(st.r, 0),
          idx === 1 ? blazeMat : idx === 2 ? blazeWhiteMat : rockMat,
        );
        stone.scale.set(1.1, st.s, 1.0);
        stone.position.y = st.y;
        cairn.add(stone);
      });
      g.add(cairn);

      // Wooden direction stake pointing toward Maha Darwaja
      const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.0, 6), mats.teakWood);
      stake.position.set(a.x - 2.2, cy + 0.95, a.z);
      g.add(stake);
      const arrow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.95), blazeMat);
      arrow.position.set(a.x - 2.2, cy + 1.85, a.z);
      arrow.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      g.add(arrow);
    }
  }

  return g;
}
