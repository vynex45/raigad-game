import * as THREE from 'three';

export interface RaigadMaterials {
  basaltWall: THREE.MeshPhysicalMaterial;
  basaltDark: THREE.MeshPhysicalMaterial;
  carvedStone: THREE.MeshPhysicalMaterial;
  cobblePath: THREE.MeshPhysicalMaterial;
  teakWood: THREE.MeshStandardMaterial;
  terracottaRoof: THREE.MeshPhysicalMaterial;
  asphaltRoad: THREE.MeshPhysicalMaterial;
  lateriteEarth: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  saffronCloth: THREE.MeshStandardMaterial;
  marigold: THREE.MeshStandardMaterial;
  limePlaster: THREE.MeshStandardMaterial;
  foliageDark: THREE.MeshStandardMaterial;
  foliageMid: THREE.MeshStandardMaterial;
  grassTuft: THREE.MeshStandardMaterial;
  terrain: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  flame: THREE.MeshBasicMaterial;
  torchLightMat: THREE.MeshBasicMaterial;
  waterMat: THREE.ShaderMaterial;
  waterRoundMat: THREE.ShaderMaterial;
  waterUniforms: {
    uTime: { value: number };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
    uSkyZenith: { value: THREE.Color };
    uSkyHorizon: { value: THREE.Color };
    uFogColor: { value: THREE.Color };
    uFogDensity: { value: number };
    uRain: { value: number };
  };
  ironGateMat: THREE.MeshStandardMaterial;
  rustDomeMat: THREE.MeshStandardMaterial;
  agedDomePlaster: THREE.MeshStandardMaterial;
  sharabhaLeftMat: THREE.MeshStandardMaterial;
  sharabhaRightMat: THREE.MeshStandardMaterial;
  ganeshpattiMat: THREE.MeshStandardMaterial;
  limeRubbleMat: THREE.MeshStandardMaterial;
  ochreFlagstoneMat: THREE.MeshStandardMaterial;
  bronzePatinaMat: THREE.MeshStandardMaterial;
  waghyaPlaqueMat: THREE.MeshStandardMaterial;
  jambhaStone: THREE.MeshPhysicalMaterial;
  mangaloreTile: THREE.MeshPhysicalMaterial;
  lateritePaver: THREE.MeshPhysicalMaterial;
  darkTeak: THREE.MeshStandardMaterial;
  chunaPlaster: THREE.MeshStandardMaterial;
  mistTex: THREE.CanvasTexture;
  /** Shared wind time uniform driving vertex sway on foliage & grass */
  windTimeUniform: { value: number };
  /** Smoothly adjusts wet-surface reflections, clearcoat & darkening during monsoon rain */
  setWetness: (wet: number) => void;
  dispose: () => void;
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hash2(ix: number, iy: number, seed: number): number {
  let h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function valueNoise2D(x: number, y: number, period: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const px0 = ((x0 % period) + period) % period;
  const py0 = ((y0 % period) + period) % period;
  const px1 = (px0 + 1) % period;
  const py1 = (py0 + 1) % period;
  const a = hash2(px0, py0, seed);
  const b = hash2(px1, py0, seed);
  const c = hash2(px0, py1, seed);
  const d = hash2(px1, py1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function tileableFbm(u: number, v: number, baseFreq: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = baseFreq;
  for (let o = 0; o < octaves; o++) {
    sum += valueNoise2D(u * freq, v * freq, freq, seed + o * 79) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  tex: THREE.CanvasTexture | THREE.DataTexture,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  maxAnisotropy: number,
): THREE.Texture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/** Convert a scalar heightfield canvas into a crisp tileable tangent-space normal map */
function heightCanvasToNormalTexture(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.DataTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const ctx = heightCanvas.getContext('2d')!;
  const src = ctx.getImageData(0, 0, w, h).data;
  const out = new Uint8Array(w * h * 4);

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // Sobel gradient for smooth micro-bevels
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const idx = (y * w + x) * 4;
      out[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
  configureTexture(tex, repeatX, repeatY, false, maxAnisotropy);
  return tex;
}

/** Generate high-realism weathered Deccan basalt ashlar masonry (albedo + normal + roughness) */
function createBasaltMasonryPBR(
  maxAnisotropy: number,
  repeatX: number,
  repeatY: number,
  darker = false,
) {
  const size = 512;
  const [cColor, ctxC] = makeCanvas(size);
  const [cHeight, ctxH] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);
  const rand = seededRandom(darker ? 9042 : 4207);

  // Dark recessed lime-and-moss mortar base
  ctxC.fillStyle = darker ? '#181816' : '#22211e';
  ctxC.fillRect(0, 0, size, size);
  ctxH.fillStyle = '#181818';
  ctxH.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#f2f2f2';
  ctxR.fillRect(0, 0, size, size);

  const rows = 9;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 58 + Math.floor((rand() - 0.5) * 22);
    const cols = 4;
    let x = -offset;
    while (x < size + 72) {
      const w = Math.floor(size / cols + (rand() - 0.5) * 38);
      const tone = darker ? 56 + rand() * 34 : 76 + rand() * 44;
      const warm = (rand() - 0.42) * 18;
      const red = Math.round(tone + warm);
      const green = Math.round(tone + warm * 0.65);
      const blue = Math.round(tone - warm * 0.35);

      const pad = 4;
      const bx = x + pad;
      const by = r * rowH + pad;
      const bw = w - pad * 2;
      const bh = rowH - pad * 2;

      // Primary basalt block
      ctxC.fillStyle = `rgb(${red},${green},${blue})`;
      ctxC.fillRect(bx, by, bw, bh);

      // Chiseled edge highlight (top-left) & deep shadow lip (bottom)
      ctxC.fillStyle = 'rgba(240,234,220,0.11)';
      ctxC.fillRect(bx, by, bw, 3);
      ctxC.fillRect(bx, by, 3, bh);
      ctxC.fillStyle = 'rgba(10,10,12,0.34)';
      ctxC.fillRect(bx, by + bh - 5, bw, 5);

      // Height block with beveled rim
      const baseH = Math.round(168 + rand() * 68);
      ctxH.fillStyle = `rgb(${baseH},${baseH},${baseH})`;
      ctxH.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
      ctxH.strokeStyle = `rgb(${Math.round(baseH * 0.62)},${Math.round(baseH * 0.62)},${Math.round(baseH * 0.62)})`;
      ctxH.lineWidth = 4;
      ctxH.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);

      // Roughness per block (some weathered faces slightly smoother)
      const rv = Math.round(188 + rand() * 56);
      ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
      ctxR.fillRect(bx, by, bw, bh);

      // Volcanic pores, iron-oxide speckling & chisel striations
      for (let i = 0; i < 42; i++) {
        const sx = bx + rand() * Math.max(4, bw - 6);
        const sy = by + rand() * Math.max(4, bh - 6);
        const sw = 2 + rand() * 14;
        const sh = 1.5 + rand() * 7;
        const pick = rand();
        if (pick < 0.45) {
          ctxC.fillStyle = 'rgba(14,13,12,0.22)';
          ctxH.fillStyle = 'rgba(60,60,60,0.32)';
        } else if (pick < 0.78) {
          ctxC.fillStyle = 'rgba(195,188,175,0.08)';
          ctxH.fillStyle = 'rgba(235,235,235,0.22)';
        } else {
          // Pale Sahyadri lichen / ochre weathering
          ctxC.fillStyle = 'rgba(142,132,102,0.16)';
          ctxH.fillStyle = 'rgba(200,200,200,0.18)';
        }
        ctxC.fillRect(sx, sy, sw, sh);
        ctxH.fillRect(sx, sy, sw, sh);
      }

      // Authentic monsoon moss tucked into lower joints & side cracks
      if (rand() > 0.46) {
        const mw = bw * (0.28 + rand() * 0.62);
        const mx = bx + rand() * (bw - mw);
        ctxC.fillStyle = 'rgba(42, 62, 28, 0.48)';
        ctxC.fillRect(mx, by + bh - 12, mw, 13);
        ctxR.fillStyle = 'rgba(245, 245, 245, 0.7)';
        ctxR.fillRect(mx, by + bh - 12, mw, 13);
      }
      // Subtle vertical rain/lime efflorescence drip streaks
      if (rand() > 0.66) {
        const dx = bx + rand() * Math.max(4, bw - 8);
        const grad = ctxC.createLinearGradient(dx, by, dx, by + bh * 0.9);
        grad.addColorStop(0, rand() > 0.5 ? 'rgba(198,195,185,0.14)' : 'rgba(18,22,16,0.22)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctxC.fillStyle = grad;
        ctxC.fillRect(dx, by, 5 + rand() * 9, bh);
      }

      x += w;
    }
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(cColor), repeatX, repeatY, true, maxAnisotropy),
    normalMap: heightCanvasToNormalTexture(cHeight, 2.8, repeatX, repeatY, maxAnisotropy),
    roughnessMap: configureTexture(new THREE.CanvasTexture(cRough), repeatX, repeatY, false, maxAnisotropy),
  };
}

/** Generate weathered stone steps & cobbled avenue PBR (matching reference photo 2) */
function createCobblePBR(maxAnisotropy: number) {
  const size = 512;
  const [cColor, ctxC] = makeCanvas(size);
  const [cHeight, ctxH] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);
  const rand = seededRandom(1774);

  ctxC.fillStyle = '#332f28';
  ctxC.fillRect(0, 0, size, size);
  ctxH.fillStyle = '#1d1d1d';
  ctxH.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#f0f0f0';
  ctxR.fillRect(0, 0, size, size);

  const rows = 10;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    let x = -(r % 2) * 34;
    while (x < size + 48) {
      const w = 52 + rand() * 38;
      const base = 104 + rand() * 36;
      const warm = (rand() - 0.35) * 14;
      ctxC.fillStyle = `rgb(${Math.round(base + warm + 6)},${Math.round(base + warm * 0.6 + 2)},${Math.round(base - 8)})`;
      ctxC.fillRect(x + 3, r * rowH + 3, w - 6, rowH - 6);

      // Pitted foot-worn stone texture
      for (let i = 0; i < 20; i++) {
        const px = x + 4 + rand() * Math.max(4, w - 10);
        const py = r * rowH + 4 + rand() * Math.max(4, rowH - 10);
        ctxC.fillStyle = rand() > 0.48 ? 'rgba(225,216,200,0.09)' : 'rgba(28,25,20,0.18)';
        ctxC.fillRect(px, py, 3 + rand() * 14, 2 + rand() * 8);
      }

      // Mossy tufts along edges
      if (rand() > 0.58) {
        ctxC.fillStyle = 'rgba(54, 72, 34, 0.42)';
        ctxC.fillRect(x + 2, r * rowH + rowH - 9, w * (0.2 + rand() * 0.4), 7);
      }

      const hv = Math.round(160 + rand() * 72);
      ctxH.fillStyle = `rgb(${hv},${hv},${hv})`;
      ctxH.fillRect(x + 4, r * rowH + 4, w - 8, rowH - 8);

      // Worn stone centers are slightly smoother than dusty seams
      const rv = Math.round(170 + rand() * 58);
      ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
      ctxR.fillRect(x + 3, r * rowH + 3, w - 6, rowH - 6);
      x += w;
    }
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(cColor), 2, 2, true, maxAnisotropy),
    normalMap: heightCanvasToNormalTexture(cHeight, 2.4, 2, 2, maxAnisotropy),
    roughnessMap: configureTexture(new THREE.CanvasTexture(cRough), 2, 2, false, maxAnisotropy),
  };
}

