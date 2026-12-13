import { gamePause } from '../pauseControl';
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { FolkSoundManager } from "../audio/folkSoundManager";
import {
  buildTowerMeshGroup,
  createDeadTree,
  createEnemyModel,
  createGhostGate,
  createJudgeAltar,
  createTombstone,
  type EnemyVisual,
  type JudgeAltarVisual,
  type TowerVisual,
} from "./models";
import { createProceduralTextures, type ProceduralTextures } from "./textures";
import {
  computeTowerStats,
  getTalentUpgradeCost,
  GRID_SIZE,
  gridToWorld,
  INITIAL_TALENTS,
  isTalentUnlocked,
  PATH_CORNERS,
  STAR_TITLES,
  TALENT_TREE,
  TILE_SIZE,
  TOWER_CONFIG,
  WAVES,
  WEATHER_CONFIG,
  type EnemyType,
  type HudSnapshot,
  type SelectedTowerInfo,
  type TalentId,
  type TileType,
  type TowerType,
  type WeatherType,
} from "./types";

interface TileCell {
  type: TileType;
  tower: TowerEntity | null;
  mesh: THREE.Mesh | null;
}

interface TowerEntity {
  id: string;
  type: TowerType;
  star: number;
  gx: number;
  gz: number;
  pos: THREE.Vector3;
  visual: TowerVisual;
  cdTimer: number;
  suppressTimer: number;
  bounceTime: number;
}

interface EnemyEntity {
  type: EnemyType;
  hp: number;
  maxHp: number;
  baseSpeed: number;
  reward: number;
  altarDmg: number;
  wpIndex: number;
  pos: THREE.Vector3;
  visual: EnemyVisual;
  slowTimer: number;
  stunTimer: number;
  bossSkillTimer: number;
  bobPhase: number;
  dead: boolean;
}

interface ProjectileEntity {
  mesh: THREE.Mesh;
  target: EnemyEntity;
  speed: number;
  damage: number;
  splash: number;
}

interface VfxEntity {
  type: "ring" | "spark" | "pillar";
  mesh: THREE.Mesh;
  vel?: THREE.Vector3;
  age: number;
  duration: number;
  maxRadius?: number;
}

interface SpawnOrder {
  type: EnemyType;
  delay: number;
  hpMult: number;
}

export interface EngineCallbacks {
  onHudChange: (snapshot: HudSnapshot) => void;
  onToast: (message: string, isAlert?: boolean) => void;
  onWebglError: (reason: string) => void;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _shakeVec = new THREE.Vector3();
const _targetFogColor = new THREE.Color();
const _targetBgColor = new THREE.Color();
const _targetMoonColor = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement("canvas");
    const gl = probeCanvas.getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class AbandonedLandEngine {
  private container: HTMLElement;
  private sound: FolkSoundManager;
  private callbacks: EngineCallbacks;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private envRenderTarget: THREE.WebGLRenderTarget;
  private textures: ProceduralTextures;

  private fog: THREE.FogExp2;
  private bgColor: THREE.Color;
  private moonLight!: THREE.DirectionalLight;
  private bloodMoonMesh!: THREE.Mesh;
  private bloodMoonMat!: THREE.MeshBasicMaterial;

  private tileGrid: TileCell[][];
  private interactiveTiles: THREE.Mesh[] = [];
  private waypoints: THREE.Vector3[];
  private hoverIndicator: THREE.Mesh;
  private ghostLights: Array<{ light: THREE.PointLight; phase: number }> = [];
  private altarVisual: JudgeAltarVisual | null = null;
  private judgeCastTimer = 0;

  private paperGeo: THREE.BufferGeometry;
  private paperMeta: Array<{ vy: number; swayPhase: number; swaySpeed: number }> = [];
  private wispGeo: THREE.BufferGeometry;
  private wispMeta: Array<{ baseY: number; phase: number; speed: number }> = [];

  private towers: TowerEntity[] = [];
  private enemies: EnemyEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private vfxList: VfxEntity[] = [];

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };

  private clock = new THREE.Clock();
  private elapsedTotal = 0;
  private frameId = 0;
  private disposed = false;
  private contextLost = false;

  // 核心遊戲狀態
  private hp = 20;
  private maxHp = 20;
  private soulfire = 200;
  private wave = 1;
  private maxWaves = WAVES.length;
  private endless = false;
  private gameOver = false;
  private victory = false;
  private speedMult: 1 | 2 = 1;
  private buildType: TowerType | null = null;
  private selectedTower: TowerEntity | null = null;
  private ultCooldown = 0;
  private ultMaxCooldown = 24;
  private waveActive = false;
  private wavePrepTimer = 5.5;
  private spawnQueue: SpawnOrder[] = [];
  private spawnTimer = 0;
  private shakeTime = 0;
  private shakeIntensity = 0;

  // 天賦樹與天候事件管理器
  private talents: Record<TalentId, number> = { ...INITIAL_TALENTS };
  private weather: WeatherType = "clear";
  private weatherRemaining = 0;
  private weatherDuration = 0;
  private nextWeatherIn = 18;
  private lastWeatherOmen: "thick_mist" | "blood_moon" = "blood_moon";

