import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { LAKE_DEFS, RAIGAD_SPAWN } from '../game/landmarks';
import {
  findCollectiblePickup,
  findNearestInfoBoard,
  findNearestRestPoint,
  resolveSurfaceType,
  updateStaminaState,
  type CollectibleId,
  type InfoBoardId,
} from '../game/gameplay';
import {
  getCompassHeadingDeg,
  getElevationMeters,
  getNearestLandmark,
  getPathFactor,
  getTerrainHeight,
  isOnStairway,
  resolvePlayerPosition,
  worldToLatLng,
} from '../game/terrain';
import { findNearestNpc, type NpcId, type NpcSoundCue } from '../game/npcs';
import type {
  CameraView,
  GameMode,
  GameSettings,
  GraphicsQuality,
  HudSnapshot,
  LandmarkId,
  SurfaceType,
} from '../game/types';
import { RaigadAudio } from './audio';
import { createPlayerCharacter, type PlayerRig } from './character';
import { buildRaigadWorld, type WorldBuildResult } from './geometry';
import { buildLivingFort, type LivingFortSystem } from './livingFort';
import { createRaigadMaterials, type RaigadMaterials } from './textures';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onInteract: (landmarkId: LandmarkId) => void;
  onReadInfoBoard?: (boardId: InfoBoardId) => void;
  onTalkNpc?: (npcId: NpcId) => void;
  onCollectRelic?: (collectibleId: CollectibleId) => void;
  onWaterRefill?: () => void;
  onWaterEmpty?: () => void;
  onTogglePause: () => void;
  onTogglePhotoMode?: () => void;
  onPhotoFovChange?: (fov: number) => void;
  onTimeTick?: (hour: number) => void;
  onContextLost?: () => void;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

// Pre-allocated scratch math helpers (zero GC in loop)
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _skyZenith = new THREE.Color();
const _skyHorizon = new THREE.Color();
const _fogColor = new THREE.Color();
const _sunColor = new THREE.Color();
const _hemiSky = new THREE.Color();
const _hemiGround = new THREE.Color();
const _photoEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _sunDir = new THREE.Vector3();