/** Generate scalloped Mangalore terracotta clay roof tile PBR (replaces flat orange roofs) */
function createTerracottaRoofPBR(maxAnisotropy: number) {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cHeight, ctxH] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);
  const rand = seededRandom(5521);

  ctxC.fillStyle = '#3d2217';
  ctxC.fillRect(0, 0, size, size);
  ctxH.fillStyle = '#202020';
  ctxH.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#dcdcdc';
  ctxR.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 8;
  const rw = size / cols;
  const rh = size / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tx = c * rw;
      const ty = r * rh;
      const age = rand();
      // Natural weathered clay hue range (burnt sienna, aged brick, mossy umber)
      const cr = Math.round(118 + age * 46 - (age < 0.2 ? 32 : 0));
      const cg = Math.round(52 + age * 26 + (age < 0.16 ? 12 : 0));
      const cb = Math.round(32 + age * 14);

      const grad = ctxC.createLinearGradient(tx, ty, tx + rw, ty);
      grad.addColorStop(0, `rgb(${Math.round(cr * 0.58)},${Math.round(cg * 0.58)},${Math.round(cb * 0.58)})`);
      grad.addColorStop(0.5, `rgb(${cr},${cg},${cb})`);
      grad.addColorStop(1, `rgb(${Math.round(cr * 0.54)},${Math.round(cg * 0.54)},${Math.round(cb * 0.54)})`);
      ctxC.fillStyle = grad;
      ctxC.fillRect(tx + 1, ty + 1, rw - 2, rh - 2);

      // Overlap shadow lip beneath each tile course
      ctxC.fillStyle = 'rgba(18,10,6,0.48)';
      ctxC.fillRect(tx, ty + rh - 5, rw, 5);

      // Dark monsoon moss clinging to occasional tile valleys
      if (rand() > 0.55) {
        ctxC.fillStyle = 'rgba(38, 48, 22, 0.42)';
        ctxC.fillRect(tx, ty, 7 + rand() * 8, rh * (0.4 + rand() * 0.6));
      }

      // Scalloped ridge profile height
      const hGrad = ctxH.createLinearGradient(tx, ty, tx + rw, ty);
      hGrad.addColorStop(0, '#3a3a3a');
      hGrad.addColorStop(0.5, '#eaeaea');
      hGrad.addColorStop(1, '#3a3a3a');
      ctxH.fillStyle = hGrad;
      ctxH.fillRect(tx, ty, rw, rh - 3);
      ctxH.fillStyle = '#181818';
      ctxH.fillRect(tx, ty + rh - 3, rw, 3);

      const rv = Math.round(178 + rand() * 62);
      ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
      ctxR.fillRect(tx, ty, rw, rh);
    }
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(cColor), 0.55, 0.55, true, maxAnisotropy),
    normalMap: heightCanvasToNormalTexture(cHeight, 2.2, 0.55, 0.55, maxAnisotropy),
    roughnessMap: configureTexture(new THREE.CanvasTexture(cRough), 0.55, 0.55, false, maxAnisotropy),
  };
}

/** Generate lush dappled leaf-cluster PBR albedo + normal texture so tree canopies never look like flat crystal facets */
function createFoliagePBR(maxAnisotropy: number, darker = false) {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cHeight, ctxH] = makeCanvas(size);
  const rand = seededRandom(darker ? 3108 : 5402);

  ctxC.fillStyle = darker ? '#2a3d1f' : '#3a5426';
  ctxC.fillRect(0, 0, size, size);
  ctxH.fillStyle = '#404040';
  ctxH.fillRect(0, 0, size, size);

  // Layer 900 overlapping oval teak/banyan leaves with shadow gaps
  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 5 + rand() * 8;
    const ry = 2.6 + rand() * 4.5;
    const rot = rand() * Math.PI;
    const shade = rand();
    const r = Math.round((darker ? 36 : 52) + shade * 48);
    const g = Math.round((darker ? 58 : 78) + shade * 62);
    const b = Math.round((darker ? 24 : 28) + shade * 26);

    ctxC.save();
    ctxC.translate(x, y);
    ctxC.rotate(rot);
    ctxC.fillStyle = `rgb(${r},${g},${b})`;
    ctxC.beginPath();
    ctxC.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctxC.fill();
    ctxC.restore();

    const hv = Math.round(95 + shade * 150);
    ctxH.save();
    ctxH.translate(x, y);
    ctxH.rotate(rot);
    ctxH.fillStyle = `rgb(${hv},${hv},${hv})`;
    ctxH.beginPath();
    ctxH.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctxH.fill();
    ctxH.restore();
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(cColor), 2.5, 2.5, true, maxAnisotropy),
    normalMap: heightCanvasToNormalTexture(cHeight, 2.0, 2.5, 2.5, maxAnisotropy),
  };
}

/** Generate weathered aged limewash Konkani plaster wall PBR (replaces stark flat white walls) */
function createLimePlasterPBR(maxAnisotropy: number) {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cHeight, ctxH] = makeCanvas(size);
  const imgC = ctxC.createImageData(size, size);
  const imgH = ctxH.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const n1 = tileableFbm(u, v, 4, 4, 711);
      const n2 = tileableFbm(u, v, 16, 3, 933);
      // Damp earthy grime rising from bottom plinth & faint streaks near top eaves
      const bottomGrime = Math.pow(Math.max(0, v - 0.55) / 0.45, 1.8) * 0.42;
      const topShadow = Math.pow(Math.max(0, 0.2 - v) / 0.2, 1.8) * 0.2;
      const tone = 188 + (n1 - 0.5) * 42 + (n2 - 0.5) * 18;
      const red = Math.max(60, Math.min(235, Math.round(tone * (1 - bottomGrime * 0.45 - topShadow))));
      const green = Math.max(58, Math.min(228, Math.round((tone - 8) * (1 - bottomGrime * 0.52 - topShadow))));
      const blue = Math.max(50, Math.min(212, Math.round((tone - 24) * (1 - bottomGrime * 0.65 - topShadow))));

      const i = (y * size + x) * 4;
      imgC.data[i] = red;
      imgC.data[i + 1] = green;
      imgC.data[i + 2] = blue;
      imgC.data[i + 3] = 255;

      const hv = Math.round(90 + n2 * 130);
      imgH.data[i] = hv;
      imgH.data[i + 1] = hv;
      imgH.data[i + 2] = hv;
      imgH.data[i + 3] = 255;
    }
  }
  ctxC.putImageData(imgC, 0, 0);
  ctxH.putImageData(imgH, 0, 0);

  return {
    map: configureTexture(new THREE.CanvasTexture(cColor), 2, 1.5, true, maxAnisotropy),
    normalMap: heightCanvasToNormalTexture(cHeight, 1.2, 2, 1.5, maxAnisotropy),
  };
}