  private projGeo = new THREE.BoxGeometry(0.18, 0.06, 0.48);
  private sparkGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);

  constructor(container: HTMLElement, sound: FolkSoundManager, callbacks: EngineCallbacks) {
    this.container = container;
    this.sound = sound;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: "high-performance",
      });
    } catch {
      throw new Error("無法初始化 WebGL 3D 繪圖環境");
    }

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.cursor = "crosshair";
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.bgColor = new THREE.Color(0x061210);
    this.scene.background = this.bgColor;
    this.fog = new THREE.FogExp2(0x0a1f1c, 0.025);
    this.scene.fog = this.fog;

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 180);
    this.camera.position.set(0, 26, 29);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.065;
    this.controls.maxPolarAngle = Math.PI * 0.45;
    this.controls.minPolarAngle = 0.25;
    this.controls.minDistance = 12;
    this.controls.maxDistance = 52;
    this.controls.target.set(0, 0, 1);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    this.tileGrid = Array.from({ length: GRID_SIZE }, () =>
      Array.from({ length: GRID_SIZE }, () => ({
        type: "ground" as TileType,
        tower: null,
        mesh: null,
      }))
    );

    this.waypoints = PATH_CORNERS.map(([gx, gz]) => {
      const p = gridToWorld(gx, gz);
      return new THREE.Vector3(p.x, 0.25, p.z);
    });

    this.hoverIndicator = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.05, 4),
      new THREE.MeshBasicMaterial({
        color: 0x43f0b6,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    this.hoverIndicator.rotation.x = -Math.PI / 2;
    this.hoverIndicator.rotation.z = Math.PI / 4;
    this.hoverIndicator.position.y = 0.14;
    this.hoverIndicator.visible = false;
    this.scene.add(this.hoverIndicator);

    this.paperGeo = new THREE.BufferGeometry();
    this.wispGeo = new THREE.BufferGeometry();

    this.setupLighting();
    this.setupBoardAndProps();
    this.setupAmbientParticles();
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.emitHud();
    this.callbacks.onToast("陰門已開，請點擊古道兩側空地佈置中式傀儡防禦！");
    this.tick();
  }

  private setupLighting(): void {
    const hemiLight = new THREE.HemisphereLight(0x4b7972, 0x090f0e, 0.75);
    this.scene.add(hemiLight);

    this.moonLight = new THREE.DirectionalLight(0x9bc9d6, 0.95);
    this.moonLight.position.set(-18, 32, -14);
    this.moonLight.castShadow = !this.isSoftwareGl;
    this.moonLight.shadow.mapSize.set(1024, 1024);
    this.moonLight.shadow.bias = -0.0005;
    this.moonLight.shadow.normalBias = 0.02;
    this.moonLight.shadow.camera.near = 5;
    this.moonLight.shadow.camera.far = 85;
    const d = 24;
    this.moonLight.shadow.camera.left = -d;
    this.moonLight.shadow.camera.right = d;
    this.moonLight.shadow.camera.top = d;
    this.moonLight.shadow.camera.bottom = -d;
    this.scene.add(this.moonLight);

    const rimLight = new THREE.DirectionalLight(0x3a6b60, 0.45);
    rimLight.position.set(18, 14, 18);
    this.scene.add(rimLight);

    // 血月天體（平時隱藏，血月當空時於夜空浮現）
    this.bloodMoonMat = new THREE.MeshBasicMaterial({
      color: 0xff2b3a,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    this.bloodMoonMesh = new THREE.Mesh(new THREE.SphereGeometry(4.2, 24, 24), this.bloodMoonMat);
    this.bloodMoonMesh.position.set(-22, 27, -34);
    this.scene.add(this.bloodMoonMesh);

    const ghostLightPos: Array<[number, number, number]> = [
      [-13, 2.2, -13],
      [13, 2.2, -10],
      [-13, 2.2, 6],
      [3, 2.2, 13],
    ];
    ghostLightPos.forEach(([x, y, z], idx) => {
      const pl = new THREE.PointLight(0x36f5b0, 1.35, 16);
      pl.position.set(x, y, z);
      this.scene.add(pl);
      this.ghostLights.push({ light: pl, phase: idx * 1.7 });
    });
  }

  private setupBoardAndProps(): void {
    for (let i = 0; i < PATH_CORNERS.length - 1; i++) {
      const [x1, z1] = PATH_CORNERS[i];
      const [x2, z2] = PATH_CORNERS[i + 1];
      const dx = Math.sign(x2 - x1);
      const dz = Math.sign(z2 - z1);
      let cx = x1;
      let cz = z1;
      while (true) {
        this.tileGrid[cz][cx].type = "path";
        if (cx === x2 && cz === z2) break;
        cx += dx;
        cz += dz;
      }
    }
    this.tileGrid[1][1].type = "start";
    this.tileGrid[12][12].type = "end";

    for (let gz = 0; gz < GRID_SIZE; gz++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        if (this.tileGrid[gz][gx].type === "ground") {
          if (gx === 0 || gx === GRID_SIZE - 1 || gz === 0 || gz === GRID_SIZE - 1) {
            this.tileGrid[gz][gx].type = "prop";
          }
        }
      }
    }

    const groundBase = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 160),
      new THREE.MeshStandardMaterial({ color: 0x050a09, roughness: 1 })
    );
    groundBase.rotation.x = -Math.PI / 2;
    groundBase.position.y = -0.18;
    groundBase.receiveShadow = true;
    this.scene.add(groundBase);

    const pathMat = new THREE.MeshStandardMaterial({
      map: this.textures.bluestone,
      color: 0x627d7d,
      roughness: 0.78,
      metalness: 0.08,
    });
    const soilMat = new THREE.MeshStandardMaterial({
      map: this.textures.graveSoil,
      color: 0x42544f,
      roughness: 0.95,
    });
    const propSoilMat = new THREE.MeshStandardMaterial({
      color: 0x161f1d,
      roughness: 0.98,
    });

    const tileGeo = new THREE.BoxGeometry(TILE_SIZE * 0.96, 0.3, TILE_SIZE * 0.96);
    const pathTileGeo = new THREE.BoxGeometry(TILE_SIZE * 0.98, 0.36, TILE_SIZE * 0.98);

    for (let gz = 0; gz < GRID_SIZE; gz++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const cell = this.tileGrid[gz][gx];
        const pos = gridToWorld(gx, gz);
        const isPath = cell.type === "path" || cell.type === "start" || cell.type === "end";
        const mat = isPath ? pathMat : cell.type === "prop" ? propSoilMat : soilMat;

        const mesh = new THREE.Mesh(isPath ? pathTileGeo : tileGeo, mat);
        mesh.position.set(pos.x, isPath ? -0.02 : -0.06, pos.z);
        mesh.receiveShadow = true;
        mesh.userData = { gx, gz };
        this.scene.add(mesh);
        cell.mesh = mesh;

        if (cell.type === "ground") {
          this.interactiveTiles.push(mesh);
        } else if (cell.type === "prop") {
          if ((gx + gz) % 3 === 0) {
            this.scene.add(createDeadTree(pos.x, pos.z, 0.85 + Math.random() * 0.45));
          } else if ((gx * 3 + gz) % 4 === 0) {
            this.scene.add(createTombstone(pos.x, pos.z));
          }
        }
      }
    }

    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const dist = 21 + (i % 3) * 3.5;
      this.scene.add(
        createDeadTree(Math.cos(ang) * dist, Math.sin(ang) * dist, 1.1 + (i % 4) * 0.25)
      );
    }

    const startP = gridToWorld(1, 1);
    this.scene.add(createGhostGate(startP.x, startP.z));

    const endP = gridToWorld(12, 12);
    this.altarVisual = createJudgeAltar(endP.x, endP.z, this.textures);
    this.scene.add(this.altarVisual.altar);
  }

  private setupAmbientParticles(): void {
    const PAPER_COUNT = 300;
    const paperPos = new Float32Array(PAPER_COUNT * 3);
    for (let i = 0; i < PAPER_COUNT; i++) {
      paperPos[i * 3] = (Math.random() - 0.5) * 44;
      paperPos[i * 3 + 1] = Math.random() * 18 + 0.5;
      paperPos[i * 3 + 2] = (Math.random() - 0.5) * 44;
      this.paperMeta.push({
        vy: 0.7 + Math.random() * 0.9,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 1.2 + Math.random() * 1.5,
      });
    }
    this.paperGeo.setAttribute("position", new THREE.BufferAttribute(paperPos, 3));
    const paperPoints = new THREE.Points(
      this.paperGeo,
      new THREE.PointsMaterial({
        map: this.textures.jossPaper,
        size: 0.65,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      })
    );
    this.scene.add(paperPoints);

    const WISP_COUNT = 300;
    const wispPos = new Float32Array(WISP_COUNT * 3);
    for (let i = 0; i < WISP_COUNT; i++) {
      wispPos[i * 3] = (Math.random() - 0.5) * 42;
      wispPos[i * 3 + 1] = 0.4 + Math.random() * 6.5;
      wispPos[i * 3 + 2] = (Math.random() - 0.5) * 42;
      this.wispMeta.push({
        baseY: wispPos[i * 3 + 1],
        phase: Math.random() * Math.PI * 2,
        speed: 0.9 + Math.random() * 1.4,
      });
    }
    this.wispGeo.setAttribute("position", new THREE.BufferAttribute(wispPos, 3));
    const wispPoints = new THREE.Points(
      this.wispGeo,
      new THREE.PointsMaterial({
        map: this.textures.wispGlow,
        size: 0.85,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.scene.add(wispPoints);
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.sound.init();
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.buildType) {
      this.hoverIndicator.visible = false;
      return;
    }
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const hits = this.raycaster.intersectObjects(this.interactiveTiles, false);
    if (hits.length > 0) {
      const { gx, gz } = hits[0].object.userData as { gx: number; gz: number };
      const cell = this.tileGrid[gz][gx];
      if (!cell.tower) {
        const p = gridToWorld(gx, gz);
        this.hoverIndicator.position.set(p.x, 0.14, p.z);
        this.hoverIndicator.visible = true;
        return;
      }
    }
    this.hoverIndicator.visible = false;
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (this.gameOver || this.victory) return;
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 6) return;

    if (e.button === 2) {
      this.buildType = null;
      this.selectedTower = null;
      this.hoverIndicator.visible = false;
      this.refreshSelectionVisuals();
      this.emitHud();
      return;
    }

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const towerRoots = this.towers.map((t) => t.visual.root);
    const tHits = this.raycaster.intersectObjects(towerRoots, true);
    if (tHits.length > 0) {
      let obj: THREE.Object3D = tHits[0].object;
      while (obj.parent && !towerRoots.includes(obj as THREE.Group)) {
        obj = obj.parent;
      }
      const clickedTower = this.towers.find((t) => t.visual.root === obj);
      if (clickedTower) {
        this.buildType = null;
        this.hoverIndicator.visible = false;

        if (this.selectedTower === clickedTower) {
          this.selectedTower = null;
          this.sound.playWoodenFish();
        } else if (
          this.selectedTower &&
          this.selectedTower.type === clickedTower.type &&
          this.selectedTower.star === clickedTower.star &&
          clickedTower.star < 3
        ) {
          this.mergeTowers(this.selectedTower, clickedTower);
        } else {
          this.selectedTower = clickedTower;
          this.sound.playWoodenFish();
        }
        this.refreshSelectionVisuals();
        this.emitHud();
        return;
      }
    }

    if (this.buildType) {
      const gHits = this.raycaster.intersectObjects(this.interactiveTiles, false);
      if (gHits.length > 0) {
        const { gx, gz } = gHits[0].object.userData as { gx: number; gz: number };
        const cell = this.tileGrid[gz][gx];
        if (!cell.tower) {
          this.placeTower(gx, gz, this.buildType);
          return;
        }
      }
    }

    if (this.selectedTower) {
      this.selectedTower = null;
      this.refreshSelectionVisuals();
      this.emitHud();
    }
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    this.callbacks.onWebglError("WebGL 繪圖裝置暫時中斷，正在等待恢復。");
  };

  private onContextRestored = (): void => {
    this.contextLost = false;
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener("pointerdown", this.onPointerDown);
    dom.addEventListener("pointermove", this.onPointerMove);
    dom.addEventListener("pointerup", this.onPointerUp);
    dom.addEventListener("contextmenu", this.onContextMenu);
    dom.addEventListener("webglcontextlost", this.onContextLost);
    dom.addEventListener("webglcontextrestored", this.onContextRestored);
    window.addEventListener("resize", this.onResize);
  }

  /* ========================================================================
     Public Controls API
  ======================================================================== */
  public selectBuildType(type: TowerType | null): void {
    this.sound.init();
    this.sound.playWoodenFish();
    this.buildType = this.buildType === type ? null : type;
    if (this.buildType) {
      this.selectedTower = null;
    } else {
      this.hoverIndicator.visible = false;
    }
    this.refreshSelectionVisuals();
    this.emitHud();
  }

  public deselectAll(): void {
    this.buildType = null;
    this.selectedTower = null;
    this.hoverIndicator.visible = false;
    this.refreshSelectionVisuals();
    this.emitHud();
  }

  public sellSelectedTower(): void {
    if (!this.selectedTower) return;
    const tower = this.selectedTower;
    const cfg = TOWER_CONFIG[tower.type];
    const refund = Math.round(cfg.cost * tower.star * 0.7);
    this.soulfire += refund;
    this.tileGrid[tower.gz][tower.gx].tower = null;
    this.scene.remove(tower.visual.root);
    const idx = this.towers.indexOf(tower);
    if (idx !== -1) this.towers.splice(idx, 1);

    this.sound.playWoodenFish();
    this.spawnBurstParticles(tower.pos, 0xffd700, 10, 2.0, 2.0);
    this.selectedTower = null;
    this.refreshSelectionVisuals();
    this.emitHud();
  }

  public upgradeTalent(id: TalentId): void {
    if (this.gameOver || this.victory) return;
    if (this.waveActive) {
      this.callbacks.onToast("僅可於波次間隙消耗魂火修煉天賦！", true);
      return;
    }
    const def = TALENT_TREE[id];
    const rank = this.talents[id];
    if (rank >= def.maxRank) return;
    if (!isTalentUnlocked(def, this.talents)) {
      this.callbacks.onToast("尚未解鎖前置天賦！", true);
      return;
    }
    const cost = getTalentUpgradeCost(def, rank);
    if (this.soulfire < cost) {
      this.callbacks.onToast("魂火不足，無法修煉此陰司秘法！", true);
      return;
    }

    this.sound.init();
    this.soulfire -= cost;
    this.talents = { ...this.talents, [id]: rank + 1 };
    this.ultMaxCooldown = Math.max(10, 24 - this.talents.chenghuang_edict * 4);
    this.ultCooldown = Math.min(this.ultCooldown, this.ultMaxCooldown);

    this.sound.playMergeChime(rank + 1 >= 3 ? 3 : 2);
    if (this.altarVisual) {
      this.spawnBurstParticles(this.altarVisual.altar.position, 0xffd700, 18, 3.2, 4.0);
    }
    this.callbacks.onToast(`天賦進階：【${def.name}】提升至 Lv.${rank + 1}！`);
    this.emitHud();
  }

  public toggleSpeed(): void {
    this.sound.init();
    this.sound.playWoodenFish();
    this.speedMult = this.speedMult === 1 ? 2 : 1;
    this.emitHud();
  }

  public triggerNextWave(): void {
    this.sound.init();
    this.sound.playWoodenFish();
    this.startNextWave();
  }

  public castJudgeUltimate(): void {
    if (this.ultCooldown > 0 || this.gameOver || this.victory) return;
    this.sound.init();
    this.sound.playThunderJudgment();
    this.ultCooldown = this.ultMaxCooldown;
    this.shakeTime = 0.75;
    this.shakeIntensity = 0.65;
    this.judgeCastTimer = 1.6;

    const edictMult = 1 + this.talents.chenghuang_edict * 0.35;
    this.callbacks.onToast("城隍敕令開！生死簿判 · 五雷天誅降臨！", true);

    for (let i = 0; i < 24; i++) {
      const rx = (Math.random() - 0.5) * 26;
      const rz = (Math.random() - 0.5) * 26;
      this.spawnThunderPillar(rx, rz);
    }

    this.enemies.forEach((e) => {
      if (e.dead) return;
      this.spawnThunderPillar(e.pos.x, e.pos.z);
      e.stunTimer = Math.max(e.stunTimer, 3.0);
      if (e.type === "ghost" && e.hp <= e.maxHp * 0.55) {
        this.damageEnemy(e, e.hp + 999);
      } else {
        this.damageEnemy(e, Math.round((e.type === "ghost" ? 130 : 280) * edictMult));
      }
    });

    this.emitHud();
  }

  public restartGame(): void {
    this.sound.init();
    this.sound.playWoodenFish();

    this.towers.forEach((t) => {
      this.tileGrid[t.gz][t.gx].tower = null;
      this.scene.remove(t.visual.root);
    });
    this.towers = [];

    this.enemies.forEach((e) => this.scene.remove(e.visual.group));
    this.enemies = [];

    this.projectiles.forEach((p) => this.scene.remove(p.mesh));
    this.projectiles = [];

    this.hp = 20;
    this.soulfire = 200;
    this.wave = 1;
    this.endless = false;
    this.gameOver = false;
    this.victory = false;
    this.buildType = null;
    this.selectedTower = null;
    this.talents = { ...INITIAL_TALENTS };
    this.ultMaxCooldown = 24;
    this.ultCooldown = 0;
    this.waveActive = false;
    this.wavePrepTimer = 5.5;
    this.spawnQueue = [];
    this.weather = "clear";
    this.weatherRemaining = 0;
    this.weatherDuration = 0;
    this.nextWeatherIn = 18;
    this.hoverIndicator.visible = false;
    this.emitHud();
    this.callbacks.onToast("重新佈陣！請護衛城隍判官祭壇！");
  }

  public startEndlessMode(): void {
    this.sound.init();
    this.sound.playWoodenFish();
    this.victory = false;
    this.endless = true;
    this.wave += 1;
    this.waveActive = false;
    this.wavePrepTimer = 4.0;
    this.emitHud();
    this.callbacks.onToast("進入無盡百鬼夜行！", true);
  }

  /* ========================================================================
     Weather Event Manager
  ======================================================================== */
  private triggerNextWeatherOmen(): void {
    const nextOmen: "thick_mist" | "blood_moon" =
      this.lastWeatherOmen === "blood_moon" ? "thick_mist" : "blood_moon";
    this.lastWeatherOmen = nextOmen;

    const cfg = WEATHER_CONFIG[nextOmen];
    this.weather = nextOmen;
    this.weatherDuration = cfg.duration;
    this.weatherRemaining = cfg.duration;

    if (nextOmen === "thick_mist") {
      this.callbacks.onToast("陰霧驟起！濃霧瀰漫古道，傀儡射程縮減 20%！", true);
    } else {
      this.callbacks.onToast("血月當空！百鬼受陰煞刺激，移動速度提升 30%！", true);
      this.sound.playSuonaAlert(false);
    }
    this.emitHud();
  }

  private updateWeatherSystem(rawDt: number, dt: number): boolean {
    let changed = false;

    if (!this.gameOver && !this.victory) {
      if (this.weather === "clear") {
        if (this.waveActive) {
          const prevSec = Math.ceil(this.nextWeatherIn);
          this.nextWeatherIn -= dt;
          if (Math.ceil(this.nextWeatherIn) !== prevSec) {
            changed = true;
          }
          if (this.nextWeatherIn <= 0) {
            this.triggerNextWeatherOmen();
            changed = false;
          }
        }
      } else {
        const prevSec = Math.ceil(this.weatherRemaining);
        this.weatherRemaining -= dt;
        if (Math.ceil(this.weatherRemaining) !== prevSec) {
          changed = true;
        }
        if (this.weatherRemaining <= 0) {
          this.weather = "clear";
          this.weatherRemaining = 0;
          this.weatherDuration = 0;
          this.nextWeatherIn = 22;
          this.callbacks.onToast("天象異變消散，恢復陰雲常夜。");
          changed = true;
        }
      }
    }

    // 平滑轉換 3D 場景霧氣、天色、月光與血月天體
    let targetDensity = 0.025;
    let targetMoonIntensity = 0.95;
    let targetBloodOpacity = 0;

    if (this.weather === "thick_mist") {
      _targetFogColor.setHex(0x1a2d2b);
      _targetBgColor.setHex(0x0c1716);
      _targetMoonColor.setHex(0x7d9e9b);
      targetDensity = 0.056;
      targetMoonIntensity = 0.62;
    } else if (this.weather === "blood_moon") {
      _targetFogColor.setHex(0x28090d);
      _targetBgColor.setHex(0x150406);
      _targetMoonColor.setHex(0xff5260);
      targetDensity = 0.032;
      targetMoonIntensity = 1.25;
      targetBloodOpacity = 0.92;
    } else {
      _targetFogColor.setHex(0x0a1f1c);
      _targetBgColor.setHex(0x061210);
      _targetMoonColor.setHex(0x9bc9d6);
    }

    const dampFactor = 1 - Math.exp(-2.2 * rawDt);
    this.fog.density = THREE.MathUtils.damp(this.fog.density, targetDensity, 2.4, rawDt);
    this.fog.color.lerp(_targetFogColor, dampFactor);
    this.bgColor.lerp(_targetBgColor, dampFactor);
    this.moonLight.color.lerp(_targetMoonColor, dampFactor);
    this.moonLight.intensity = THREE.MathUtils.damp(
      this.moonLight.intensity,
      targetMoonIntensity,
      2.4,
      rawDt
    );
    this.bloodMoonMat.opacity = THREE.MathUtils.damp(
      this.bloodMoonMat.opacity,
      targetBloodOpacity,
      2.4,
      rawDt
    );

    return changed;
  }

  /* ========================================================================
     Internal Gameplay Logic
  ======================================================================== */
  private placeTower(gx: number, gz: number, type: TowerType): void {
    const cell = this.tileGrid[gz][gx];
    const cfg = TOWER_CONFIG[type];
    if (!cell || cell.type !== "ground" || cell.tower) return;
    if (this.soulfire < cfg.cost) {
      this.callbacks.onToast("魂火不足，無法召喚傀儡！", true);
      return;
    }

    this.soulfire -= cfg.cost;
    const pos = gridToWorld(gx, gz);
    const visual = buildTowerMeshGroup(type, 1, this.textures);
    visual.root.position.set(pos.x, 0.08, pos.z);
    this.scene.add(visual.root);

    const tower: TowerEntity = {
      id: Math.random().toString(36).slice(2),
      type,
      star: 1,
      gx,
      gz,
      pos: new THREE.Vector3(pos.x, 0.1, pos.z),
      visual,
      cdTimer: type === "bagua" ? 2.5 : 0.2,
      suppressTimer: 0,
      bounceTime: 0.42,
    };

    cell.tower = tower;
    this.towers.push(tower);
    this.sound.playWoodenFish();
    this.spawnBurstParticles(tower.pos, 0x43f0b6, 12, 2.2, 2.2);

    this.selectedTower = tower;
    this.refreshSelectionVisuals();
    this.emitHud();
  }

  private mergeTowers(sourceTower: TowerEntity, targetTower: TowerEntity): void {
    if (sourceTower === targetTower) return;
    if (sourceTower.type !== targetTower.type || sourceTower.star !== targetTower.star) return;
    if (targetTower.star >= 3) return;

    this.tileGrid[sourceTower.gz][sourceTower.gx].tower = null;
    this.scene.remove(sourceTower.visual.root);
    const idx = this.towers.indexOf(sourceTower);
    if (idx !== -1) this.towers.splice(idx, 1);

    targetTower.star += 1;
    this.scene.remove(targetTower.visual.root);
    targetTower.visual = buildTowerMeshGroup(targetTower.type, targetTower.star, this.textures);
    targetTower.visual.root.position.set(targetTower.pos.x, 0.08, targetTower.pos.z);
    targetTower.bounceTime = 0.55;
    this.scene.add(targetTower.visual.root);

    this.spawnMergePillar(targetTower.pos, targetTower.star);
    this.sound.playMergeChime(targetTower.star);

    const cfg = TOWER_CONFIG[targetTower.type];
    if (targetTower.star === 2) {
      this.callbacks.onToast(`融合成功！【${cfg.name}】晉升為 ★★ 銀甲護法！`);
    } else {
      this.callbacks.onToast(`神格降臨！【${cfg.name}】進化為 ★★★ 金甲神將！`, true);
    }

    this.selectedTower = targetTower;
    this.refreshSelectionVisuals();
    this.emitHud();
  }

  private refreshSelectionVisuals(): void {
    this.towers.forEach((t) => {
      t.visual.taijiHalo.visible = false;
      t.visual.selectRing.visible = false;
    });

    const sel = this.selectedTower;
    if (!sel) return;

    sel.visual.selectRing.visible = true;
    if (sel.star < 3) {
      this.towers.forEach((other) => {
        if (other !== sel && other.type === sel.type && other.star === sel.star) {
          other.visual.taijiHalo.visible = true;
        }
      });
    }
  }

  private startNextWave(): void {
    if (this.waveActive || this.gameOver || this.victory) return;
    this.waveActive = true;
    this.spawnQueue = [];

    const waveIdx = this.wave - 1;
    let groups;
    if (waveIdx < WAVES.length) {
      groups = WAVES[waveIdx];
    } else {
      const scale = 1 + (this.wave - WAVES.length) * 0.45;
      groups = [
        { type: "ghost" as const, count: 18 + this.wave, interval: 0.42, hpMult: 3.0 * scale },
        { type: "bride" as const, count: 3, interval: 2.5, hpMult: 2.2 * scale },
        { type: "oxboss" as const, count: 2, interval: 4.0, hpMult: 2.0 * scale },
      ];
    }

    let hasBride = false;
    let hasBoss = false;
    groups.forEach((grp) => {
      if (grp.type === "bride") hasBride = true;
      if (grp.type === "oxboss") hasBoss = true;
      for (let i = 0; i < grp.count; i++) {
        this.spawnQueue.push({
          type: grp.type,
          delay: i === 0 ? 0.35 : grp.interval,
          hpMult: grp.hpMult,
        });
      }
    });

    this.spawnTimer = 0.2;

    if (hasBoss) {
      this.callbacks.onToast("陰風怒號！地獄魔鬼領主帶領清朝殭屍群逼近！", true);
      this.sound.playSuonaAlert(true);
    } else if (hasBride) {
      this.callbacks.onToast("嗩吶鳴響！紅衣鬼新娘花轎抬入古道！", true);
      this.sound.playSuonaAlert(false);
    } else {
      this.callbacks.onToast(`第 ${this.wave} 波清朝殭屍夜行啟程！`);
    }

    this.emitHud();
  }

  private spawnEnemy(type: EnemyType, hpMult = 1): void {
    const baseStats = {
      ghost: { hp: 58, speed: 2.45, reward: 12, dmg: 1 },
      bride: { hp: 460, speed: 1.55, reward: 55, dmg: 3 },
      oxboss: { hp: 1350, speed: 1.25, reward: 140, dmg: 6 },
    }[type];

    const visual = createEnemyModel(type, this.textures);
    const startPos = this.waypoints[0].clone();
    visual.group.position.copy(startPos);
    this.scene.add(visual.group);

    const maxHp = Math.round(baseStats.hp * hpMult);
    this.enemies.push({
      type,
      hp: maxHp,
      maxHp,
      baseSpeed: baseStats.speed,
      reward: baseStats.reward,
      altarDmg: baseStats.dmg,
      wpIndex: 1,
      pos: startPos,
      visual,
      slowTimer: 0,
      stunTimer: 0,
      bossSkillTimer: 4.5,
      bobPhase: Math.random() * Math.PI * 2,
      dead: false,
    });
  }

  private damageEnemy(enemy: EnemyEntity, amount: number): void {
    if (enemy.dead) return;
    enemy.hp -= amount;
    if (enemy.hp <= 0) {
      enemy.dead = true;
      const emberBonus = Math.round(enemy.reward * (1 + this.talents.ember_brazier * 0.2));
      this.soulfire += emberBonus;
      this.spawnBurstParticles(
        enemy.pos,
        enemy.type === "bride" ? 0xff4757 : 0x43f0b6,
        14,
        3.0,
        3.0
      );
      this.scene.remove(enemy.visual.group);
      this.emitHud();
    } else {
      const ratio = Math.max(0, enemy.hp / enemy.maxHp);
      enemy.visual.hpFill.scale.x = ratio;
      enemy.visual.hpFill.position.x = -(1 - ratio) * 0.62;
    }
  }

  private spawnRingVfx(pos: THREE.Vector3, maxRadius: number, colorHex: number, duration = 0.55): void {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.72, 32),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, 0.25, pos.z);
    this.scene.add(mesh);

    this.vfxList.push({ type: "ring", mesh, age: 0, duration, maxRadius });
  }

  private spawnBurstParticles(
    pos: THREE.Vector3,
    colorHex: number,
    count = 16,
    speed = 3.5,
    upward = 2.5
  ): void {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        this.sparkGeo,
        new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 1,
          blending: THREE.AdditiveBlending,
        })
      );
      m.position.set(pos.x, pos.y + 0.5, pos.z);
      this.scene.add(m);
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.8) * speed;
      this.vfxList.push({
        type: "spark",
        mesh: m,
        vel: new THREE.Vector3(Math.cos(ang) * spd, upward * (0.5 + Math.random()), Math.sin(ang) * spd),
        age: 0,
        duration: 0.5 + Math.random() * 0.35,
      });
    }
  }

  private spawnMergePillar(pos: THREE.Vector3, star: number): void {
    const color = star >= 3 ? 0xffd700 : 0xd0e8ff;
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 1.1, 14, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    pillar.position.set(pos.x, 7, pos.z);
    this.scene.add(pillar);
    this.vfxList.push({ type: "pillar", mesh: pillar, age: 0, duration: 0.95 });

    this.spawnRingVfx(pos, 4.2, color, 0.75);
    this.spawnBurstParticles(pos, color, 32, 4.8, 5.2);
  }

  private spawnThunderPillar(x: number, z: number): void {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.65, 22, 10),
      new THREE.MeshBasicMaterial({
        color: 0xffe066,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    beam.position.set(x, 11, z);
    this.scene.add(beam);
    this.vfxList.push({ type: "pillar", mesh: beam, age: 0, duration: 0.7 });
    _vec3A.set(x, 0, z);
    this.spawnRingVfx(_vec3A, 2.8, 0xffd147, 0.55);
  }

  private emitHud(): void {
    let selectedInfo: SelectedTowerInfo | null = null;
    if (this.selectedTower) {
      const sel = this.selectedTower;
      const cfg = TOWER_CONFIG[sel.type];
      const stats = computeTowerStats(sel.type, sel.star, this.talents, this.weather);
      let mergeCount = 0;
      if (sel.star < 3) {
        this.towers.forEach((other) => {
          if (other !== sel && other.type === sel.type && other.star === sel.star) {
            mergeCount++;
          }
        });
      }
      selectedInfo = {
        id: sel.id,
        type: sel.type,
        name: cfg.name,
        star: sel.star,
        starTitle: STAR_TITLES[sel.star] ?? "",
        damage: stats.damage,
        range: stats.range,
        cooldown: stats.cooldown,
        income: stats.income,
        mergeCount,
        refund: Math.round(cfg.cost * sel.star * 0.7),
      };
    }

    this.callbacks.onHudChange({
      hp: this.hp,
      maxHp: this.maxHp,
      soulfire: Math.floor(this.soulfire),
      wave: this.wave,
      maxWaves: this.maxWaves,
      endless: this.endless,
      gameOver: this.gameOver,
      victory: this.victory,
      speedMult: this.speedMult,
      buildType: this.buildType,
      ultCooldown: this.ultCooldown,
      ultMaxCooldown: this.ultMaxCooldown,
      waveActive: this.waveActive,
      wavePrepTimer: this.wavePrepTimer,
      selectedTower: selectedInfo,
      talents: { ...this.talents },
      weather: this.weather,
      weatherRemaining: this.weatherRemaining,
      weatherDuration: this.weatherDuration,
      nextWeatherIn: this.nextWeatherIn,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== "function") {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  /** 給暫停功能判斷：遊戲結束或勝利後不能暫停 */
  public isFinished(): boolean {
    return this.gameOver || this.victory;
  }

  private tick = (): void => {
    if (this.disposed) return;

    const rawDt = Math.min(this.clock.getDelta(), 0.05);
    const dt = rawDt * this.speedMult;
    // 暫停中只畫面（鏡頭仍可轉動），不推進戰局
    const paused = gamePause.isPaused();
    if (!paused) {
      this.elapsedTotal += rawDt;
      this.stepSimulation(rawDt, dt);
    }
    this.controls.update();

    let appliedShake = false;
    if (this.shakeTime > 0 && !paused) {
      this.shakeTime -= rawDt;
      const mag = this.shakeTime > 0 ? this.shakeIntensity : 0;
      _shakeVec.set(
        (Math.random() - 0.5) * mag,
        (Math.random() - 0.5) * mag,
        (Math.random() - 0.5) * mag
      );
      this.camera.position.add(_shakeVec);
      appliedShake = true;
    }

    if (!this.contextLost) {
      this.renderer.render(this.scene, this.camera);
    }

    if (appliedShake) {
      this.camera.position.sub(_shakeVec);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private stepSimulation(rawDt: number, dt: number): void {
    let hudDirty = this.updateWeatherSystem(rawDt, dt);

    for (let i = 0; i < this.ghostLights.length; i++) {
      const gl = this.ghostLights[i];
      gl.light.intensity = 1.15 + Math.sin(this.elapsedTotal * 3.8 + gl.phase) * 0.35;
    }

    if (this.altarVisual) {
      this.altarVisual.altarRing.rotation.z = this.elapsedTotal * 0.45;
      if (this.judgeCastTimer > 0) {
        this.judgeCastTimer = Math.max(0, this.judgeCastTimer - rawDt);
        this.altarVisual.judgeGroup.position.y =
          0.92 + Math.sin((this.judgeCastTimer / 1.6) * Math.PI) * 0.9;
        this.altarVisual.judgeBrush.rotation.x =
          -0.9 * Math.sin((this.judgeCastTimer / 1.6) * Math.PI);
      } else {
        this.altarVisual.judgeGroup.position.y = 0.92 + Math.sin(this.elapsedTotal * 2) * 0.06;
        this.altarVisual.judgeBrush.rotation.x = Math.sin(this.elapsedTotal * 1.5) * 0.1;
      }
    }

    const pArr = this.paperGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < this.paperMeta.length; i++) {
      const m = this.paperMeta[i];
      pArr[i * 3 + 1] -= m.vy * rawDt;
      pArr[i * 3] += Math.sin(this.elapsedTotal * m.swaySpeed + m.swayPhase) * 0.45 * rawDt;
      if (pArr[i * 3 + 1] < 0.1) {
        pArr[i * 3 + 1] = 17 + Math.random() * 4;
        pArr[i * 3] = (Math.random() - 0.5) * 44;
        pArr[i * 3 + 2] = (Math.random() - 0.5) * 44;
      }
    }
    this.paperGeo.attributes.position.needsUpdate = true;

    const wArr = this.wispGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < this.wispMeta.length; i++) {
      const m = this.wispMeta[i];
      wArr[i * 3 + 1] = m.baseY + Math.sin(this.elapsedTotal * m.speed + m.phase) * 0.65;
      wArr[i * 3] += Math.cos(this.elapsedTotal * 0.6 + m.phase) * 0.18 * rawDt;
    }
    this.wispGeo.attributes.position.needsUpdate = true;

    if (!this.gameOver && !this.victory) {
      if (this.ultCooldown > 0) {
        const prevSec = Math.ceil(this.ultCooldown);
        this.ultCooldown = Math.max(0, this.ultCooldown - dt);
        if (Math.ceil(this.ultCooldown) !== prevSec || this.ultCooldown === 0) {
          hudDirty = true;
        }
      }

      if (!this.waveActive) {
        const prevSec = Math.ceil(this.wavePrepTimer);
        this.wavePrepTimer -= dt;
        if (Math.ceil(this.wavePrepTimer) !== prevSec) {
          hudDirty = true;
        }
        if (this.wavePrepTimer <= 0) {
          this.startNextWave();
          hudDirty = false;
        }
      } else {
        if (this.spawnQueue.length > 0) {
          this.spawnTimer -= dt;
          if (this.spawnTimer <= 0) {
            const next = this.spawnQueue.shift()!;
            this.spawnEnemy(next.type, next.hpMult);
            this.spawnTimer = this.spawnQueue.length > 0 ? this.spawnQueue[0].delay : 0;
          }
        } else if (this.enemies.length === 0) {
          this.waveActive = false;
          if (!this.endless && this.wave >= this.maxWaves) {
            this.victory = true;
            this.sound.playMergeChime(3);
            hudDirty = true;
          } else {
            this.wave += 1;
            this.wavePrepTimer = 8.0;
            this.soulfire += 35;
            this.callbacks.onToast("成功抵禦本波鬼潮！獲得 +35 魂火，可於波次間隙修煉陰司天賦！");
            hudDirty = true;
          }
        }
      }

      for (let i = 0; i < this.towers.length; i++) {
        const tower = this.towers[i];
        if (tower.bounceTime > 0) {
          tower.bounceTime = Math.max(0, tower.bounceTime - rawDt);
          const t = 1 - tower.bounceTime / 0.45;
          const s = tower.star === 3 ? 1.5 : tower.star === 2 ? 1.25 : 1.0;
          const elastic = t < 1 ? 1 + Math.sin(t * Math.PI) * 0.25 : 1;
          tower.visual.root.scale.setScalar(s * elastic);
        }

        if (tower.visual.taijiHalo.visible) {
          tower.visual.taijiHalo.rotation.z += rawDt * 1.4;
          const pulse = 1 + Math.sin(this.elapsedTotal * 5) * 0.08;
          tower.visual.taijiHalo.scale.set(pulse, pulse, 1);
        }
        if (tower.visual.haloRing) {
          tower.visual.haloRing.rotation.y += rawDt * 2.2;
          tower.visual.haloRing.rotation.x = Math.sin(this.elapsedTotal * 1.8) * 0.25;
        }
        if (tower.visual.spinPart) {
          tower.visual.spinPart.rotation.y += rawDt * 1.8;
        }
        if (tower.visual.swayPart) {
          tower.visual.swayPart.rotation.z = Math.sin(this.elapsedTotal * 3.2) * 0.14;
        }

        if (tower.suppressTimer > 0) {
          tower.suppressTimer -= dt;
          continue;
        }

        tower.cdTimer -= dt;
        if (tower.cdTimer > 0) continue;

        const stats = computeTowerStats(tower.type, tower.star, this.talents, this.weather);

        if (tower.type === "bagua") {
          tower.cdTimer = stats.cooldown;
          this.soulfire += stats.income;
          this.sound.playLightFx("coin");
          this.spawnBurstParticles(tower.pos, 0xffd700, 10 + tower.star * 4, 2.2, 4.2);
          if (tower.star === 3) {
            this.spawnRingVfx(tower.pos, stats.range, 0xffd700, 0.5);
            this.enemies.forEach((e) => {
              if (!e.dead && e.pos.distanceTo(tower.pos) <= stats.range) {
                this.damageEnemy(e, stats.damage * 2);
              }
            });
          }
          hudDirty = true;
          continue;
        }

        let target: EnemyEntity | null = null;
        let bestProgress = -1;
        for (let k = 0; k < this.enemies.length; k++) {
          const e = this.enemies[k];
          if (e.dead) continue;
          const d = e.pos.distanceTo(tower.pos);
          if (d <= stats.range) {
            const prog = e.wpIndex * 100 - e.pos.distanceTo(this.waypoints[e.wpIndex]);
            if (prog > bestProgress) {
              bestProgress = prog;
              target = e;
            }
          }
        }

        if (!target) continue;

        const dx = target.pos.x - tower.pos.x;
        const dz = target.pos.z - tower.pos.z;
        tower.visual.bodyGroup.rotation.y = Math.atan2(dx, dz);
        tower.cdTimer = stats.cooldown;

        if (tower.type === "paperboy") {
          const projMesh = new THREE.Mesh(
            this.projGeo,
            new THREE.MeshBasicMaterial({ color: tower.star === 3 ? 0xffae00 : 0xffe64d })
          );
          projMesh.position.set(tower.pos.x, 1.1, tower.pos.z);
          this.scene.add(projMesh);
          this.projectiles.push({
            mesh: projMesh,
            target,
            speed: 17,
            damage: stats.damage,
            splash: tower.star === 3 ? 2.4 : 0,
          });
        } else if (tower.type === "whitefox") {
          this.spawnRingVfx(tower.pos, stats.range, 0x6ce5ff, 0.6);
          this.spawnBurstParticles(tower.pos, 0x8ef0ff, 10, 3.0, 1.6);
          this.enemies.forEach((e) => {
            if (!e.dead && e.pos.distanceTo(tower.pos) <= stats.range) {
              e.slowTimer = Math.max(e.slowTimer, 2.6);
              this.damageEnemy(e, stats.damage);
            }
          });
        } else if (tower.type === "wuchang") {
          this.sound.playLightFx("slam");
          this.spawnRingVfx(tower.pos, stats.range, tower.star === 3 ? 0xffd700 : 0x3b484a, 0.52);
          this.spawnBurstParticles(tower.pos, tower.star === 3 ? 0xffcc33 : 0x88999c, 14, 3.6, 2.2);
          this.enemies.forEach((e) => {
            if (!e.dead && e.pos.distanceTo(tower.pos) <= stats.range) {
              e.stunTimer = Math.max(e.stunTimer, tower.star === 3 ? 1.25 : 0.85);
              this.damageEnemy(e, stats.damage);
            }
          });
        }
      }

      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        if (!p.target || p.target.dead) {
          this.scene.remove(p.mesh);
          (p.mesh.material as THREE.Material).dispose();
          this.projectiles.splice(i, 1);
          continue;
        }
        _vec3A.set(p.target.pos.x, 1.1, p.target.pos.z);
        _vec3B.copy(_vec3A).sub(p.mesh.position);
        const dist = _vec3B.length();
        if (dist < p.speed * dt + 0.35) {
          this.damageEnemy(p.target, p.damage);
          if (p.splash > 0) {
            this.spawnRingVfx(p.target.pos, p.splash, 0xffd700, 0.38);
            this.enemies.forEach((e) => {
              if (e !== p.target && !e.dead && e.pos.distanceTo(p.target.pos) <= p.splash) {
                this.damageEnemy(e, Math.round(p.damage * 0.6));
              }
            });
          } else {
            this.spawnBurstParticles(p.target.pos, 0xffe45e, 5, 2.0, 1.5);
          }
          this.scene.remove(p.mesh);
          (p.mesh.material as THREE.Material).dispose();
          this.projectiles.splice(i, 1);
        } else {
          _vec3B.normalize();
          p.mesh.position.addScaledVector(_vec3B, p.speed * dt);
          p.mesh.lookAt(_vec3A);
        }
      }

      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.dead) {
          this.enemies.splice(i, 1);
          continue;
        }

        e.visual.hpBar.lookAt(this.camera.position);
        if (e.visual.chainGroup) {
          e.visual.chainGroup.rotation.y += dt * 2.4;
        }

        if (e.stunTimer > 0) {
          e.stunTimer -= dt;
          continue;
        }

        let speed = e.baseSpeed;
        if (e.slowTimer > 0) {
          e.slowTimer -= dt;
          speed *= 0.5;
        }
        if (this.weather === "blood_moon") {
          speed *= 1.3;
        }

        if (e.type === "ghost") {
          const nearBride = this.enemies.some(
            (other) => !other.dead && other.type === "bride" && other.pos.distanceTo(e.pos) <= 5.8
          );
          if (nearBride) speed *= 1.45;
        }

        if (e.type === "oxboss") {
          e.bossSkillTimer -= dt;
          if (e.bossSkillTimer <= 0) {
            e.bossSkillTimer = 5.5;
            this.spawnRingVfx(e.pos, 5.8, 0xff2e2e, 0.65);
            this.spawnBurstParticles(e.pos, 0xff4444, 16, 4.0, 2.5);
            for (let j = this.projectiles.length - 1; j >= 0; j--) {
              if (this.projectiles[j].mesh.position.distanceTo(e.pos) <= 5.5) {
                this.scene.remove(this.projectiles[j].mesh);
                (this.projectiles[j].mesh.material as THREE.Material).dispose();
                this.projectiles.splice(j, 1);
              }
            }
            this.towers.forEach((tw) => {
              if (tw.pos.distanceTo(e.pos) <= 5.5) {
                tw.suppressTimer = 1.1;
              }
            });
          }
        }

        const targetWp = this.waypoints[e.wpIndex];
        _vec3A.copy(targetWp).sub(e.pos);
        _vec3A.y = 0;
        const dist = _vec3A.length();

        if (dist <= speed * dt) {
          e.pos.x = targetWp.x;
          e.pos.z = targetWp.z;
          e.wpIndex++;
          if (e.wpIndex >= this.waypoints.length) {
            this.hp -= e.altarDmg;
            this.shakeTime = 0.35;
            this.shakeIntensity = 0.35;
            this.scene.remove(e.visual.group);
            this.enemies.splice(i, 1);
            hudDirty = true;
            if (this.hp <= 0) {
              this.gameOver = true;
              break;
            }
            continue;
          }
        } else {
          _vec3A.normalize();
          e.pos.addScaledVector(_vec3A, speed * dt);
          e.visual.group.rotation.y = Math.atan2(_vec3A.x, _vec3A.z);
        }

        if (e.type === "ghost") {
          // 清朝殭屍一跳一跳前進動畫
          const hop = Math.pow(Math.abs(Math.sin(this.elapsedTotal * 6.4 + e.bobPhase)), 0.72);
          e.visual.group.position.set(e.pos.x, 0.16 + hop * 0.42, e.pos.z);
          e.visual.group.rotation.x = Math.sin(this.elapsedTotal * 6.4 + e.bobPhase) * 0.08;
        } else {
          const bobAmp = e.type === "bride" ? 0.16 : 0.08;
          const bobFreq = e.type === "bride" ? 8.5 : 4.2;
          e.visual.group.position.set(
            e.pos.x,
            0.2 + Math.abs(Math.sin(this.elapsedTotal * bobFreq + e.bobPhase)) * bobAmp,
            e.pos.z
          );
        }
      }
    }

    for (let i = this.vfxList.length - 1; i >= 0; i--) {
      const v = this.vfxList[i];
      v.age += rawDt;
      const t = v.age / v.duration;
      if (t >= 1) {
        this.scene.remove(v.mesh);
        if (v.mesh.geometry !== this.sparkGeo) {
          v.mesh.geometry.dispose();
        }
        (v.mesh.material as THREE.Material).dispose();
        this.vfxList.splice(i, 1);
        continue;
      }
      if (v.type === "ring") {
        const s = 1 + t * (v.maxRadius ?? 2);
        v.mesh.scale.set(s, s, 1);
        (v.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
      } else if (v.type === "spark" && v.vel) {
        v.mesh.position.addScaledVector(v.vel, rawDt);
        v.vel.y -= 7.5 * rawDt;
        (v.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - t;
      } else if (v.type === "pillar") {
        (v.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
        const s = 1 + t * 0.45;
        v.mesh.scale.set(s, 1, s);
      }
    }

    if (hudDirty) {
      this.emitHud();
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    dom.removeEventListener("pointerdown", this.onPointerDown);
    dom.removeEventListener("pointermove", this.onPointerMove);
    dom.removeEventListener("pointerup", this.onPointerUp);
    dom.removeEventListener("contextmenu", this.onContextMenu);
    dom.removeEventListener("webglcontextlost", this.onContextLost);
    dom.removeEventListener("webglcontextrestored", this.onContextRestored);
    window.removeEventListener("resize", this.onResize);

    this.controls.dispose();
    this.textures.dispose();
    this.envRenderTarget.dispose();
    this.projGeo.dispose();
    this.sparkGeo.dispose();
    this.paperGeo.dispose();
    this.wispGeo.dispose();
    this.renderer.dispose();

    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