/** Subtle cinematic vignette + gentle filmic contrast finish pass */
const VignetteGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uVignette: { value: 0.34 },
    uSaturation: { value: 1.06 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uVignette;
    uniform float uSaturation;
    varying vec2 vUv;
    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);
      vec2 p = vUv - 0.5;
      float vig = 1.0 - smoothstep(0.42, 0.92, length(p) * 1.18) * uVignette;
      gl_FragColor = vec4(col * vig, tex.a);
    }
  `,
};

export class RaigadEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private mats: RaigadMaterials;
  private world: WorldBuildResult;
  private livingFort: LivingFortSystem;
  private player: PlayerRig;
  private audio = new RaigadAudio();

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private skyMat: THREE.ShaderMaterial;
  private godRays: THREE.Group;
  private godRayMat: THREE.MeshBasicMaterial;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private bokehPass: BokehPass | null = null;
  private stars: THREE.Points;
  private rainPoints: THREE.Points;
  private rainPositions: Float32Array;
  private rainMat: THREE.PointsMaterial;
  private readonly rainCount = 900;
  private appliedQuality: GraphicsQuality | null = null;
  private wetness = 0;

  private mode: GameMode = 'title';
  private settings: GameSettings;
  private discoveredSet = new Set<LandmarkId>();
  private collectedSet = new Set<CollectibleId>();
  private nextLandmarkId: LandmarkId | null = null;
  private activeQuestTargetNpcId: NpcId | null = null;
  private modalOpen = false;

  // Step 3 gameplay state
  private cameraView: CameraView = 'third';
  private stamina = 100;
  private waterSips = 4;
  private readonly maxWaterSips = 4;
  private hydrationBoostTimer = 0;
  private surfaceType: SurfaceType = 'stone';
  private lightningFlash = 0;
  private nextLightningAt = 9;
  private pendingThunderAt = -1;
  private pendingThunderIntensity = 1;
  private lastSpeed = 0;

  // Photo mode free-flying camera state
  private photoMode = false;
  private photoPos = new THREE.Vector3();
  private photoYaw = 0;
  private photoPitch = 0;
  private photoFov = 52;

  // Player physics & state
  private px = RAIGAD_SPAWN.x;
  private py = 0;
  private pz = RAIGAD_SPAWN.z;
  private vy = 0;
  private playerYaw = RAIGAD_SPAWN.yaw;
  private grounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private crouch = false;
  private distanceTraveled = 0;
  private lastStepDist = 0;
  private squashTarget = 1;

  // Camera orbit state
  private camYaw = 0; // 0 = behind player looking North (-Z)
  private camPitch = 0.24;
  private fpPitch = 0.04;
  private camCurrentPos = new THREE.Vector3(0, 12, 82);
  private camCurrentLook = new THREE.Vector3(0, 5, 50);
  private dragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Input state
  private keys = new Set<string>();
  private currentTimeOfDay: number;

  // Timing & pacing
  private frameId = 0;
  private isTimeoutId = false;
  private lastTimestamp = 0;
  private elapsed = 0;
  private hudTimer = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    initialPos: { x: number; z: number; yaw: number },
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.currentTimeOfDay = initialSettings.timeOfDay;
    this.callbacks = callbacks;
    this.px = initialPos.x;
    this.pz = initialPos.z;
    this.playerYaw = initialPos.yaw;
    this.camYaw = initialPos.yaw;
    this.py = getTerrainHeight(this.px, this.pz);

    this.isSoftwareGl = detectSoftwareGl();

    const width = container.clientWidth || window.innerWidth || 1280;
    const height = container.clientHeight || window.innerHeight || 720;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.setAttribute('data-testid', 'raigad-canvas');
    container.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x9cb1bc, 0.0048);

    // Zero-dependency PBR environment reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(56, width / height, 0.2, 950);

    // Physical-style atmospheric Rayleigh/Mie sky dome with glowing sun disc & drifting FBM clouds
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x3a6fa8) },
        horizonColor: { value: new THREE.Color(0xdccbb4) },
        sunDir: { value: new THREE.Vector3(0.6, 0.35, 0.5).normalize() },
        sunColor: { value: new THREE.Color(0xffdfa8) },
        cloudOpacity: { value: 0.45 },
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 sunDir;
        uniform vec3 sunColor;
        uniform float cloudOpacity;
        uniform float uTime;
        varying vec3 vWorldDir;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        float fbm(vec2 p) {
          float s = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            s += vnoise(p) * a;
            p *= 2.05;
            a *= 0.5;
          }
          return s;
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);
          // Smooth atmospheric gradient with warm horizon band
          vec3 col = mix(horizonColor, topColor, pow(h, 0.52));

          // Mie solar scattering halo + crisp sun disc
          float sunDot = max(dot(dir, normalize(sunDir)), 0.0);
          float halo = pow(sunDot, 7.0) * 0.42 + pow(sunDot, 42.0) * 0.35;
          float disc = smoothstep(0.9985, 0.9996, sunDot) * 2.2;
          col += sunColor * (halo + disc);

          // Procedural wispy high-altitude Sahyadri clouds
          if (dir.y > 0.02) {
            vec2 cuv = dir.xz / (dir.y + 0.22) * 1.35 + vec2(uTime * 0.008, -uTime * 0.004);
            float cn = fbm(cuv);
            float mask = smoothstep(0.42, 0.76, cn) * smoothstep(0.02, 0.2, dir.y) * cloudOpacity;
            vec3 cloudCol = mix(vec3(0.95, 0.96, 0.98), sunColor * 1.15, pow(sunDot, 3.0) * 0.55);
            col = mix(col, cloudCol, mask);
          }

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(680, 32, 20), this.skyMat);
    this.scene.add(skyDome);

    // Feathered soft-edge procedural gradient texture so god rays melt cleanly into the air (zero hard rectangles!)
    const rayCanvas = document.createElement('canvas');
    rayCanvas.width = 128;
    rayCanvas.height = 256;
    const rCtx = rayCanvas.getContext('2d')!;
    const rImg = rCtx.createImageData(128, 256);
    for (let y = 0; y < 256; y++) {
      const v = y / 255;
      const vFade = Math.sin(Math.pow(v, 0.78) * Math.PI);
      for (let x = 0; x < 128; x++) {
        const u = Math.abs(x / 127 - 0.5) * 2;
        const hFade = Math.pow(Math.max(0, 1 - u), 2.2);
        const a = Math.round(hFade * vFade * 255);
        const idx = (y * 128 + x) * 4;
        rImg.data[idx] = 255;
        rImg.data[idx + 1] = 236;
        rImg.data[idx + 2] = 196;
        rImg.data[idx + 3] = a;
      }
    }
    rCtx.putImageData(rImg, 0, 0);
    const rayTex = new THREE.CanvasTexture(rayCanvas);
    rayTex.colorSpace = THREE.SRGBColorSpace;

    // Subtle volumetric-style dawn/morning god-ray light shafts near Maha Darwaja & valley ridges
    this.godRays = new THREE.Group();
    this.godRayMat = new THREE.MeshBasicMaterial({
      map: rayTex,
      color: 0xffe4b3,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rayGeo = new THREE.PlaneGeometry(34, 128);
    const raySpots = [
      { x: -34, y: 18, z: 72, rz: -0.44, s: 1.15 },
      { x: -10, y: 20, z: 68, rz: -0.42, s: 1.35 },
      { x: 18, y: 22, z: 86, rz: -0.46, s: 1.05 },
      { x: -46, y: 16, z: 32, rz: -0.45, s: 1.1 },
      { x: -8, y: 34, z: -26, rz: -0.43, s: 1.45 },
      { x: -38, y: 32, z: -76, rz: -0.42, s: 1.25 },
    ];
    raySpots.forEach((rs) => {
      const m = new THREE.Mesh(rayGeo, this.godRayMat);
      m.position.set(rs.x, rs.y, rs.z);
      m.rotation.set(0.08, 0.18, rs.rz);
      m.scale.set(rs.s, 1, 1);
      this.godRays.add(m);
    });
    this.scene.add(this.godRays);

    // Starfield visible at dusk & night
    const starCount = 480;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 560;
      starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      starPos[i * 3 + 1] = Math.cos(phi) * r + 20;
      starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xfff5e0, size: 1.8, transparent: true, opacity: 0, fog: false });
    this.stars = new THREE.Points(starGeo, starMat);
    this.scene.add(this.stars);

    // Warm/cool Sahyadri lighting rig (single shadow-casting key light, 2048 PCFSoftShadowMap on GPU)
    this.hemiLight = new THREE.HemisphereLight(0xb8d7ef, 0x4b5338, 1.05);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe6bd, 2.4);
    this.sunLight.position.set(55, 68, 45);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(2048, 2048);
      const d = 105;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 320;
      this.sunLight.shadow.bias = -0.0004;
      this.sunLight.shadow.normalBias = 0.03;
    }
    this.scene.add(this.sunLight);

    // GPU Post-Processing composer (subtle bloom, cinematic vignette, Photo Mode DOF)
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));

      this.bokehPass = new BokehPass(this.scene, this.camera, {
        focus: 24.0,
        aperture: 0.00035,
        maxblur: 0.0055,
      });
      this.bokehPass.enabled = false;
      this.composer.addPass(this.bokehPass);

      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
        0.22,
        0.48,
        0.92,
      );
      this.composer.addPass(this.bloomPass);

      const vignettePass = new ShaderPass(VignetteGradeShader);
      this.composer.addPass(vignettePass);
    }

    // Build procedural PBR materials & full 3D Raigad Fort world
    this.mats = createRaigadMaterials(this.renderer);
    this.world = buildRaigadWorld(this.mats);
    this.scene.add(this.world.group);

    // Living fort: animated guards, villagers, Nagarkhana drummer, merchant & priest
    this.livingFort = buildLivingFort(this.mats);
    this.scene.add(this.livingFort.group);

    // Build articulated third-person Maratha explorer
    this.player = createPlayerCharacter(this.mats);
    this.player.root.position.set(this.px, this.py, this.pz);
    this.player.root.rotation.y = this.playerYaw;
    this.scene.add(this.player.root);

    // Monsoon rain particle buffer (pre-allocated zero-GC)
    this.rainPositions = new Float32Array(this.rainCount * 3);
    for (let i = 0; i < this.rainCount; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 65;
      this.rainPositions[i * 3 + 1] = Math.random() * 28;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 65;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainCanvas = document.createElement('canvas');
    rainCanvas.width = 16;
    rainCanvas.height = 64;
    const rnCtx = rainCanvas.getContext('2d')!;
    const rnGrad = rnCtx.createLinearGradient(8, 0, 8, 64);
    rnGrad.addColorStop(0, 'rgba(215,232,248,0)');
    rnGrad.addColorStop(0.5, 'rgba(225,240,255,0.88)');
    rnGrad.addColorStop(1, 'rgba(215,232,248,0)');
    rnCtx.fillStyle = rnGrad;
    rnCtx.fillRect(6, 2, 3, 60);
    const rainTex = new THREE.CanvasTexture(rainCanvas);
    rainTex.colorSpace = THREE.SRGBColorSpace;
    this.rainMat = new THREE.PointsMaterial({
      color: 0xd8e8f5,
      map: rainTex,
      size: 0.95,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.rainPoints = new THREE.Points(rainGeo, this.rainMat);
    this.scene.add(this.rainPoints);

    this.applyQualityPreset(initialSettings.graphicsQuality ?? 'high');
    this.applyAtmosphere(0);
    this.audio.setVolume(initialSettings.volume, initialSettings.muted);
    this.audio.setWeather(initialSettings.weather);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Snap camera to initial framing
    this.updateTitleCamera(0);
    this.bindEvents();
    this.lastTimestamp = performance.now();
    this.scheduleNextTick();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('wheel', this.handleWheel, { passive: true });
    dom.addEventListener('webglcontextlost', this.handleContextLost);
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w < 2 || h < 2) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    const code = e.code;

    if (code === 'Escape') {
      if (this.photoMode) {
        e.preventDefault();
        this.callbacks.onTogglePhotoMode?.();
        return;
      }
      if (this.mode === 'playing') {
        e.preventDefault();
        this.callbacks.onTogglePause();
      }
      return;
    }

    if (this.mode !== 'playing' || this.modalOpen) return;

    if (code === 'KeyP' && !this.keys.has(code)) {
      e.preventDefault();
      this.callbacks.onTogglePhotoMode?.();
      return;
    }

    this.audio.unlock();
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }

    if (!this.photoMode && !this.keys.has(code)) {
      if (code === 'Space') {
        this.jumpBufferTimer = 0.14;
      }
      if (code === 'KeyC') {
        this.crouch = !this.crouch;
      }
      if (code === 'KeyV') {
        this.toggleCameraView();
      }
      if (code === 'KeyB') {
        this.drinkWater();
      }
      if (code === 'KeyE') {
        const npc = findNearestNpc(this.px, this.pz);
        if (npc) {
          this.callbacks.onTalkNpc?.(npc.id);
        } else {
          const board = findNearestInfoBoard(this.px, this.pz);
          if (board) {
            this.callbacks.onReadInfoBoard?.(board.id);
          } else {
            const near = getNearestLandmark(this.px, this.pz, true);
            if (near.landmark) {
              this.callbacks.onInteract(near.landmark.id);
            }
          }
        }
      }
    }
    this.keys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    if (e.code === 'Space' && this.vy > 2.2) {
      this.vy *= 0.5;
    }
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.dragging = false;
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.keys.clear();
      this.dragging = false;
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.mode !== 'playing' || this.modalOpen) return;
    this.audio.unlock();
    this.dragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.mode !== 'playing' || this.modalOpen) return;
    if (document.pointerLockElement === this.renderer.domElement) {
      const sens = 0.0026 * this.settings.mouseSensitivity;
      if (this.photoMode) {
        this.photoYaw -= e.movementX * sens;
        this.photoPitch = THREE.MathUtils.clamp(this.photoPitch - e.movementY * sens, -1.25, 1.25);
      } else if (this.cameraView === 'first') {
        this.camYaw -= e.movementX * sens;
        this.fpPitch = THREE.MathUtils.clamp(this.fpPitch - e.movementY * sens, -0.82, 1.12);
      } else {
        this.camYaw -= e.movementX * sens;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + e.movementY * sens, 0.08, 0.85);
      }
      return;
    }
    if (!this.dragging) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    const sens = 0.0052 * this.settings.mouseSensitivity;
    if (this.photoMode) {
      this.photoYaw -= dx * sens;
      this.photoPitch = THREE.MathUtils.clamp(this.photoPitch - dy * sens, -1.25, 1.25);
    } else if (this.cameraView === 'first') {
      this.camYaw -= dx * sens;
      this.fpPitch = THREE.MathUtils.clamp(this.fpPitch - dy * sens, -0.82, 1.12);
    } else {
      this.camYaw -= dx * sens;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sens, 0.08, 0.85);
    }
  };

  private handlePointerUp = (): void => {
    this.dragging = false;
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.mode !== 'playing' || this.modalOpen) return;
    if (this.photoMode) {
      this.photoFov = THREE.MathUtils.clamp(this.photoFov + e.deltaY * 0.025, 35, 78);
      this.camera.fov = this.photoFov;
      this.camera.updateProjectionMatrix();
      this.callbacks.onPhotoFovChange?.(Math.round(this.photoFov));
      return;
    }
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + e.deltaY * 0.0005, 0.08, 0.85);
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost?.();
  };

  setMode(mode: GameMode): void {
    const prev = this.mode;
    this.mode = mode;
    if (mode === 'playing') {
      if (prev === 'title') {
        this.camYaw = this.playerYaw;
        this.camPitch = 0.22;
        // Snap camera behind explorer cleanly on immediate autostart
        if (this.elapsed < 0.25) {
          const dist = 7.6;
          const horiz = Math.cos(this.camPitch) * dist;
          const vert = Math.sin(this.camPitch) * dist;
          this.camCurrentPos.set(
            this.px + Math.sin(this.camYaw) * horiz,
            this.py + 1.8 + vert,
            this.pz + Math.cos(this.camYaw) * horiz,
          );
          this.camCurrentLook.set(this.px, this.py + 1.85, this.pz);
        }
      }
      this.keys.clear();
    } else {
      this.keys.clear();
      this.dragging = false;
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    }
  }

  setModalOpen(open: boolean): void {
    this.modalOpen = open;
    if (open) {
      this.keys.clear();
      this.dragging = false;
    }
  }

  updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    this.currentTimeOfDay = next.timeOfDay;
    this.audio.setVolume(next.volume, next.muted);
    this.audio.setWeather(next.weather);
    this.applyQualityPreset(next.graphicsQuality ?? 'high');
    this.applyAtmosphere(0);
  }

  private applyQualityPreset(quality: GraphicsQuality): void {
    if (this.appliedQuality === quality) return;
    this.appliedQuality = quality;
    const w = this.container.clientWidth || window.innerWidth || 1280;
    const h = this.container.clientHeight || window.innerHeight || 720;

    if (quality === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.sunLight.castShadow = false;
      if (this.bloomPass) this.bloomPass.enabled = false;
      this.rainPoints.geometry.setDrawRange(0, Math.floor(this.rainCount * 0.28));
    } else if (quality === 'medium') {
      this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.25));
      if (!this.isSoftwareGl) {
        this.renderer.shadowMap.enabled = true;
        this.sunLight.castShadow = true;
        if (this.sunLight.shadow.mapSize.x !== 1024) {
          this.sunLight.shadow.mapSize.set(1024, 1024);
          this.sunLight.shadow.map?.dispose();
          this.sunLight.shadow.map = null;
        }
      }
      if (this.bloomPass) this.bloomPass.enabled = false;
      this.rainPoints.geometry.setDrawRange(0, Math.floor(this.rainCount * 0.62));
    } else {
      this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      if (!this.isSoftwareGl) {
        this.renderer.shadowMap.enabled = true;
        this.sunLight.castShadow = true;
        if (this.sunLight.shadow.mapSize.x !== 2048) {
          this.sunLight.shadow.mapSize.set(2048, 2048);
          this.sunLight.shadow.map?.dispose();
          this.sunLight.shadow.map = null;
        }
      }
      if (this.bloomPass) this.bloomPass.enabled = true;
      this.rainPoints.geometry.setDrawRange(0, this.rainCount);
    }

    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
  }

  setDiscoveredIds(ids: LandmarkId[]): void {
    this.discoveredSet = new Set(ids);
  }

  setCollectedIds(ids: string[]): void {
    this.collectedSet = new Set(ids as CollectibleId[]);
    this.world.collectibles.forEach((c) => {
      c.group.visible = !this.collectedSet.has(c.id);
    });
  }

  toggleCameraView(): CameraView {
    this.cameraView = this.cameraView === 'third' ? 'first' : 'third';
    if (this.cameraView === 'first') {
      this.fpPitch = 0.06;
    }
    this.emitHud();
    return this.cameraView;
  }

  drinkWater(): boolean {
    if (this.waterSips <= 0) {
      this.callbacks.onWaterEmpty?.();
      return false;
    }
    this.audio.unlock();
    this.waterSips = Math.max(0, this.waterSips - 1);
    this.stamina = Math.min(100, this.stamina + 38);
    this.hydrationBoostTimer = Math.max(this.hydrationBoostTimer, 10);
    this.audio.playWaterSip();
    this.emitHud();
    return true;
  }

  setNextLandmarkId(id: LandmarkId | null): void {
    this.nextLandmarkId = id;
  }

  setActiveQuestTargetNpcId(npcId: NpcId | null): void {
    this.activeQuestTargetNpcId = npcId;
  }

  setPhotoMode(enabled: boolean): void {
    if (this.photoMode === enabled) return;
    this.photoMode = enabled;
    this.keys.clear();
    this.dragging = false;
    if (this.bokehPass) {
      this.bokehPass.enabled = enabled;
    }
    if (enabled) {
      this.photoPos.copy(this.camera.position);
      _photoEuler.setFromQuaternion(this.camera.quaternion, 'YXZ');
      this.photoYaw = _photoEuler.y;
      this.photoPitch = THREE.MathUtils.clamp(_photoEuler.x, -1.25, 1.25);
      this.photoFov = this.camera.fov;
      this.player.root.visible = true;
    } else {
      this.camera.fov = 56;
      this.camera.updateProjectionMatrix();
    }
  }

  setFov(fov: number): void {
    this.photoFov = THREE.MathUtils.clamp(fov, 35, 78);
    if (this.photoMode) {
      this.camera.fov = this.photoFov;
      this.camera.updateProjectionMatrix();
    }
  }

  captureScreenshot(): string {
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  playDiscoverySound(): void {
    this.audio.unlock();
    this.audio.playDiscoveryChime();
  }

  playNpcSound(cue: NpcSoundCue): void {
    if (cue === 'none') return;
    this.audio.unlock();
    if (cue === 'bell') {
      this.audio.playTempleBell(0.95);
    } else if (cue === 'nagara') {
      this.audio.playNagaraDrums(0.95);
    } else if (cue === 'tutari') {
      this.audio.playTutariCall(0.9);
    }
  }

  teleportTo(x: number, z: number, yaw: number): void {
    this.px = x;
    this.pz = z;
    this.py = getTerrainHeight(x, z);
    this.vy = 0;
    this.grounded = true;
    this.playerYaw = yaw;
    this.camYaw = yaw;
    this.camPitch = 0.22;
    this.player.root.position.set(this.px, this.py, this.pz);
    this.player.root.rotation.y = this.playerYaw;

    // Snap camera immediately behind explorer so fast-travel frames destination cleanly
    const dist = 7.6;
    const horiz = Math.cos(this.camPitch) * dist;
    const vert = Math.sin(this.camPitch) * dist;
    const desiredX = this.px + Math.sin(this.camYaw) * horiz;
    const desiredZ = this.pz + Math.cos(this.camYaw) * horiz;
    const desiredY = Math.max(this.py + 1.8 + vert, getTerrainHeight(desiredX, desiredZ) + 1.6);
    this.camCurrentPos.set(desiredX, desiredY, desiredZ);
    this.camCurrentLook.set(this.px, this.py + 1.85, this.pz);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
    this.livingFort.update(0, this.elapsed, this.px, this.pz, this.activeQuestTargetNpcId);
    if (!this.disposed) {
      if (this.composer) this.composer.render();
      else this.renderer.render(this.scene, this.camera);
    }
    this.emitHud();
  }

  getPlayerTransform(): { x: number; z: number; yaw: number } {
    return { x: this.px, z: this.pz, yaw: this.playerYaw };
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        if (sync) {
          const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            this.isTimeoutId = true;
            this.frameId = window.setTimeout(poll, 6);
            return;
          }
          gl.deleteSync(sync);
        }
        this.isTimeoutId = true;
        this.frameId = window.setTimeout(this.tick, 80);
      };
      this.isTimeoutId = true;
      this.frameId = window.setTimeout(poll, 6);
    } else {
      this.isTimeoutId = false;
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsed += dt;

    // Optional dynamic day/night progression
    if (this.settings.dynamicCycle && this.mode === 'playing' && !this.modalOpen) {
      this.currentTimeOfDay = (this.currentTimeOfDay + dt * 0.18) % 24;
      if (this.hudTimer > 0.11) {
        this.callbacks.onTimeTick?.(this.currentTimeOfDay);
      }
    }

    this.applyAtmosphere(dt);
    this.updateWorldAnimations(dt);

    if (this.mode === 'title') {
      this.updateTitleCamera(dt);
      this.player.updateAnimation({
        dt,
        elapsed: this.elapsed,
        speed: 0,
        isRunning: false,
        isCrouching: false,
        isGrounded: true,
        distanceTraveled: this.distanceTraveled,
        squash: 1,
      });
    } else if (this.photoMode && this.mode === 'playing' && !this.modalOpen) {
      this.updatePhotoCamera(dt);
      this.player.updateAnimation({
        dt,
        elapsed: this.elapsed,
        speed: 0,
        isRunning: false,
        isCrouching: this.crouch,
        isGrounded: true,
        distanceTraveled: this.distanceTraveled,
        squash: 1,
      });
    } else if (this.mode === 'playing' && !this.modalOpen) {
      this.updatePlayer(dt);
      this.updateGameplayCamera(dt);
    } else if (!this.photoMode) {
      this.updateGameplayCamera(dt);
    }

    let distToLake = Infinity;
    for (let i = 0; i < LAKE_DEFS.length; i++) {
      const lake = LAKE_DEFS[i];
      const d = Math.hypot(this.px - lake.x, this.pz - lake.z);
      if (d < distToLake) distToLake = d;
    }
    const distToTemple = Math.hypot(this.px - 62, this.pz + 28);
    let distToWaterfall = 999;
    for (let i = 0; i < this.world.waterfalls.length; i++) {
      const wf = this.world.waterfalls[i];
      const d = Math.hypot(this.px - wf.x, this.pz - wf.z);
      if (d < distToWaterfall) distToWaterfall = d;
    }
    const distToNagarkhana = Math.hypot(this.px - 19.2, this.pz - 6.2);
    this.audio.update(
      this.elapsed,
      distToLake,
      this.mode === 'paused',
      distToTemple,
      distToWaterfall,
      distToNagarkhana,
    );

    // Update animated historical guards, villagers, drummer & quest target beacon
    this.livingFort.update(dt, this.elapsed, this.px, this.pz, this.activeQuestTargetNpcId);

    // Hide character mesh during first-person view so head/shield never clip camera
    this.player.root.visible = !(this.mode === 'playing' && !this.photoMode && this.cameraView === 'first');

    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    this.hudTimer += dt;
    if (this.hudTimer >= 0.12 && this.mode === 'playing') {
      this.hudTimer = 0;
      this.emitHud();
    }

    this.scheduleNextTick();
  };

  private emitHud(): void {
    const nearTrigger = getNearestLandmark(this.px, this.pz, true);
    const nearestAny = getNearestLandmark(this.px, this.pz, false);
    const nearRest = findNearestRestPoint(this.px, this.pz);
    const nearBoard = findNearestInfoBoard(this.px, this.pz);
    const nearNpc = findNearestNpc(this.px, this.pz);
    const gps = worldToLatLng(this.px, this.pz);
    const wantsRun = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    this.callbacks.onHudUpdate({
      playerX: this.px,
      playerY: this.py,
      playerZ: this.pz,
      lat: gps.lat,
      lng: gps.lng,
      playerYaw: this.playerYaw,
      cameraYaw: this.camYaw,
      headingDeg: getCompassHeadingDeg(this.camYaw),
      altitudeMeters: getElevationMeters(this.py),
      isRunning: wantsRun && !this.crouch && this.stamina > 6,
      isCrouching: this.crouch,
      isClimbing: isOnStairway(this.px, this.pz),
      cameraView: this.cameraView,
      surfaceType: this.surfaceType,
      stamina: Math.round(this.stamina),
      waterSips: this.waterSips,
      maxWaterSips: this.maxWaterSips,
      atRestPoint: Boolean(nearRest),
      restPointNameId: nearRest?.id ?? null,
      nearWaterRefill: Boolean(nearRest?.hasWaterRefill),
      hydrationBoostActive: this.hydrationBoostTimer > 0,
      nearestLandmarkId: nearTrigger.landmark?.id ?? null,
      nearestInfoBoardId: nearBoard?.id ?? null,
      nearestNpcId: nearNpc?.id ?? null,
      nearestDistance: nearestAny.distance,
      regionNameId: nearestAny.distance < 26 ? nearestAny.landmark?.id ?? null : null,
    });
  }

  private updatePlayer(dt: number): void {
    let moveZ = 0;
    let moveX = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;

    // Optional keyboard camera turn with Q
    if (this.keys.has('KeyQ')) this.camYaw += dt * 1.9;
    const isMoving = moveX !== 0 || moveZ !== 0;
    const onStairs = isOnStairway(this.px, this.pz);
    const nearRest = findNearestRestPoint(this.px, this.pz);

    // Auto-refill water bottle when passing Gangasagar Lake, Hatti Talav, Kolimb Lake, or Village Well
    let distToWaterEdge = Infinity;
    for (let i = 0; i < LAKE_DEFS.length; i++) {
      const lake = LAKE_DEFS[i];
      const dEdge = Math.hypot(this.px - lake.x, this.pz - lake.z) - Math.max(lake.rx, lake.rz);
      if (dEdge < distToWaterEdge) distToWaterEdge = dEdge;
    }
    if ((nearRest?.hasWaterRefill || distToWaterEdge < 2.5) && this.waterSips < this.maxWaterSips) {
      this.waterSips = this.maxWaterSips;
      this.audio.playWaterRefill();
      this.callbacks.onWaterRefill?.();
    }

    const wantsRun = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && !this.crouch;
    const staminaRes = updateStaminaState({
      stamina: this.stamina,
      hydrationBoostTimer: this.hydrationBoostTimer,
      isMoving,
      isRunning: wantsRun && this.stamina > 6,
      isClimbing: onStairs,
      isCrouching: this.crouch,
      isAtRestPoint: Boolean(nearRest),
      dt,
    });
    this.stamina = staminaRes.stamina;
    this.hydrationBoostTimer = staminaRes.hydrationBoostTimer;

    const isRunning = wantsRun && staminaRes.canRun;
    const fatiguedScale = staminaRes.exhausted ? 0.72 : 1.0;
    const maxSpeed = (this.crouch ? 2.6 : isRunning ? 8.2 : 4.8) * fatiguedScale;

    this.surfaceType = resolveSurfaceType(
      onStairs,
      getPathFactor(this.px, this.pz),
      this.settings.weather,
      distToWaterEdge,
    );

    let speed = 0;
    if (isMoving) {
      const len = Math.hypot(moveX, moveZ);
      moveX /= len;
      moveZ /= len;

      // Forward vector matches camera yaw (0 = facing -Z North)
      const fwdX = -Math.sin(this.camYaw);
      const fwdZ = -Math.cos(this.camYaw);
      const rightX = Math.cos(this.camYaw);
      const rightZ = -Math.sin(this.camYaw);

      const dirX = fwdX * moveZ + rightX * moveX;
      const dirZ = fwdZ * moveZ + rightZ * moveX;

      const stepX = dirX * maxSpeed * dt;
      const stepZ = dirZ * maxSpeed * dt;
      const resolved = resolvePlayerPosition(this.px, this.pz, this.px + stepX, this.pz + stepZ);
      const moved = Math.hypot(resolved.x - this.px, resolved.z - this.pz);
      this.px = resolved.x;
      this.pz = resolved.z;
      this.distanceTraveled += moved;
      speed = moved / dt;

      // Smoothly rotate explorer to face movement direction
      const desiredYaw = Math.atan2(-dirX, -dirZ);
      let diff = desiredYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * (1 - Math.exp(-11 * dt));

      // Surface-aware footstep audio synced to stride distance
      const strideLen = isRunning ? 2.2 : 1.75;
      if (this.grounded && this.distanceTraveled - this.lastStepDist >= strideLen) {
        this.lastStepDist = this.distanceTraveled;
        this.audio.playFootstep(isRunning, this.surfaceType);
      }
    }
    this.lastSpeed = speed;

    // Collectible pickup check
    const pickup = findCollectiblePickup(this.px, this.pz, this.collectedSet);
    if (pickup) {
      this.collectedSet.add(pickup.id);
      const actor = this.world.collectibles.find((c) => c.id === pickup.id);
      if (actor) actor.group.visible = false;
      this.audio.playCollectibleChime();
      this.callbacks.onCollectRelic?.(pickup.id);
    }

    // Ground height & gravity with coyote time + jump buffering
    const groundY = getTerrainHeight(this.px, this.pz);
    if (this.grounded) {
      this.coyoteTimer = 0.1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = 6.8;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.squashTarget = 1.18;
      this.crouch = false;
    }

    if (!this.grounded) {
      this.vy -= 18.5 * dt;
      this.py += this.vy * dt;
      if (this.py <= groundY) {
        const impact = Math.abs(this.vy) / 10;
        this.py = groundY;
        this.vy = 0;
        this.grounded = true;
        this.squashTarget = 0.8;
        this.audio.playLand(impact);
      }
    } else {
      this.py = THREE.MathUtils.lerp(this.py, groundY, 1 - Math.exp(-18 * dt));
    }

    this.squashTarget += (1 - this.squashTarget) * (1 - Math.exp(-8 * dt));

    this.player.root.position.set(this.px, this.py, this.pz);
    this.player.root.rotation.y = this.playerYaw;
    this.player.updateAnimation({
      dt,
      elapsed: this.elapsed,
      speed,
      isRunning,
      isCrouching: this.crouch,
      isClimbing: onStairs,
      isGrounded: this.grounded,
      distanceTraveled: this.distanceTraveled,
      squash: this.squashTarget,
    });
  }

  private updateTitleCamera(dt: number): void {
    // Sweeping live flyover from Raigad Village Road Touch looking UP the two ascent routes to Maha Darwaja
    const t = this.elapsed * 0.14;
    const x = -18 + Math.sin(t) * 18;
    const z = 158 + Math.cos(t * 0.7) * 5;
    const y = -8.5 + Math.sin(t * 0.65) * 2.2;
    _camDesired.set(x, y, z);
    _camTarget.set(-20, -4.5, 94);

    if (dt === 0) {
      this.camCurrentPos.copy(_camDesired);
      this.camCurrentLook.copy(_camTarget);
    } else {
      const k = 1 - Math.exp(-2.2 * dt);
      this.camCurrentPos.lerp(_camDesired, k);
      this.camCurrentLook.lerp(_camTarget, k);
    }
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
  }

  private updateGameplayCamera(dt: number): void {
    if (this.cameraView === 'first' && this.mode === 'playing') {
      const moveFactor = Math.min(1, this.lastSpeed / 5.5);
      const bobY = this.grounded ? Math.abs(Math.sin(this.distanceTraveled * 1.85)) * 0.065 * moveFactor : 0;
      const bobX = this.grounded ? Math.cos(this.distanceTraveled * 1.85) * 0.025 * moveFactor : 0;
      const eyeY = this.py + (this.crouch ? 1.2 : 1.72) + bobY;
      this.camera.position.set(
        this.px + Math.cos(this.camYaw) * bobX,
        eyeY,
        this.pz - Math.sin(this.camYaw) * bobX,
      );
      this.camera.rotation.set(this.fpPitch, this.camYaw, 0, 'YXZ');
      return;
    }

    const dist = 7.6;
    const horiz = Math.cos(this.camPitch) * dist;
    const vert = Math.sin(this.camPitch) * dist;

    // Behind explorer along camYaw
    const desiredX = this.px + Math.sin(this.camYaw) * horiz;
    const desiredZ = this.pz + Math.cos(this.camYaw) * horiz;
    const desiredY = Math.max(
      this.py + 1.8 + vert,
      getTerrainHeight(desiredX, desiredZ) + 1.6,
    );

    _camDesired.set(desiredX, desiredY, desiredZ);
    _camTarget.set(this.px, this.py + (this.crouch ? 1.35 : 1.85), this.pz);

    const k = 1 - Math.exp(-9 * dt);
    this.camCurrentPos.lerp(_camDesired, k);
    this.camCurrentLook.lerp(_camTarget, k);

    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
  }

  private updatePhotoCamera(dt: number): void {
    let moveFwd = 0;
    let moveRight = 0;
    let moveUp = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveFwd += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveFwd -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;
    if (this.keys.has('KeyE')) moveUp += 1;
    if (this.keys.has('KeyQ')) moveUp -= 1;

    const fast = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const speed = fast ? 26 : 12;

    if (moveFwd !== 0 || moveRight !== 0 || moveUp !== 0) {
      const cosP = Math.cos(this.photoPitch);
      const fwdX = -Math.sin(this.photoYaw) * cosP;
      const fwdY = Math.sin(this.photoPitch);
      const fwdZ = -Math.cos(this.photoYaw) * cosP;
      const rightX = Math.cos(this.photoYaw);
      const rightZ = -Math.sin(this.photoYaw);

      let dx = fwdX * moveFwd + rightX * moveRight;
      let dy = fwdY * moveFwd + moveUp;
      let dz = fwdZ * moveFwd + rightZ * moveRight;
      const len = Math.hypot(dx, dy, dz) || 1;
      dx /= len;
      dy /= len;
      dz /= len;

      this.photoPos.x += dx * speed * dt;
      this.photoPos.y += dy * speed * dt;
      this.photoPos.z += dz * speed * dt;

      // Keep camera within Sahyadri vista envelope & above ground
      const horizDist = Math.hypot(this.photoPos.x, this.photoPos.z);
      if (horizDist > 185) {
        const s = 185 / horizDist;
        this.photoPos.x *= s;
        this.photoPos.z *= s;
      }
      const floorY = getTerrainHeight(this.photoPos.x, this.photoPos.z) + 1.1;
      this.photoPos.y = THREE.MathUtils.clamp(this.photoPos.y, floorY, 130);
    }

    this.camera.position.copy(this.photoPos);
    this.camera.rotation.set(this.photoPitch, this.photoYaw, 0, 'YXZ');
  }

  private applyAtmosphere(dt: number): void {
    const hour = ((this.currentTimeOfDay % 24) + 24) % 24;
    // Normalized daylight factor: 0 = deep night, 1 = bright daylight (already bright & warm by 07:20!)
    const sunAngle = ((hour - 6) / 12) * Math.PI;
    const sunElev = Math.sin(sunAngle);
    const dayFactor = THREE.MathUtils.clamp((sunElev + 0.18) / 0.56, 0, 1);
    const twilight = Math.exp(-Math.pow((sunElev - 0.12) / 0.24, 2));

    // Curved Sahyadri solar arc (East -> High Southern Zenith -> West)
    const sx = Math.cos(sunAngle) * 148;
    const sy = Math.max(14, Math.abs(sunElev) * 138);
    const sz = Math.sin(sunAngle) * 76;
    this.sunLight.position.set(sx, sy, sz);
    _sunDir.set(sx, sy, sz).normalize();

    // Rich dynamic day/night sky colors: dawn saffron, crisp cobalt midday, blazing dusk, indigo night
    _skyZenith.setHex(0x0a1326).lerp(new THREE.Color(0x3f7ec2), dayFactor);
    _skyHorizon.setHex(0x1b2a44).lerp(new THREE.Color(0xe1e8eb), dayFactor);
    _skyHorizon.lerp(new THREE.Color(0xf6ae5c), twilight * 0.78);
    _sunColor.setHex(0xa8c2f0).lerp(new THREE.Color(0xfff1d0), dayFactor);
    _sunColor.lerp(new THREE.Color(0xff9f4d), twilight * 0.75);
    _hemiSky.setHex(0x283658).lerp(new THREE.Color(0xcde4f6), dayFactor);
    _hemiGround.setHex(0x192015).lerp(new THREE.Color(0x525e3c), dayFactor);

    const weather = this.settings.weather;
    const isMonsoon = weather === 'monsoon';
    const isMist = weather === 'mist';
    if (isMonsoon) {
      _skyZenith.lerp(new THREE.Color(0x3c4b56), 0.76);
      _skyHorizon.lerp(new THREE.Color(0x7c8d96), 0.78);
      // Periodic dramatic Sahyadri monsoon lightning flashes + delayed rolling thunder!
      if (this.elapsed >= this.nextLightningAt && this.mode === 'playing') {
        this.lightningFlash = 1.0;
        this.pendingThunderIntensity = 0.7 + Math.random() * 0.45;
        this.pendingThunderAt = this.elapsed + 0.55 + Math.random() * 1.1;
        this.nextLightningAt = this.elapsed + 11 + Math.random() * 15;
      }
      if (this.pendingThunderAt > 0 && this.elapsed >= this.pendingThunderAt) {
        this.audio.playThunder(this.pendingThunderIntensity);
        this.pendingThunderAt = -1;
      }
    } else {
      this.pendingThunderAt = -1;
      if (isMist) {
        _skyZenith.lerp(new THREE.Color(0x82a7c4), 0.28);
        _skyHorizon.lerp(new THREE.Color(0xe9e4d7), 0.44);
      }
    }

    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.4);
      const flashAmt = this.lightningFlash > 0.72 || (this.lightningFlash > 0.34 && this.lightningFlash < 0.48)
        ? this.lightningFlash
        : this.lightningFlash * 0.25;
      _skyZenith.lerp(new THREE.Color(0xdbeeff), flashAmt * 0.65);
      _skyHorizon.lerp(new THREE.Color(0xeef6ff), flashAmt * 0.75);
      _sunColor.lerp(new THREE.Color(0xffffff), flashAmt * 0.85);
      this.sunLight.intensity = (isMonsoon ? 0.72 + dayFactor * 0.75 : 0.6 + dayFactor * 2.35) + flashAmt * 3.2;
      this.hemiLight.intensity = (isMonsoon ? 0.92 : 0.48 + dayFactor * 0.62) + flashAmt * 1.45;
    } else {
      this.sunLight.intensity = isMonsoon ? 0.72 + dayFactor * 0.75 : 0.6 + dayFactor * 2.35;
      this.hemiLight.intensity = isMonsoon ? 0.92 : 0.48 + dayFactor * 0.62;
    }

    this.skyMat.uniforms.topColor.value.copy(_skyZenith);
    this.skyMat.uniforms.horizonColor.value.copy(_skyHorizon);
    this.skyMat.uniforms.sunDir.value.copy(_sunDir);
    this.skyMat.uniforms.sunColor.value.copy(_sunColor);
    this.skyMat.uniforms.cloudOpacity.value = isMonsoon ? 0.88 : isMist ? 0.56 : 0.4;
    this.skyMat.uniforms.uTime.value = this.elapsed;

    // Volumetric-style dawn/morning god rays (soft feathered alpha fades cleanly in sky)
    this.godRayMat.opacity = isMonsoon ? 0 : (twilight * 0.16 + dayFactor * 0.06) * (isMist ? 1.15 : 0.75);
    this.godRays.visible = this.godRayMat.opacity > 0.01;

    _fogColor.copy(_skyHorizon);
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.copy(_fogColor);
    const targetDensity = isMonsoon ? 0.0062 : isMist ? 0.0036 : 0.0019;
    fog.density = dt > 0 ? THREE.MathUtils.lerp(fog.density, targetDensity, 1 - Math.exp(-3 * dt)) : targetDensity;

    this.sunLight.color.copy(_sunColor);
    this.hemiLight.color.copy(_hemiSky);
    this.hemiLight.groundColor.copy(_hemiGround);

    // Smooth wet-surface reflections during monsoon rain
    const targetWet = isMonsoon ? 1.0 : isMist ? 0.22 : 0.0;
    this.wetness = dt > 0 ? THREE.MathUtils.lerp(this.wetness, targetWet, 1 - Math.exp(-1.5 * dt)) : targetWet;
    this.mats.setWetness(this.wetness);

    // Sync custom GLSL water shader uniforms to live sky, sun, fog & monsoon rain
    const wu = this.mats.waterUniforms;
    wu.uSunDir.value.copy(_sunDir);
    wu.uSunColor.value.copy(_sunColor);
    wu.uSkyZenith.value.copy(_skyZenith);
    wu.uSkyHorizon.value.copy(_skyHorizon);
    wu.uFogColor.value.copy(_fogColor);
    wu.uFogDensity.value = fog.density;
    wu.uRain.value = this.wetness;

    // Tint & billow cloud-level valley mist decks smoothly with weather & golden-hour sunlight
    if (this.world?.mistMat) {
      const targetMistOpacity = isMonsoon ? 0.62 : isMist ? 0.54 : 0.28;
      this.world.mistMat.opacity = dt > 0
        ? THREE.MathUtils.lerp(this.world.mistMat.opacity, targetMistOpacity, 1 - Math.exp(-2.2 * dt))
        : targetMistOpacity;
      this.world.mistMat.color
        .setHex(isMonsoon ? 0xb4c2ca : 0xeaf2f6)
        .lerp(_sunColor, twilight * 0.42)
        .multiplyScalar(0.32 + dayFactor * 0.68);
    }

    // Night stars visibility
    const starMat = this.stars.material as THREE.PointsMaterial;
    starMat.opacity = isMonsoon ? 0 : Math.max(0, 1 - dayFactor * 2.4) * 0.9;

    // Torch lights intensify warmly during dusk/night
    const nightBoost = 1 + (1 - dayFactor) * 1.4;
    this.world.torchLights.forEach((l, i) => {
      l.intensity = (14 + Math.sin(this.elapsed * 7 + i * 2) * 2.5) * nightBoost;
    });

    // Monsoon rain opacity & drift
    const targetRain = isMonsoon ? 0.72 : 0;
    this.rainMat.opacity = dt > 0 ? THREE.MathUtils.lerp(this.rainMat.opacity, targetRain, 1 - Math.exp(-4 * dt)) : targetRain;
  }

  private updateWorldAnimations(dt: number): void {
    const t = this.elapsed;

    // Fluttering Bhagwa Dhwaj flags
    for (const f of this.world.flags) {
      const pos = f.mesh.geometry.attributes.position as THREE.BufferAttribute;
      const base = f.basePositions;
      for (let i = 0; i < pos.count; i++) {
        const bx = base[i * 3];
        const by = base[i * 3 + 1];
        const wave = Math.sin(bx * 1.6 - t * 5.2 + f.phase) * 0.22 * (bx / 4.2);
        pos.setZ(i, wave);
        pos.setY(i, by + Math.cos(bx * 1.1 - t * 3.8 + f.phase) * 0.05 * (bx / 4.2));
      }
      pos.needsUpdate = true;
    }

    // Flickering torch flames
    for (const tf of this.world.torches) {
      const s = 0.88 + Math.sin(t * 14 + tf.phase) * 0.14;
      tf.mesh.scale.set(s, 0.92 + Math.cos(t * 18 + tf.phase) * 0.18, s);
      tf.halo.scale.setScalar(0.95 + Math.sin(t * 9 + tf.phase) * 0.12);
    }

    // Advance wind sway time uniform for instanced trees, shrubs & grass
    this.mats.windTimeUniform.value = t;

    // Advance custom GLSL reservoir water wave time uniform
    this.mats.waterUniforms.uTime.value = t;

    // Soaring Sahyadri eagles
    for (const e of this.world.eagles) {
      e.angle += e.speed * dt;
      const x = e.cx + Math.cos(e.angle) * e.radius;
      const z = e.cz + Math.sin(e.angle) * e.radius;
      e.group.position.set(x, e.height + Math.sin(t * 0.9 + e.angle) * 1.4, z);
      e.group.rotation.y = -e.angle;
      const flap = Math.sin(t * 3.4 + e.angle * 3) * 0.18;
      e.leftWing.rotation.z = flap;
      e.rightWing.rotation.z = -flap;
    }

    // Drifting valley cloud decks
    for (let i = 0; i < this.world.clouds.length; i++) {
      this.world.clouds[i].position.x += Math.sin(t * 0.05 + i) * dt * 0.45;
    }

    // Discovery beacon rings visible during gameplay only (hidden on title & Photo Mode)
    const hideBeacons = this.mode === 'title' || this.photoMode;
    for (const m of this.world.markers) {
      m.ring.visible = !hideBeacons;
      m.pillar.visible = !hideBeacons;
      if (hideBeacons) continue;
      const found = this.discoveredSet.has(m.id);
      const isTarget = !found && m.id === this.nextLandmarkId;
      const rMat = m.ring.material as THREE.MeshBasicMaterial;
      const pMat = m.pillar.material as THREE.MeshBasicMaterial;
      if (found) {
        rMat.color.setHex(0x8bbf72);
        rMat.opacity = 0.22;
        pMat.opacity = 0.0;
        m.pillar.scale.set(1, 1, 1);
        m.ring.scale.set(1, 1, 1);
      } else if (isTarget) {
        rMat.color.setHex(0xffc95e);
        rMat.opacity = 0.85 + Math.sin(t * 3.1) * 0.12;
        pMat.color.setHex(0xffd275);
        pMat.opacity = 0.28 + Math.sin(t * 3.1) * 0.1;
        m.pillar.scale.set(1.25, 2.25, 1.25);
        const targetScale = 1.12 + Math.sin(t * 2.8) * 0.08;
        m.ring.scale.set(targetScale, 1, targetScale);
      } else {
        rMat.color.setHex(0xd47d3b);
        rMat.opacity = 0.34;
        pMat.color.setHex(0xeb8238);
        pMat.opacity = 0.04;
        m.pillar.scale.set(0.85, 0.72, 0.85);
        m.ring.scale.set(0.95, 1, 0.95);
      }
    }

    // Update floating Swarajya relics & cascading cliff waterfalls
    for (let i = 0; i < this.world.collectibles.length; i++) {
      const c = this.world.collectibles[i];
      if (!c.group.visible) continue;
      c.token.rotation.y = t * 1.65 + c.phase;
      c.token.position.y = c.baseY + Math.sin(t * 2.4 + c.phase) * 0.14;
    }

    const fallTarget = this.settings.weather === 'monsoon' ? 0.85 : this.settings.weather === 'mist' ? 0.34 : 0.0;
    for (let i = 0; i < this.world.waterfalls.length; i++) {
      const wf = this.world.waterfalls[i];
      const nextOp = dt > 0
        ? THREE.MathUtils.lerp(wf.sheetMat.opacity, fallTarget * wf.strength, 1 - Math.exp(-2.2 * dt))
        : fallTarget * wf.strength;
      wf.sheetMat.opacity = Math.min(0.92, nextOp);
      wf.sprayMat.opacity = Math.min(0.55, nextOp * 0.56);
      wf.group.visible = nextOp > 0.015;
      if (wf.group.visible) {
        wf.texture.offset.y = (wf.texture.offset.y - dt * (0.95 + wf.strength * 0.35)) % 1;
      }
    }

    // Update monsoon rain around player
    if (this.rainMat.opacity > 0.02) {
      this.rainPoints.position.set(this.px, this.py, this.pz);
      const arr = this.rainPositions;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= 26 * dt;
        arr[i] -= 2.2 * dt;
        if (arr[i + 1] < -2) {
          arr[i + 1] = 24 + Math.random() * 6;
          arr[i] = (Math.random() - 0.5) * 65;
          arr[i + 2] = (Math.random() - 0.5) * 65;
        }
      }
      (this.rainPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
  }

  dispose(): void {
    this.disposed = true;
    if (this.isTimeoutId) {
      window.clearTimeout(this.frameId);
    } else {
      cancelAnimationFrame(this.frameId);
    }
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('wheel', this.handleWheel);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);

    this.audio.dispose();
    this.player.dispose();
    this.livingFort.dispose();
    this.world.dispose();
    this.mats.dispose();
    this.skyMat.dispose();
    this.godRayMat.dispose();
    this.composer?.dispose();
    this.rainMat.map?.dispose();
    this.rainMat.dispose();
    this.rainPoints.geometry.dispose();
    this.stars.geometry.dispose();
    (this.stars.material as THREE.Material).dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