/** Generate weathered Maharashtra asphalt road macadam PBR */
function createAsphaltPBR(maxAnisotropy: number) {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cHeight, ctxH] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);
  const rand = seededRandom(8088);
  const imgC = ctxC.createImageData(size, size);
  const imgH = ctxH.createImageData(size, size);
  const imgR = ctxR.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const n = tileableFbm(u, v, 8, 3, 212);
      const speck = (rand() - 0.5) * 24;
      // Subtle sandy-laterite dust near road edges (v near 0 or 1)
      const edgeDust = Math.pow(Math.abs(v - 0.5) * 2, 2.6) * 0.48;
      const base = 44 + n * 28 + speck;
      const i = (y * size + x) * 4;
      imgC.data[i] = Math.round(base * (1 - edgeDust) + 112 * edgeDust);
      imgC.data[i + 1] = Math.round((base + 1) * (1 - edgeDust) + 88 * edgeDust);
      imgC.data[i + 2] = Math.round((base + 4) * (1 - edgeDust) + 64 * edgeDust);
      imgC.data[i + 3] = 255;

      const hv = Math.round(128 + speck * 2.5 + (n - 0.5) * 50);
      imgH.data[i] = Math.max(0, Math.min(255, hv));
      imgH.data[i + 1] = imgH.data[i];
      imgH.data[i + 2] = imgH.data[i];
      imgH.data[i + 3] = 255;

      const rv = Math.round(195 + (n - 0.5) * 48);
      imgR.data[i] = rv;
      imgR.data[i + 1] = rv;
      imgR.data[i + 2] = rv;
      imgR.data[i + 3] = 255;
    }
  }
  ctxC.putImageData(imgC, 0, 0);
  ctxH.putImageData(imgH, 0, 0);
  ctxR.putImageData(imgR, 0, 0);

  return {
    map: configureTexture(new THREE.CanvasTexture(cColor), 8, 1, true, maxAnisotropy),
    normalMap: heightCanvasToNormalTexture(cHeight, 1.8, 8, 1, maxAnisotropy),
    roughnessMap: configureTexture(new THREE.CanvasTexture(cRough), 8, 1, false, maxAnisotropy),
  };
}

/** Generate Sahyadri laterite murum earth trail PBR */
function createLateriteEarthPBR(maxAnisotropy: number) {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cHeight, ctxH] = makeCanvas(size);
  const rand = seededRandom(3401);
  const imgC = ctxC.createImageData(size, size);
  const imgH = ctxH.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const n = tileableFbm(u, v, 6, 4, 412);
      const grain = (rand() - 0.5) * 20;
      const i = (y * size + x) * 4;
      imgC.data[i] = Math.max(40, Math.min(200, Math.round(108 + n * 48 + grain)));
      imgC.data[i + 1] = Math.max(30, Math.min(160, Math.round(72 + n * 34 + grain * 0.7)));
      imgC.data[i + 2] = Math.max(20, Math.min(120, Math.round(48 + n * 22 + grain * 0.5)));
      imgC.data[i + 3] = 255;

      const hv = Math.max(0, Math.min(255, Math.round(110 + n * 95 + grain * 2)));
      imgH.data[i] = hv;
      imgH.data[i + 1] = hv;
      imgH.data[i + 2] = hv;
      imgH.data[i + 3] = 255;
    }
  }
  ctxC.putImageData(imgC, 0, 0);
  ctxH.putImageData(imgH, 0, 0);

  // Embedded small basalt gravel pebbles
  for (let i = 0; i < 65; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const r = 1.5 + rand() * 3.8;
    ctxC.fillStyle = `rgb(${75 + Math.round(rand() * 35)},${70 + Math.round(rand() * 30)},${62 + Math.round(rand() * 25)})`;
    ctxC.beginPath();
    ctxC.arc(px, py, r, 0, Math.PI * 2);
    ctxC.fill();
    ctxH.fillStyle = '#efefef';
    ctxH.beginPath();
    ctxH.arc(px, py, r, 0, Math.PI * 2);
    ctxH.fill();
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(cColor), 2, 2, true, maxAnisotropy),
    normalMap: heightCanvasToNormalTexture(cHeight, 2.2, 2, 2, maxAnisotropy),
  };
}

/** Generate high-frequency Sahyadri rock/grass terrain micro-normal + roughness detail */
function createTerrainDetailPBR(maxAnisotropy: number) {
  const size = 512;
  const [cHeight, ctxH] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);
  const imgH = ctxH.createImageData(size, size);
  const imgR = ctxR.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const n1 = tileableFbm(u, v, 8, 4, 3319);
      // Slight horizontal strata bias matching Deccan basalt cliffs
      const strata = Math.sin(v * Math.PI * 16 + n1 * 4) * 0.12;
      const hv = Math.max(0, Math.min(255, Math.round((n1 + strata) * 235)));
      const rv = Math.max(150, Math.min(250, Math.round(205 + (0.5 - n1) * 58)));
      const i = (y * size + x) * 4;
      imgH.data[i] = hv;
      imgH.data[i + 1] = hv;
      imgH.data[i + 2] = hv;
      imgH.data[i + 3] = 255;

      imgR.data[i] = rv;
      imgR.data[i + 1] = rv;
      imgR.data[i + 2] = rv;
      imgR.data[i + 3] = 255;
    }
  }
  ctxH.putImageData(imgH, 0, 0);
  ctxR.putImageData(imgR, 0, 0);

  return {
    normalMap: heightCanvasToNormalTexture(cHeight, 2.3, 30, 30, maxAnisotropy),
    roughnessMap: configureTexture(new THREE.CanvasTexture(cRough), 30, 30, false, maxAnisotropy),
  };
}

/** Generate dark seasoned teak wood grain PBR (albedo + normal) */
function createTeakPBR(maxAnisotropy: number) {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cHeight, ctxH] = makeCanvas(size);
  const rand = seededRandom(8812);

  ctxC.fillStyle = '#472b1a';
  ctxC.fillRect(0, 0, size, size);
  ctxH.fillStyle = '#888888';
  ctxH.fillRect(0, 0, size, size);

  // Subtle plank seams
  for (let px = 0; px < size; px += 64) {
    ctxC.fillStyle = 'rgba(18,10,6,0.55)';
    ctxC.fillRect(px, 0, 2, size);
    ctxH.fillStyle = '#202020';
    ctxH.fillRect(px, 0, 3, size);
  }

  for (let y = 0; y < size; y += 2) {
    const shade = 48 + Math.sin(y * 0.16) * 14 + (rand() - 0.5) * 18;
    ctxC.fillStyle = `rgba(${Math.round(shade + 24)},${Math.round(shade * 0.68)},${Math.round(shade * 0.34)},0.45)`;
    ctxC.fillRect(0, y, size, 2);
    const hv = Math.round(115 + Math.sin(y * 0.22) * 32 + (rand() - 0.5) * 24);
    ctxH.fillStyle = `rgba(${hv},${hv},${hv},0.4)`;
    ctxH.fillRect(0, y, size, 2);
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(cColor), 1, 1, true, maxAnisotropy),
    normalMap: heightCanvasToNormalTexture(cHeight, 1.8, 1, 1, maxAnisotropy),
  };
}

/** Soft radial contact shadow disc */
function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const [canvas, ctx] = makeCanvas(size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(8, 10, 12, 0.62)');
  grad.addColorStop(0.52, 'rgba(8, 10, 12, 0.25)');
  grad.addColorStop(1, 'rgba(8, 10, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft wisps procedural valley mist texture (zero hard sphere edges) */
function createMistTexture(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const dx = (u - 0.5) * 2;
      const dy = (v - 0.5) * 2;
      const dist = Math.hypot(dx, dy);
      const radial = Math.max(0, 1 - dist);
      const n = tileableFbm(u, v, 4, 4, 7741);
      const alpha = Math.pow(radial, 1.9) * Math.max(0, n - 0.22) * 1.45;
      const i = (y * size + x) * 4;
      img.data[i] = 226;
      img.data[i + 1] = 232;
      img.data[i + 2] = 236;
      img.data[i + 3] = Math.round(Math.min(1, alpha) * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Tileable water normal map for sparkling reservoir ripples */
function createWaterNormalTexture(maxAnisotropy: number): THREE.DataTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const n = tileableFbm(u, v, 6, 4, 6123);
      const wave = Math.sin(u * Math.PI * 12 + n * 4) * 0.22 + Math.cos(v * Math.PI * 10 - n * 3) * 0.18;
      const hv = Math.max(0, Math.min(255, Math.round((0.5 + wave + (n - 0.5) * 0.45) * 255)));
      const i = (y * size + x) * 4;
      img.data[i] = hv;
      img.data[i + 1] = hv;
      img.data[i + 2] = hv;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return heightCanvasToNormalTexture(canvas, 1.5, 4, 4, maxAnisotropy);
}

/** Generate forged matte hammered wrought-iron PBR (Maha Darwaja straps, studs, handrails) */
function createIronGatePBR(maxAnisotropy: number) {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cHeight, ctxH] = makeCanvas(size);
  const rand = seededRandom(6619);

  ctxC.fillStyle = '#242528';
  ctxC.fillRect(0, 0, size, size);
  ctxH.fillStyle = '#808080';
  ctxH.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + rand() * 8;
    const rust = rand() > 0.78;
    ctxC.fillStyle = rust
      ? `rgba(88, 52, 32, ${0.14 + rand() * 0.16})`
      : `rgba(${30 + Math.round(rand() * 28)}, ${32 + Math.round(rand() * 26)}, ${36 + Math.round(rand() * 24)}, 0.35)`;
    ctxC.beginPath();
    ctxC.arc(x, y, r, 0, Math.PI * 2);
    ctxC.fill();

    const hv = Math.round(92 + rand() * 82);
    ctxH.fillStyle = `rgba(${hv},${hv},${hv},0.35)`;
    ctxH.beginPath();
    ctxH.arc(x, y, r, 0, Math.PI * 2);
    ctxH.fill();
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(cColor), 1, 1, true, maxAnisotropy),
    normalMap: heightCanvasToNormalTexture(cHeight, 1.6, 1, 1, maxAnisotropy),
  };
}

