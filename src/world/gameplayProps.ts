import * as THREE from 'three';
import { COLLECTIBLES, INFO_BOARDS, type CollectibleId } from '../game/gameplay';
import { getTerrainHeight } from '../game/terrain';
import type { RaigadMaterials } from './textures';

export interface CollectibleActor {
  id: CollectibleId;
  group: THREE.Group;
  token: THREE.Mesh;
  baseY: number;
  phase: number;
}

export interface WaterfallActor {
  group: THREE.Group;
  sheetMat: THREE.MeshBasicMaterial;
  sprayMat: THREE.MeshBasicMaterial;
  texture: THREE.CanvasTexture;
  x: number;
  z: number;
  strength: number;
}

export interface GameplayPropsResult {
  group: THREE.Group;
  collectibles: CollectibleActor[];
  waterfalls: WaterfallActor[];
  dispose: () => void;
}

/** Generate seamless vertical scrolling foam streak texture for Sahyadri cliff waterfalls */
function createWaterfallTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, 'rgba(210, 232, 245, 0)');
  grad.addColorStop(0.18, 'rgba(225, 240, 250, 0.72)');
  grad.addColorStop(0.5, 'rgba(245, 252, 255, 0.92)');
  grad.addColorStop(0.82, 'rgba(225, 240, 250, 0.72)');
  grad.addColorStop(1, 'rgba(210, 232, 245, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Vertical rushing foam ribbons
  for (let i = 0; i < 42; i++) {
    const rx = 14 + Math.random() * (w - 28);
    const ry = Math.random() * h;
    const rw = 2 + Math.random() * 5;
    const rh = 24 + Math.random() * 68;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.22 + Math.random() * 0.45})`;
    ctx.fillRect(rx, ry, rw, rh);
    if (ry + rh > h) {
      ctx.fillRect(rx, ry - h, rw, rh);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Generate crisp carved wooden/bronze bilingual info plaque texture */
function createBoardPlaqueTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#181a1f';
  ctx.fillRect(0, 0, 512, 320);

  // Brass border frame
  ctx.strokeStyle = '#c99d4a';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 488, 296);
  ctx.strokeStyle = 'rgba(201,157,74,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 464, 272);

  // Header tag
  ctx.fillStyle = '#eb8238';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RAIGAD HISTORY  ·  रायगड इतिहास', 256, 78);

  // Title
  ctx.fillStyle = '#f2ede4';
  ctx.font = 'bold 34px serif';
  ctx.fillText(title.length > 26 ? `${title.slice(0, 24)}…` : title, 256, 152);

  // Divider
  ctx.fillStyle = '#c99d4a';
  ctx.fillRect(110, 178, 292, 3);

  // Subtitle / era
  ctx.fillStyle = '#d4c4a8';
  ctx.font = '24px sans-serif';
  ctx.fillText(subtitle, 256, 224);

  // Interaction hint
  ctx.fillStyle = '#ffd275';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('[ E ]  READ BOARD / वाचा', 256, 272);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Build cascading Sahyadri cliff waterfalls, 8 Swarajya collectibles, and 6 history boards */
export function buildGameplayProps(mats: RaigadMaterials): GameplayPropsResult {
  const group = new THREE.Group();
  const collectibles: CollectibleActor[] = [];
  const waterfalls: WaterfallActor[] = [];
  const extraDisposables: { dispose: () => void }[] = [];

  // 1. MONSOON CLIFF WATERFALLS (4 sheer Sahyadri cascades visible from key vistas)
  const fallSpecs = [
    { x: -78, yTop: 6, z: 16, rotY: -Math.PI * 0.45, width: 7.5, height: 52, strength: 1.0 },
    { x: -46, yTop: 6, z: -88, rotY: -Math.PI * 0.2, width: 6.2, height: 56, strength: 0.9 },
    { x: 52, yTop: 4, z: 42, rotY: Math.PI * 0.35, width: 5.8, height: 48, strength: 0.85 },
    // Dramatic distant escarpment waterfall framed right beyond Raigad Village & steps!
    { x: 24, yTop: 18, z: 58, rotY: 0.14, width: 9.2, height: 64, strength: 1.05 },
  ];

  fallSpecs.forEach((spec, i) => {
    const tex = createWaterfallTexture();
    tex.offset.y = i * 0.3;
    extraDisposables.push(tex);

    const sheetMat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const sprayMat = new THREE.MeshBasicMaterial({
      map: mats.mistTex,
      color: 0xe6f2fa,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    extraDisposables.push(sheetMat, sprayMat);

    const fg = new THREE.Group();
    fg.position.set(spec.x, spec.yTop, spec.z);
    fg.rotation.y = spec.rotY;

    const sheetGeo = new THREE.PlaneGeometry(spec.width, spec.height, 1, 6);
    // Gentle outward parabolic arch mimicking water shooting off cliff lip
    const pos = sheetGeo.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < pos.count; v++) {
      const yLocal = pos.getY(v);
      const drop = (spec.height * 0.5 - yLocal) / spec.height;
      pos.setZ(v, Math.sin(drop * Math.PI * 0.5) * 4.2);
    }
    sheetGeo.computeVertexNormals();

    const sheet = new THREE.Mesh(sheetGeo, sheetMat);
    sheet.position.set(0, -spec.height * 0.5, 0);
    fg.add(sheet);

    // Spray mist plume billowing at cliff foot
    const spray = new THREE.Mesh(new THREE.PlaneGeometry(spec.width * 3.4, spec.width * 2.4), sprayMat);
    spray.position.set(0, -spec.height + 5.5, 4.6);
    fg.add(spray);

    group.add(fg);
    waterfalls.push({ group: fg, sheetMat, sprayMat, texture: tex, x: spec.x, z: spec.z, strength: spec.strength });
  });

  // 2. SWARAJYA COLLECTIBLE RELICS (gold Hon coins, royal seals, copper Tamrapatra scrolls)
  const goldRelicMat = new THREE.MeshStandardMaterial({
    color: 0xffc845,
    emissive: 0x965800,
    emissiveIntensity: 0.45,
    metalness: 0.9,
    roughness: 0.2,
  });
  const copperRelicMat = new THREE.MeshStandardMaterial({
    color: 0xd4783a,
    emissive: 0x6b2f0b,
    emissiveIntensity: 0.4,
    metalness: 0.8,
    roughness: 0.28,
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xffd670,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  extraDisposables.push(goldRelicMat, copperRelicMat, haloMat);

  COLLECTIBLES.forEach((def, idx) => {
    const baseY = getTerrainHeight(def.x, def.z);
    const cg = new THREE.Group();
    cg.position.set(def.x, baseY, def.z);

    // Subtle ground ring marker so players spot relics along stair edges & ruins
    const ringGeo = new THREE.RingGeometry(0.55, 0.72, 20);
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, haloMat);
    ring.position.y = 0.08;
    cg.add(ring);

    let tokenGeo: THREE.BufferGeometry;
    let tokenMat: THREE.MeshStandardMaterial;
    if (def.kind === 'hon') {
      tokenGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16);
      tokenGeo.rotateZ(Math.PI / 2);
      tokenMat = goldRelicMat;
    } else if (def.kind === 'seal') {
      tokenGeo = new THREE.OctahedronGeometry(0.32, 0);
      tokenMat = copperRelicMat;
    } else {
      tokenGeo = new THREE.BoxGeometry(0.56, 0.38, 0.06);
      tokenMat = copperRelicMat;
    }

    const token = new THREE.Mesh(tokenGeo, tokenMat);
    token.position.y = def.elevationYOffset;
    token.castShadow = true;
    cg.add(token);

    group.add(cg);
    collectibles.push({
      id: def.id,
      group: cg,
      token,
      baseY: def.elevationYOffset,
      phase: idx * 0.9,
    });
  });

  // 3. PHYSICAL BILINGUAL HISTORICAL INFO BOARDS
  INFO_BOARDS.forEach((def) => {
    const by = getTerrainHeight(def.x, def.z);
    const bg = new THREE.Group();
    bg.position.set(def.x, by, def.z);
    bg.rotation.y = def.rotY;

    // Dressed basalt pedestal base
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.32, 0.78), mats.basaltDark);
    base.position.y = 0.16;
    base.receiveShadow = true;
    base.castShadow = true;
    bg.add(base);

    // Twin seasoned teak support posts
    [-0.78, 0.78].forEach((px) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 0.14), mats.teakWood);
      post.position.set(px, 1.12, 0);
      post.castShadow = true;
      bg.add(post);
    });

    // Small pitched rain canopy roof matching Maratha wooden pavilions
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.12, 0.72), mats.terracottaRoof);
    canopy.position.set(0, 2.08, 0);
    canopy.castShadow = true;
    bg.add(canopy);

    // Plaque frame & painted bilingual canvas front/back
    const plaqueTex = createBoardPlaqueTexture(def.title.en, def.era.en);
    extraDisposables.push(plaqueTex);
    const plaqueMat = new THREE.MeshStandardMaterial({
      map: plaqueTex,
      roughness: 0.65,
      metalness: 0.08,
    });
    extraDisposables.push(plaqueMat);

    const backing = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.98, 0.08), mats.teakWood);
    backing.position.set(0, 1.48, 0);
    backing.castShadow = true;
    bg.add(backing);

    const faceF = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.9), plaqueMat);
    faceF.position.set(0, 1.48, 0.045);
    bg.add(faceF);

    const faceB = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.9), plaqueMat);
    faceB.position.set(0, 1.48, -0.045);
    faceB.rotation.y = Math.PI;
    bg.add(faceB);

    group.add(bg);
  });

  return {
    group,
    collectibles,
    waterfalls,
    dispose: () => {
      extraDisposables.forEach((d) => d.dispose());
    },
  };
}