/** Generate weathered rust-ochre fluted dome PBR matching real Jagadishwar Temple (Photos 4 & 5) */
function createRustDomePBR(maxAnisotropy: number) {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cHeight, ctxH] = makeCanvas(size);
  const imgC = ctxC.createImageData(size, size);
  const imgH = ctxH.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const n1 = tileableFbm(u, v, 6, 4, 2241);
      const n2 = tileableFbm(u, v, 14, 3, 8821);
      // Distinct vertical rain streaking & dark soot/moss pooling at base
      const streak = Math.sin(u * Math.PI * 28 + n1 * 2.2) * 0.14;
      const bottomDark = Math.pow(Math.max(0, v - 0.52) / 0.48, 1.6) * 0.42;
      const r = Math.max(40, Math.min(185, Math.round((118 + n1 * 48 + streak * 60) * (1 - bottomDark * 0.45))));
      const g = Math.max(30, Math.min(140, Math.round((70 + n1 * 34 + streak * 32) * (1 - bottomDark * 0.52))));
      const b = Math.max(22, Math.min(110, Math.round((46 + n2 * 22) * (1 - bottomDark * 0.6))));
      const i = (y * size + x) * 4;
      imgC.data[i] = r;
      imgC.data[i + 1] = g;
      imgC.data[i + 2] = b;
      imgC.data[i + 3] = 255;

      const hv = Math.max(0, Math.min(255, Math.round((0.5 + streak + (n2 - 0.5) * 0.35) * 255)));
      imgH.data[i] = hv;
      imgH.data[i + 1] = hv;
      imgH.data[i + 2] = hv;
      imgH.data[i + 3] = 255;
    }
  }
  ctxC.putImageData(imgC, 0, 0);
  ctxH.putImageData(imgH, 0, 0);

  return {
    map: configureTexture(new THREE.CanvasTexture(cColor), 2, 1, true, maxAnisotropy),
    normalMap: heightCanvasToNormalTexture(cHeight, 2.0, 2, 1, maxAnisotropy),
  };
}

/** Generate aged pale grey-white lime dome plaster matching real Samadhi chhatri (Photos 3 & 4) */
function createAgedDomePlasterPBR(maxAnisotropy: number) {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cHeight, ctxH] = makeCanvas(size);
  const imgC = ctxC.createImageData(size, size);
  const imgH = ctxH.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const n1 = tileableFbm(u, v, 5, 4, 5119);
      const n2 = tileableFbm(u, v, 18, 3, 6221);
      const moss = Math.pow(Math.max(0, 0.25 - v) / 0.25, 1.5) * 0.22 + Math.pow(Math.max(0, v - 0.65) / 0.35, 1.4) * 0.34;
      const tone = 166 + (n1 - 0.5) * 44 + (n2 - 0.5) * 22;
      const i = (y * size + x) * 4;
      imgC.data[i] = Math.round(tone * (1 - moss * 0.42));
      imgC.data[i + 1] = Math.round((tone - 2) * (1 - moss * 0.44));
      imgC.data[i + 2] = Math.round((tone - 8) * (1 - moss * 0.48));
      imgC.data[i + 3] = 255;

      const hv = Math.round(105 + n2 * 95);
      imgH.data[i] = hv;
      imgH.data[i + 1] = hv;
      imgH.data[i + 2] = hv;
      imgH.data[i + 3] = 255;
    }
  }
  ctxC.putImageData(imgC, 0, 0);
  ctxH.putImageData(imgH, 0, 0);

  return {
    map: configureTexture(new THREE.CanvasTexture(cColor), 2, 1, true, maxAnisotropy),
    normalMap: heightCanvasToNormalTexture(cHeight, 1.2, 2, 1, maxAnisotropy),
  };
}

/** Generate carved basalt Sharabha relief plaque (mythical lion-eagle crest above Maha Darwaja, Photo 1) */
function createSharabhaReliefPBR(maxAnisotropy: number, flipX: boolean) {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cHeight, ctxH] = makeCanvas(size);

  // Recessed dark basalt plaque background
  ctxC.fillStyle = '#3a3832';
  ctxC.fillRect(0, 0, size, size);
  ctxH.fillStyle = '#282828';
  ctxH.fillRect(0, 0, size, size);

  const drawSculpt = (ctx: CanvasRenderingContext2D, strokeFill: string, bodyFill: string, accentFill: string) => {
    ctx.save();
    if (flipX) {
      ctx.translate(size, 0);
      ctx.scale(-1, 1);
    }
    // Framed recess border
    ctx.strokeStyle = strokeFill;
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, size - 20, size - 20);

    // Sculpted Sharabha lion-like body crouching heroically above elephant
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.ellipse(122, 112, 54, 34, -0.15, 0, Math.PI * 2);
    ctx.fill();
    // Arched proud neck & horned head
    ctx.beginPath();
    ctx.ellipse(174, 80, 26, 30, 0.25, 0, Math.PI * 2);
    ctx.fill();
    // Curled mane & ear crest
    ctx.beginPath();
    ctx.moveTo(156, 56);
    ctx.quadraticCurveTo(176, 32, 198, 60);
    ctx.quadraticCurveTo(182, 72, 160, 74);
    ctx.closePath();
    ctx.fill();
    // Four muscular legs gripping the ground & tiny elephant beneath
    ctx.lineCap = 'round';
    ctx.lineWidth = 18;
    ctx.strokeStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(86, 134);
    ctx.lineTo(66, 198);
    ctx.moveTo(116, 136);
    ctx.lineTo(106, 196);
    ctx.moveTo(148, 130);
    ctx.lineTo(162, 186);
    ctx.moveTo(166, 118);
    ctx.lineTo(192, 166);
    ctx.stroke();
    // Raised sweeping tail
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(72, 104);
    ctx.bezierCurveTo(32, 92, 34, 48, 72, 52);
    ctx.stroke();

    // Small subdued elephant silhouette held in front claws
    ctx.fillStyle = accentFill;
    ctx.beginPath();
    ctx.ellipse(180, 196, 26, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(204, 190, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = accentFill;
    ctx.beginPath();
    ctx.moveTo(212, 196);
    ctx.quadraticCurveTo(222, 212, 206, 218);
    ctx.stroke();

    // Tiny ground pedestal ledge
    ctx.fillStyle = strokeFill;
    ctx.fillRect(26, 212, size - 52, 22);
    ctx.restore();
  };

  drawSculpt(ctxC, '#6d675b', '#867e6d', '#6e685c');
  drawSculpt(ctxH, '#b8b8b8', '#f2f2f2', '#c8c8c8');

  // Fine stone chisel pitting overlay
  const rand = seededRandom(flipX ? 7712 : 4419);
  for (let i = 0; i < 650; i++) {
    const px = rand() * size;
    const py = rand() * size;
    ctxC.fillStyle = rand() > 0.5 ? 'rgba(20,18,16,0.16)' : 'rgba(215,208,190,0.08)';
    ctxC.fillRect(px, py, 2 + rand() * 3, 2 + rand() * 3);
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(cColor), 1, 1, true, maxAnisotropy),
    normalMap: heightCanvasToNormalTexture(cHeight, 3.2, 1, 1, maxAnisotropy),
  };
}

/** Generate carved basalt Ganeshpatti lintel crest (Jagadishwar Temple gateway, Photo 5) */
function createGaneshpattiPBR(maxAnisotropy: number) {
  const size = 128;
  const [cColor, ctxC] = makeCanvas(size);
  const [cHeight, ctxH] = makeCanvas(size);

  ctxC.fillStyle = '#33302a';
  ctxC.fillRect(0, 0, size, size);
  ctxH.fillStyle = '#262626';
  ctxH.fillRect(0, 0, size, size);

  const drawDeity = (ctx: CanvasRenderingContext2D, frame: string, fig: string) => {
    ctx.strokeStyle = frame;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, size - 16, size - 16);
    ctx.fillStyle = fig;
    // Crowned seated silhouette
    ctx.beginPath();
    ctx.arc(64, 42, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(52, 34);
    ctx.lineTo(64, 16);
    ctx.lineTo(76, 34);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(64, 78, 22, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(64, 102, 30, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Side ears
    ctx.beginPath();
    ctx.ellipse(44, 46, 8, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(84, 46, 8, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  drawDeity(ctxC, '#6a6358', '#a09582');
  drawDeity(ctxH, '#b8b8b8', '#efefef');

  return {
    map: configureTexture(new THREE.CanvasTexture(cColor), 1, 1, true, maxAnisotropy),
    normalMap: heightCanvasToNormalTexture(cHeight, 3.0, 1, 1, maxAnisotropy),
  };
}

/** Inject gentle wind sway into built-in PBR foliage/grass materials via onBeforeCompile */
function attachWindSway(
  mat: THREE.MeshStandardMaterial,
  windTimeUniform: { value: number },
  amplitude: number,
  heightFactor: number,
  key: string,
): void {
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windTimeUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform float uWindTime;`,
      )
      .replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 swayWorld = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          swayWorld = instanceMatrix * swayWorld;
        #endif
        float hMask = clamp((transformed.y) * ${heightFactor.toFixed(3)}, 0.0, 1.6);
        float phase = swayWorld.x * 0.21 + swayWorld.z * 0.19;
        float gust = sin(uWindTime * 1.45 + phase) + 0.42 * sin(uWindTime * 2.8 + phase * 1.7);
        transformed.x += gust * ${amplitude.toFixed(3)} * hMask;
        transformed.z += cos(uWindTime * 1.2 + phase * 0.85) * ${(amplitude * 0.65).toFixed(3)} * hMask;
        `,
      );
  };
}

/** Procedural weathered ochre-tan lime-mortar rubble core PBR (Photo image_8da3a178.png) */
function createLimeRubblePBR(maxAnisotropy: number) {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cHeight, ctxH] = makeCanvas(size);
  const rand = seededRandom(6109);
  ctxC.fillStyle = '#9a845d';
  ctxC.fillRect(0, 0, size, size);
  ctxH.fillStyle = '#7c7c7c';
  ctxH.fillRect(0, 0, size, size);
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 2 + rand() * 8;
    const ry = 2 + rand() * 5;
    const dark = rand() < 0.45;
    ctxC.fillStyle = dark
      ? `rgba(${72 + Math.round(rand() * 28)},${64 + Math.round(rand() * 24)},${52 + Math.round(rand() * 20)},0.62)`
      : `rgba(${156 + Math.round(rand() * 34)},${132 + Math.round(rand() * 26)},${88 + Math.round(rand() * 22)},0.58)`;
    ctxC.beginPath();
    ctxC.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctxC.fill();
    const hv = dark ? 60 + Math.round(rand() * 40) : 165 + Math.round(rand() * 60);
    ctxH.fillStyle = `rgb(${hv},${hv},${hv})`;
    ctxH.beginPath();
    ctxH.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctxH.fill();
  }
  return {
    map: configureTexture(new THREE.CanvasTexture(cColor), 1.8, 1.8, true, maxAnisotropy),
    normalMap: heightCanvasToNormalTexture(cHeight, 2.4, 1.8, 1.8, maxAnisotropy),
  };
}

/** Procedural weathered white marble inscription plaque for Waghya Dog Memorial (Photo image_98dc135f.png) */
function createWaghyaPlaquePBR(maxAnisotropy: number) {
  const size = 256;
  const [cColor, ctx] = makeCanvas(size);
  const rand = seededRandom(9812);
  ctx.fillStyle = '#dddad2';
  ctx.fillRect(0, 0, size, size);
  // Subtle natural rainwater & weathering streaks
  for (let i = 0; i < 18; i++) {
    ctx.strokeStyle = `rgba(110,104,96,${0.08 + rand() * 0.14})`;
    ctx.lineWidth = 2 + rand() * 6;
    ctx.beginPath();
    const sx = rand() * size;
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + (rand() - 0.5) * 40, size);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(72,68,62,0.45)';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, size - 20, size - 20);
  ctx.fillStyle = '#33302b';
  ctx.textAlign = 'center';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText('वाघ्या', size / 2, 76);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('स्वामिनिष्ठ श्वान', size / 2, 122);
  ctx.font = '18px sans-serif';
  ctx.fillText('छत्रपती शिवाजी महाराज', size / 2, 160);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('१६८०', size / 2, 204);
  return configureTexture(new THREE.CanvasTexture(cColor), 1, 1, true, maxAnisotropy);
}

/** Generate authentic Raigad-Konkan porous reddish-brown laterite stone (Jambha / Chira) ashlar PBR */
function createJambhaLateritePBR(maxAnisotropy: number, repeatX = 1.6, repeatY = 1.2) {
  const size = 512;
  const [cColor, ctxC] = makeCanvas(size);
  const [cHeight, ctxH] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);
  const rand = seededRandom(6109);

  // Warm dark earthy-moss recessed mortar base
  ctxC.fillStyle = '#361f14';
  ctxC.fillRect(0, 0, size, size);
  ctxH.fillStyle = '#181818';
  ctxH.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#f2f2f2';
  ctxR.fillRect(0, 0, size, size);

  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    let x = -(r % 2) * 56;
    while (x < size + 72) {
      const w = 104 + rand() * 34;
      const shade = 0.78 + rand() * 0.4;
      const red = Math.min(205, Math.round(142 * shade + (rand() - 0.5) * 18));
      const green = Math.min(130, Math.round(74 * shade + (rand() - 0.5) * 12));
      const blue = Math.min(95, Math.round(46 * shade + (rand() - 0.5) * 10));

      const pad = 4;
      const bx = x + pad;
      const by = r * rowH + pad;
      const bw = w - pad * 2;
      const bh = rowH - pad * 2;

      ctxC.fillStyle = `rgb(${red},${green},${blue})`;
      ctxC.fillRect(bx, by, bw, bh);

      // Subtle sun-lit chisel edge & dark bottom seam
      ctxC.fillStyle = 'rgba(235, 195, 162, 0.14)';
      ctxC.fillRect(bx, by, bw, 3);
      ctxC.fillStyle = 'rgba(24, 12, 8, 0.34)';
      ctxC.fillRect(bx, by + bh - 4, bw, 4);

      const hv = Math.round(168 + rand() * 62);
      ctxH.fillStyle = `rgb(${hv},${hv},${hv})`;
      ctxH.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
      const rv = Math.round(212 + rand() * 36);
      ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
      ctxR.fillRect(bx, by, bw, bh);

      // Authentic honeycombed vesicular pores characteristic of Konkani jambha stone
      for (let i = 0; i < 48; i++) {
        const px = bx + 4 + rand() * Math.max(4, bw - 8);
        const py = by + 4 + rand() * Math.max(4, bh - 8);
        const pr = 1.6 + rand() * 5.2;
        const pick = rand();
        if (pick < 0.62) {
          ctxC.fillStyle = 'rgba(44, 18, 10, 0.42)';
          ctxH.fillStyle = 'rgba(40, 40, 40, 0.62)';
        } else if (pick < 0.86) {
          ctxC.fillStyle = 'rgba(186, 114, 72, 0.28)';
          ctxH.fillStyle = 'rgba(230, 230, 230, 0.25)';
        } else {
          ctxC.fillStyle = 'rgba(72, 54, 42, 0.32)';
          ctxH.fillStyle = 'rgba(85, 85, 85, 0.4)';
        }
        ctxC.beginPath();
        ctxC.ellipse(px, py, pr * (0.8 + rand() * 0.7), pr * 0.65, rand() * Math.PI, 0, Math.PI * 2);
        ctxC.fill();
        ctxH.beginPath();
        ctxH.ellipse(px, py, pr * 0.8, pr * 0.55, 0, 0, Math.PI * 2);
        ctxH.fill();
      }

      // Subtle monsoon moss tucked along lower courses
      if (rand() > 0.56) {
        const mw = bw * (0.24 + rand() * 0.5);
        ctxC.fillStyle = 'rgba(48, 66, 26, 0.46)';
        ctxC.fillRect(bx + rand() * (bw - mw), by + bh - 10, mw, 11);
      }

      x += w;
    }
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(cColor), repeatX, repeatY, true, maxAnisotropy),
    normalMap: heightCanvasToNormalTexture(cHeight, 3.1, repeatX, repeatY, maxAnisotropy),
    roughnessMap: configureTexture(new THREE.CanvasTexture(cRough), repeatX, repeatY, false, maxAnisotropy),
  };
}

/** Generate high-res fluted handmade terracotta Mangalore roof tile PBR matching Raigad-Konkan photo */
function createMangaloreTilePBR(maxAnisotropy: number, repeatX = 2.6, repeatY = 2.2) {
  const size = 512;
  const [cColor, ctxC] = makeCanvas(size);
  const [cHeight, ctxH] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);
  const rand = seededRandom(7731);

  ctxC.fillStyle = '#2d160e';
  ctxC.fillRect(0, 0, size, size);
  ctxH.fillStyle = '#181818';
  ctxH.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#d8d8d8';
  ctxR.fillRect(0, 0, size, size);

  const rows = 12;
  const cols = 16;
  const rw = size / cols;
  const rh = size / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tx = c * rw;
      const ty = r * rh;
      const age = rand();
      // Rich earthy burnt-clay spectrum: weathered rust, baked terracotta, soot-umber, dark moss tiles
      let cr = Math.round(118 + age * 58);
      let cg = Math.round(52 + age * 30);
      let cb = Math.round(30 + age * 18);
      if (age < 0.16) {
        cr = Math.round(cr * 0.62);
        cg = Math.round(cg * 0.64);
        cb = Math.round(cb * 0.62);
      } else if (age > 0.86) {
        cr = Math.min(188, cr + 16);
        cg = Math.min(102, cg + 10);
      }

      // Twin-ribbed Mangalore interlocking pan profile across tile width
      const grad = ctxC.createLinearGradient(tx, ty, tx + rw, ty);
      grad.addColorStop(0.0, `rgb(${Math.round(cr * 0.44)},${Math.round(cg * 0.44)},${Math.round(cb * 0.44)})`);
      grad.addColorStop(0.18, `rgb(${Math.round(cr * 1.06)},${Math.round(cg * 1.04)},${Math.round(cb * 0.98)})`);
      grad.addColorStop(0.36, `rgb(${Math.round(cr * 0.66)},${Math.round(cg * 0.66)},${Math.round(cb * 0.66)})`);
      grad.addColorStop(0.54, `rgb(${Math.round(cr * 0.98)},${Math.round(cg * 0.95)},${Math.round(cb * 0.92)})`);
      grad.addColorStop(0.76, `rgb(${Math.round(cr * 0.62)},${Math.round(cg * 0.62)},${Math.round(cb * 0.62)})`);
      grad.addColorStop(0.92, `rgb(${Math.round(cr * 1.08)},${Math.round(cg * 1.06)},${Math.round(cb * 0.98)})`);
      grad.addColorStop(1.0, `rgb(${Math.round(cr * 0.42)},${Math.round(cg * 0.42)},${Math.round(cb * 0.42)})`);
      ctxC.fillStyle = grad;
      ctxC.fillRect(tx, ty + 1, rw, rh - 2);

      // Crisp dark overlap lip beneath every horizontal course
      ctxC.fillStyle = 'rgba(14, 7, 4, 0.72)';
      ctxC.fillRect(tx, ty + rh - 6, rw, 6);
      ctxC.fillStyle = 'rgba(235, 165, 120, 0.14)';
      ctxC.fillRect(tx, ty + 1, rw, 2);

      // Subtle green-brown monsoon lichen streaks along ribs
      if (rand() > 0.54) {
        ctxC.fillStyle = 'rgba(42, 50, 22, 0.44)';
        ctxC.fillRect(tx + rw * (0.25 + rand() * 0.4), ty, 5 + rand() * 7, rh * (0.55 + rand() * 0.45));
      }

      const hGrad = ctxH.createLinearGradient(tx, ty, tx + rw, ty);
      hGrad.addColorStop(0.0, '#202020');
      hGrad.addColorStop(0.18, '#f0f0f0');
      hGrad.addColorStop(0.36, '#505050');
      hGrad.addColorStop(0.54, '#e6e6e6');
      hGrad.addColorStop(0.76, '#4c4c4c');
      hGrad.addColorStop(0.92, '#efefef');
      hGrad.addColorStop(1.0, '#1e1e1e');
      ctxH.fillStyle = hGrad;
      ctxH.fillRect(tx, ty, rw, rh - 5);
      ctxH.fillStyle = '#0e0e0e';
      ctxH.fillRect(tx, ty + rh - 5, rw, 5);

      const rv = Math.round(176 + rand() * 68);
      ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
      ctxR.fillRect(tx, ty, rw, rh);
    }
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(cColor), repeatX, repeatY, true, maxAnisotropy),
    normalMap: heightCanvasToNormalTexture(cHeight, 3.2, repeatX, repeatY, maxAnisotropy),
    roughnessMap: configureTexture(new THREE.CanvasTexture(cRough), repeatX, repeatY, false, maxAnisotropy),
  };
}

/** Generate dressed reddish-brown laterite courtyard stone paver PBR (foreground of Konkani photo) */
function createLateritePaverPBR(maxAnisotropy: number, repeatX = 4.5, repeatY = 3.5) {
  const size = 512;
  const [cColor, ctxC] = makeCanvas(size);
  const [cHeight, ctxH] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);
  const rand = seededRandom(4812);

  ctxC.fillStyle = '#3c2a1c';
  ctxC.fillRect(0, 0, size, size);
  ctxH.fillStyle = '#181818';
  ctxH.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#f2f2f2';
  ctxR.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 6;
  const rowH = size / rows;
  const colW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset + 3;
      const by = r * rowH + 3;
      const bw = colW - 6;
      const bh = rowH - 6;
      const tone = 0.8 + rand() * 0.34;
      const red = Math.round(136 * tone);
      const green = Math.round(92 * tone);
      const blue = Math.round(64 * tone);

      ctxC.fillStyle = `rgb(${red},${green},${blue})`;
      ctxC.fillRect(bx, by, bw, bh);
      // Warm dusty patina & dark pores
      for (let i = 0; i < 22; i++) {
        const px = bx + rand() * Math.max(4, bw - 8);
        const py = by + rand() * Math.max(4, bh - 8);
        ctxC.fillStyle = rand() > 0.45 ? 'rgba(54, 28, 16, 0.25)' : 'rgba(218, 186, 152, 0.14)';
        ctxC.fillRect(px, py, 3 + rand() * 10, 2 + rand() * 6);
      }
      if (rand() > 0.52) {
        ctxC.fillStyle = 'rgba(56, 76, 30, 0.4)';
        ctxC.fillRect(bx, by + bh - 6, bw * (0.25 + rand() * 0.5), 7);
      }
      const hv = Math.round(166 + rand() * 62);
      ctxH.fillStyle = `rgb(${hv},${hv},${hv})`;
      ctxH.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
      const rv = Math.round(188 + rand() * 54);
      ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
      ctxR.fillRect(bx, by, bw, bh);
    }
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(cColor), repeatX, repeatY, true, maxAnisotropy),
    normalMap: heightCanvasToNormalTexture(cHeight, 2.4, repeatX, repeatY, maxAnisotropy),
    roughnessMap: configureTexture(new THREE.CanvasTexture(cRough), repeatX, repeatY, false, maxAnisotropy),
  };
}

/** Generate oiled dark aged Konkani teak timber PBR (pillars, rafters, carved doors, shutters) */
function createDarkTeakPBR(maxAnisotropy: number) {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cHeight, ctxH] = makeCanvas(size);
  const rand = seededRandom(9923);

  ctxC.fillStyle = '#362115';
  ctxC.fillRect(0, 0, size, size);
  ctxH.fillStyle = '#808080';
  ctxH.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const w = 1 + rand() * 4;
    const shade = rand();
    const r = Math.round(34 + shade * 42);
    const g = Math.round(20 + shade * 26);
    const b = Math.round(12 + shade * 16);
    ctxC.fillStyle = `rgba(${r},${g},${b},0.65)`;
    ctxC.fillRect(x, 0, w, size);
    const hv = Math.round(90 + shade * 110);
    ctxH.fillStyle = `rgb(${hv},${hv},${hv})`;
    ctxH.fillRect(x, 0, w, size);
  }
  // Subtle wood plank seams
  for (let p = 0; p < 4; p++) {
    const px = p * (size / 4);
    ctxC.fillStyle = 'rgba(14,8,4,0.55)';
    ctxC.fillRect(px, 0, 2, size);
    ctxH.fillStyle = '#181818';
    ctxH.fillRect(px, 0, 2, size);
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(cColor), 1.5, 1.5, true, maxAnisotropy),
    normalMap: heightCanvasToNormalTexture(cHeight, 1.9, 1.5, 1.5, maxAnisotropy),
  };
}

/** Generate warm weathered off-white Konkani chuna limewash with subtle damp eave & red-soil base stains */
function createChunaPlasterPBR(maxAnisotropy: number) {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cHeight, ctxH] = makeCanvas(size);
  const imgC = ctxC.createImageData(size, size);
  const imgH = ctxH.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const n1 = tileableFbm(u, v, 5, 4, 839);
      const n2 = tileableFbm(u, v, 14, 3, 257);
      const bottomSplash = Math.pow(Math.max(0, v - 0.62) / 0.38, 1.9) * 0.42;
      const topShade = Math.pow(Math.max(0, 0.16 - v) / 0.16, 1.8) * 0.18;
      const base = 212 + (n1 - 0.5) * 28 + (n2 - 0.5) * 14;
      const r = Math.max(85, Math.min(238, Math.round(base * (1 - topShade - bottomSplash * 0.22) + bottomSplash * 28)));
      const g = Math.max(72, Math.min(230, Math.round((base - 8) * (1 - topShade - bottomSplash * 0.44))));
      const b = Math.max(58, Math.min(214, Math.round((base - 22) * (1 - topShade - bottomSplash * 0.58))));
      const i = (y * size + x) * 4;
      imgC.data[i] = r;
      imgC.data[i + 1] = g;
      imgC.data[i + 2] = b;
      imgC.data[i + 3] = 255;
      const hv = Math.round(108 + n2 * 105);
      imgH.data[i] = hv;
      imgH.data[i + 1] = hv;
      imgH.data[i + 2] = hv;
      imgH.data[i + 3] = 255;
    }
  }
  ctxC.putImageData(imgC, 0, 0);
  ctxH.putImageData(imgH, 0, 0);

  return {
    map: configureTexture(new THREE.CanvasTexture(cColor), 1.6, 1.0, true, maxAnisotropy),
    normalMap: heightCanvasToNormalTexture(cHeight, 1.0, 1.6, 1.0, maxAnisotropy),
  };
}

export function createRaigadMaterials(renderer: THREE.WebGLRenderer): RaigadMaterials {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const textures: THREE.Texture[] = [];
  const windTimeUniform = { value: 0 };

  const basalt = createBasaltMasonryPBR(maxAniso, 2.5, 2.0, false);
  const basaltD = createBasaltMasonryPBR(maxAniso, 2.0, 2.0, true);
  const cobble = createCobblePBR(maxAniso);
  const roof = createTerracottaRoofPBR(maxAniso);
  const plaster = createLimePlasterPBR(maxAniso);
  const asphalt = createAsphaltPBR(maxAniso);
  const laterite = createLateriteEarthPBR(maxAniso);
  const terrainDetail = createTerrainDetailPBR(maxAniso);
  const teak = createTeakPBR(maxAniso);
  const shadowTex = createContactShadowTexture();
  const mistTex = createMistTexture();
  const waterNormal = createWaterNormalTexture(maxAniso);
  const leafDark = createFoliagePBR(maxAniso, true);
  const leafMid = createFoliagePBR(maxAniso, false);
  const ironGate = createIronGatePBR(maxAniso);
  const rustDome = createRustDomePBR(maxAniso);
  const agedPlaster = createAgedDomePlasterPBR(maxAniso);
  const sharabhaL = createSharabhaReliefPBR(maxAniso, false);
  const sharabhaR = createSharabhaReliefPBR(maxAniso, true);
  const ganeshpatti = createGaneshpattiPBR(maxAniso);
  const limeRubble = createLimeRubblePBR(maxAniso);
  const waghyaPlaqueTex = createWaghyaPlaquePBR(maxAniso);
  const jambha = createJambhaLateritePBR(maxAniso, 1.6, 1.2);
  const mangalore = createMangaloreTilePBR(maxAniso, 2.5, 2.0);
  const latPaver = createLateritePaverPBR(maxAniso, 4.5, 3.5);
  const dTeak = createDarkTeakPBR(maxAniso);
  const chuna = createChunaPlasterPBR(maxAniso);

  textures.push(
    limeRubble.map,
    limeRubble.normalMap,
    waghyaPlaqueTex,
    jambha.map,
    jambha.normalMap,
    jambha.roughnessMap,
    mangalore.map,
    mangalore.normalMap,
    mangalore.roughnessMap,
    latPaver.map,
    latPaver.normalMap,
    latPaver.roughnessMap,
    dTeak.map,
    dTeak.normalMap,
    chuna.map,
    chuna.normalMap,
    basalt.map,
    basalt.normalMap,
    basalt.roughnessMap,
    basaltD.map,
    basaltD.normalMap,
    basaltD.roughnessMap,
    cobble.map,
    cobble.normalMap,
    cobble.roughnessMap,
    roof.map,
    roof.normalMap,
    roof.roughnessMap,
    plaster.map,
    plaster.normalMap,
    asphalt.map,
    asphalt.normalMap,
    asphalt.roughnessMap,
    laterite.map,
    laterite.normalMap,
    terrainDetail.normalMap,
    terrainDetail.roughnessMap,
    teak.map,
    teak.normalMap,
    shadowTex,
    mistTex,
    waterNormal,
    leafDark.map,
    leafDark.normalMap,
    leafMid.map,
    leafMid.normalMap,
    ironGate.map,
    ironGate.normalMap,
    rustDome.map,
    rustDome.normalMap,
    agedPlaster.map,
    agedPlaster.normalMap,
    sharabhaL.map,
    sharabhaL.normalMap,
    sharabhaR.map,
    sharabhaR.normalMap,
    ganeshpatti.map,
    ganeshpatti.normalMap,
  );

  const basaltWall = new THREE.MeshPhysicalMaterial({
    color: 0xd0cac0,
    map: basalt.map,
    normalMap: basalt.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: basalt.roughnessMap,
    roughness: 0.94,
    metalness: 0.04,
    clearcoat: 0,
    clearcoatRoughness: 0.25,
    envMapIntensity: 0.48,
  });

  const basaltDark = new THREE.MeshPhysicalMaterial({
    color: 0xbcb6ac,
    map: basaltD.map,
    normalMap: basaltD.normalMap,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: basaltD.roughnessMap,
    roughness: 0.95,
    metalness: 0.05,
    clearcoat: 0,
    clearcoatRoughness: 0.22,
    envMapIntensity: 0.42,
  });

  const carvedStone = new THREE.MeshPhysicalMaterial({
    color: 0x766e63,
    map: basalt.map,
    normalMap: basalt.normalMap,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: basalt.roughnessMap,
    roughness: 0.9,
    metalness: 0.04,
    clearcoat: 0,
    clearcoatRoughness: 0.28,
    envMapIntensity: 0.34,
  });

  const cobblePath = new THREE.MeshPhysicalMaterial({
    color: 0xbab1a2,
    map: cobble.map,
    normalMap: cobble.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: cobble.roughnessMap,
    roughness: 0.92,
    metalness: 0.03,
    clearcoat: 0,
    clearcoatRoughness: 0.16,
    envMapIntensity: 0.45,
  });

  const terracottaRoof = new THREE.MeshPhysicalMaterial({
    color: 0xd0c2b4,
    map: roof.map,
    normalMap: roof.normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughnessMap: roof.roughnessMap,
    roughness: 0.88,
    metalness: 0.03,
    clearcoat: 0,
    clearcoatRoughness: 0.18,
    envMapIntensity: 0.45,
  });

  const asphaltRoad = new THREE.MeshPhysicalMaterial({
    color: 0xd6d2cc,
    map: asphalt.map,
    normalMap: asphalt.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: asphalt.roughnessMap,
    roughness: 0.9,
    metalness: 0.05,
    clearcoat: 0,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.45,
  });

  const lateriteEarth = new THREE.MeshStandardMaterial({
    color: 0xc2b2a0,
    map: laterite.map,
    normalMap: laterite.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.96,
    metalness: 0.02,
    envMapIntensity: 0.28,
  });

  const teakWood = new THREE.MeshStandardMaterial({
    color: 0xdcc8b4,
    map: teak.map,
    normalMap: teak.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.8,
    metalness: 0.03,
    envMapIntensity: 0.46,
  });

  const brass = new THREE.MeshStandardMaterial({
    color: 0xd4a446,
    roughness: 0.26,
    metalness: 0.9,
    envMapIntensity: 1.05,
  });

  const saffronCloth = new THREE.MeshStandardMaterial({
    color: 0xd14c12,
    roughness: 0.82,
    metalness: 0.02,
    side: THREE.DoubleSide,
    envMapIntensity: 0.35,
  });

  const marigold = new THREE.MeshStandardMaterial({
    color: 0xec9218,
    roughness: 0.88,
    metalness: 0,
    envMapIntensity: 0.35,
  });

  const limePlaster = new THREE.MeshStandardMaterial({
    color: 0xd6cfc2,
    map: plaster.map,
    normalMap: plaster.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.38,
  });

  const foliageDark = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: leafDark.map,
    normalMap: leafDark.normalMap,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughness: 0.92,
    metalness: 0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.24,
  });
  attachWindSway(foliageDark, windTimeUniform, 0.14, 0.26, 'raigad-foliage-dark');

  const foliageMid = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: leafMid.map,
    normalMap: leafMid.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: 0.9,
    metalness: 0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.26,
  });
  attachWindSway(foliageMid, windTimeUniform, 0.18, 0.28, 'raigad-foliage-mid');

  const grassTuft = new THREE.MeshStandardMaterial({
    color: 0x9fa364,
    roughness: 0.92,
    metalness: 0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.24,
  });
  attachWindSway(grassTuft, windTimeUniform, 0.12, 0.85, 'raigad-grass-tuft');

  const terrain = new THREE.MeshStandardMaterial({
    vertexColors: true,
    normalMap: terrainDetail.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: terrainDetail.roughnessMap,
    roughness: 0.95,
    metalness: 0.02,
    envMapIntensity: 0.32,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });

  const flame = new THREE.MeshBasicMaterial({
    color: 0xffa83c,
  });

  const torchLightMat = new THREE.MeshBasicMaterial({
    color: 0xffd175,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });

  // Shared uniforms powering custom GLSL reservoir water (Gangasagar Lake, Hatti Talav, Kolimb Lake)
  const waterUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.58, 0.52, 0.62).normalize() },
    uSunColor: { value: new THREE.Color(0xfff1d0) },
    uSkyZenith: { value: new THREE.Color(0x3f7ec2) },
    uSkyHorizon: { value: new THREE.Color(0xdce6ea) },
    uFogColor: { value: new THREE.Color(0xb8c8cf) },
    uFogDensity: { value: 0.0022 },
    uRain: { value: 0 },
  };

  const buildWaterShader = (isRect: boolean): THREE.ShaderMaterial =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        ...waterUniforms,
        uIsRect: { value: isRect ? 1.0 : 0.0 },
      },
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          // Subtle living vertical swell across the reservoir surface
          float swell = sin(wp.x * 0.42 + uTime * 1.15) * 0.025
                      + cos(wp.z * 0.51 - uTime * 0.92) * 0.022;
          wp.y += swell;
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uSkyZenith;
        uniform vec3 uSkyHorizon;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform float uRain;
        uniform float uIsRect;
        varying vec3 vWorldPos;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.1);
          return fract(p.x * p.y);
        }

        // Animated multi-octave wave height for crisp perturbed normals
        float waveHeight(vec2 p, float t) {
          float h = 0.0;
          h += sin(p.x * 1.05 + p.y * 0.35 + t * 1.55) * 0.24;
          h += sin(-p.x * 0.62 + p.y * 1.28 + t * 1.18) * 0.20;
          h += cos(p.x * 2.15 - p.y * 1.72 - t * 2.10) * 0.10;
          h += sin(p.x * 3.80 + p.y * 2.95 + t * 2.85) * 0.045;
          return h;
        }

        // Concentric monsoon raindrop impact rings
        float rainRipples(vec2 p, float t) {
          if (uRain < 0.02) return 0.0;
          vec2 cell = floor(p * 0.85);
          vec2 local = fract(p * 0.85) - 0.5;
          float rnd = hash21(cell);
          float phase = fract(t * (0.95 + rnd * 0.45) + rnd);
          float dist = length(local);
          float ring = sin((dist - phase * 0.48) * 48.0) * exp(-abs(dist - phase * 0.48) * 18.0);
          return ring * (1.0 - phase) * uRain;
        }

        void main() {
          vec2 wp = vWorldPos.xz;
          float eps = 0.14;
          float hC = waveHeight(wp, uTime) + rainRipples(wp, uTime) * 0.28;
          float hX = waveHeight(wp + vec2(eps, 0.0), uTime) + rainRipples(wp + vec2(eps, 0.0), uTime) * 0.28;
          float hZ = waveHeight(wp + vec2(0.0, eps), uTime) + rainRipples(wp + vec2(0.0, eps), uTime) * 0.28;

          vec3 N = normalize(vec3((hC - hX) * 0.92, 1.0, (hC - hZ) * 0.92));
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 L = normalize(uSunDir);

          // Fresnel sky reflection blending deep emerald-jade Raigad tank water with sky dome
          float cosTheta = clamp(dot(N, V), 0.0, 1.0);
          float fresnel = 0.05 + 0.95 * pow(1.0 - cosTheta, 4.0);
          vec3 R = reflect(-V, N);
          vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, clamp(pow(max(R.y, 0.0), 0.55), 0.0, 1.0));

          // Normalized bank distance (0 at center -> 1 at stone rim / ghat)
          vec2 cUv = (vUv - 0.5) * 2.0;
          float edgeDist = uIsRect > 0.5
            ? max(abs(cUv.x), abs(cUv.y))
            : length(cUv);
          if (uIsRect < 0.5 && edgeDist > 1.02) discard;

          vec3 deepCol = mix(vec3(0.035, 0.145, 0.165), vec3(0.06, 0.21, 0.22), 0.5 + 0.5 * sin(wp.x * 0.12 + wp.y * 0.09));
          vec3 shallowCol = vec3(0.11, 0.27, 0.24);
          vec3 baseCol = mix(deepCol, shallowCol, smoothstep(0.58, 0.96, edgeDist));

          vec3 col = mix(baseCol, skyRefl, clamp(fresnel * 0.88 + 0.12, 0.0, 0.92));

          // Sharp solar specular sparkle
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(N, H), 0.0), 140.0) * 1.65 + pow(max(dot(N, H), 0.0), 28.0) * 0.18;
          col += uSunColor * spec * (1.0 - uRain * 0.65);

          // Subtle animated shoreline foam hugging stone embankments & ghats
          float foamNoise = 0.5 + 0.5 * sin(wp.x * 1.9 + wp.y * 1.4 + uTime * 2.1)
                          * cos(wp.x * 1.3 - wp.y * 2.1 - uTime * 1.5);
          float foamBand = smoothstep(0.84, 0.97, edgeDist + (foamNoise - 0.5) * 0.09);
          float foamRipple = smoothstep(0.75, 0.95, edgeDist) * smoothstep(0.72, 0.95, foamNoise) * 0.45;
          float foam = clamp(foamBand * 0.62 + foamRipple + abs(rainRipples(wp, uTime)) * 0.14, 0.0, 0.82);
          vec3 foamCol = mix(vec3(0.78, 0.86, 0.88), uSunColor * 0.95, 0.22);
          col = mix(col, foamCol, foam);

          // Horizon-matched exponential-squared fog
          float dist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

          float alpha = mix(0.84, 0.96, clamp(fresnel + foam * 0.5, 0.0, 1.0));
          gl_FragColor = vec4(col, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

  const waterMat = buildWaterShader(true);
  const waterRoundMat = buildWaterShader(false);

  const ironGateMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: ironGate.map,
    normalMap: ironGate.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.44,
    metalness: 0.84,
    envMapIntensity: 0.88,
  });

  const rustDomeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: rustDome.map,
    normalMap: rustDome.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: 0.9,
    metalness: 0.04,
    envMapIntensity: 0.34,
  });

  const agedDomePlaster = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: agedPlaster.map,
    normalMap: agedPlaster.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.34,
  });

  const sharabhaLeftMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sharabhaL.map,
    normalMap: sharabhaL.normalMap,
    normalScale: new THREE.Vector2(1.5, 1.5),
    roughness: 0.9,
    metalness: 0.04,
    envMapIntensity: 0.42,
  });

  const sharabhaRightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sharabhaR.map,
    normalMap: sharabhaR.normalMap,
    normalScale: new THREE.Vector2(1.5, 1.5),
    roughness: 0.9,
    metalness: 0.04,
    envMapIntensity: 0.42,
  });

  const ganeshpattiMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: ganeshpatti.map,
    normalMap: ganeshpatti.normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughness: 0.88,
    metalness: 0.04,
    envMapIntensity: 0.44,
  });

  let lastWet = -1;
  const setWetness = (wet: number) => {
    const w = Math.max(0, Math.min(1, wet));
    if (Math.abs(w - lastWet) < 0.01) return;
    lastWet = w;

    // Darken soaked stone/road/clay richly & add subtle rain clearcoat sheen without blowing out overhead reflections
    basaltWall.roughness = 0.94 - w * 0.42;
    basaltWall.clearcoat = w * 0.48;
    basaltWall.envMapIntensity = 0.48 + w * 0.34;
    basaltWall.color.setHex(0xd0cac0).multiplyScalar(1 - w * 0.32);

    basaltDark.roughness = 0.95 - w * 0.4;
    basaltDark.clearcoat = w * 0.45;
    basaltDark.envMapIntensity = 0.42 + w * 0.32;
    basaltDark.color.setHex(0xbcb6ac).multiplyScalar(1 - w * 0.3);

    cobblePath.roughness = 0.92 - w * 0.46;
    cobblePath.clearcoat = w * 0.54;
    cobblePath.envMapIntensity = 0.45 + w * 0.36;
    cobblePath.color.setHex(0xbab1a2).multiplyScalar(1 - w * 0.34);

    asphaltRoad.roughness = 0.9 - w * 0.52;
    asphaltRoad.clearcoat = w * 0.62;
    asphaltRoad.envMapIntensity = 0.45 + w * 0.42;
    asphaltRoad.color.setHex(0xd6d2cc).multiplyScalar(1 - w * 0.36);

    terracottaRoof.roughness = 0.88 - w * 0.4;
    terracottaRoof.clearcoat = w * 0.44;
    terracottaRoof.envMapIntensity = 0.45 + w * 0.28;
    terracottaRoof.color.setHex(0xd0c2b4).multiplyScalar(1 - w * 0.3);

    lateriteEarth.roughness = 0.96 - w * 0.28;
    lateriteEarth.color.setHex(0xc2b2a0).multiplyScalar(1 - w * 0.28);
    jambhaStone.roughness = 0.94 - w * 0.36;
    jambhaStone.clearcoat = w * 0.42;
    jambhaStone.color.setHex(0xe8d9ce).multiplyScalar(1 - w * 0.28);
    mangaloreTile.roughness = 0.86 - w * 0.42;
    mangaloreTile.clearcoat = w * 0.5;
    mangaloreTile.color.setHex(0xdfd2c6).multiplyScalar(1 - w * 0.3);
    lateritePaver.roughness = 0.9 - w * 0.48;
    lateritePaver.clearcoat = w * 0.52;
    lateritePaver.color.setHex(0xdfcec0).multiplyScalar(1 - w * 0.32);
    terrain.roughness = 0.95 - w * 0.24;
    terrain.envMapIntensity = 0.32 + w * 0.2;
  };

  const limeRubbleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: limeRubble.map,
    normalMap: limeRubble.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: 0.96,
    metalness: 0.02,
    envMapIntensity: 0.24,
  });

  const ochreFlagstoneMat = new THREE.MeshStandardMaterial({
    color: 0xc29e74,
    map: cobble.map,
    normalMap: cobble.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: cobble.roughnessMap,
    roughness: 0.9,
    metalness: 0.03,
    envMapIntensity: 0.34,
  });

  const bronzePatinaMat = new THREE.MeshStandardMaterial({
    color: 0x45433b,
    roughness: 0.44,
    metalness: 0.68,
    envMapIntensity: 0.85,
  });

  const waghyaPlaqueMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: waghyaPlaqueTex,
    roughness: 0.68,
    metalness: 0.04,
    envMapIntensity: 0.42,
  });

  const jambhaStone = new THREE.MeshPhysicalMaterial({
    color: 0xe8d9ce,
    map: jambha.map,
    normalMap: jambha.normalMap,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughnessMap: jambha.roughnessMap,
    roughness: 0.94,
    metalness: 0.02,
    clearcoat: 0,
    clearcoatRoughness: 0.24,
    envMapIntensity: 0.4,
  });

  const mangaloreTile = new THREE.MeshPhysicalMaterial({
    color: 0xdfd2c6,
    map: mangalore.map,
    normalMap: mangalore.normalMap,
    normalScale: new THREE.Vector2(1.45, 1.45),
    roughnessMap: mangalore.roughnessMap,
    roughness: 0.86,
    metalness: 0.03,
    clearcoat: 0,
    clearcoatRoughness: 0.2,
    envMapIntensity: 0.46,
  });

  const lateritePaver = new THREE.MeshPhysicalMaterial({
    color: 0xdfcec0,
    map: latPaver.map,
    normalMap: latPaver.normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughnessMap: latPaver.roughnessMap,
    roughness: 0.9,
    metalness: 0.03,
    clearcoat: 0,
    clearcoatRoughness: 0.18,
    envMapIntensity: 0.44,
  });

  const darkTeak = new THREE.MeshStandardMaterial({
    color: 0xdcc5b0,
    map: dTeak.map,
    normalMap: dTeak.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.72,
    metalness: 0.05,
    envMapIntensity: 0.52,
  });

  const chunaPlaster = new THREE.MeshStandardMaterial({
    color: 0xeee8dc,
    map: chuna.map,
    normalMap: chuna.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.92,
    metalness: 0.01,
    envMapIntensity: 0.34,
  });

  const allMaterials: THREE.Material[] = [
    basaltWall,
    basaltDark,
    carvedStone,
    cobblePath,
    terracottaRoof,
    asphaltRoad,
    lateriteEarth,
    teakWood,
    brass,
    saffronCloth,
    marigold,
    limePlaster,
    foliageDark,
    foliageMid,
    grassTuft,
    terrain,
    contactShadow,
    flame,
    torchLightMat,
    waterMat,
    waterRoundMat,
    ironGateMat,
    rustDomeMat,
    agedDomePlaster,
    sharabhaLeftMat,
    sharabhaRightMat,
    ganeshpattiMat,
    limeRubbleMat,
    ochreFlagstoneMat,
    bronzePatinaMat,
    waghyaPlaqueMat,
    jambhaStone,
    mangaloreTile,
    lateritePaver,
    darkTeak,
    chunaPlaster,
  ];

  return {
    basaltWall,
    basaltDark,
    carvedStone,
    cobblePath,
    terracottaRoof,
    asphaltRoad,
    lateriteEarth,
    teakWood,
    brass,
    saffronCloth,
    marigold,
    limePlaster,
    foliageDark,
    foliageMid,
    grassTuft,
    terrain,
    contactShadow,
    flame,
    torchLightMat,
    waterMat,
    waterRoundMat,
    waterUniforms,
    ironGateMat,
    rustDomeMat,
    agedDomePlaster,
    sharabhaLeftMat,
    sharabhaRightMat,
    ganeshpattiMat,
    limeRubbleMat,
    ochreFlagstoneMat,
    bronzePatinaMat,
    waghyaPlaqueMat,
    jambhaStone,
    mangaloreTile,
    lateritePaver,
    darkTeak,
    chunaPlaster,
    mistTex,
    windTimeUniform,
    setWetness,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
