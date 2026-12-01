import * as THREE from 'three';
import { BinauralAudioEngine } from './binauralAudio';
import { HorrorDirector } from './horrorDirector';
import {
  CHAPTER_CARDS,
  DIFFICULTY_CONFIG,
  DIRECTORS_PASS_CODE,
  DIRECTORS_PASS_STORAGE_KEY,
  NOTES,
  normalizeDifficulty,
  SAVE_STORAGE_KEY,
  ZONE_METADATA,
} from './storyData';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import { MUTANT_BODY_RADIUS, MutantNavGrid, NavPoint } from './mutantNav';
import { SurgeryVideoController } from './surgeryVideo';
import {
  ActiveModal,
  ChapterCardData,
  EndingId,
  FloorSurface,
  GameSettings,
  HudSnapshot,
  MutantState,
  OnboardingTipData,
  SaveData,
  VaultClimaxStage,
  ZoneId,
} from './types';
import { VhsRenderPipeline } from './vhsRenderer';
import {
  AabbCollider,
  buildMutantEntity,
  buildStalkerEntity,
  buildZoneWorld,
  BuiltZone,
  HidingLocker,
  SwingingDoor,
  WorldInteractable,
} from './worldBuilder';

const _forwardVec = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _rayCenter = new THREE.Vector2(0, 0);

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onOpenModal: (modal: ActiveModal) => void;
  onContextLost: (lost: boolean) => void;
  onSettingsSync?: (settings: GameSettings) => void;
}

export class GameEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: EngineCallbacks;
  private readonly isSoftwareGl: boolean;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly vhsPipeline: VhsRenderPipeline;
  private readonly textures: ProceduralTextureSet;
  public readonly audio: BinauralAudioEngine;
  private readonly director: HorrorDirector;
  private readonly raycaster = new THREE.Raycaster();

  private readonly camcorderSpot: THREE.SpotLight;
  private readonly camcorderSpillSpot: THREE.SpotLight;
  private readonly camcorderFillLight: THREE.PointLight;
  private readonly heavyTorchSpot: THREE.SpotLight;
  private readonly heavyTorchSpill: THREE.SpotLight;
  private readonly camcorderTarget = new THREE.Object3D();
  private readonly ambientLight: THREE.HemisphereLight;
  private readonly entityGroup: THREE.Group;
  private readonly mutantGroup: THREE.Group;
  private readonly surgeryVideo: SurgeryVideoController;

  private previewLightsBlackout = 1.0;

  private currentZone: BuiltZone | null = null;
  private settings: GameSettings;

  // Player & Runtime State
  private isPlaying = false;
  private isPaused = false;
  private pointerLocked = false;
  private draggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private zoneId: ZoneId = 'reception';
  private playerPos = new THREE.Vector3(0, 1.65, 11.4);
  private yaw = 0;
  private pitch = 0;
  private prevYawForBank = 0;
  private rollBank = 0;
  private bobPhase = 0;
  private stepDistAccum = 0;
  private sprintExhausted = false;
  private sprintFovOffset = 0;

  private battery = 100;
  private sanity = 100;
  private spareCells = 2;
  private batteryReloading = false;
  private batteryReloadTimer = 0;
  private readonly batteryReloadDuration = 2.5;
  private batteryReloadStartPct = 0;
  private preReloadFlashlight = true;
  private preReloadHeavyTorch = false;
  private preReloadNightVision = false;
  private flashlightOn = true;
  private heavyTorchOn = false;
  private nightVisionOn = false;
  private zoomLevel = 1.0;
  private targetZoom = 1.0;
  private stamina = 100;
  private elapsedTapeSeconds = 0;

  private activeLocker: HidingLocker | null = null;
  private lockerSlitBlend = 0;
  private lastSanityWarp = 0;

  private collectedNotes = new Set<string>();
  private inventoryItems = new Set<string>();
  private unlockedDoors = new Set<string>();
  private solvedPuzzles = new Set<string>();
  private visitedChapters = new Set<ZoneId>();
  private breakerState: [boolean, boolean, boolean] = [false, true, false];
  private wardBreakerState: [boolean, boolean, boolean] = [false, false, false];
  private activeLightSwitches = new Set<string>();
  private valveProgress = 0;
  private scaresEndured = 0;
  private escapeActive = false;
  private escapeTimer = 55.0;
  private cctvActivated = false;
  private surgeryPlaybackTimer = 0;
  private vaultDoorGrowlPlayed = false;
  private vaultBreachTriggered = false;
  private vaultBreachWaitingTurn = false;
  private vaultBreachTurnTimer = 0;
  private soundOverloadActive = false;
  private soundOverloadTimer = 10.0;
  private soundOverloadLastWholeSec = 10;
  private soundOverloadDone = false;
  private vaultStage: VaultClimaxStage = 'idle';
  private screenDubProgress = 0;
  private screenAimLocked = false;
  private screenDubTickAccum = 0;
  private vaultBossHp = 4;
  private readonly vaultBossMaxHp = 4;
  private sewerBossHp = 3;
  private readonly sewerBossMaxHp = 3;
  private mutantDead = false;
  private mutantState: MutantState = 'idle';
  private mutantPos = new THREE.Vector3(0, 0, 14);
  private mutantStepTimer = 0;
  private mutantBreathTimer = 1.6;
  private mutantHuntUnlocked = false;
  private mutantVentCooldown = 0;
  private mutantLightExposure = 0;
  private mutantCrawlMaulCooldown = 0;
  private mutantPatrolTarget = new THREE.Vector3(0, 0, 0);
  private mutantRetreatTarget = new THREE.Vector3(0, 0, 0);
  private mutantPatrolPhaseTimer = 0;
  private mutantSubMode:
    | 'patrol'
    | 'investigate_noise'
    | 'investigate_deodorant'
    | 'stalk_scent'
    | 'search_locker' = 'patrol';
  private mutantSearchLocker: HidingLocker | null = null;
  private mutantSearchTimer = 0;
  private readonly mutantNavGrid = new MutantNavGrid();
  private mutantPath: NavPoint[] = [];
  private mutantPathIndex = 0;
  private mutantPathRepathTimer = 0;
  private mutantPathGoalKey = '';
  private mutantStuckProgressTimer = 0;
  private mutantLastProgressPos = new THREE.Vector3();
  private mutantHeadingYaw = 0;
  private mutantAttackPhase: 'none' | 'windup' | 'lunge' | 'recover' = 'none';
  private mutantAttackTimer = 0;
  private mutantAttackTotal = 0;
  private mutantAttackCooldown = 0;
  private mutantLungeDirX = 0;
  private mutantLungeDirZ = 1;
  private mutantLungeHitApplied = false;
  private mutantLungeWallCrash = false;
  private crucifixWardCooldown = 0;
  private noiseImpulses: Array<{ x: number; z: number; radius: number; time: number }> = [];
  private deodorantSprays = 1;
  private scentMaskTimer = 0;
  private scentTrailAccum = 0;
  private playerScentTrail: Array<{ x: number; z: number; time: number; masked: boolean }> = [];
  private deodorantClouds: Array<{
    x: number;
    z: number;
    radius: number;
    remaining: number;
    decalMesh: THREE.Mesh;
  }> = [];
  private deodorantPuffs: Array<{
    mesh: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
    life: number;
    maxLife: number;
  }> = [];
  private readonly deodorantDecalGeo = new THREE.CircleGeometry(0.68, 16);
  private readonly deodorantPuffGeo = new THREE.SphereGeometry(0.11, 6, 5);
  private readonly deodorantSprayGroup = new THREE.Group();
  private elevatorRideActive = false;
  private elevatorRideTimer = 0;
  private elevatorRideDirection: 'up' | 'down' = 'up';
  private elevatorRideTargetZone: ZoneId = 'second_floor';
  private elevatorRideSwapped = false;
  private elevatorGateSoundPlayed = false;
  private elevatorHumSoundPlayed = false;
  private elevatorChimeSoundPlayed = false;
  private subBasementIncidentDone = false;
  private pendingTape05Incident = false;
  private tape05IncidentPhase: 'none' | 'flicker' | 'approach' = 'none';
  private tape05IncidentTimer = 0;
  private lightLockoutTimer = 0;
  private incidentStepTimer = 0;
  private incidentPos = new THREE.Vector3();
  private incidentFlickerMult = 1.0;
  private completed = false;
  private endingId?: EndingId;
  private directorsPass = false;
  private autosaveAccum = 0;

  // Officer Matthew Riverston's .38 Service Revolver (Tactical Stun Weapon)
  private revolverAmmo = 3;
  private readonly revolverMax = 6;
  private revolverReserve = 2;
  private revolverReloading = false;
  private revolverReloadTimer = 0;
  private readonly revolverReloadDuration = 1.45;
  private revolverShotCooldown = 0;
  private muzzleFlashTimer = 0;
  private recoilKick = 0;
  private mutantStunTimer = 0;
  private readonly revolverGroup: THREE.Group;
  private readonly muzzleFlashLight: THREE.PointLight;
  private readonly muzzleFlashMesh: THREE.Mesh;
  private readonly revolverDisposables: Array<{ dispose: () => void }> = [];

  // Narrative & Feedback Overlays
  private prologueActive = false;
  private prologueTimer = 0;
  private prologueCaption: string | null = null;
  private chapterCard: ChapterCardData | null = null;
  private chapterCardTimer = 0;
  private blackoutBanner: string | null = null;
  private blackoutBannerTimer = 0;
  private blackoutFlashTimer = 0;
  private onboardingStep = -1;
  private onboardingStepTimer = 0;

  private activeWhisper: string | null = null;
  private activeWhisperTimer = 0;
  private cutBanner: string | null = null;
  private cutBannerTimer = 0;
  private manualCutTear = 0;
  private hoveredInteractable: WorldInteractable | null = null;

  private keys = new Set<string>();
  private touchMoveF = 0;
  private touchMoveR = 0;
  private touchSprinting = false;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private hudEmitAccum = 0;
  private raycastAccum = 0;
  private frameId = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.settings = {
      ...initialSettings,
      difficulty: normalizeDifficulty(initialSettings.difficulty),
    };
    this.callbacks = callbacks;

    // 1. Software WebGL probe
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.directorsPass = this.loadStoredDirectorsPass();
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060606);
    this.scene.fog = new THREE.FogExp2(0x060606, 0.09);

    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 65);
    this.vhsPipeline = new VhsRenderPipeline(width / height);
    this.textures = createProceduralTextures(
      this.renderer.capabilities.getMaxAnisotropy()
    );

    this.audio = new BinauralAudioEngine();
    this.audio.setMasterVolume(this.settings.masterVolume);
    this.director = new HorrorDirector();

    this.raycaster.layers.set(1);
    this.raycaster.far = 3.2;

    // Lighting rig (0 indoor ambient when unlit; bounded bounce when switched room lights are ON)
    this.ambientLight = new THREE.HemisphereLight(0xe4e8f0, 0x3c3c3c, 0.08);
    this.scene.add(this.ambientLight);

    // High-output halogen camcorder beam: strong long-throw cone + wide bounce spill + crisp close rim
    this.camcorderSpot = new THREE.SpotLight(
      0xfff4e0,
      28.0,
      58,
      Math.PI / 2.85,
      0.72,
      1.18
    );
    this.camcorderSpot.castShadow = !this.isSoftwareGl;
    this.camcorderSpot.shadow.mapSize.set(1024, 1024);
    this.camcorderSpot.shadow.bias = -0.0004;
    this.camcorderSpot.shadow.normalBias = 0.02;
    this.scene.add(this.camcorderSpot);
    this.scene.add(this.camcorderTarget);
    this.camcorderSpot.target = this.camcorderTarget;

    this.camcorderSpillSpot = new THREE.SpotLight(
      0xf0eadc,
      5.4,
      24,
      Math.PI / 1.95,
      0.96,
      1.35
    );
    this.camcorderSpillSpot.castShadow = false;
    this.camcorderSpillSpot.target = this.camcorderTarget;
    this.scene.add(this.camcorderSpillSpot);

    this.camcorderFillLight = new THREE.PointLight(0xfff2dd, 0.95, 5.5, 1.7);
    this.scene.add(this.camcorderFillLight);

    // Recoverable Heavy Searchlight Torch (dedicated Q toggle, long-throw wide flood)
    this.heavyTorchSpot = new THREE.SpotLight(
      0xfff8ec,
      0,
      78,
      Math.PI / 2.25,
      0.65,
      0.92
    );
    this.heavyTorchSpot.castShadow = false;
    this.heavyTorchSpot.target = this.camcorderTarget;
    this.scene.add(this.heavyTorchSpot);

    this.heavyTorchSpill = new THREE.SpotLight(
      0xf4efe4,
      0,
      32,
      Math.PI / 1.75,
      0.94,
      1.15
    );
    this.heavyTorchSpill.castShadow = false;
    this.heavyTorchSpill.target = this.camcorderTarget;
    this.scene.add(this.heavyTorchSpill);

    // Entity silhouette + dedicated 3D Mutant creature
    this.entityGroup = buildStalkerEntity();
    this.entityGroup.visible = false;
    this.scene.add(this.entityGroup);

    this.mutantGroup = buildMutantEntity();
    this.mutantGroup.visible = false;
    this.scene.add(this.mutantGroup);
    this.scene.add(this.deodorantSprayGroup);

    this.surgeryVideo = new SurgeryVideoController(
      this.renderer.capabilities.getMaxAnisotropy()
    );

    const revBuild = this.buildRevolverViewModel();
    this.revolverGroup = revBuild.group;
    this.muzzleFlashLight = revBuild.flashLight;
    this.muzzleFlashMesh = revBuild.flashMesh;
    this.revolverGroup.visible = false;
    this.camera.add(this.revolverGroup);
    this.scene.add(this.camera);

    // Load preview backdrop zone (Main Reception)
    this.loadZone('reception', false);

    this.bindEvents();
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.startLoop();
  }

  private handleBeforeUnload = () => {
    this.saveCheckpoint();
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('beforeunload', this.handleBeforeUnload);
    window.addEventListener('pagehide', this.handleBeforeUnload);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('pointerlockerror', this.handlePointerLockError);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('mousedown', this.handleCanvasMouseDown);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mouseup', this.handleMouseUp);
    canvas.addEventListener('contextmenu', this.handleContextMenu);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private handleContextRestored = () => {
    this.callbacks.onContextLost(false);
  };

  public handleViewportResize(): void {
    this.handleResize();
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.vhsPipeline.updateInternalSize(width / height);
  };

  private handlePointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud();
  };

  private handlePointerLockError = () => {
    this.pointerLocked = false;
    this.emitHud();
  };

  public requestPointerLock(): void {
    const canvas = this.renderer.domElement;
    if (document.pointerLockElement === canvas) return;

    const nav = navigator as unknown as { userActivation?: { isActive: boolean } };
    if (nav.userActivation && !nav.userActivation.isActive) {
      return;
    }

    try {
      const result = canvas.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (result && typeof result.catch === 'function') {
        result.catch(() => {
          // Ignore iframe/gesture pointer lock rejections; drag-to-look remains active
        });
      }
    } catch {
      // Fallback drag-to-look remains active if iframe blocks pointer lock
    }
  }

  public exitPointerLock(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore exit errors
    }
  }

  private handleCanvasMouseDown = (e: MouseEvent) => {
    if (!this.isPlaying || this.isPaused) return;
    this.audio.resume();

    if (this.prologueActive) {
      this.skipPrologue();
      return;
    }

    if (e.button === 2) {
      this.targetZoom = this.targetZoom > 1.3 ? 1.0 : 2.2;
      this.audio.playUiSound('click');
      return;
    }

    if (this.elevatorRideActive) {
      return;
    }

    if (e.button === 0) {
      if (!this.pointerLocked) {
        this.requestPointerLock();
        this.draggingLook = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      }
      if (this.activeLocker) {
        this.exitLocker();
        return;
      }
      if (this.hoveredInteractable) {
        this.interactWith(this.hoveredInteractable);
      }
    }
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (!this.isPlaying || this.isPaused || this.prologueActive || this.elevatorRideActive) return;
    const sens = 0.0021 * this.settings.mouseSensitivity;
    let dx = 0;
    let dy = 0;
    if (this.pointerLocked) {
      dx = e.movementX;
      dy = e.movementY;
    } else if (this.draggingLook) {
      dx = e.clientX - this.lastPointerX;
      dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      dx *= 1.15;
      dy *= 1.15;
    } else {
      return;
    }

    if (this.activeLocker) {
      const baseYaw = this.activeLocker.lookYaw;
      this.yaw = THREE.MathUtils.clamp(this.yaw - dx * sens, baseYaw - 0.45, baseYaw + 0.45);
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens, -0.32, 0.32);
    } else {
      this.yaw -= dx * sens;
      this.pitch = THREE.MathUtils.clamp(
        this.pitch - dy * sens,
        -Math.PI * 0.43,
        Math.PI * 0.43
      );
    }
  };

  private handleMouseUp = () => {
    this.draggingLook = false;
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (!this.isPlaying) return;
    this.keys.add(e.code);

    if (e.code === 'Escape') {
      if (this.elevatorRideActive) return;
      if (!this.isPaused) {
        this.setPaused(true);
        this.callbacks.onOpenModal({ type: 'pause' });
      }
      return;
    }

    if (this.prologueActive) {
      if (e.code === 'Space' || e.code === 'KeyE') {
        e.preventDefault();
        this.skipPrologue();
      }
      return;
    }

    if (this.elevatorRideActive) return;

    if (e.code === 'KeyJ') {
      e.preventDefault();
      if (!this.isPaused) {
        this.setPaused(true);
        this.callbacks.onOpenModal({ type: 'archive' });
      }
      return;
    }

    if (this.isPaused) return;

    if (e.code === 'KeyF') {
      this.toggleFlashlight();
    } else if (e.code === 'KeyQ') {
      this.toggleHeavyTorch();
    } else if (e.code === 'KeyN') {
      this.toggleNightVision();
    } else if (e.code === 'KeyZ') {
      this.toggleZoom();
    } else if (e.code === 'KeyR') {
      this.reloadBatteryCell();
    } else if (e.code === 'KeyG') {
      this.fireRevolver();
    } else if (e.code === 'KeyX') {
      this.reloadRevolver();
    } else if (e.code === 'KeyC') {
      this.sprayDeodorant();
    } else if (e.code === 'KeyE' || e.code === 'Space') {
      this.triggerPrimaryInteract();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  public setTouchMove(moveRight: number, moveForward: number, sprinting: boolean): void {
    this.touchMoveR = THREE.MathUtils.clamp(moveRight, -1, 1);
    this.touchMoveF = THREE.MathUtils.clamp(moveForward, -1, 1);
    this.touchSprinting = sprinting;
  }

  public applyTouchLookDelta(dx: number, dy: number): void {
    if (!this.isPlaying || this.isPaused || this.prologueActive) return;
    this.audio.resume();
    const sens = 0.0036 * this.settings.mouseSensitivity;
    if (this.activeLocker) {
      const baseYaw = this.activeLocker.lookYaw;
      this.yaw = THREE.MathUtils.clamp(this.yaw - dx * sens, baseYaw - 0.45, baseYaw + 0.45);
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens, -0.32, 0.32);
    } else {
      this.yaw -= dx * sens;
      this.pitch = THREE.MathUtils.clamp(
        this.pitch - dy * sens,
        -Math.PI * 0.43,
        Math.PI * 0.43
      );
    }
  }

  public toggleFlashlight(): void {
    if (!this.isPlaying || this.isPaused) return;
    if (this.batteryReloading) {
      this.audio.playUiSound('locked');
      this.showWhisper('Swapping battery cell — wait a moment.');
      this.emitHud();
      return;
    }
    if (this.tape05IncidentPhase === 'flicker' || this.lightLockoutTimer > 0) {
      this.flashlightOn = false;
      this.audio.playUiSound('locked');
      this.showWhisper('Camcorder optics overloaded — wait a moment.');
      this.emitHud();
      return;
    }
    if (this.directorsPass || this.battery > 0) {
      this.flashlightOn = !this.flashlightOn;
      this.audio.playUiSound('flashlight_toggle');
      this.saveCheckpoint();
    } else {
      this.flashlightOn = false;
      this.audio.playUiSound('locked');
      this.showWhisper('Battery depleted. Reload a spare cell.');
    }
    this.emitHud();
  }

  public toggleHeavyTorch(): void {
    if (!this.isPlaying || this.isPaused) return;
    if (!this.directorsPass && !this.inventoryItems.has('item_heavy_torch')) {
      this.audio.playUiSound('locked');
      this.showWhisper('Find the Heavy Searchlight Torch in the Detention Supply Cage first.');
      this.emitHud();
      return;
    }
    if (this.batteryReloading) {
      this.audio.playUiSound('locked');
      this.showWhisper('Swapping battery cell — wait a moment.');
      this.emitHud();
      return;
    }
    if (this.tape05IncidentPhase === 'flicker' || this.lightLockoutTimer > 0) {
      this.heavyTorchOn = false;
      this.audio.playUiSound('locked');
      this.showWhisper('Camcorder optics overloaded — wait a moment.');
      this.emitHud();
      return;
    }
    if (this.directorsPass || this.battery > 0) {
      this.heavyTorchOn = !this.heavyTorchOn;
      this.audio.playUiSound('flashlight_toggle');
      this.saveCheckpoint();
    } else {
      this.heavyTorchOn = false;
      this.audio.playUiSound('locked');
      this.showWhisper('Battery depleted. Reload a spare cell.');
    }
    this.emitHud();
  }

  private isIrUnlocked(): boolean {
    return true;
  }

  public toggleNightVision(): void {
    if (!this.isPlaying || this.isPaused) return;
    if (!this.isIrUnlocked()) {
      this.nightVisionOn = false;
      this.syncNvVisibility();
      this.audio.playUiSound('locked');
      this.showWhisper('IR Night Vision locked — enter the sanatorium first.');
      this.emitHud();
      return;
    }
    if (this.batteryReloading) {
      this.audio.playUiSound('locked');
      this.showWhisper('Swapping battery cell — wait a moment.');
      this.emitHud();
      return;
    }
    if (this.tape05IncidentPhase === 'flicker' || this.lightLockoutTimer > 0) {
      this.nightVisionOn = false;
      this.syncNvVisibility();
      this.audio.playUiSound('locked');
      this.showWhisper('Camcorder optics overloaded — wait a moment.');
      this.emitHud();
      return;
    }
    if (this.directorsPass || this.battery > 0) {
      this.nightVisionOn = !this.nightVisionOn;
      this.audio.playUiSound('nv_toggle');
      this.syncNvVisibility();
      this.saveCheckpoint();
    } else {
      this.nightVisionOn = false;
      this.audio.playUiSound('locked');
      this.showWhisper('Battery depleted. Reload a spare cell.');
    }
    this.emitHud();
  }

  public toggleZoom(): void {
    if (!this.isPlaying || this.isPaused) return;
    this.targetZoom = this.targetZoom > 1.3 ? 1.0 : 2.2;
    this.audio.playUiSound('click');
    this.emitHud();
  }

  private buildRevolverViewModel(): {
    group: THREE.Group;
    flashLight: THREE.PointLight;
    flashMesh: THREE.Mesh;
  } {
    const group = new THREE.Group();
    group.position.set(0.24, -0.22, -0.44);
    group.rotation.set(0, 0.08, 0);

    const gunSteelMat = new THREE.MeshStandardMaterial({
      color: 0x3b3e42,
      roughness: 0.38,
      metalness: 0.85,
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x1d1e20,
      roughness: 0.45,
      metalness: 0.8,
    });
    const walnutMat = new THREE.MeshStandardMaterial({
      color: 0x3a2314,
      roughness: 0.78,
      metalness: 0.06,
    });
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xfff3d4,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    this.revolverDisposables.push(gunSteelMat, darkMetalMat, walnutMat, flashMat);

    const addPart = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
      this.revolverDisposables.push(geo);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz);
      group.add(mesh);
      return mesh;
    };

    // Frame & top strap
    addPart(new THREE.BoxGeometry(0.032, 0.044, 0.115), gunSteelMat, 0, 0.015, -0.02);
    // Snub barrel + underlug
    addPart(new THREE.CylinderGeometry(0.011, 0.012, 0.115, 10), gunSteelMat, 0, 0.028, -0.125, Math.PI / 2, 0, 0);
    addPart(new THREE.BoxGeometry(0.016, 0.015, 0.095), darkMetalMat, 0, 0.015, -0.118);
    // Front blade sight
    addPart(new THREE.BoxGeometry(0.004, 0.01, 0.012), darkMetalMat, 0, 0.042, -0.172);
    // Fluted .38 cylinder
    addPart(new THREE.CylinderGeometry(0.022, 0.022, 0.046, 12), darkMetalMat, 0, 0.02, -0.038, Math.PI / 2, 0, 0);
    // Spur hammer
    addPart(new THREE.BoxGeometry(0.009, 0.018, 0.018), darkMetalMat, 0, 0.04, 0.032, -0.45, 0, 0);
    // Trigger guard & trigger
    addPart(new THREE.TorusGeometry(0.016, 0.0035, 6, 12), darkMetalMat, 0, -0.014, -0.015, 0, Math.PI / 2, 0);
    // Checkered walnut revolver grip
    addPart(new THREE.BoxGeometry(0.028, 0.092, 0.044), walnutMat, 0, -0.044, 0.04, 0.34, 0, 0);

    const flashGeo = new THREE.OctahedronGeometry(0.048, 0);
    this.revolverDisposables.push(flashGeo);
    const flashMesh = new THREE.Mesh(flashGeo, flashMat);
    flashMesh.position.set(0, 0.032, -0.205);
    flashMesh.scale.set(1.0, 1.0, 1.8);
    flashMesh.visible = false;
    group.add(flashMesh);

    const flashLight = new THREE.PointLight(0xffebc8, 0, 14, 1.5);
    flashLight.position.set(0, 0.04, -0.22);
    group.add(flashLight);

    return { group, flashLight, flashMesh };
  }

  private hasWallOcclusion(targetX: number, targetZ: number): boolean {
    if (!this.currentZone) return false;
    const x0 = this.playerPos.x;
    const z0 = this.playerPos.z;
    const dx = targetX - x0;
    const dz = targetZ - z0;
    for (const col of this.currentZone.colliders) {
      if (!col.active) continue;
      let tmin = 0.05;
      let tmax = 0.94;
      if (Math.abs(dx) < 1e-6) {
        if (x0 < col.minX || x0 > col.maxX) continue;
      } else {
        const inv = 1 / dx;
        let t1 = (col.minX - x0) * inv;
        let t2 = (col.maxX - x0) * inv;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      }
      if (Math.abs(dz) < 1e-6) {
        if (z0 < col.minZ || z0 > col.maxZ) continue;
      } else {
        const inv = 1 / dz;
        let t1 = (col.minZ - z0) * inv;
        let t2 = (col.maxZ - z0) * inv;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      }
      if (tmin <= tmax) return true;
    }
    return false;
  }

  public fireRevolver(): void {
    if (
      !this.isPlaying ||
      this.isPaused ||
      this.prologueActive ||
      this.elevatorRideActive
    ) {
      return;
    }
    this.audio.resume();
    if (this.activeLocker) {
      this.showWhisper('Cannot fire service revolver inside a steel locker.');
      return;
    }
    if (this.revolverReloading || this.batteryReloading) {
      return;
    }
    if (this.revolverShotCooldown > 0) {
      return;
    }
    if (this.directorsPass && this.revolverAmmo <= 0) {
      this.revolverAmmo = this.revolverMax;
    }
    if (this.revolverAmmo <= 0) {
      this.audio.playUiSound('revolver_empty');
      this.revolverShotCooldown = 0.28;
      this.showWhisper(
        this.revolverReserve > 0
          ? 'Cylinder empty — press X to reload .38 Special rounds.'
          : 'No .38 Special rounds left! Search desks and lockers for ammo.'
      );
      this.emitHud();
      return;
    }

    if (this.directorsPass) {
      this.revolverAmmo = this.revolverMax;
      this.revolverReserve = Math.max(99, this.revolverReserve);
    } else {
      this.revolverAmmo -= 1;
    }
    this.revolverShotCooldown = 0.42;
    this.muzzleFlashTimer = 0.075;
    this.recoilKick = 1.0;
    this.manualCutTear = Math.max(this.manualCutTear, 0.24);
    if (!this.settings.reducedFlash) {
      this.pitch = Math.min(Math.PI * 0.43, this.pitch + 0.032);
    }
    this.audio.playUiSound('revolver_shot');
    this.emitNoiseImpulse(this.playerPos.x, this.playerPos.z, 22.0);

    this.camera.getWorldDirection(_forwardVec);
    let hitTarget = false;

    // 1. Check Stalker / Scripted Sub-Basement Apparition
    if (this.entityGroup.visible) {
      const tx = this.entityGroup.position.x;
      const ty = 1.18;
      const tz = this.entityGroup.position.z;
      const vx = tx - this.camera.position.x;
      const vy = ty - this.camera.position.y;
      const vz = tz - this.camera.position.z;
      const dist = Math.hypot(vx, vy, vz);
      if (dist > 0.2 && dist <= 22 && !this.hasWallOcclusion(tx, tz)) {
        const dot = (vx * _forwardVec.x + vy * _forwardVec.y + vz * _forwardVec.z) / dist;
        if (dot >= 0.89) {
          if (this.tape05IncidentPhase === 'approach') {
            this.tape05IncidentPhase = 'none';
            this.tape05IncidentTimer = 0;
            this.subBasementIncidentDone = true;
            this.entityGroup.visible = false;
            this.sanity = Math.min(100, this.sanity + 6);
            this.audio.playUiSound('mutant_stun');
            this.showWhisper('.38 round shattered the apparition in the flooded dark!');
            hitTarget = true;
          } else if (this.director.stunStalker(this.entityGroup, 20)) {
            this.sanity = Math.min(100, this.sanity + 6);
            this.audio.playUiSound('mutant_stun');
            this.showWhisper('.38 round drove the silhouette back into the dark!');
            hitTarget = true;
          }
        }
      }
    }

    // 2. Check Weakened Crawling Mutant OR Two-Stage Climax Mutant (Vault / Sewer)
    if (
      !hitTarget &&
      this.mutantGroup.visible &&
      (this.mutantState === 'crawling_stalker' ||
        this.mutantState === 'vault_boss' ||
        this.mutantState === 'sewer_boss')
    ) {
      const tx = this.mutantPos.x;
      const ty = this.mutantState === 'crawling_stalker' ? 0.42 : 0.56;
      const tz = this.mutantPos.z;
      const vx = tx - this.camera.position.x;
      const vy = ty - this.camera.position.y;
      const vz = tz - this.camera.position.z;
      const dist = Math.hypot(vx, vy, vz);
      if (dist > 0.2 && dist <= 26 && !this.hasWallOcclusion(tx, tz)) {
        const dot = (vx * _forwardVec.x + vy * _forwardVec.y + vz * _forwardVec.z) / dist;
        if (dot >= 0.84) {
          if (this.mutantState === 'crawling_stalker') {
            this.mutantState = 'fleeing_vent';
            this.mutantAttackPhase = 'none';
            this.mutantAttackTimer = 0;
            this.mutantPath = [];
            this.mutantPathRepathTimer = 0;
            this.mutantRetreatTarget.copy(this.pickDarkIndoorPoint(11.0, 17.0));
            this.mutantPatrolPhaseTimer = 4.2;
            this.mutantLightExposure = 0;
            this.sanity = Math.min(100, this.sanity + 5);
            this.audio.playUiSound('mutant_stun');
            this.audio.playSpatialCue('mutant_light_hiss', {
              x: this.mutantPos.x,
              y: 0.4,
              z: this.mutantPos.z,
            });
            this.showWhisper('.38 round wounded the crawling mutant — it fled toward the dark vents!');
            hitTarget = true;
          } else if (this.mutantState === 'vault_boss') {
            this.vaultBossHp = Math.max(0, this.vaultBossHp - 1);
            this.mutantStunTimer = 0.9;
            this.mutantAttackPhase = 'none';
            this.mutantAttackTimer = 0;
            this.mutantAttackCooldown = 1.4;
            this.mutantPath = [];
            const pushX = this.mutantPos.x - this.playerPos.x;
            const pushZ = this.mutantPos.z - this.playerPos.z;
            const pushLen = Math.hypot(pushX, pushZ) || 1;
            const nx = this.mutantPos.x + (pushX / pushLen) * 0.55;
            const nz = this.mutantPos.z + (pushZ / pushLen) * 0.55;
            if (!this.mutantNavGrid.hasOverlap(nx, nz)) {
              this.mutantPos.x = nx;
              this.mutantPos.z = nz;
            }
            if (this.vaultBossHp > 0) {
              this.audio.playUiSound('mutant_stun');
              this.audio.playSpatialCue('mutant_light_hiss', {
                x: this.mutantPos.x,
                y: 0.45,
                z: this.mutantPos.z,
              });
              this.showWhisper(
                `.38 round tore into Subject #408! Keep firing (${this.vaultBossHp} hits left)!`
              );
            } else {
              this.vaultStage = 'cleared';
              this.soundOverloadDone = true;
              this.vaultBreachWaitingTurn = false;
              const hasCrowbar = this.directorsPass || this.inventoryItems.has('item_crowbar');
              const hasSewerMap = this.directorsPass || this.collectedNotes.has('note_10');
              if (hasCrowbar && hasSewerMap) {
                this.unlockedDoors.add('door_vault_to_sewer');
              }
              this.mutantState = 'fleeing_vent';
              this.mutantAttackPhase = 'none';
              this.mutantPath = [];
              this.mutantPathRepathTimer = 0;
              this.mutantRetreatTarget.set(0, 0, 17.5);
              this.mutantPatrolPhaseTimer = 2.4;
              this.sanity = Math.min(100, this.sanity + 10);
              this.audio.playUiSound('mutant_scream');
              this.surgeryVideo.update(true, this.surgeryPlaybackTimer, false, true);
              if (this.currentZone?.vaultAnteDoor) {
                const door = this.currentZone.vaultAnteDoor;
                door.locked = false;
                door.isOpen = true;
                door.targetAngle = 1.55;
                door.collider.active = false;
                door.interactable.subLabel = 'Exit to Flooded Sub-Basement';
                this.mutantNavGrid.syncDynamicState(true);
              }
              const sewerDoor = this.currentZone?.interactables.find(
                (i) => i.id === 'door_vault_to_sewer'
              );
              if (sewerDoor) {
                const ready = hasCrowbar && hasSewerMap;
                sewerDoor.label = ready
                  ? 'Storm Sewer Service Hatch'
                  : 'Storm Sewer Service Hatch [Locked]';
                sewerDoor.subLabel = ready
                  ? 'Descend into Underground Sewer Culvert'
                  : !hasCrowbar && !hasSewerMap
                    ? 'Requires Crowbar & Sewer Map (SE Sub-Basement)'
                    : !hasCrowbar
                      ? 'Requires Heavy Steel Crowbar (SE Sub-Basement)'
                      : 'Requires Storm Sewer Outfall Map (SE Sub-Basement)';
              }
              this.showWhisper(
                hasCrowbar && hasSewerMap
                  ? 'Subject #408 shrieked and fled wounded toward the storm drains! Pry open the East Storm Sewer Service Hatch!'
                  : 'Subject #408 shrieked and fled wounded! Fetch the Crowbar & Sewer Map from SE Sub-Basement, then open the East Storm Sewer Hatch!'
              );
            }
            hitTarget = true;
          } else if (this.mutantState === 'sewer_boss') {
            this.sewerBossHp = Math.max(0, this.sewerBossHp - 1);
            this.mutantStunTimer = 0.8;
            this.mutantAttackPhase = 'none';
            this.mutantAttackTimer = 0;
            this.mutantAttackCooldown = 1.3;
            this.mutantPath = [];
            const pushX = this.mutantPos.x - this.playerPos.x;
            const pushZ = this.mutantPos.z - this.playerPos.z;
            const pushLen = Math.hypot(pushX, pushZ) || 1;
            const nx = this.mutantPos.x + (pushX / pushLen) * 0.55;
            const nz = this.mutantPos.z + (pushZ / pushLen) * 0.55;
            if (!this.mutantNavGrid.hasOverlap(nx, nz)) {
              this.mutantPos.x = nx;
              this.mutantPos.z = nz;
            }
            if (this.sewerBossHp > 0) {
              this.audio.playUiSound('mutant_stun');
              this.audio.playSpatialCue('mutant_light_hiss', {
                x: this.mutantPos.x,
                y: 0.45,
                z: this.mutantPos.z,
              });
              this.showWhisper(
                `Hit! Wounded Subject #408 staggered in the storm culvert (${this.sewerBossHp} left)!`
              );
            } else {
              this.mutantState = 'dead';
              this.mutantDead = true;
              this.mutantStunTimer = 0;
              this.mutantAttackPhase = 'none';
              this.manualCutTear = 0.9;
              this.sanity = Math.min(100, this.sanity + 18);
              this.audio.playSpatialCue('mutant_death_shriek', {
                x: this.mutantPos.x,
                y: 0.45,
                z: this.mutantPos.z,
              });
              this.showWhisper(
                'Subject #408 collapsed into the flooded sewer with a final shriek! Climb the south ladder!'
              );
            }
            hitTarget = true;
          }
        }
      }
    }

    if (!hitTarget && this.revolverAmmo === 0 && this.revolverReserve > 0) {
      this.showWhisper('Cylinder empty — press X to reload.');
    } else if (
      !hitTarget &&
      this.revolverAmmo === 0 &&
      this.revolverReserve === 0 &&
      (this.mutantState === 'vault_boss' || this.mutantState === 'sewer_boss')
    ) {
      this.showWhisper(
        this.zoneId === 'sewer'
          ? 'Out of .38 rounds! Grab the spare pouch on the West Storm Curb near the tunnel entrance!'
          : 'Out of .38 rounds! Grab spare ammo on the East CCTV Desk or Ante-Chamber crate!'
      );
    }

    this.saveCheckpoint();
    this.emitHud();
  }

  public reloadRevolver(): void {
    if (
      !this.isPlaying ||
      this.isPaused ||
      this.prologueActive ||
      this.elevatorRideActive
    ) {
      return;
    }
    this.audio.resume();
    if (this.revolverReloading || this.batteryReloading) return;
    if (this.directorsPass) {
      this.revolverAmmo = this.revolverMax;
      this.revolverReserve = Math.max(99, this.revolverReserve);
      this.showWhisper('Director’s Pass active: unlimited .38 Special rounds.');
      this.emitHud();
      return;
    }
    if (this.revolverAmmo >= this.revolverMax) {
      this.showWhisper('.38 cylinder is already full.');
      return;
    }
    if (this.revolverReserve <= 0) {
      this.audio.playUiSound('revolver_empty');
      this.showWhisper('No spare .38 Special rounds.');
      return;
    }
    this.revolverReloading = true;
    this.revolverReloadTimer = 0;
    this.audio.playUiSound('revolver_reload');
    this.showWhisper('Reloading .38 Service Revolver...');
    this.emitHud();
  }

  public triggerPrimaryInteract(): void {
    if (!this.isPlaying || this.isPaused) return;
    this.audio.resume();
    if (this.prologueActive) {
      this.skipPrologue(false);
      return;
    }
    if (this.activeLocker) {
      this.exitLocker();
    } else if (this.hoveredInteractable) {
      this.interactWith(this.hoveredInteractable);
    }
  }

  public skipPrologue(fromUserGesture = true): void {
    if (!this.prologueActive) return;
    this.prologueActive = false;
    this.prologueCaption = null;
    this.pitch = 0;
    this.onboardingStep = 0;
    this.onboardingStepTimer = 9.0;
    this.triggerChapterCard('reception');
    this.showWhisper(
      'Main Reception, Aug 3 1986. Search the reception desk & Isolation wing for keys and clues.'
    );
    if (fromUserGesture) {
      this.requestPointerLock();
    }
    this.emitHud();
  }

  public dismissOnboardingTip(): void {
    this.onboardingStep = -1;
    this.onboardingStepTimer = 0;
    this.emitHud();
  }

  public nextOnboardingTip(): void {
    if (this.onboardingStep < 0) return;
    if (this.onboardingStep >= 2) {
      this.onboardingStep = -1;
      this.onboardingStepTimer = 0;
    } else {
      this.onboardingStep += 1;
      this.onboardingStepTimer = 9.5;
    }
    this.emitHud();
  }

  private triggerChapterCard(zoneId: ZoneId): void {
    if (
      !this.mutantHuntUnlocked &&
      (zoneId === 'cells' || zoneId === 'hydrotherapy' || zoneId === 'basement')
    ) {
      this.unlockMutantHunt();
    }
    if (this.visitedChapters.has(zoneId)) return;
    this.visitedChapters.add(zoneId);
    this.chapterCard = CHAPTER_CARDS[zoneId];
    this.chapterCardTimer = 3.6;
    this.audio.playUiSound('chapter_sting');
    this.emitHud();
  }

  private unlockMutantHunt(): void {
    if (this.mutantHuntUnlocked) return;
    this.mutantHuntUnlocked = true;
    if (
      !this.directorsPass &&
      !this.cctvActivated &&
      !this.soundOverloadDone &&
      this.isCrawlerIndoorZone(this.zoneId) &&
      this.mutantState === 'idle'
    ) {
      this.mutantState = 'vent_hidden';
      this.mutantVentCooldown = 6.0;
    }
  }

  private loadStoredDirectorsPass(): boolean {
    try {
      const raw = localStorage.getItem(DIRECTORS_PASS_STORAGE_KEY);
      return raw === 'true' || raw === '1';
    } catch {
      return false;
    }
  }

  public isDirectorsPassActive(): boolean {
    return this.directorsPass;
  }

  private grantDirectorsPassAccess(): void {
    for (const note of NOTES) {
      this.collectedNotes.add(note.id);
    }
    const allGearIds = [
      'item_brass_key',
      'item_hydro_card',
      'item_yard_key',
      'item_heavy_torch',
      'item_relay_fuse',
      'item_crucifix',
      'item_vault_card',
      'item_infirmary_key',
      'item_second_floor_hydro_card',
      'item_attic_ladder',
      'item_crowbar',
    ];
    for (const itemId of allGearIds) {
      this.inventoryItems.add(itemId);
    }
    const allDoorIds = [
      'door_infirmary',
      'door_nurses_station',
      'swing_cells_armory',
      'door_infirmary_to_hydro',
      'door_infirmary_to_second_floor',
      'elevator_second_floor',
      'hidden_lab_bookshelf',
      'second_floor_attic_hatch',
      'door_basement_lift',
      'door_basement_to_vault',
      'door_vault_to_sewer',
      'swing_secret_sewer',
    ];
    for (const doorId of allDoorIds) {
      this.unlockedDoors.add(doorId);
    }
    this.solvedPuzzles.add('ward_breaker');
    this.solvedPuzzles.add('hydro_breaker');
    this.solvedPuzzles.add('basement_valves');
    this.wardBreakerState = [true, true, false];
    this.breakerState = [true, false, true];
    this.valveProgress = 3;
    this.revolverAmmo = this.revolverMax;
    this.revolverReserve = Math.max(99, this.revolverReserve);
    this.spareCells = Math.max(9, this.spareCells);
    this.stamina = 100;
    this.sprintExhausted = false;
    this.syncCurrentZoneForDirectorsPass();
  }

  private syncCurrentZoneForDirectorsPass(): void {
    const zone = this.currentZone;
    if (!zone) return;

    const collectibleKinds = new Set([
      'note',
      'item',
      'battery',
      'ammo',
      'deodorant',
    ]);
    for (const item of zone.interactables) {
      if (collectibleKinds.has(item.kind) && !item.collected) {
        item.collected = true;
        item.mesh.visible = false;
        item.hitBox.layers.disableAll();
      }
    }

    for (const door of zone.swingingDoors) {
      if (door.locked) {
        door.locked = false;
        door.interactable.label = door.interactable.label
          .replace(' [Locked]', '')
          .replace(' [Welded]', '');
        door.interactable.subLabel = door.isOpen ? 'Close Door' : 'Open Door';
      }
    }

    if (this.zoneId === 'reception') {
      if (zone.elevatorGateCollider) {
        zone.elevatorGateCollider.active = false;
      }
      if (zone.elevatorGateMesh && zone.elevatorGateOpenPos) {
        zone.elevatorGateMesh.position.copy(zone.elevatorGateOpenPos);
        zone.elevatorGateMesh.scale.x = zone.elevatorGateOpenScaleX ?? 0.14;
      }
      const elev = zone.interactables.find((i) => i.id === 'elevator_reception_to_second_floor');
      if (elev) {
        elev.label = 'Service Elevator (Floor 1)';
        elev.subLabel = 'Ride Up to Second Floor (Offices, Wards & Lab)';
      }
      this.setElevatorIndicatorDisplay(1, false);
    }

    if (this.zoneId === 'second_floor') {
      zone.secretLabBookshelfOpen = true;
      zone.secretLabBookshelfTargetZ = -10.35;
      if (zone.secretLabBookshelfCollider) {
        zone.secretLabBookshelfCollider.active = false;
      }
      if (zone.placedAtticLadder) {
        zone.placedAtticLadder.visible = true;
      }
      const atticHatch = zone.interactables.find((i) => i.id === 'door_second_floor_to_attic');
      if (atticHatch) {
        atticHatch.label = 'Climb Into Concealed Attic';
        atticHatch.subLabel = 'Ascend to Concealed Rafters & Clock Loft Attic';
      }
      const sw = zone.interactables.find((i) => i.id === 'switch_hidden_lab_bookshelf');
      if (sw) {
        sw.mesh.rotation.z = 0.48;
        sw.label = 'Sliding Bookcase Open';
        sw.subLabel = 'Hidden Secret Laboratory exposed';
      }
    }

    if (zone.boilerValves) {
      for (const bv of zone.boilerValves) {
        bv.targetRotX = Math.PI * 1.5;
      }
    }

    for (const sw of zone.lightSwitches) {
      if (sw.requiresBreakerId === 'ward_breaker') {
        sw.interactable.subLabel = sw.isOn ? 'Turn Lights OFF' : 'Turn Lights ON';
      }
    }

    const portalLabels: Record<string, { label: string; subLabel: string }> = {
      door_reception_to_infirmary: {
        label: 'St. Jude Large Infirmary Door',
        subLabel: 'Enter St. Jude Large Infirmary',
      },
      door_infirmary_to_hydro: {
        label: 'Hydrotherapy Wing Airlock',
        subLabel: 'Enter Hydrotherapy & Observation Wing',
      },
      door_hydro_to_basement: {
        label: 'Sub-Basement Service Lift',
        subLabel: 'Descend to Flooded Sub-Basement',
      },
      door_basement_to_vault: {
        label: 'CCTV Room Hatch',
        subLabel: 'Descend to CCTV Security Room',
      },
      door_vault_to_sewer: {
        label: 'Storm Sewer Service Hatch',
        subLabel: 'Descend into Underground Sewer Culvert',
      },
      puzzle_ward_breaker: {
        label: 'St. Jude Ward Breaker Box',
        subLabel: 'Ward Lights Energized',
      },
      puzzle_hydro_breaker: {
        label: 'Service Lift Breaker Cabinet',
        subLabel: 'Lift Relay Energized',
      },
      keypad_basement_lift: {
        label: 'Service Lift Override Keypad',
        subLabel: 'Unlocked (0408)',
      },
      valve_b: { label: 'Valve B (North Boiler) [Open]', subLabel: 'Boiler Manifold Bled' },
      valve_c: { label: 'Valve C (East Sump) [Open]', subLabel: 'Boiler Manifold Bled' },
      valve_a: { label: 'Valve A (South Trunk) [Open]', subLabel: 'Boiler Manifold Bled' },
    };

    for (const item of zone.interactables) {
      const patch = portalLabels[item.id];
      if (patch) {
        item.label = patch.label;
        item.subLabel = patch.subLabel;
      }
    }

    this.mutantNavGrid.syncDynamicState(true);
    this.mutantPathRepathTimer = 0;
  }

  public directorWarpToZone(zoneId: ZoneId): void {
    if (!this.directorsPass || !this.isPlaying) return;
    this.audio.resume();
    if (this.activeLocker) {
      this.activeLocker.collider.active = true;
      this.activeLocker = null;
    }
    this.elevatorRideActive = false;
    this.elevatorRideTimer = 0;
    this.prologueActive = false;
    this.prologueCaption = null;
    this.audio.playUiSound('unlock');
    this.loadZone(zoneId, true);
    this.triggerChapterCard(zoneId);
    this.showWhisper(`Director’s Pass warp: ${ZONE_METADATA[zoneId].title}.`);
    this.isPaused = false;
    this.saveCheckpoint();
    this.requestPointerLock();
    this.emitHud();
  }

  public setDirectorsPass(enabled: boolean): void {
    this.directorsPass = enabled;
    try {
      localStorage.setItem(DIRECTORS_PASS_STORAGE_KEY, enabled ? 'true' : 'false');
    } catch {
      // Ignore storage quota issues
    }
    if (enabled) {
      this.grantDirectorsPassAccess();
      this.battery = 100;
      this.batteryReloading = false;
      this.batteryReloadTimer = 0;
      this.sanity = 100;
      this.entityGroup.visible = false;
      this.lastSanityWarp = 0;
      this.blackoutBanner = null;
      this.blackoutFlashTimer = 0;
      this.pendingTape05Incident = false;
      this.tape05IncidentPhase = 'none';
      this.tape05IncidentTimer = 0;
      this.lightLockoutTimer = 0;
      this.incidentFlickerMult = 1.0;
      this.audio.playUiSound('unlock');
      if (this.isPlaying) {
        this.showWhisper(
          'Director’s Pass active: all doors & wings unlocked, all notes & gear granted, IR everywhere, unlimited .38 & stamina.'
        );
      }
    } else {
      this.audio.playUiSound('click');
      if (this.isPlaying) {
        this.showWhisper('Director’s Pass disabled.');
      }
    }
    if (this.isRawVisualsActive()) {
      this.cutBanner = null;
      this.blackoutBanner = null;
      this.manualCutTear = 0;
      this.blackoutFlashTimer = 0;
      this.lastSanityWarp = 0;
    }
    this.saveCheckpoint();
    this.emitHud();
  }

  public redeemDirectorCode(code: string): boolean {
    if (code.trim().toLowerCase() === DIRECTORS_PASS_CODE) {
      this.setDirectorsPass(true);
      return true;
    }
    this.audio.playUiSound('locked');
    return false;
  }

  public reloadBatteryCell(): void {
    if (this.batteryReloading) return;
    if (this.directorsPass) {
      this.battery = 100;
      this.showWhisper('Director’s Pass active: unlimited camcorder power.');
      this.emitHud();
      return;
    }
    if (this.spareCells <= 0) {
      this.audio.playUiSound('locked');
      this.showWhisper('No spare NiCd cells remaining.');
      return;
    }
    if (this.battery >= 92) {
      this.showWhisper('Camcorder cell is already charged.');
      return;
    }
    this.batteryReloading = true;
    this.batteryReloadTimer = 0;
    this.batteryReloadStartPct = this.battery;
    this.preReloadFlashlight = this.flashlightOn;
    this.preReloadHeavyTorch = this.heavyTorchOn;
    this.preReloadNightVision = this.nightVisionOn;
    this.flashlightOn = false;
    this.heavyTorchOn = false;
    this.nightVisionOn = false;
    this.syncNvVisibility();
    this.audio.playUiSound('click');
    this.showWhisper('Inserting spare NiCd battery cell...');
    this.emitHud();
  }

  private isRawVisualsActive(): boolean {
    return this.directorsPass && Boolean(this.settings.rawVisuals);
  }

  public updateSettings(next: GameSettings): void {
    this.settings = {
      ...next,
      difficulty: normalizeDifficulty(next.difficulty),
      rawVisuals: Boolean(next.rawVisuals),
    };
    this.audio.setMasterVolume(next.masterVolume);
    this.vhsPipeline.uniforms.uGrain.value = next.vhsGrain;
    if (this.isRawVisualsActive()) {
      this.cutBanner = null;
      this.blackoutBanner = null;
      this.manualCutTear = 0;
      this.blackoutFlashTimer = 0;
      this.lastSanityWarp = 0;
      this.sprintFovOffset = 0;
      this.rollBank = 0;
    }
    if (this.isPlaying) {
      this.saveCheckpoint();
    }
    this.emitHud();
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    this.keys.clear();
    this.touchMoveF = 0;
    this.touchMoveR = 0;
    this.touchSprinting = false;
    this.draggingLook = false;
    if (paused) {
      this.saveCheckpoint();
      this.exitPointerLock();
    } else if (this.isPlaying) {
      this.audio.resume();
    }
    this.emitHud();
  }

  public returnToTitle(): void {
    this.saveCheckpoint();
    if (this.activeLocker) {
      this.activeLocker.collider.active = true;
      this.activeLocker = null;
    }
    this.lockerSlitBlend = 0;
    this.sprintExhausted = false;
    this.sprintFovOffset = 0;
    this.rollBank = 0;
    this.vhsPipeline.uniforms.uLockerSlits.value = 0;
    this.vhsPipeline.uniforms.uSanityWarp.value = 0;
    this.prologueActive = false;
    this.prologueCaption = null;
    this.chapterCard = null;
    this.blackoutBanner = null;
    this.onboardingStep = -1;
    this.onboardingStepTimer = 0;
    this.pendingTape05Incident = false;
    this.tape05IncidentPhase = 'none';
    this.tape05IncidentTimer = 0;
    this.lightLockoutTimer = 0;
    this.incidentFlickerMult = 1.0;
    this.heavyTorchOn = false;
    this.revolverReloading = false;
    this.revolverReloadTimer = 0;
    this.revolverShotCooldown = 0;
    this.muzzleFlashTimer = 0;
    this.recoilKick = 0;
    this.mutantStunTimer = 0;
    this.revolverGroup.visible = false;
    this.muzzleFlashLight.intensity = 0;
    this.muzzleFlashMesh.visible = false;
    this.isPlaying = false;
    this.isPaused = false;
    this.keys.clear();
    this.touchMoveF = 0;
    this.touchMoveR = 0;
    this.touchSprinting = false;
    this.exitPointerLock();
    this.loadZone('reception', false);
    this.emitHud();
  }

  public startNewGame(): void {
    this.audio.init();
    this.collectedNotes.clear();
    this.inventoryItems.clear();
    this.unlockedDoors.clear();
    this.solvedPuzzles.clear();
    this.visitedChapters.clear();
    this.breakerState = [false, true, false];
    this.wardBreakerState = [false, false, false];
    this.activeLightSwitches.clear();
    this.valveProgress = 0;
    this.scaresEndured = 0;
    this.escapeActive = false;
    this.escapeTimer = 55.0;
    this.cctvActivated = false;
    this.surgeryPlaybackTimer = 0;
    this.vaultDoorGrowlPlayed = false;
    this.vaultBreachTriggered = false;
    this.vaultBreachWaitingTurn = false;
    this.vaultBreachTurnTimer = 0;
    this.soundOverloadActive = false;
    this.soundOverloadTimer = 10.0;
    this.soundOverloadLastWholeSec = 10;
    this.soundOverloadDone = false;
    this.vaultStage = 'idle';
    this.screenDubProgress = 0;
    this.screenAimLocked = false;
    this.screenDubTickAccum = 0;
    this.vaultBossHp = this.vaultBossMaxHp;
    this.sewerBossHp = this.sewerBossMaxHp;
    this.mutantDead = false;
    this.mutantState = 'idle';
    this.mutantHuntUnlocked = false;
    this.mutantVentCooldown = 0;
    this.mutantLightExposure = 0;
    this.mutantCrawlMaulCooldown = 0;
    this.mutantBreathTimer = 1.6;
    this.mutantSubMode = 'patrol';
    this.mutantSearchLocker = null;
    this.mutantSearchTimer = 0;
    this.crucifixWardCooldown = 0;
    this.resetMutantTransientState();
    this.noiseImpulses = [];
    this.clearScentAndDeodorantVisuals();
    this.mutantGroup.visible = false;
    this.mutantGroup.position.y = 0;
    const bodyPivot = this.mutantGroup.userData.bodyPivot as THREE.Group | undefined;
    if (bodyPivot) bodyPivot.rotation.set(0, 0, 0);
    this.elevatorRideActive = false;
    this.elevatorRideTimer = 0;
    this.subBasementIncidentDone = false;
    this.pendingTape05Incident = false;
    this.tape05IncidentPhase = 'none';
    this.tape05IncidentTimer = 0;
    this.lightLockoutTimer = 0;
    this.incidentStepTimer = 0;
    this.incidentFlickerMult = 1.0;
    this.completed = false;
    this.endingId = undefined;
    this.directorsPass = this.loadStoredDirectorsPass();
    this.autosaveAccum = 0;
    this.battery = 100;
    this.batteryReloading = false;
    this.batteryReloadTimer = 0;
    this.sanity = 100;
    this.spareCells = 2;
    const startDiff = normalizeDifficulty(this.settings.difficulty);
    this.revolverAmmo = 3;
    this.revolverReserve = startDiff === 'easy' ? 2 : startDiff === 'normal' ? 1 : 0;
    this.deodorantSprays = startDiff === 'easy' ? 2 : startDiff === 'normal' ? 1 : 0;
    this.scentMaskTimer = 0;
    this.revolverReloading = false;
    this.revolverReloadTimer = 0;
    this.revolverShotCooldown = 0;
    this.muzzleFlashTimer = 0;
    this.recoilKick = 0;
    this.mutantStunTimer = 0;
    this.flashlightOn = true;
    this.heavyTorchOn = false;
    this.nightVisionOn = false;
    this.zoomLevel = 1.0;
    this.targetZoom = 1.0;
    this.stamina = 100;
    this.sprintExhausted = false;
    this.sprintFovOffset = 0;
    this.rollBank = 0;
    this.elapsedTapeSeconds = 0;
    this.activeLocker = null;
    this.lockerSlitBlend = 0;
    this.chapterCard = null;
    this.blackoutBanner = null;
    this.blackoutFlashTimer = 0;
    this.onboardingStep = -1;
    this.onboardingStepTimer = 0;

    // Brief Indoor Radio & Sony Betamovie Power-Up Intro inside Main Reception
    this.prologueActive = true;
    this.prologueTimer = 0;
    this.prologueCaption = 'AUG 03 1986 // BLACKLAKE MAIN RECEPTION';

    this.loadZone('reception', true);
    if (this.directorsPass) {
      this.grantDirectorsPassAccess();
    }
    this.playerPos.set(0, 1.65, 11.4);
    this.yaw = 0;
    this.prevYawForBank = 0;
    this.pitch = 0.08;

    this.isPlaying = true;
    this.isPaused = false;
    this.saveCheckpoint();
    this.requestPointerLock();
    this.emitHud();
  }

  public resumeSavedGame(): boolean {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return false;
    try {
      const save = JSON.parse(raw) as Partial<SaveData>;
      const validZones: ZoneId[] = [
        'reception',
        'cells',
        'infirmary',
        'second_floor',
        'attic',
        'hydrotherapy',
        'basement',
        'vault',
        'sewer',
      ];
      const hasValidZone =
        typeof save.zone === 'string' && validZones.includes(save.zone as ZoneId);
      const targetZone: ZoneId = hasValidZone ? (save.zone as ZoneId) : 'reception';

      this.audio.init();
      this.collectedNotes = new Set(Array.isArray(save.collectedNotes) ? save.collectedNotes : []);
      this.inventoryItems = new Set(Array.isArray(save.inventoryItems) ? save.inventoryItems : []);
      this.unlockedDoors = new Set(Array.isArray(save.unlockedDoors) ? save.unlockedDoors : []);
      this.solvedPuzzles = new Set(Array.isArray(save.solvedPuzzles) ? save.solvedPuzzles : []);
      this.visitedChapters = new Set(
        Array.isArray(save.visitedChapters)
          ? save.visitedChapters.filter((z): z is ZoneId => validZones.includes(z as ZoneId))
          : ['reception']
      );
      this.breakerState = Array.isArray(save.breakerState) && save.breakerState.length === 3
        ? (save.breakerState as [boolean, boolean, boolean])
        : [false, true, false];
      this.wardBreakerState =
        Array.isArray(save.wardBreakerState) && save.wardBreakerState.length === 3
          ? (save.wardBreakerState as [boolean, boolean, boolean])
          : [false, false, false];
      this.activeLightSwitches = new Set(
        Array.isArray(save.activeLightSwitches) ? save.activeLightSwitches : []
      );
      this.valveProgress = save.valveProgress ?? 0;
      this.scaresEndured = save.scaresEndured ?? 0;
      this.escapeActive = Boolean(save.escapeActive);
      this.escapeTimer = save.escapeTimer ?? 55.0;
      this.soundOverloadDone = Boolean(save.soundOverloadDone) || save.vaultStage === 'cleared';
      this.mutantDead = Boolean(save.mutantDead);
      if (this.soundOverloadDone) {
        this.vaultStage = 'cleared';
        this.cctvActivated = true;
        this.screenDubProgress = 1;
      } else if (save.vaultStage === 'jammed' || save.vaultStage === 'recording') {
        this.vaultStage = 'jammed';
        this.cctvActivated = true;
        this.screenDubProgress = Math.min(0.95, Math.max(0, save.screenDubProgress ?? 0));
      } else {
        this.vaultStage = 'idle';
        this.cctvActivated = false;
        this.screenDubProgress = 0;
      }
      this.screenAimLocked = false;
      this.screenDubTickAccum = 0;
      this.vaultBossHp = this.vaultBossMaxHp;
      this.sewerBossHp = this.sewerBossMaxHp;
      this.surgeryPlaybackTimer = 0;
      this.vaultDoorGrowlPlayed = false;
      this.vaultBreachTriggered = false;
      this.vaultBreachWaitingTurn = false;
      this.vaultBreachTurnTimer = 0;
      this.soundOverloadActive = false;
      this.soundOverloadTimer = 10.0;
      this.soundOverloadLastWholeSec = 10;
      this.mutantSubMode = 'patrol';
      this.mutantSearchLocker = null;
      this.mutantSearchTimer = 0;
      this.noiseImpulses = [];
      this.subBasementIncidentDone = Boolean(save.subBasementIncidentDone);
      this.pendingTape05Incident = false;
      this.tape05IncidentPhase = 'none';
      this.tape05IncidentTimer = 0;
      this.lightLockoutTimer = 0;
      this.incidentStepTimer = 0;
      this.incidentFlickerMult = 1.0;
      this.elevatorRideActive = false;
      this.elevatorRideTimer = 0;
      this.completed = Boolean(save.completed);
      this.endingId = save.endingId;
      this.directorsPass = Boolean(save.directorsPass) || this.loadStoredDirectorsPass();
      if (this.directorsPass) {
        this.grantDirectorsPassAccess();
      }
      if (save.difficulty !== undefined) {
        const restoredDifficulty = normalizeDifficulty(save.difficulty);
        if (restoredDifficulty !== this.settings.difficulty) {
          this.settings = { ...this.settings, difficulty: restoredDifficulty };
          this.callbacks.onSettingsSync?.({ ...this.settings });
        }
      }
      this.autosaveAccum = 0;
      this.battery = this.directorsPass ? 100 : (save.battery ?? 85);
      this.batteryReloading = false;
      this.batteryReloadTimer = 0;
      this.sanity = this.directorsPass ? 100 : (save.sanity ?? 100);
      this.spareCells = save.spareCells ?? 1;
      this.revolverAmmo =
        typeof save.revolverAmmo === 'number'
          ? THREE.MathUtils.clamp(save.revolverAmmo, 0, this.revolverMax)
          : 3;
      this.revolverReserve =
        typeof save.revolverReserve === 'number' ? Math.max(0, save.revolverReserve) : 2;
      this.deodorantSprays =
        typeof save.deodorantSprays === 'number' ? Math.max(0, save.deodorantSprays) : 1;
      const mutantTriggerNotes = ['note_03', 'note_08', 'note_09', 'note_13', 'note_14', 'note_26'];
      this.mutantHuntUnlocked =
        Boolean(save.mutantHuntUnlocked) ||
        mutantTriggerNotes.some((id) => this.collectedNotes.has(id)) ||
        this.visitedChapters.has('cells') ||
        this.visitedChapters.has('hydrotherapy') ||
        this.visitedChapters.has('basement');
      this.mutantVentCooldown =
        typeof save.mutantVentCooldown === 'number' ? Math.max(3, save.mutantVentCooldown) : 7;
      this.scentMaskTimer = 0;
      this.mutantLightExposure = 0;
      this.mutantCrawlMaulCooldown = 0;
      this.clearScentAndDeodorantVisuals();
      this.revolverReloading = false;
      this.revolverReloadTimer = 0;
      this.revolverShotCooldown = 0;
      this.muzzleFlashTimer = 0;
      this.recoilKick = 0;
      this.mutantStunTimer = 0;
      this.flashlightOn = save.flashlightOn ?? true;
      this.heavyTorchOn =
        Boolean(save.heavyTorchOn) &&
        (this.directorsPass || this.inventoryItems.has('item_heavy_torch'));
      this.nightVisionOn = save.nightVisionOn ?? false;
      this.elapsedTapeSeconds = save.elapsedTapeSeconds ?? 0;
      this.prologueActive = false;
      this.prologueCaption = null;
      this.onboardingStep = -1;
      this.onboardingStepTimer = 0;
      this.activeLocker = null;
      this.lockerSlitBlend = 0;

      this.loadZone(targetZone, true);
      if (hasValidZone && Array.isArray(save.playerPos) && save.playerPos.length === 3) {
        const safe = this.findClearPosition(save.playerPos[0], save.playerPos[2], targetZone);
        this.playerPos.set(safe.x, save.playerPos[1] || 1.65, safe.z);
        this.yaw = save.yaw ?? 0;
        this.pitch = save.pitch ?? 0;
      } else {
        this.yaw = this.currentZone?.spawnYaw ?? 0;
        this.pitch = 0;
      }
      this.prevYawForBank = this.yaw;
      this.rollBank = 0;
      this.sprintExhausted = false;
      this.sprintFovOffset = 0;
      this.syncNvVisibility();

      this.isPlaying = true;
      this.isPaused = false;
      this.showWhisper('Betamax session resumed.');
      this.requestPointerLock();
      this.emitHud();
      return true;
    } catch {
      return false;
    }
  }

  public saveCheckpoint(): void {
    if (!this.isPlaying) return;
    const pos = this.activeLocker
      ? this.findSafeLockerExit(this.activeLocker)
      : this.playerPos;
    const data: SaveData = {
      zone: this.zoneId,
      playerPos: [pos.x, pos.y, pos.z],
      yaw: this.yaw,
      pitch: this.pitch,
      battery: Math.round(this.directorsPass ? 100 : this.battery),
      sanity: Math.round(this.directorsPass ? 100 : this.sanity),
      spareCells: this.spareCells,
      revolverAmmo: this.revolverAmmo,
      revolverReserve: this.revolverReserve,
      deodorantSprays: this.deodorantSprays,
      mutantHuntUnlocked: this.mutantHuntUnlocked,
      mutantVentCooldown: Math.round(this.mutantVentCooldown),
      elapsedTapeSeconds: Math.round(this.elapsedTapeSeconds),
      flashlightOn: this.flashlightOn,
      heavyTorchOn: this.heavyTorchOn,
      nightVisionOn: this.nightVisionOn,
      escapeTimer: Math.round(this.escapeTimer),
      collectedNotes: Array.from(this.collectedNotes),
      inventoryItems: Array.from(this.inventoryItems),
      unlockedDoors: Array.from(this.unlockedDoors),
      solvedPuzzles: Array.from(this.solvedPuzzles),
      visitedChapters: Array.from(this.visitedChapters),
      breakerState: [...this.breakerState] as [boolean, boolean, boolean],
      wardBreakerState: [...this.wardBreakerState] as [boolean, boolean, boolean],
      activeLightSwitches: Array.from(this.activeLightSwitches),
      valveProgress: this.valveProgress,
      scaresEndured: this.scaresEndured,
      escapeActive: this.escapeActive,
      cctvActivated: this.cctvActivated,
      soundOverloadDone: this.soundOverloadDone,
      vaultStage: this.vaultStage,
      screenDubProgress: Number(this.screenDubProgress.toFixed(3)),
      mutantDead: this.mutantDead,
      subBasementIncidentDone: this.subBasementIncidentDone,
      completed: this.completed,
      directorsPass: this.directorsPass,
      difficulty: normalizeDifficulty(this.settings.difficulty),
      endingId: this.endingId,
    };
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota issues
    }
  }

  private loadZone(
    zoneId: ZoneId,
    resetPlayerToSpawn = true,
    overrideSpawn?: { x: number; z: number; yaw: number }
  ): void {
    if (this.activeLocker) {
      this.activeLocker.collider.active = true;
      this.activeLocker = null;
    }
    this.lockerSlitBlend = 0;

    if (this.currentZone) {
      this.scene.remove(this.currentZone.root);
      this.currentZone.dispose();
    }

    this.zoneId = zoneId;
    this.batteryReloading = false;
    this.batteryReloadTimer = 0;
    if (!this.elevatorRideActive) {
      this.elevatorRideTimer = 0;
    }
    if (zoneId !== 'basement') {
      this.tape05IncidentPhase = 'none';
      this.tape05IncidentTimer = 0;
      this.lightLockoutTimer = 0;
      this.incidentFlickerMult = 1.0;
    }

    const built = buildZoneWorld(
      zoneId,
      this.textures,
      {
        collectedNotes: this.collectedNotes,
        inventoryItems: this.inventoryItems,
        unlockedDoors: this.unlockedDoors,
        solvedPuzzles: this.solvedPuzzles,
        activeLightSwitches: this.activeLightSwitches,
        valveProgress: this.valveProgress,
        escapeActive: this.escapeActive,
        cctvActivated: this.cctvActivated,
        soundOverloadDone: this.soundOverloadDone,
        directorsPass: this.directorsPass,
      },
      this.isSoftwareGl
    );

    this.currentZone = built;
    this.scene.add(built.root);
    this.scene.environment = null;
    const skyBg = 0x020304;
    (this.scene.background as THREE.Color).setHex(skyBg);
    (this.scene.fog as THREE.FogExp2).color.setHex(skyBg);
    (this.scene.fog as THREE.FogExp2).density = built.fogDensity;
    this.ambientLight.intensity = built.ambientIntensity;
    this.hoveredInteractable = null;

    if (built.projectionScreenMat) {
      built.projectionScreenMat.map = this.surgeryVideo.texture;
      built.projectionScreenMat.color.setHex(0xffffff);
      built.projectionScreenMat.needsUpdate = true;
    }
    if (built.crtScreenMat) {
      built.crtScreenMat.map = this.surgeryVideo.crtTexture;
      built.crtScreenMat.color.setHex(0xffffff);
      built.crtScreenMat.needsUpdate = true;
    }

    this.clearScentAndDeodorantVisuals();
    this.noiseImpulses = [];
    this.mutantSearchLocker = null;
    this.mutantSearchTimer = 0;
    this.mutantSubMode = 'patrol';
    this.mutantLightExposure = 0;
    this.mutantCrawlMaulCooldown = 0;
    this.resetMutantTransientState();
    this.mutantNavGrid.configure(built.colliders, built.flickerLights);

    // Sync dedicated mutant AI state across zone transitions (climax in Vault/Sewer, or weakened crawler)
    this.mutantGroup.position.y = 0;
    const mutantBodyPivot = this.mutantGroup.userData.bodyPivot as THREE.Group | undefined;
    if (mutantBodyPivot) {
      mutantBodyPivot.rotation.set(0, 0, 0);
    }
    if (zoneId === 'vault') {
      this.mutantState = 'idle';
      this.mutantGroup.visible = false;
      this.surgeryVideo.update(
        this.cctvActivated,
        this.surgeryPlaybackTimer,
        this.vaultStage === 'jammed' || this.vaultStage === 'recording',
        this.vaultStage === 'cleared' ||
          this.vaultStage === 'boss_waiting_turn' ||
          this.vaultStage === 'boss_fight'
      );
    } else if (zoneId === 'sewer') {
      if (this.mutantDead) {
        this.mutantState = 'dead';
        this.mutantPos.set(0, 0, -6.5);
        this.mutantGroup.visible = true;
      } else {
        this.mutantState = 'sewer_boss';
        this.sewerBossHp = this.sewerBossMaxHp;
        this.mutantPos.set(0, 0, -6.5);
        this.mutantGroup.visible = true;
      }
    } else if (
      this.mutantHuntUnlocked &&
      !this.directorsPass &&
      !this.cctvActivated &&
      !this.soundOverloadDone &&
      this.isCrawlerIndoorZone(zoneId)
    ) {
      this.mutantState = 'vent_hidden';
      this.mutantVentCooldown = Math.max(4.5, Math.min(9.5, this.mutantVentCooldown || 6.5));
      this.mutantGroup.visible = false;
    } else {
      this.mutantState = 'idle';
      this.mutantGroup.visible = false;
    }

    if (overrideSpawn) {
      this.playerPos.set(overrideSpawn.x, 1.65, overrideSpawn.z);
      this.yaw = overrideSpawn.yaw;
      this.prevYawForBank = this.yaw;
      this.pitch = 0;
    } else if (resetPlayerToSpawn) {
      this.playerPos.copy(built.spawnPos);
      this.yaw = built.spawnYaw;
      this.prevYawForBank = this.yaw;
      this.pitch = 0;
    }

    this.syncNvVisibility();
    const initialLitRatio = this.getIndoorLitRoomRatio();
    if (initialLitRatio > 0) {
      this.ambientLight.intensity = Math.max(built.ambientIntensity, 0.32 * initialLitRatio);
      (this.scene.fog as THREE.FogExp2).density =
        built.fogDensity * (1 - 0.42 * initialLitRatio);
    }
    this.director.resetForZone(zoneId, this.playerPos);
    this.manualCutTear = 0.85;
    this.cutBanner =
      zoneId === 'reception'
        ? 'BETA-1 // MAIN RECEPTION'
        : zoneId === 'cells'
          ? 'BETA-1 // THE CELLS'
          : zoneId === 'infirmary'
            ? 'BETA-1 // ST. JUDE INFIRMARY'
            : zoneId === 'second_floor'
              ? 'BETA-1 // SECOND FLOOR'
              : zoneId === 'attic'
                ? 'BETA-1 // SECRET ATTIC'
                : zoneId === 'hydrotherapy'
                  ? 'BETA-1 // HYDROTHERAPY WING'
                  : zoneId === 'basement'
                    ? 'BETA-1 // FLOODED SUB-BASEMENT'
                    : zoneId === 'sewer'
                      ? 'BETA-1 // FLOODED STORM SEWER'
                      : 'BETA-1 // CCTV SECURITY ROOM';
    this.cutBannerTimer = 2.4;

    if (this.isPlaying && !this.prologueActive) {
      this.triggerChapterCard(zoneId);
    }
  }

  private syncNvVisibility(): void {
    if (!this.currentZone) return;
    for (const m of this.currentZone.nvMarks) {
      m.visible = this.nightVisionOn;
    }
  }

  private getIndoorLitRoomRatio(): number {
    if (!this.currentZone) {
      return 0;
    }
    let best = 0;
    const px = this.playerPos.x;
    const pz = this.playerPos.z;
    for (const fl of this.currentZone.flickerLights) {
      if (!fl.active || !fl.roomBounds || fl.light.intensity <= 0.5) continue;
      for (const b of fl.roomBounds) {
        if (px >= b.minX && px <= b.maxX && pz >= b.minZ && pz <= b.maxZ) {
          const ratio = Math.min(1, fl.light.intensity / Math.max(1, fl.baseIntensity));
          if (ratio > best) best = ratio;
          break;
        }
      }
    }
    return best;
  }

  private showWhisper(text: string): void {
    this.activeWhisper = text;
    this.activeWhisperTimer = 4.2;
    this.emitHud();
  }

  private interactWith(item: WorldInteractable): void {
    if (item.collected) return;

    if (item.kind === 'note') {
      item.collected = true;
      item.mesh.visible = false;
      item.hitBox.layers.disableAll();
      this.collectedNotes.add(item.id);
      if (
        item.id === 'note_03' ||
        item.id === 'note_08' ||
        item.id === 'note_09' ||
        item.id === 'note_13' ||
        item.id === 'note_14' ||
        item.id === 'note_26'
      ) {
        this.unlockMutantHunt();
      }
      if (item.id === 'note_08' && !this.subBasementIncidentDone && !this.directorsPass) {
        this.pendingTape05Incident = true;
      }
      if (item.id === 'note_10') {
        const mh = this.currentZone?.interactables.find(
          (i) => i.id === 'door_vault_to_sewer'
        );
        if (mh) {
          const hasCrowbar = this.inventoryItems.has('item_crowbar');
          mh.label = hasCrowbar
            ? 'Storm Sewer Service Hatch'
            : 'Storm Sewer Service Hatch [Locked]';
          mh.subLabel = hasCrowbar
            ? 'Pry Open & Descend into Underground Sewer Culvert'
            : 'Requires Heavy Steel Crowbar (SE Sub-Basement Workbench)';
        }
      }
      this.audio.playUiSound('click');
      this.saveCheckpoint();
      this.setPaused(true);
      this.callbacks.onOpenModal({ type: 'archive', initialNoteId: item.id });
      return;
    }

    if (item.kind === 'battery') {
      item.collected = true;
      item.mesh.visible = false;
      item.hitBox.layers.disableAll();
      this.inventoryItems.add(item.id);
      this.spareCells += 1;
      this.audio.playUiSound('battery_load');
      this.showWhisper('Collected NiCd Battery Cell. Press R when power is low.');
      this.saveCheckpoint();
      this.emitHud();
      return;
    }

    if (item.kind === 'ammo') {
      item.collected = true;
      item.mesh.visible = false;
      item.hitBox.layers.disableAll();
      this.inventoryItems.add(item.id);
      const addedRounds =
        item.id === 'ammo_vault' ||
        item.id === 'ammo_vault_ante' ||
        item.id === 'ammo_sewer_entry'
          ? 4
          : 2;
      this.revolverReserve += addedRounds;
      this.audio.playUiSound('battery_load');
      this.showWhisper(
        `Collected .38 Special Rounds (+${addedRounds}). Press X to reload, G to fire.`
      );
      this.saveCheckpoint();
      this.emitHud();
      return;
    }

    if (item.kind === 'deodorant') {
      item.collected = true;
      item.mesh.visible = false;
      item.hitBox.layers.disableAll();
      this.inventoryItems.add(item.id);
      this.deodorantSprays += 3;
      this.audio.playUiSound('battery_load');
      this.showWhisper('Collected Aerosol Deodorant (+3 Sprays). Press C to mask scent & lure the crawler.');
      this.saveCheckpoint();
      this.emitHud();
      return;
    }

    if (item.kind === 'item') {
      item.collected = true;
      item.mesh.visible = false;
      item.hitBox.layers.disableAll();
      this.inventoryItems.add(item.id);
      this.audio.playUiSound('unlock');
      if (item.id === 'item_brass_key') {
        this.showWhisper('Picked up Brass Wing Key (Nurses’ Station).');
        if (!this.directorsPass) {
          this.director.spawnHallwaySighting(this.entityGroup, this.playerPos, this.yaw, 7.5);
        }
        const nursesDoor = this.currentZone?.swingingDoors.find(
          (d) => d.id === 'door_nurses_station'
        );
        if (nursesDoor && nursesDoor.locked) {
          nursesDoor.interactable.subLabel = 'Unlock with Brass Wing Key';
        }
      } else if (item.id === 'item_hydro_card') {
        this.showWhisper('Picked up East Wing Keycard (Large Infirmary / Hydrotherapy).');
      } else if (item.id === 'item_infirmary_key') {
        this.showWhisper('Picked up Hydrotherapy Airlock Key.');
        const hydroDoor = this.currentZone?.interactables.find(
          (i) => i.id === 'door_infirmary_to_hydro' || i.id === 'door_infirmary_to_second_floor'
        );
        if (hydroDoor) {
          hydroDoor.subLabel = 'Unlock with Hydrotherapy Airlock Key';
        }
      } else if (item.id === 'item_second_floor_hydro_card') {
        this.showWhisper(
          'Picked up Second Floor Elevator Keycard! Return to Main Reception Lobby to ride the Service Elevator.'
        );
      } else if (item.id === 'item_yard_key') {
        this.showWhisper('Picked up Detention Supply Cage Key (unlocks NE Detention Supply Cage).');
        const cageDoor = this.currentZone?.swingingDoors.find(
          (d) => d.id === 'swing_cells_armory'
        );
        if (cageDoor && cageDoor.locked) {
          cageDoor.interactable.subLabel = 'Unlock with Detention Supply Cage Key';
        }
      } else if (item.id === 'item_heavy_torch') {
        this.showWhisper('Picked up Heavy Searchlight Torch! Press Q to toggle independent flood beam.');
      } else if (item.id === 'item_relay_fuse') {
        this.showWhisper('Picked up High-Voltage Relay Fuse (needed for Hydrotherapy Breaker Cabinet).');
      } else if (item.id === 'item_crucifix') {
        this.audio.playUiSound('crucifix_ward');
        this.showWhisper('Picked up Ward Crucifix! Wards off stalker ambushes & slows dark sanity drain.');
      } else if (item.id === 'item_vault_card') {
        this.showWhisper('Picked up Vault Security Keycard (unlocks Sub-Basement CCTV Hatch).');
      } else if (item.id === 'item_attic_ladder') {
        this.showWhisper(
          'Picked up Wooden Extension Ladder! Place it beneath the Ceiling Attic Hatch in SW Archive Storage.'
        );
        const hatch = this.currentZone?.interactables.find(
          (i) => i.id === 'door_second_floor_to_attic'
        );
        if (hatch && !this.unlockedDoors.has('second_floor_attic_hatch')) {
          hatch.subLabel = 'Place Wooden Extension Ladder & Climb Up';
        }
      } else if (item.id === 'item_crowbar') {
        this.showWhisper(
          'Picked up Heavy Steel Crowbar! Pair it with the Storm Sewer Outfall Map to pry open the East Storm Sewer Service Hatch in the CCTV Room.'
        );
        const mh = this.currentZone?.interactables.find(
          (i) => i.id === 'door_vault_to_sewer'
        );
        if (mh) {
          const hasMap = this.collectedNotes.has('note_10');
          mh.label = hasMap
            ? 'Storm Sewer Service Hatch'
            : 'Storm Sewer Service Hatch [Locked]';
          mh.subLabel = hasMap
            ? 'Pry Open & Descend into Underground Sewer Culvert'
            : 'Requires Storm Sewer Outfall Map (SE Sub-Basement Workbench)';
        }
      }
      this.saveCheckpoint();
      this.emitHud();
      return;
    }

    if (item.kind === 'swing_door') {
      this.handleSwingDoorInteraction(item);
      return;
    }

    if (item.kind === 'secret_switch') {
      this.handleSecretSwitchInteraction(item);
      return;
    }

    if (item.kind === 'locker') {
      this.handleLockerInteraction(item);
      return;
    }

    if (item.kind === 'keypad') {
      this.audio.playUiSound('click');
      if (item.targetId === 'door_basement_lift') {
        if (!this.solvedPuzzles.has('hydro_breaker')) {
          this.audio.playUiSound('locked');
          this.showWhisper('Lift keypad has no power. Check the Breaker Cabinet.');
          return;
        }
        if (this.unlockedDoors.has('door_basement_lift')) {
          this.showWhisper('Service lift override already active.');
          return;
        }
        this.setPaused(true);
        this.callbacks.onOpenModal({
          type: 'keypad',
          puzzleId: 'door_basement_lift',
          label: 'Service Lift Override',
          expectedCode: '0408',
          hint: 'Use Night Vision inside Isolation Cell 104 / Observation to reveal the UV 4-digit override.',
        });
      }
      return;
    }

    if (item.kind === 'breaker') {
      if (
        item.targetId !== 'ward_breaker' &&
        !this.solvedPuzzles.has('hydro_breaker') &&
        !this.inventoryItems.has('item_relay_fuse') &&
        !this.directorsPass
      ) {
        this.audio.playUiSound('locked');
        this.showWhisper(
          'Main relay cartridge missing! Unlock the Detention Supply Cage in The Cells for the High-Voltage Fuse.'
        );
        return;
      }
      this.audio.playUiSound('click');
      this.setPaused(true);
      if (item.targetId === 'ward_breaker') {
        this.callbacks.onOpenModal({
          type: 'breaker',
          puzzleId: 'ward_breaker',
          title: 'St. Jude Ward Breaker Box',
          description:
            'Route emergency current to the St. Jude Infirmary ceiling switches (check the relay placard above this cabinet).',
          solution: [true, true, false],
          energizedLabel: 'Ward Lighting Bus: ENERGIZED',
          offlineLabel: 'Ward Lighting Bus: OFFLINE',
        });
      } else {
        this.callbacks.onOpenModal({ type: 'breaker', puzzleId: 'hydro_breaker' });
      }
      return;
    }

    if (item.kind === 'light_switch') {
      this.handleLightSwitchInteraction(item);
      return;
    }

    if (item.kind === 'valve') {
      this.handleValveInteraction(item);
      return;
    }

    if (item.kind === 'master_deck') {
      if (this.vaultStage === 'idle') {
        this.activateCctvSystem();
        return;
      }
      if (this.vaultStage === 'screening') {
        if (this.surgeryPlaybackTimer < 10.5) {
          this.audio.playUiSound('click');
          this.showWhisper('Incident 408 screening is still playing — watch the North Wall screen.');
        } else {
          this.triggerProjectorJam();
        }
        return;
      }
      if (this.vaultStage === 'jammed' || this.vaultStage === 'recording') {
        this.audio.playUiSound('projector_jam');
        this.showWhisper(
          'Tape jammed tight inside the projector! Point your camcorder directly at the North Wall screen to record it!'
        );
        return;
      }
      if (this.vaultStage === 'boss_waiting_turn' || this.vaultStage === 'boss_fight') {
        this.audio.playUiSound('locked');
        this.showWhisper('Subject #408 is behind you — fire your .38 revolver [G] to drive it off!');
        return;
      }
      this.showWhisper(
        'Recording secured on Betamax! Pry open the East Storm Sewer Service Hatch to descend into the outfall tunnel.'
      );
      return;
    }

    if (item.kind === 'sound_overload') {
      return;
    }

    if (item.kind === 'sewer_ladder') {
      if (this.directorsPass || this.mutantDead) {
        this.audio.playUiSound('unlock');
        this.triggerEnding('witness');
      } else {
        this.audio.playUiSound('locked');
        this.audio.playUiSound('mutant_roar');
        this.showWhisper(
          'Wounded Subject #408 is still alive in the culvert! Shoot it with your .38 [G] before climbing out.'
        );
      }
      return;
    }

    if (item.kind === 'door') {
      this.handleDoorInteraction(item);
    }
  }

  private hasActiveOverlap(x: number, z: number, ignoreCol?: AabbCollider): boolean {
    if (!this.currentZone) return false;
    const radius = 0.36;
    for (const col of this.currentZone.colliders) {
      if (!col.active || col === ignoreCol) continue;
      if (
        x + radius > col.minX &&
        x - radius < col.maxX &&
        z + radius > col.minZ &&
        z - radius < col.maxZ
      ) {
        return true;
      }
    }
    return false;
  }

  private findClearPosition(x: number, z: number, _zone?: ZoneId): { x: number; z: number } {
    if (!this.hasActiveOverlap(x, z)) return { x, z };
    const offsets: Array<[number, number]> = [
      [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5],
      [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9],
      [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7],
    ];
    for (const [ox, oz] of offsets) {
      if (!this.hasActiveOverlap(x + ox, z + oz)) {
        return { x: x + ox, z: z + oz };
      }
    }
    return this.currentZone
      ? { x: this.currentZone.spawnPos.x, z: this.currentZone.spawnPos.z }
      : { x, z };
  }

  private findSafeLockerExit(locker: HidingLocker): THREE.Vector3 {
    const dir = new THREE.Vector3()
      .subVectors(locker.outsidePos, locker.insidePos)
      .setY(0);
    if (dir.lengthSq() < 0.001) {
      dir.set(0, 0, 1);
    } else {
      dir.normalize();
    }
    const right = new THREE.Vector3(-dir.z, 0, dir.x);
    const distances = [1.18, 1.38, 1.56, 0.98];
    const laterals = [0, 0.48, -0.48];
    for (const lat of laterals) {
      for (const dist of distances) {
        const cx = locker.insidePos.x + dir.x * dist + right.x * lat;
        const cz = locker.insidePos.z + dir.z * dist + right.z * lat;
        if (!this.hasActiveOverlap(cx, cz, locker.collider)) {
          return new THREE.Vector3(cx, 1.65, cz);
        }
      }
    }
    return locker.outsidePos.clone();
  }

  private pushPlayerOutOfDoor(col: AabbCollider): void {
    const radius = 0.36;
    if (
      !(
        this.playerPos.x + radius > col.minX &&
        this.playerPos.x - radius < col.maxX &&
        this.playerPos.z + radius > col.minZ &&
        this.playerPos.z - radius < col.maxZ
      )
    ) {
      return;
    }

    const spanX = col.maxX - col.minX;
    const spanZ = col.maxZ - col.minZ;
    const pad = 0.44;
    if (spanX >= spanZ) {
      const centerZ = (col.minZ + col.maxZ) * 0.5;
      const primaryZ = this.playerPos.z >= centerZ ? col.maxZ + pad : col.minZ - pad;
      const fallbackZ = this.playerPos.z >= centerZ ? col.minZ - pad : col.maxZ + pad;
      if (!this.hasActiveOverlap(this.playerPos.x, primaryZ, col)) {
        this.playerPos.z = primaryZ;
      } else if (!this.hasActiveOverlap(this.playerPos.x, fallbackZ, col)) {
        this.playerPos.z = fallbackZ;
      } else {
        this.playerPos.z = primaryZ;
      }
    } else {
      const centerX = (col.minX + col.maxX) * 0.5;
      const primaryX = this.playerPos.x >= centerX ? col.maxX + pad : col.minX - pad;
      const fallbackX = this.playerPos.x >= centerX ? col.minX - pad : col.maxX + pad;
      if (!this.hasActiveOverlap(primaryX, this.playerPos.z, col)) {
        this.playerPos.x = primaryX;
      } else if (!this.hasActiveOverlap(fallbackX, this.playerPos.z, col)) {
        this.playerPos.x = fallbackX;
      } else {
        this.playerPos.x = primaryX;
      }
    }
  }

  private handleSwingDoorInteraction(item: WorldInteractable): void {
    const door: SwingingDoor | undefined = this.currentZone?.swingingDoors.find(
      (d) => d.id === item.id
    );
    if (!door) return;

    if (door.locked) {
      if (door.id === 'swing_secret_sewer' && !this.directorsPass) {
        this.audio.playUiSound('locked');
        this.showWhisper(
          'Sub-Basement sewer bulkhead is welded shut. Exit via the East Storm Sewer Service Hatch inside the deep CCTV Room.'
        );
        return;
      }
      if (this.directorsPass || (door.requiredItem && this.inventoryItems.has(door.requiredItem))) {
        door.locked = false;
        this.unlockedDoors.add(door.id);
        door.isOpen = true;
        door.targetAngle = 1.52;
        door.collider.active = false;
        item.label = item.label.replace(' [Locked]', '').replace(' [Welded]', '');
        item.subLabel = 'Close Door';
        this.mutantNavGrid.syncDynamicState(true);
        this.mutantPathRepathTimer = 0;
        this.audio.playUiSound('unlock');
        this.audio.playDoorCreak(door.worldPos, true);
        this.emitNoiseImpulse(door.worldPos.x, door.worldPos.z, 9.0);
        this.showWhisper(
          this.directorsPass
            ? `Unlocked ${item.label} with Director’s Pass.`
            : door.requiredItem === 'item_yard_key'
              ? 'Unlocked Detention Supply Cage with Detention Supply Cage Key.'
              : 'Unlocked Nurses’ Station with Brass Wing Key.'
        );
        this.saveCheckpoint();
        this.emitHud();
      } else {
        this.audio.playUiSound('locked');
        this.showWhisper(
          door.requiredItem === 'item_yard_key'
            ? 'Padlocked steel cage. Find the Detention Supply Cage Key in Cell P-05.'
            : 'Padlocked. Look for the Brass Wing Key in Isolation Cell 103.'
        );
      }
      return;
    }

    door.isOpen = !door.isOpen;
    door.targetAngle = door.isOpen ? 1.52 : 0;
    if (!door.isOpen) {
      this.pushPlayerOutOfDoor(door.collider);
    }
    door.collider.active = !door.isOpen;
    if (!door.isOpen && this.mutantGroup.visible && this.mutantNavGrid.hasOverlap(this.mutantPos.x, this.mutantPos.z)) {
      const safe = this.mutantNavGrid.resolveOverlap(this.mutantPos.x, this.mutantPos.z);
      this.mutantPos.set(safe.x, 0, safe.z);
    }
    this.mutantNavGrid.syncDynamicState(true);
    this.mutantPathRepathTimer = 0;
    item.subLabel = door.isOpen ? 'Close Door' : 'Open Door';
    this.audio.playDoorCreak(door.worldPos, door.isOpen);
    this.emitNoiseImpulse(door.worldPos.x, door.worldPos.z, 8.5);
    this.saveCheckpoint();
    this.emitHud();
  }

  private handleSecretSwitchInteraction(item: WorldInteractable): void {
    if (!this.currentZone || item.id !== 'switch_hidden_lab_bookshelf') return;
    if (this.unlockedDoors.has('hidden_lab_bookshelf')) {
      this.audio.playUiSound('click');
      this.showWhisper('The mahogany bookcase is already slid open — step inside Dr. Mercer’s Hidden Laboratory.');
      return;
    }
    this.unlockedDoors.add('hidden_lab_bookshelf');
    this.currentZone.secretLabBookshelfOpen = true;
    this.currentZone.secretLabBookshelfTargetZ = -10.35;
    if (this.currentZone.secretLabBookshelfCollider) {
      this.currentZone.secretLabBookshelfCollider.active = false;
    }
    item.mesh.rotation.z = 0.48;
    item.label = 'Sliding Bookcase Open';
    item.subLabel = 'Hidden Secret Laboratory exposed';
    this.mutantNavGrid.syncDynamicState(true);
    this.mutantPathRepathTimer = 0;
    this.audio.playUiSound('unlock');
    this.audio.playDoorCreak(new THREE.Vector3(9.62, 1.3, -13.0), true);
    this.emitNoiseImpulse(9.62, -13.0, 10.5);
    this.showWhisper('Mechanical latch disengaged — the heavy bookcase slid aside, exposing a Hidden Laboratory!');
    this.saveCheckpoint();
    this.emitHud();
  }

  private handleLockerInteraction(item: WorldInteractable): void {
    if (this.activeLocker) {
      this.exitLocker();
      return;
    }
    const locker = this.currentZone?.lockers.find((l) => l.id === item.id);
    if (!locker) return;

    this.activeLocker = locker;
    locker.collider.active = false;
    locker.doorCurrentAngle = -1.45;
    locker.doorTargetAngle = 0;
    locker.doorPivot.rotation.y = locker.doorCurrentAngle;
    this.playerPos.copy(locker.insidePos);
    this.yaw = locker.lookYaw;
    this.prevYawForBank = this.yaw;
    this.pitch = 0;
    locker.interactable.label = 'Exit Steel Locker';
    locker.interactable.subLabel = 'Kill lamp to recover sanity and hide';
    this.audio.playLockerLatch(locker.insidePos, true);
    this.emitNoiseImpulse(locker.outsidePos.x, locker.outsidePos.z, 8.5);
    this.showWhisper(
      this.flashlightOn
        ? 'Inside locker. Press F to kill your lamp while hiding.'
        : 'Inside locker. Breathing steady—entity cannot spot you.'
    );
    this.emitHud();
  }

  private exitLocker(): void {
    if (!this.activeLocker) return;
    const locker = this.activeLocker;
    const safePos = this.findSafeLockerExit(locker);
    this.playerPos.copy(safePos);
    locker.doorCurrentAngle = -1.45;
    locker.doorTargetAngle = 0;
    locker.doorPivot.rotation.y = locker.doorCurrentAngle;
    // Activate locker collider only once player is clear of its bounds
    locker.collider.active = true;
    locker.interactable.label = 'Hide in Steel Locker';
    locker.interactable.subLabel = 'Calms panic & breaks line of sight';
    this.audio.playLockerLatch(safePos, false);
    this.emitNoiseImpulse(safePos.x, safePos.z, 7.5);
    this.activeLocker = null;
    this.saveCheckpoint();
    this.emitHud();
  }

  private countCompletedTasks(): number {
    let count = 0;
    if (this.inventoryItems.has('item_brass_key')) count++;
    if (this.inventoryItems.has('item_hydro_card')) count++;
    if (this.inventoryItems.has('item_yard_key')) count++;
    if (this.unlockedDoors.has('swing_cells_armory')) count++;
    if (this.inventoryItems.has('item_heavy_torch')) count++;
    if (this.inventoryItems.has('item_relay_fuse')) count++;
    if (this.inventoryItems.has('item_crucifix')) count++;
    if (this.inventoryItems.has('item_vault_card')) count++;
    if (this.inventoryItems.has('item_infirmary_key')) count++;
    if (
      this.unlockedDoors.has('door_infirmary_to_hydro') ||
      this.unlockedDoors.has('door_infirmary_to_second_floor')
    )
      count++;
    if (this.inventoryItems.has('item_second_floor_hydro_card')) count++;
    if (this.unlockedDoors.has('elevator_second_floor')) count++;
    if (this.unlockedDoors.has('hidden_lab_bookshelf')) count++;
    if (this.inventoryItems.has('item_attic_ladder')) count++;
    if (this.unlockedDoors.has('second_floor_attic_hatch')) count++;
    if (this.solvedPuzzles.has('hydro_breaker')) count++;
    if (this.unlockedDoors.has('door_basement_lift')) count++;
    if (this.solvedPuzzles.has('basement_valves')) count++;
    if (this.cctvActivated) count++;
    if (this.soundOverloadDone) count++;
    if (this.unlockedDoors.has('door_vault_to_sewer')) count++;
    if (this.inventoryItems.has('item_crowbar')) count++;
    if (this.collectedNotes.has('note_10')) count++;
    if (this.mutantDead) count++;
    return count;
  }

  private triggerEnding(endingId: EndingId): void {
    this.audio.playUiSound(endingId === 'bad_death' ? 'mutant_roar' : 'unlock');
    this.completed = true;
    this.escapeActive = false;
    this.soundOverloadActive = false;
    this.elevatorRideActive = false;
    this.elevatorRideTimer = 0;
    this.mutantState = 'idle';
    this.mutantGroup.visible = false;
    this.endingId = endingId;
    this.saveCheckpoint();
    this.setPaused(true);
    this.callbacks.onOpenModal({
      type: 'ending',
      endingId,
      notesFound: this.collectedNotes.size,
      tasksCompleted: this.countCompletedTasks(),
      timeSeconds: Math.round(this.elapsedTapeSeconds),
      scaresEndured: this.scaresEndured,
      mutantDead: this.mutantDead,
    });
  }

  private triggerDeath(reason: string, fromOverloadTimeout: boolean, fromMutantKill = false): void {
    this.soundOverloadActive = false;
    this.escapeActive = false;
    this.mutantState = 'idle';
    this.resetMutantTransientState();
    this.mutantGroup.visible = false;
    if (fromMutantKill) {
      try {
        localStorage.removeItem(SAVE_STORAGE_KEY);
      } catch {
        // Ignore storage restrictions
      }
    }
    this.audio.playUiSound('blackout_collapse');
    this.audio.playUiSound('mutant_roar');
    this.manualCutTear = 1.0;
    this.setPaused(true);
    this.callbacks.onOpenModal({
      type: 'death',
      reason,
      fromOverloadTimeout,
      fromMutantKill,
    });
  }

  public retryFromDeath(): void {
    this.soundOverloadActive = false;
    this.soundOverloadTimer = 10.0;
    this.soundOverloadLastWholeSec = 10;
    this.elevatorRideActive = false;
    this.elevatorRideTimer = 0;
    this.sanity = Math.max(this.sanity, 68);
    this.battery = Math.max(this.battery, 55);
    this.stamina = 100;
    this.mutantStunTimer = 0;
    if (this.revolverAmmo === 0 && this.revolverReserve === 0) {
      this.revolverAmmo = this.zoneId === 'sewer' || this.zoneId === 'vault' ? 4 : 2;
    }

    if (this.zoneId === 'sewer') {
      if (this.revolverAmmo + this.revolverReserve < 3) {
        this.revolverAmmo = 3;
      }
      this.mutantDead = false;
      this.loadZone('sewer', true);
      this.showWhisper(
        'Shoot wounded Subject #408 in the culvert until it dies, then climb the south ladder!'
      );
    } else if (this.zoneId === 'vault') {
      this.cctvActivated = false;
      this.surgeryPlaybackTimer = 0;
      this.vaultDoorGrowlPlayed = false;
      this.vaultBreachTriggered = false;
      this.vaultBreachWaitingTurn = false;
      this.vaultBreachTurnTimer = 0;
      this.soundOverloadDone = false;
      this.vaultStage = 'idle';
      this.screenDubProgress = 0;
      this.screenAimLocked = false;
      this.vaultBossHp = this.vaultBossMaxHp;
      this.mutantState = 'idle';
      this.mutantGroup.visible = false;
      this.loadZone('vault', true);
      this.showWhisper(
        'Play Incident 408 on the console, film the jammed projector screen, and repel Subject #408 with your .38!'
      );
    } else {
      this.mutantVentCooldown = 8.0;
      this.loadZone(this.zoneId, true);
      this.showWhisper('Stay in illuminated rooms, mask your scent with deodorant [C], or hide in lockers.');
    }
    this.isPaused = false;
    this.requestPointerLock();
    this.saveCheckpoint();
    this.emitHud();
  }

  private handleValveInteraction(item: WorldInteractable): void {
    if (this.solvedPuzzles.has('basement_valves')) {
      this.showWhisper('All pressure valves are open. Proceed to the Vault Hatch.');
      return;
    }

    const expected =
      this.valveProgress === 0 ? 'valve_b' : this.valveProgress === 1 ? 'valve_c' : 'valve_a';
    if (item.id === expected) {
      this.valveProgress += 1;
      const boilerValve = this.currentZone?.boilerValves?.find((v) => v.id === item.id);
      if (boilerValve) {
        boilerValve.targetRotX += Math.PI * 1.5;
      } else {
        item.mesh.rotation.x += Math.PI * 1.5;
      }
      this.audio.playUiSound('valve_turn');

      if (this.valveProgress === 1) {
        item.label = 'Valve B (North Boiler) [Open]';
        this.showWhisper('Valve B bled. Pressure rising toward East Sump (Valve C).');
      } else if (this.valveProgress === 2) {
        item.label = 'Valve C (East Sump) [Open]';
        this.showWhisper('Valve C bled. Open Valve A (South Trunk) last.');
        if (!this.directorsPass) {
          this.director.triggerScriptedScare(
            this.entityGroup,
            this.playerPos,
            this.yaw,
            this.audio,
            'Something lunged from the steam!'
          );
        }
      } else if (this.valveProgress === 3) {
        item.label = 'Valve A (South Trunk) [Open]';
        this.solvedPuzzles.add('basement_valves');
        this.audio.playUiSound('unlock');
        const hasCard =
          this.unlockedDoors.has('door_basement_to_vault') ||
          this.inventoryItems.has('item_vault_card');
        this.showWhisper(
          hasCard
            ? 'CCTV Room Hatch drained! Swipe your Vault Keycard at the south-east hatch.'
            : 'Boilers bled, but the CCTV Hatch requires the Vault Keycard from Hydrotherapy Observation.'
        );
        const hatch = this.currentZone?.interactables.find((i) => i.id === 'door_basement_to_vault');
        if (hatch) {
          hatch.label = hasCard ? 'CCTV Room Hatch' : 'CCTV Room Hatch [Locked]';
          hatch.subLabel = hasCard
            ? 'Descend to CCTV Security Room'
            : 'Requires Vault Keycard (Hydrotherapy Observation)';
        }
      }
      this.saveCheckpoint();
      this.emitHud();
    } else {
      this.valveProgress = 0;
      if (this.currentZone?.boilerValves) {
        for (const bv of this.currentZone.boilerValves) {
          bv.targetRotX = 0;
        }
      }
      this.audio.playUiSound('locked');
      this.audio.playSpatialCue('pipe_creak', {
        x: this.playerPos.x,
        y: 2.2,
        z: this.playerPos.z,
      });
      this.showWhisper('Manifold jammed! Sequence reset. Check Maintenance Tag (B -> C -> A).');
      if (this.currentZone) {
        for (const inter of this.currentZone.interactables) {
          if (inter.id === 'valve_b') inter.label = 'Turn Valve B (North Boiler)';
          if (inter.id === 'valve_c') inter.label = 'Turn Valve C (East Sump)';
          if (inter.id === 'valve_a') inter.label = 'Turn Valve A (South Trunk)';
        }
      }
      this.saveCheckpoint();
      this.emitHud();
    }
  }

  private handleLightSwitchInteraction(item: WorldInteractable): void {
    if (!this.currentZone) return;
    const sw = this.currentZone.lightSwitches.find((s) => s.id === item.id);
    if (!sw) return;

    if (sw.requiresBreakerId && !this.solvedPuzzles.has(sw.requiresBreakerId)) {
      this.audio.playUiSound('locked');
      this.showWhisper('Dead switch — fix the St. Jude Ward Breaker Box first.');
      return;
    }

    sw.isOn = !sw.isOn;
    if (sw.isOn) {
      this.activeLightSwitches.add(sw.circuitId);
    } else {
      this.activeLightSwitches.delete(sw.circuitId);
    }
    sw.leverPivot.rotation.x = sw.isOn ? 0.55 : -0.55;
    sw.indicatorMat.color.setHex(sw.isOn ? 0xf2f2f2 : 0x2e2e2e);
    sw.interactable.subLabel = sw.isOn ? 'Turn Lights OFF' : 'Turn Lights ON';

    for (const fl of this.currentZone.flickerLights) {
      if (fl.circuitId === sw.circuitId) {
        fl.active = sw.isOn;
        fl.light.intensity = sw.isOn ? fl.baseIntensity : 0;
        if (fl.bulbMesh) {
          (fl.bulbMesh.material as THREE.MeshBasicMaterial).color.setHex(
            sw.isOn ? 0xf4f4f4 : 0x161616
          );
        }
      }
    }

    this.audio.playUiSound('breaker_flip');
    this.saveCheckpoint();
    this.emitHud();
  }

  private handleDoorInteraction(item: WorldInteractable): void {
    if (item.id === 'door_reception_front_sealed') {
      this.audio.playUiSound('locked');
      this.showWhisper(
        'Heavy iron chains and exterior deadbolts seal the main entrance — search inside the sanatorium.'
      );
      return;
    }

    if (item.id === 'door_reception_to_infirmary') {
      if (!this.unlockedDoors.has('door_infirmary') && !this.directorsPass) {
        if (this.inventoryItems.has('item_hydro_card')) {
          this.unlockedDoors.add('door_infirmary');
          this.audio.playUiSound('unlock');
          this.showWhisper('Swiped East Wing Keycard into St. Jude Large Infirmary.');
        } else {
          this.audio.playUiSound('locked');
          this.showWhisper('Keycard required. Check inside the Nurses’ Station.');
          return;
        }
      }
      this.loadZone('infirmary', true);
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'door_reception_to_cells') {
      this.audio.playUiSound('unlock');
      this.loadZone('cells', true);
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'door_cells_to_reception') {
      this.audio.playUiSound('unlock');
      this.loadZone('reception', true, { x: -12.0, z: 0, yaw: -Math.PI / 2 });
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'door_f2_west_fire_escape') {
      this.audio.playUiSound('locked');
      this.showWhisper(item.targetId ?? 'Padlocked fire exit stairwell — no escape here.');
      return;
    }

    if (item.id === 'door_vault_to_sewer') {
      if (!this.soundOverloadDone && !this.directorsPass) {
        this.audio.playUiSound('locked');
        this.showWhisper(
          'Storm Sewer Service Hatch is bolted shut! Play Incident 408, dub the jammed projector screen, and repel Subject #408 first.'
        );
        return;
      }
      const hasCrowbar = this.directorsPass || this.inventoryItems.has('item_crowbar');
      const hasSewerMap = this.directorsPass || this.collectedNotes.has('note_10');
      if (!hasCrowbar || !hasSewerMap) {
        this.audio.playUiSound('locked');
        this.showWhisper(
          !hasCrowbar && !hasSewerMap
            ? 'Hatch is bolted tight! Search the SE Sub-Basement Workbench for the Heavy Steel Crowbar & Storm Sewer Outfall Map.'
            : !hasCrowbar
              ? 'Too heavy to pry by hand! Find the Heavy Steel Crowbar on the SE Sub-Basement Workbench.'
              : 'Need the Storm Sewer Outfall Map from the SE Sub-Basement Workbench before descending.'
        );
        return;
      }
      this.unlockedDoors.add('door_vault_to_sewer');
      this.audio.playUiSound('unlock');
      this.showWhisper('Pried open the Storm Sewer Service Hatch — descending into the outfall culvert...');
      this.enterSecretSewerTunnel();
      return;
    }

    if (item.id === 'door_infirmary_to_reception') {
      this.audio.playUiSound('unlock');
      this.loadZone('reception', true, { x: 12.2, z: 0, yaw: Math.PI / 2 });
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'elevator_reception_to_second_floor') {
      const unlocked =
        this.directorsPass ||
        this.unlockedDoors.has('elevator_second_floor') ||
        this.unlockedDoors.has('door_infirmary_to_second_floor');
      const hasCard =
        this.directorsPass ||
        this.inventoryItems.has('item_second_floor_hydro_card') ||
        this.inventoryItems.has('item_elevator_card');
      if (!unlocked) {
        if (hasCard) {
          this.unlockedDoors.add('elevator_second_floor');
          this.audio.playUiSound('unlock');
          if (this.currentZone?.elevatorGateCollider) {
            this.currentZone.elevatorGateCollider.active = false;
          }
          item.label = 'Service Elevator (Floor 1)';
          item.subLabel = 'Ride Up to Second Floor (Offices, Wards & Lab)';
          this.setElevatorIndicatorDisplay(1, false);
          this.showWhisper('Swiped Second Floor Elevator Keycard — riding up to Floor 2...');
          this.startElevatorRide('up', 'second_floor');
        } else {
          this.audio.playUiSound('locked');
          this.showWhisper(
            'Service elevator locked! Search the Hydrotherapy Observation Booth for the Second Floor Elevator Keycard.'
          );
        }
        return;
      }
      this.startElevatorRide('up', 'second_floor');
      return;
    }

    if (item.id === 'elevator_second_floor_to_reception' || item.id === 'door_second_floor_to_infirmary') {
      this.startElevatorRide('down', 'reception');
      return;
    }

    if (item.id === 'door_second_floor_to_attic') {
      if (!this.directorsPass && !this.unlockedDoors.has('second_floor_attic_hatch')) {
        if (this.inventoryItems.has('item_attic_ladder')) {
          this.unlockedDoors.add('second_floor_attic_hatch');
          if (this.currentZone?.placedAtticLadder) {
            this.currentZone.placedAtticLadder.visible = true;
          }
          item.label = 'Climb Into Concealed Attic';
          item.subLabel = 'Ascend to Concealed Rafters & Clock Loft Attic';
          this.audio.playUiSound('unlock');
          this.showWhisper('Deployed Wooden Extension Ladder beneath the Ceiling Hatch — climbing into the Attic...');
        } else {
          this.audio.playUiSound('locked');
          this.showWhisper(
            'The ceiling attic hatch is 3.6m up. Find the Wooden Extension Ladder in the SE Orderly Equipment Room.'
          );
          return;
        }
      } else {
        this.audio.playUiSound('unlock');
      }
      this.loadZone('attic', true);
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'door_attic_to_second_floor') {
      this.audio.playUiSound('unlock');
      this.loadZone('second_floor', true, { x: -14.2, z: 7.7, yaw: 0 });
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'door_infirmary_to_hydro' || item.id === 'door_infirmary_to_second_floor') {
      if (
        !this.directorsPass &&
        !this.unlockedDoors.has('door_infirmary_to_hydro') &&
        !this.unlockedDoors.has('door_infirmary_to_second_floor')
      ) {
        if (this.inventoryItems.has('item_infirmary_key')) {
          this.unlockedDoors.add('door_infirmary_to_hydro');
          this.audio.playUiSound('unlock');
          this.showWhisper('Unlocked Hydrotherapy Wing Airlock.');
        } else {
          this.audio.playUiSound('locked');
          this.showWhisper('Airlock locked. Search the South-West Surgical Scrub Room in the Infirmary.');
          return;
        }
      }
      this.loadZone('hydrotherapy', true);
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'door_hydro_to_infirmary' || item.id === 'door_hydro_to_second_floor') {
      this.audio.playUiSound('unlock');
      this.loadZone('infirmary', true, { x: 14.0, z: 0, yaw: Math.PI / 2 });
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'door_hydro_to_basement') {
      if (!this.directorsPass && !this.solvedPuzzles.has('hydro_breaker')) {
        this.audio.playUiSound('locked');
        this.showWhisper('Service lift has no power. Configure the Breaker Cabinet.');
        return;
      }
      if (!this.directorsPass && !this.unlockedDoors.has('door_basement_lift')) {
        this.audio.playUiSound('locked');
        this.showWhisper('Lift requires 4-digit override code on the adjacent keypad.');
        return;
      }
      this.audio.playUiSound('unlock');
      this.loadZone('basement', true);
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'door_basement_to_vault') {
      if (!this.directorsPass && !this.solvedPuzzles.has('basement_valves')) {
        this.audio.playUiSound('locked');
        this.showWhisper('Stairwell flooded. Bleed Boiler Valves B -> C -> A first.');
        return;
      }
      if (
        !this.directorsPass &&
        !this.unlockedDoors.has('door_basement_to_vault') &&
        !this.inventoryItems.has('item_vault_card')
      ) {
        this.audio.playUiSound('locked');
        this.showWhisper(
          'Vault Hatch keycard slot blinking red. Find the Vault Security Keycard in Hydrotherapy Observation.'
        );
        return;
      }
      this.unlockedDoors.add('door_basement_to_vault');
      this.audio.playUiSound('unlock');
      this.loadZone('vault', true);
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'door_vault_to_basement') {
      this.audio.playUiSound('unlock');
      this.loadZone('basement', true, { x: 13.8, z: 10.5, yaw: Math.PI / 2 });
      if (this.soundOverloadDone) {
        this.showWhisper(
          'Returned to Flooded Sub-Basement. Grab the Crowbar & Storm Sewer Outfall Map on the SE workbench, then return to CCTV’s East Sewer Hatch.'
        );
      }
      this.saveCheckpoint();
      return;
    }

    const targetZone = item.targetId as ZoneId | undefined;
    if (targetZone) {
      this.audio.playUiSound('unlock');
      this.loadZone(targetZone, true);
      this.saveCheckpoint();
    }
  }

  private activateCctvSystem(): void {
    this.cctvActivated = true;
    this.vaultStage = 'screening';
    this.surgeryPlaybackTimer = 0;
    this.screenDubProgress = 0;
    this.screenAimLocked = false;
    this.screenDubTickAccum = 0;
    this.vaultDoorGrowlPlayed = false;
    this.vaultBreachTriggered = false;
    this.vaultBreachWaitingTurn = false;
    this.vaultBreachTurnTimer = 0;
    this.entityGroup.visible = false;
    this.manualCutTear = 0.85;
    this.audio.playUiSound('tape_insert');
    this.audio.playUiSound('unlock');

    if (this.currentZone) {
      const deckInter = this.currentZone.interactables.find((i) => i.id === 'master_broadcast_deck');
      if (deckInter) {
        deckInter.label = 'Screening Incident 408...';
        deckInter.subLabel = 'Watch North Wall Projection Screen';
      }
      if (this.currentZone.projectorSpot) {
        this.currentZone.projectorSpot.intensity = 17.5;
      }
      if (this.currentZone.projectorBounceLight) {
        this.currentZone.projectorBounceLight.intensity = 3.6;
      }
      if (this.currentZone.projectorBeamMesh) {
        this.currentZone.projectorBeamMesh.visible = true;
      }
      if (this.currentZone.vaultAnteDoor && this.playerPos.z < 10.8) {
        const door = this.currentZone.vaultAnteDoor;
        door.isOpen = false;
        door.locked = true;
        door.targetAngle = 0;
        door.collider.active = true;
        door.interactable.subLabel = 'Sealed During Screening';
        this.audio.playDoorCreak(door.worldPos, false);
      }
    }

    this.surgeryVideo.update(true, 0, false, false);
    this.showWhisper('Projector online! Watch Incident 408 on the North Wall screen...');
    this.emitHud();
  }

  private triggerProjectorJam(): void {
    if (this.vaultStage !== 'screening') return;
    this.vaultStage = 'jammed';
    this.screenDubProgress = 0;
    this.screenAimLocked = false;
    this.screenDubTickAccum = 0;
    this.surgeryPlaybackTimer = 0;
    this.manualCutTear = 0.72;
    this.audio.playUiSound('projector_jam');

    if (this.currentZone) {
      const deckInter = this.currentZone.interactables.find((i) => i.id === 'master_broadcast_deck');
      if (deckInter) {
        deckInter.label = 'Projector Cassette Jammed';
        deckInter.subLabel = 'Aim Camcorder Directly at North Wall Screen';
      }
    }

    this.surgeryVideo.update(true, 0, true, false);
    this.showWhisper(
      'The master tape jammed inside the projector! Aim your camcorder directly at the North Screen to record the footage!'
    );
    this.saveCheckpoint();
    this.emitHud();
  }

  private enterSecretSewerTunnel(): void {
    this.stamina = 100;
    this.audio.playUiSound(this.mutantDead ? 'unlock' : 'mutant_roar');
    this.loadZone('sewer', true);
    this.saveCheckpoint();
    this.showWhisper(
      this.mutantDead
        ? 'Flooded storm sewer — climb the vertical exit ladder at the south shaft!'
        : 'Wounded Subject #408 is blocking the flooded culvert ahead! Shoot it until it dies, then climb the south ladder!'
    );
    this.emitHud();
  }

  private setElevatorIndicatorDisplay(floor: 1 | 2 | 'transit', locked = false): void {
    const ctx = this.currentZone?.elevatorIndicatorCtx;
    const tex = this.currentZone?.elevatorIndicatorTex;
    if (!ctx || !tex) return;
    ctx.fillStyle = '#0d0d0d';
    ctx.fillRect(0, 0, 256, 80);
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 72);
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (locked) {
      ctx.fillStyle = '#737373';
      ctx.fillText('LOCKED · CARD', 128, 42);
    } else {
      ctx.fillStyle = floor === 1 ? '#f5e7b2' : '#404040';
      ctx.fillText('1F', 64, 42);
      ctx.fillStyle = floor === 'transit' ? '#f5e7b2' : '#525252';
      ctx.fillText(floor === 'transit' ? '▲▼' : '·', 128, 42);
      ctx.fillStyle = floor === 2 ? '#f5e7b2' : '#404040';
      ctx.fillText('2F', 192, 42);
    }
    tex.needsUpdate = true;
  }

  private startElevatorRide(direction: 'up' | 'down', targetZone: ZoneId): void {
    if (this.elevatorRideActive) {
      return;
    }
    if (this.activeLocker) {
      this.activeLocker = null;
    }
    this.elevatorRideActive = true;
    this.elevatorRideTimer = 0;
    this.elevatorRideDirection = direction;
    this.elevatorRideTargetZone = targetZone;
    this.elevatorRideSwapped = false;
    this.elevatorGateSoundPlayed = false;
    this.elevatorHumSoundPlayed = false;
    this.elevatorChimeSoundPlayed = false;
    this.hoveredInteractable = null;
    this.audio.playUiSound('click');
    this.emitHud();
  }

  public solveKeypad(puzzleId: string): void {
    this.audio.playUiSound('unlock');

    if (puzzleId === 'door_basement_lift' && this.currentZone) {
      this.unlockedDoors.add(puzzleId);
      const kp = this.currentZone.interactables.find((i) => i.id === 'keypad_basement_lift');
      if (kp) kp.subLabel = 'Unlocked (0408)';
      const door = this.currentZone.interactables.find((i) => i.id === 'door_hydro_to_basement');
      if (door) {
        door.label = 'Sub-Basement Service Lift';
        door.subLabel = 'Descend to Flooded Sub-Basement';
      }
      this.showWhisper('Service lift override accepted. Enter the lift.');
    }
    this.saveCheckpoint();
    this.emitHud();
  }

  public updateBreaker(puzzleId: string, switches: [boolean, boolean, boolean]): boolean {
    this.audio.playUiSound('breaker_flip');

    if (puzzleId === 'ward_breaker') {
      this.wardBreakerState = [...switches] as [boolean, boolean, boolean];
      if (switches[0] && switches[1] && !switches[2]) {
        this.solvedPuzzles.add('ward_breaker');
        this.audio.playUiSound('unlock');
        if (this.currentZone) {
          const br = this.currentZone.interactables.find((i) => i.id === 'puzzle_ward_breaker');
          if (br) br.subLabel = 'Ward Lights Energized';
          for (const sw of this.currentZone.lightSwitches) {
            if (sw.requiresBreakerId === 'ward_breaker') {
              sw.interactable.subLabel = sw.isOn ? 'Turn Lights OFF' : 'Turn Lights ON';
            }
          }
        }
        this.showWhisper(
          'St. Jude Ward power restored! Wall light switches across the Infirmary are now live.'
        );
        this.saveCheckpoint();
        this.emitHud();
        return true;
      }
      this.saveCheckpoint();
      this.emitHud();
      return false;
    }

    this.breakerState = [...switches] as [boolean, boolean, boolean];
    if (switches[0] && !switches[1] && switches[2]) {
      this.solvedPuzzles.add('hydro_breaker');
      this.audio.playUiSound('unlock');
      if (this.currentZone) {
        const br = this.currentZone.interactables.find((i) => i.id === 'puzzle_hydro_breaker');
        if (br) br.subLabel = 'Lift Relay Energized';
        const kp = this.currentZone.interactables.find((i) => i.id === 'keypad_basement_lift');
        if (kp) {
          kp.subLabel = this.unlockedDoors.has('door_basement_lift')
            ? 'Unlocked (0408)'
            : 'Enter 4-Digit Override Code';
        }
      }
      this.showWhisper('Lift relay energized! Enter override code on the lift keypad.');
      this.saveCheckpoint();
      this.emitHud();
      return true;
    }
    this.saveCheckpoint();
    this.emitHud();
    return false;
  }

  public getCollectedNotes(): string[] {
    return Array.from(this.collectedNotes);
  }

  public getBreakerState(puzzleId?: string): [boolean, boolean, boolean] {
    if (puzzleId === 'ward_breaker') {
      return [...this.wardBreakerState] as [boolean, boolean, boolean];
    }
    return [...this.breakerState] as [boolean, boolean, boolean];
  }

  public getObjectiveWhisper(): string {
    if (this.zoneId === 'sewer') {
      if (!this.mutantDead) {
        return `Kill wounded Subject #408 with your .38 revolver [G] (${this.sewerBossHp} left), then climb the south exit ladder!`;
      }
      return 'Subject #408 dead! Climb the vertical exit ladder at the south end of the culvert to escape!';
    }
    if (this.vaultStage === 'boss_waiting_turn') {
      return 'BLAST DOOR BREACHED BEHIND YOU — TURN AROUND AND DRAW YOUR .38!';
    }
    if (this.vaultStage === 'boss_fight') {
      return `SUBJECT #408 ATTACKING! Fire .38 rounds [G] to drive it back (${this.vaultBossHp}/${this.vaultBossMaxHp})!`;
    }
    if (this.vaultStage === 'jammed' || this.vaultStage === 'recording') {
      return `CASSETTE JAMMED! Aim your Sony Betamovie directly at the North Wall Screen to record (${Math.round(this.screenDubProgress * 100)}%)!`;
    }
    if (this.vaultStage === 'cleared' || this.soundOverloadDone) {
      if (!this.inventoryItems.has('item_crowbar') || !this.collectedNotes.has('note_10')) {
        return 'Mutant repelled! Search the SE Sub-Basement Workbench for the Heavy Crowbar & Storm Sewer Outfall Map.';
      }
      return this.zoneId === 'vault'
        ? 'Pry open the East Storm Sewer Service Hatch to descend into the outfall tunnel!'
        : 'Return to the CCTV Room and pry open the East Storm Sewer Service Hatch!';
    }
    if (this.vaultStage === 'screening' || this.cctvActivated) {
      return this.surgeryPlaybackTimer >= 10.5
        ? 'Screening finished — retrieve the master tape from the CCTV Console!'
        : 'Watch Incident 408 on the North Wall Projector Screen...';
    }
    if (this.zoneId === 'reception') {
      if (this.inventoryItems.has('item_second_floor_hydro_card') && !this.visitedChapters.has('second_floor')) {
        return 'Use the Service Elevator in North-East Main Reception Lobby to ascend to the Second Floor.';
      }
      if (!this.inventoryItems.has('item_brass_key')) {
        return 'Search the reception desk, Isolation Cells (101–104), or Detention Cells for the Brass Wing Key.';
      }
      if (!this.inventoryItems.has('item_hydro_card')) {
        return 'Unlock the Nurses’ Station with the Brass Wing Key to retrieve the East Wing Keycard.';
      }
      return 'Proceed east into St. Jude Large Infirmary.';
    }
    if (this.zoneId === 'cells') {
      if (!this.inventoryItems.has('item_yard_key')) {
        return 'Search Detention Cells (P-01 to P-06) for field records and the Detention Supply Cage Key.';
      }
      if (!this.inventoryItems.has('item_relay_fuse') || !this.inventoryItems.has('item_heavy_torch')) {
        return 'Unlock the NE Detention Supply Cage for the Heavy Searchlight Torch & High-Voltage Fuse.';
      }
      return 'Return east to Main Reception and proceed toward St. Jude Large Infirmary.';
    }
    if (this.zoneId === 'infirmary') {
      if (!this.inventoryItems.has('item_infirmary_key')) {
        return 'Search the 14-bed Large Infirmary & SW Scrub Room for the Hydrotherapy Airlock Key (check NW Isolation for the Crucifix).';
      }
      return 'Unlock the East Airlock Door into the Hydrotherapy & Observation Wing.';
    }
    if (this.zoneId === 'second_floor') {
      if (!this.unlockedDoors.has('hidden_lab_bookshelf')) {
        return 'Explore the Second Floor (Staff, Offices, Wards, Storage) and pull the tilted book lever in Dr. Mercer’s Office.';
      }
      if (!this.collectedNotes.has('note_26')) {
        return 'Search Dr. Mercer’s Hidden Secret Laboratory behind the bookcase for Compound 408 files & lab logs.';
      }
      if (!this.inventoryItems.has('item_attic_ladder') && !this.unlockedDoors.has('second_floor_attic_hatch')) {
        return 'Find the Wooden Extension Ladder in the SE Orderly Room to reach the SW Storage Ceiling Attic Hatch.';
      }
      if (!this.unlockedDoors.has('second_floor_attic_hatch')) {
        return 'Use your Extension Ladder at the SW Storage Ceiling Attic Hatch to investigate the Attic.';
      }
      return 'Ride the Service Elevator in the Spine Corridor back down to Main Reception Lobby (or search the Attic).';
    }
    if (this.zoneId === 'attic') {
      if (!this.collectedNotes.has('note_27') || !this.collectedNotes.has('note_28')) {
        return 'Search the dusty rafters, 1954 Clock Dormer desk, and storage crates for hidden 1981 Blacklake cover-up files.';
      }
      return 'Descend the floor hatch ladder back to Second Floor Archive Storage.';
    }
    if (this.zoneId === 'hydrotherapy') {
      if (!this.inventoryItems.has('item_second_floor_hydro_card')) {
        return 'Search the Observation Booth desk for the Vault Keycard & Second Floor Elevator Keycard.';
      }
      if (!this.solvedPuzzles.has('hydro_breaker')) {
        if (!this.inventoryItems.has('item_relay_fuse')) {
          return 'Breaker missing High-Voltage Fuse — unlock the Detention Supply Cage in The Cells.';
        }
        return 'Install the Relay Fuse at the Breaker Cabinet (I UP · II DN · III UP).';
      }
      if (!this.unlockedDoors.has('door_basement_lift')) {
        return 'Enter the 4-digit Lift Override Code (0408) at the East Service Lift.';
      }
      return 'Take the Service Lift down into the Flooded Sub-Basement (or ride the Reception Elevator up to Floor 2).';
    }
    if (this.zoneId === 'basement') {
      if (!this.solvedPuzzles.has('basement_valves')) {
        return `Bleed the boiler valves in sequence: B -> C -> A (${this.valveProgress}/3 open).`;
      }
      if (!this.inventoryItems.has('item_crowbar') || !this.collectedNotes.has('note_10')) {
        return 'Search the SE Sub-Basement Workbench for the Heavy Steel Crowbar & Storm Sewer Outfall Map.';
      }
      if (
        !this.unlockedDoors.has('door_basement_to_vault') &&
        !this.inventoryItems.has('item_vault_card')
      ) {
        return 'Hatch drained, but requires Vault Keycard — search the Hydrotherapy Observation Booth.';
      }
      return 'Descend to the CCTV Room to activate the projector and record the Incident 408 evidence.';
    }
    return 'Activate the CCTV Console & dub Incident 408 onto your Betamax cassette.';
  }

  private resolveFloorSurface(x: number, z: number): FloorSurface {
    if (!this.currentZone) return 'concrete';
    for (const sz of this.currentZone.surfaceZones) {
      if (x >= sz.minX && x <= sz.maxX && z >= sz.minZ && z <= sz.maxZ) {
        return sz.surface;
      }
    }
    return this.currentZone.defaultSurface;
  }

  private tryMovePlayer(dx: number, dz: number): void {
    if (!this.currentZone) return;
    const radius = 0.36;
    const collides = (tx: number, tz: number, col: AabbCollider) =>
      col.active &&
      tx + radius > col.minX &&
      tx - radius < col.maxX &&
      tz + radius > col.minZ &&
      tz - radius < col.maxZ;

    // Penetration-safe X step: allow sliding out if currently overlapping a collider
    let nextX = this.playerPos.x + dx;
    for (const col of this.currentZone.colliders) {
      if (collides(nextX, this.playerPos.z, col)) {
        const alreadyInside = collides(this.playerPos.x, this.playerPos.z, col);
        const cx = (col.minX + col.maxX) * 0.5;
        if (alreadyInside && Math.abs(nextX - cx) > Math.abs(this.playerPos.x - cx)) {
          continue;
        }
        nextX = this.playerPos.x;
        break;
      }
    }
    this.playerPos.x = nextX;

    // Penetration-safe Z step
    let nextZ = this.playerPos.z + dz;
    for (const col of this.currentZone.colliders) {
      if (collides(this.playerPos.x, nextZ, col)) {
        const alreadyInside = collides(this.playerPos.x, this.playerPos.z, col);
        const cz = (col.minZ + col.maxZ) * 0.5;
        if (alreadyInside && Math.abs(nextZ - cz) > Math.abs(this.playerPos.z - cz)) {
          continue;
        }
        nextZ = this.playerPos.z;
        break;
      }
    }
    this.playerPos.z = nextZ;
  }

  private triggerSignalBlackout(): void {
    if (this.activeLocker) {
      this.exitLocker();
    }
    this.audio.playUiSound('blackout_collapse');
    this.blackoutBanner = 'SIGNAL LOST — RECOVERING TAPE HEAD';
    this.blackoutBannerTimer = 3.4;
    this.blackoutFlashTimer = 1.65;
    this.manualCutTear = 1.0;

    if (this.currentZone) {
      this.playerPos.copy(this.currentZone.spawnPos);
      this.yaw = this.currentZone.spawnYaw;
      this.pitch = 0;
    }
    this.sanity = 48;
    this.battery = Math.max(this.battery, 25);
    this.saveCheckpoint();
    this.emitHud();
  }

  private updateFrame(dt: number): void {
    this.elapsed += dt;
    if (this.cutBannerTimer > 0) {
      this.cutBannerTimer -= dt;
      if (this.cutBannerTimer <= 0) this.cutBanner = null;
    }
    if (this.activeWhisperTimer > 0) {
      this.activeWhisperTimer -= dt;
      if (this.activeWhisperTimer <= 0) this.activeWhisper = null;
    }
    if (this.chapterCardTimer > 0) {
      this.chapterCardTimer -= dt;
      if (this.chapterCardTimer <= 0) this.chapterCard = null;
    }
    if (this.blackoutBannerTimer > 0) {
      this.blackoutBannerTimer -= dt;
      if (this.blackoutBannerTimer <= 0) this.blackoutBanner = null;
    }
    if (this.blackoutFlashTimer > 0) {
      this.blackoutFlashTimer = Math.max(0, this.blackoutFlashTimer - dt);
    }
    this.manualCutTear = Math.max(0, this.manualCutTear - dt * 0.9);

    // Update flickering ceiling lights, swinging doors, particles, & water shader
    if (this.currentZone) {
      if (this.currentZone.waterUniforms) {
        this.currentZone.waterUniforms.uTime.value = this.elapsed;
      }
      if (this.currentZone.windUniforms) {
        this.currentZone.windUniforms.uTime.value = this.elapsed;
      }
      if (this.currentZone.moonLight) {
        this.currentZone.moonLight.position.set(
          -24 + Math.sin(this.elapsed * 0.14) * 5.5,
          28,
          -18 + Math.cos(this.elapsed * 0.11) * 4.5
        );
      }
      for (const fl of this.currentZone.flickerLights) {
        if (!fl.active) {
          fl.light.intensity = 0;
          if (fl.bulbMesh) {
            (fl.bulbMesh.material as THREE.MeshBasicMaterial).color.setHex(0x161616);
          }
          continue;
        }
        const wave =
          Math.sin(this.elapsed * fl.speed + fl.phase) *
          Math.sin(this.elapsed * (fl.speed * 2.3) + fl.phase);
        const dropout = fl.steady
          ? 0.96 + Math.sin(this.elapsed * 24 + fl.phase) * 0.04
          : wave > 0.72
            ? 0.12
            : 1.0;
        const escapeBoost = this.escapeActive ? (Math.sin(this.elapsed * 16) > 0 ? 1.5 : 0.15) : 1.0;
        const directorDrop = this.isPlaying ? this.previewLightsBlackout : 1.0;
        fl.light.intensity = fl.baseIntensity * dropout * escapeBoost * directorDrop;
        if (fl.bulbMesh) {
          (fl.bulbMesh.material as THREE.MeshBasicMaterial).color.setScalar(
            dropout < 0.5 || directorDrop < 0.5 ? 0.16 : 0.98
          );
        }
      }
      {
        const litRatio = this.getIndoorLitRoomRatio();
        const rawNvLift = this.isRawVisualsActive() && this.nightVisionOn ? 0.48 : 0;
        const targetAmbient = Math.max(
          rawNvLift,
          litRatio > 0
            ? Math.max(this.currentZone.ambientIntensity, 0.32 * litRatio)
            : this.currentZone.ambientIntensity
        );
        const targetFog =
          litRatio > 0
            ? this.currentZone.fogDensity * (1 - 0.42 * litRatio)
            : this.currentZone.fogDensity;
        this.ambientLight.intensity = THREE.MathUtils.damp(
          this.ambientLight.intensity,
          targetAmbient,
          16,
          dt
        );
        const fog = this.scene.fog as THREE.FogExp2;
        fog.density = THREE.MathUtils.damp(
          fog.density,
          this.isRawVisualsActive() ? targetFog * 0.72 : targetFog,
          14,
          dt
        );
      }
      for (const door of this.currentZone.swingingDoors) {
        if (Math.abs(door.currentAngle - door.targetAngle) > 0.002) {
          door.currentAngle = THREE.MathUtils.damp(door.currentAngle, door.targetAngle, 7.5, dt);
          door.pivot.rotation.y = door.baseRotY + door.currentAngle;
          if (door.secondPivot && door.secondBaseRotY !== undefined) {
            door.secondPivot.rotation.y = door.secondBaseRotY - door.currentAngle;
          }
        }
      }
      if (
        this.currentZone.secretLabBookshelf &&
        this.currentZone.secretLabBookshelfTargetZ !== undefined &&
        Math.abs(
          this.currentZone.secretLabBookshelf.position.z -
            this.currentZone.secretLabBookshelfTargetZ
        ) > 0.002
      ) {
        this.currentZone.secretLabBookshelf.position.z = THREE.MathUtils.damp(
          this.currentZone.secretLabBookshelf.position.z,
          this.currentZone.secretLabBookshelfTargetZ,
          3.4,
          dt
        );
      }
      for (const locker of this.currentZone.lockers) {
        if (Math.abs(locker.doorCurrentAngle - locker.doorTargetAngle) > 0.002) {
          locker.doorCurrentAngle = THREE.MathUtils.damp(
            locker.doorCurrentAngle,
            locker.doorTargetAngle,
            7.0,
            dt
          );
          locker.doorPivot.rotation.y = locker.doorCurrentAngle;
        }
      }
      if (this.currentZone.boilerValves) {
        for (const bv of this.currentZone.boilerValves) {
          if (Math.abs(bv.currentRotX - bv.targetRotX) > 0.002) {
            bv.currentRotX = THREE.MathUtils.damp(bv.currentRotX, bv.targetRotX, 6.2, dt);
            bv.mesh.rotation.x = bv.currentRotX;
          }
        }
      }
      if (this.currentZone.particles) {
        const posAttr = this.currentZone.particles.geometry.getAttribute(
          'position'
        ) as THREE.BufferAttribute;
        const driftY = this.currentZone.particleDriftY ?? 0.08;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < posAttr.count; i++) {
          const idx = i * 3;
          arr[idx + 1] += driftY * dt;
          arr[idx] += Math.sin(this.elapsed * 0.6 + i) * 0.025 * dt;
          if (arr[idx + 1] > 3.3) arr[idx + 1] = 0.2;
        }
        posAttr.needsUpdate = true;
      }
    }

    // Title screen slow haunting pan inside Main Reception
    if (!this.isPlaying) {
      this.revolverGroup.visible = false;
      this.muzzleFlashLight.intensity = 0;
      this.muzzleFlashMesh.visible = false;
      this.camera.position.set(Math.sin(this.elapsed * 0.14) * 1.15, 1.85, 11.2);
      this.camera.lookAt(0.25, 1.55, -2.5);
      this.camera.getWorldDirection(_forwardVec);
      this.camcorderSpot.position.copy(this.camera.position);
      this.camcorderSpillSpot.position.copy(this.camera.position);
      this.camcorderTarget.position.set(0.25, 1.45, -2.5);
      this.camcorderSpot.intensity = 22.0;
      this.camcorderSpillSpot.intensity = 4.2;
      this.camcorderFillLight.position
        .copy(this.camera.position)
        .addScaledVector(_forwardVec, 0.9);
      this.camcorderFillLight.intensity = 0.8;
      this.heavyTorchSpot.intensity = 0;
      this.heavyTorchSpill.intensity = 0;

      this.vhsPipeline.uniforms.uTime.value = this.elapsed;
      this.vhsPipeline.uniforms.uGrain.value = this.settings.vhsGrain;
      this.vhsPipeline.uniforms.uTrackingTear.value =
        0.06 + (Math.sin(this.elapsed * 0.9) > 0.94 ? 0.25 : 0);
      this.vhsPipeline.uniforms.uNightVision.value = 0;
      this.vhsPipeline.uniforms.uFlash.value = 0;
      this.vhsPipeline.uniforms.uBlackout.value = 0;
      this.vhsPipeline.uniforms.uZoom.value = 1.0;
      this.vhsPipeline.uniforms.uSanityWarp.value = 0;
      this.vhsPipeline.uniforms.uLockerSlits.value = 0;
      return;
    }

    if (this.isPaused) {
      this.vhsPipeline.uniforms.uTime.value = this.elapsed;
      return;
    }

    // Brief Indoor Radio & Sony Betamovie Power-Up Intro inside Main Reception
    if (this.prologueActive) {
      this.revolverGroup.visible = false;
      this.prologueTimer += dt;
      if (this.prologueTimer < 2.2) {
        this.prologueCaption = 'AUG 03 1986 // BLACKLAKE MAIN RECEPTION';
      } else {
        this.prologueCaption =
          'Dispatch Radio: Four investigators vanished inside three weeks ago. Sony Betamovie & .38 online.';
      }

      const targetPitch = this.prologueTimer < 2.0 ? 0.08 : 0.0;
      this.pitch = THREE.MathUtils.damp(this.pitch, targetPitch, 1.4, dt);
      this.camera.position.set(
        Math.sin(this.elapsed * 0.5) * 0.03,
        1.65 + Math.sin(this.elapsed * 1.1) * 0.012,
        11.4 - Math.min(0.45, this.prologueTimer * 0.08)
      );
      const euler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
      this.camera.quaternion.setFromEuler(euler);
      this.camera.getWorldDirection(_forwardVec);
      this.camcorderSpot.position.copy(this.camera.position);
      this.camcorderSpillSpot.position.copy(this.camera.position);
      this.camcorderTarget.position.copy(this.camera.position).addScaledVector(_forwardVec, 8);
      this.camcorderSpot.intensity = 9.5;
      this.camcorderSpillSpot.intensity = 2.2;
      this.camcorderFillLight.position
        .copy(this.camera.position)
        .addScaledVector(_forwardVec, 0.7);
      this.camcorderFillLight.intensity = 0.5;
      this.heavyTorchSpot.intensity = 0;
      this.heavyTorchSpill.intensity = 0;

      this.vhsPipeline.uniforms.uTime.value = this.elapsed;
      this.vhsPipeline.uniforms.uGrain.value = this.settings.vhsGrain;
      this.vhsPipeline.uniforms.uTrackingTear.value = Math.max(0.05, this.manualCutTear);
      this.vhsPipeline.uniforms.uNightVision.value = 0;
      this.vhsPipeline.uniforms.uFlash.value = 0;
      this.vhsPipeline.uniforms.uBlackout.value = this.prologueTimer < 0.8 ? 1.0 - this.prologueTimer / 0.8 : 0;
      this.vhsPipeline.uniforms.uZoom.value = 1.0;
      this.vhsPipeline.uniforms.uSanityWarp.value = 0;
      this.vhsPipeline.uniforms.uLockerSlits.value = 0;

      if (this.prologueTimer >= 4.5) {
        this.skipPrologue(false);
      } else {
        this.hudEmitAccum += dt;
        if (this.hudEmitAccum >= 0.08) {
          this.hudEmitAccum = 0;
          this.emitHud();
        }
      }
      return;
    }

    this.elapsedTapeSeconds += dt;

    if (!this.chapterCard && this.onboardingStep >= 0 && this.onboardingStep < 3) {
      this.onboardingStepTimer -= dt;
      if (this.onboardingStepTimer <= 0) {
        this.nextOnboardingTip();
      }
    }

    // Live 3D Service Elevator Ride Choreography (Main Reception <-> Second Floor)
    if (this.elevatorRideActive) {
      this.revolverGroup.visible = false;
      this.elevatorRideTimer += dt;
      const t = this.elevatorRideTimer;
      const goingUp = this.elevatorRideDirection === 'up';

      // Target inside-cab center & gate-facing orientation for current floor (shared vertical core at x = 4.3)
      const inReception = this.zoneId === 'reception';
      const cabTargetX = 4.3;
      const cabTargetZ = inReception ? 3.33 : 3.62;
      const cabTargetYaw = inReception ? Math.PI : 0;

      this.playerPos.x = THREE.MathUtils.damp(this.playerPos.x, cabTargetX, 7.5, dt);
      this.playerPos.z = THREE.MathUtils.damp(this.playerPos.z, cabTargetZ, 7.5, dt);
      // Shortest angular damping toward cab gate
      let yawDelta = cabTargetYaw - this.yaw;
      while (yawDelta > Math.PI) yawDelta -= Math.PI * 2;
      while (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
      this.yaw += yawDelta * (1 - Math.exp(-6.5 * dt));
      this.pitch = THREE.MathUtils.damp(this.pitch, 0.04, 6.0, dt);

      // Phase 1: Gate slides closed (0.2s -> 0.7s)
      if (t >= 0.22 && !this.elevatorGateSoundPlayed) {
        this.elevatorGateSoundPlayed = true;
        this.audio.playUiSound('elevator_gate');
        this.setElevatorIndicatorDisplay('transit', false);
      }
      // Phase 2: Mechanical cab hum & cable rumble (0.75s -> 2.55s)
      if (t >= 0.75 && !this.elevatorHumSoundPlayed) {
        this.elevatorHumSoundPlayed = true;
        this.audio.playUiSound('elevator_hum');
      }

      // Mid-shaft seamless zone swap directly inside destination cab at t >= 1.65s
      if (t >= 1.65 && !this.elevatorRideSwapped) {
        this.elevatorRideSwapped = true;
        const destSpawn =
          this.elevatorRideTargetZone === 'second_floor'
            ? { x: 4.3, z: 3.62, yaw: 0 }
            : { x: 4.3, z: 3.33, yaw: Math.PI };
        this.loadZone(this.elevatorRideTargetZone, true, destSpawn);
        this.setElevatorIndicatorDisplay('transit', false);
      }

      // Phase 3: Arrival chime & gate opens onto destination floor (2.55s -> 3.4s)
      if (t >= 2.55 && !this.elevatorChimeSoundPlayed) {
        this.elevatorChimeSoundPlayed = true;
        this.audio.playUiSound('elevator_chime');
        this.audio.playUiSound('elevator_gate');
        this.setElevatorIndicatorDisplay(goingUp ? 2 : 1, false);
      }

      // Animate accordion-folding scissor gate neatly inside the doorway opening
      if (
        this.currentZone?.elevatorGateMesh &&
        this.currentZone.elevatorGateClosedPos &&
        this.currentZone.elevatorGateOpenPos
      ) {
        let gateAlpha = 1; // 1 = closed, 0 = open
        if (!this.elevatorRideSwapped) {
          gateAlpha = THREE.MathUtils.clamp((t - 0.2) / 0.48, 0, 1);
        } else if (t >= 2.6) {
          gateAlpha = 1 - THREE.MathUtils.clamp((t - 2.6) / 0.65, 0, 1);
        }
        this.currentZone.elevatorGateMesh.position.lerpVectors(
          this.currentZone.elevatorGateOpenPos,
          this.currentZone.elevatorGateClosedPos,
          gateAlpha
        );
        const closedScaleX = this.currentZone.elevatorGateClosedScaleX ?? 1.0;
        const openScaleX = this.currentZone.elevatorGateOpenScaleX ?? 0.14;
        this.currentZone.elevatorGateMesh.scale.x = THREE.MathUtils.lerp(
          openScaleX,
          closedScaleX,
          gateAlpha
        );
      }

      // Mechanical lift shudder + cab light voltage dip during active cable travel (0.75s -> 2.55s)
      const movingFactor =
        t >= 0.75 && t <= 2.55
          ? Math.sin(((t - 0.75) / 1.8) * Math.PI)
          : 0;
      const cabVibrationY =
        movingFactor * (Math.sin(t * 34) * 0.008 + Math.sin(t * 13) * 0.011) +
        (t >= 0.75 && t <= 0.95 ? (goingUp ? -0.025 : 0.025) * Math.sin(((t - 0.75) / 0.2) * Math.PI) : 0) +
        (t >= 2.35 && t <= 2.58 ? (goingUp ? 0.022 : -0.022) * Math.sin(((t - 2.35) / 0.23) * Math.PI) : 0);

      if (this.currentZone?.elevatorBulbLight) {
        const bulbDip =
          movingFactor > 0.2
            ? 1.45 + Math.sin(t * 21) * 0.45 + Math.cos(t * 37) * 0.25
            : 2.2;
        this.currentZone.elevatorBulbLight.intensity = Math.max(0.5, bulbDip);
      }

      this.camera.position.set(this.playerPos.x, 1.65 + cabVibrationY, this.playerPos.z);
      const rideEuler = new THREE.Euler(this.pitch, this.yaw, movingFactor * Math.sin(t * 7) * 0.004, 'YXZ');
      this.camera.quaternion.setFromEuler(rideEuler);
      this.camera.getWorldDirection(_forwardVec);
      this.camcorderSpot.position.copy(this.camera.position);
      this.camcorderSpillSpot.position.copy(this.camera.position);
      this.camcorderTarget.position.copy(this.camera.position).addScaledVector(_forwardVec, 8);
      this.camcorderSpot.intensity = this.flashlightOn ? 20.0 : 0;
      this.camcorderSpillSpot.intensity = this.flashlightOn ? 3.8 : 0;
      this.camcorderFillLight.position.copy(this.camera.position).addScaledVector(_forwardVec, 0.85);
      this.camcorderFillLight.intensity = 0.6;
      this.heavyTorchSpot.intensity = 0;
      this.heavyTorchSpill.intensity = 0;

      this.vhsPipeline.uniforms.uTime.value = this.elapsed;
      this.vhsPipeline.uniforms.uGrain.value = this.settings.vhsGrain;
      this.vhsPipeline.uniforms.uTrackingTear.value = movingFactor > 0.15 ? 0.12 : 0.04;
      this.vhsPipeline.uniforms.uNightVision.value = this.nightVisionOn ? 1.0 : 0.0;
      this.vhsPipeline.uniforms.uFlash.value = 0;
      this.vhsPipeline.uniforms.uBlackout.value = 0;
      this.vhsPipeline.uniforms.uZoom.value = 1.0;
      this.vhsPipeline.uniforms.uSanityWarp.value = 0;
      this.vhsPipeline.uniforms.uLockerSlits.value = 0;

      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.08) {
        this.hudEmitAccum = 0;
        this.emitHud(0.12, null);
      }

      if (t >= 3.35) {
        this.elevatorRideActive = false;
        this.elevatorRideTimer = 0;
        if (this.currentZone?.elevatorGateMesh && this.currentZone.elevatorGateOpenPos) {
          this.currentZone.elevatorGateMesh.position.copy(this.currentZone.elevatorGateOpenPos);
          this.currentZone.elevatorGateMesh.scale.x =
            this.currentZone.elevatorGateOpenScaleX ?? 0.14;
        }
        if (this.currentZone?.elevatorGateCollider) {
          this.currentZone.elevatorGateCollider.active = false;
        }
        if (this.currentZone?.elevatorBulbLight) {
          this.currentZone.elevatorBulbLight.intensity = 2.2;
        }
        this.showWhisper(
          goingUp
            ? 'Arrived at Second Floor — Offices, Wards & Research Wing.'
            : 'Arrived at First Floor — Main Reception Lobby.'
        );
        this.saveCheckpoint();
        this.emitHud();
      }
      return;
    }

    // Periodic autosave every 8s while actively playing
    this.autosaveAccum += dt;
    if (this.autosaveAccum >= 8.0) {
      this.autosaveAccum = 0;
      this.saveCheckpoint();
    }

    // Movement (disabled while hiding inside locker)
    let moveF = 0;
    let moveR = 0;
    if (!this.activeLocker) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveF += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveF -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveR += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveR -= 1;
      moveF += this.touchMoveF;
      moveR += this.touchMoveR;
    }

    const rawLen = Math.hypot(moveF, moveR);
    const moving = rawLen > 0.05;
    const clampedMag = Math.min(1, rawLen);
    const wantsSprint =
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprinting;
    let sprinting = false;
    if (this.directorsPass) {
      this.stamina = 100;
      this.sprintExhausted = false;
      sprinting = moving && wantsSprint;
    } else {
      if (this.stamina <= 0.5) {
        this.sprintExhausted = true;
      } else if (this.stamina >= 20) {
        this.sprintExhausted = false;
      }
      sprinting = moving && wantsSprint && !this.sprintExhausted && this.stamina > 0.5;
      if (sprinting) {
        this.stamina = Math.max(0, this.stamina - 22 * dt);
      } else {
        this.stamina = Math.min(100, this.stamina + 14 * dt);
      }
    }

    const baseSpeed = sprinting ? 4.4 : 2.65;
    const waterSlow =
      this.resolveFloorSurface(this.playerPos.x, this.playerPos.z) === 'water' ? 0.8 : 1.0;
    const speed = baseSpeed * waterSlow;

    if (moving) {
      const nf = (moveF / rawLen) * clampedMag;
      const nr = (moveR / rawLen) * clampedMag;
      const dirX = -Math.sin(this.yaw) * nf + Math.cos(this.yaw) * nr;
      const dirZ = -Math.cos(this.yaw) * nf - Math.sin(this.yaw) * nr;
      const prevX = this.playerPos.x;
      const prevZ = this.playerPos.z;
      this.tryMovePlayer(dirX * speed * dt, dirZ * speed * dt);

      const movedDist = Math.hypot(this.playerPos.x - prevX, this.playerPos.z - prevZ);
      this.bobPhase += movedDist * (sprinting ? 3.2 : 2.6);
      this.stepDistAccum += movedDist;
      if (this.stepDistAccum >= 1.28) {
        this.stepDistAccum = 0;
        const surf = this.resolveFloorSurface(this.playerPos.x, this.playerPos.z);
        this.audio.playFootstep(
          surf,
          { x: this.playerPos.x, y: 0.1, z: this.playerPos.z },
          sprinting ? 0.34 : 0.21
        );
        if (this.isCrawlerIndoorZone(this.zoneId)) {
          this.emitNoiseImpulse(
            this.playerPos.x,
            this.playerPos.z,
            sprinting ? 13.5 : 4.8
          );
        }
      }
    } else {
      this.bobPhase += dt * 1.2;
    }

    // 2.5s walkable battery swap or normal battery drain: slow Halogen Lamp (~0.14%/s) vs. fast IR Night Vision (~1.05%/s)
    if (this.directorsPass) {
      this.battery = 100;
      this.batteryReloading = false;
      this.batteryReloadTimer = 0;
    } else if (this.batteryReloading) {
      this.batteryReloadTimer += dt;
      if (this.batteryReloadTimer >= this.batteryReloadDuration) {
        this.batteryReloading = false;
        this.batteryReloadTimer = 0;
        this.spareCells = Math.max(0, this.spareCells - 1);
        this.battery = 100;
        if (this.tape05IncidentPhase !== 'flicker' && this.lightLockoutTimer <= 0) {
          const canRestoreIr = this.isIrUnlocked() && this.preReloadNightVision;
          const canRestoreTorch =
            (this.directorsPass || this.inventoryItems.has('item_heavy_torch')) &&
            this.preReloadHeavyTorch;
          if (!this.preReloadFlashlight && !canRestoreIr && !canRestoreTorch) {
            this.flashlightOn = true;
          } else {
            this.flashlightOn = this.preReloadFlashlight;
            this.heavyTorchOn = canRestoreTorch;
            this.nightVisionOn = canRestoreIr;
          }
          this.syncNvVisibility();
        }
        this.audio.playUiSound('battery_load');
        this.showWhisper('Loaded fresh NiCd battery cell.');
        this.saveCheckpoint();
        this.emitHud();
      }
    } else {
      const diffCfg = DIFFICULTY_CONFIG[normalizeDifficulty(this.settings.difficulty)];
      let drainRate = 0.02;
      if (this.flashlightOn) drainRate += 0.14;
      if (this.heavyTorchOn) drainRate += 0.22;
      if (this.nightVisionOn) drainRate += 1.05;
      this.battery = Math.max(0, this.battery - drainRate * diffCfg.batteryDrainMult * dt);
      if (this.battery <= 0) {
        if (this.flashlightOn || this.heavyTorchOn || this.nightVisionOn) {
          this.flashlightOn = false;
          this.heavyTorchOn = false;
          this.nightVisionOn = false;
          this.syncNvVisibility();
          this.audio.playUiSound('locked');
          this.showWhisper('Camcorder battery depleted! Press R to load spare cell.');
        }
      }
    }

    // Sewer Tunnel Exit Ladder shaft check at South End (z >= 23.6)
    if (this.zoneId === 'sewer' && this.playerPos.z >= 23.6 && Math.abs(this.playerPos.x) <= 2.3) {
      if (this.mutantDead || this.directorsPass) {
        this.audio.playUiSound('unlock');
        this.triggerEnding('witness');
        return;
      }
    }

    // One-time post-note Sub-Basement incident (flicker -> optics off & 3s lockout -> fast sanity drop -> slow ghost walk & jumpscare)
    if (
      this.pendingTape05Incident &&
      !this.subBasementIncidentDone &&
      this.zoneId === 'basement' &&
      this.tape05IncidentPhase === 'none' &&
      !this.directorsPass
    ) {
      this.pendingTape05Incident = false;
      this.startTape05Incident();
    }
    this.updateTape05Incident(dt);

    // CCTV Room Screening Video Playback, Projector Jam, Screen Dubbing & Boss Breach Loop
    if (this.zoneId === 'vault' && this.cctvActivated && this.currentZone) {
      const bounceFlicker =
        0.88 + Math.sin(this.elapsed * 31) * 0.07 + Math.cos(this.elapsed * 17) * 0.05;
      if (this.currentZone.projectorSpot) {
        this.currentZone.projectorSpot.intensity = 17.5 * bounceFlicker;
      }
      if (this.currentZone.projectorBounceLight) {
        this.currentZone.projectorBounceLight.intensity = 3.6 * bounceFlicker;
      }
      if (this.currentZone.projectorBeamMesh) {
        this.currentZone.projectorBeamMesh.visible = true;
      }

      this.surgeryPlaybackTimer += dt;
      const isJamPhase = this.vaultStage === 'jammed' || this.vaultStage === 'recording';
      const isDubDoneOrBoss =
        this.vaultStage === 'boss_waiting_turn' ||
        this.vaultStage === 'boss_fight' ||
        this.vaultStage === 'cleared';
      this.surgeryVideo.update(true, this.surgeryPlaybackTimer, isJamPhase, isDubDoneOrBoss);

      if (this.vaultStage === 'screening') {
        if (this.surgeryPlaybackTimer >= 10.5 && !this.vaultDoorGrowlPlayed) {
          this.vaultDoorGrowlPlayed = true;
          this.audio.playSpatialCue('mutant_crawl_growl', { x: 0, y: 0.9, z: 13.0 });
          this.manualCutTear = Math.max(this.manualCutTear, 0.42);
          const deckInter = this.currentZone.interactables.find(
            (i) => i.id === 'master_broadcast_deck'
          );
          if (deckInter) {
            deckInter.label = 'Retrieve Master Tape from Projector';
            deckInter.subLabel = 'Reel finished — eject cassette';
          }
          this.showWhisper(
            'Incident 408 reel finished! Retrieve the master tape from the CCTV Console.'
          );
          this.emitHud();
        }
      } else if (this.vaultStage === 'jammed' || this.vaultStage === 'recording') {
        this.camera.getWorldDirection(_forwardVec);
        const sx = 0 - this.camera.position.x;
        const sy = 1.92 - this.camera.position.y;
        const sz = -3.74 - this.camera.position.z;
        const sDist = Math.hypot(sx, sy, sz) || 1;
        const sDot = (sx * _forwardVec.x + sy * _forwardVec.y + sz * _forwardVec.z) / sDist;
        const minDot = this.targetZoom > 1.2 ? 0.72 : 0.78;
        const aimedAtScreen =
          sDist <= 16.5 && sDot >= minDot && !this.hasWallOcclusion(0, -3.5);

        if (aimedAtScreen) {
          this.screenAimLocked = true;
          this.vaultStage = 'recording';
          const dubRate = this.targetZoom > 1.2 ? 1 / 3.2 : 1 / 4.6;
          this.screenDubProgress = Math.min(1, this.screenDubProgress + dt * dubRate);
          this.screenDubTickAccum += dt;
          if (this.screenDubTickAccum >= 0.72) {
            this.screenDubTickAccum = 0;
            this.audio.playUiSound('screen_dub_tick');
          }
          if (this.screenDubProgress >= 1) {
            this.screenDubProgress = 1;
            this.screenAimLocked = false;
            this.vaultStage = 'boss_waiting_turn';
            this.vaultBreachTriggered = true;
            this.vaultBreachWaitingTurn = true;
            this.vaultBreachTurnTimer = 3.5;
            this.vaultBossHp = this.vaultBossMaxHp;
            if (this.currentZone.vaultAnteDoor) {
              const door = this.currentZone.vaultAnteDoor;
              door.locked = false;
              door.isOpen = true;
              door.targetAngle = 1.55;
              door.collider.active = false;
              door.interactable.subLabel = 'Breached Open';
              this.audio.playDoorCreak(door.worldPos, true);
              this.mutantNavGrid.syncDynamicState(true);
            }
            this.audio.playSpatialCue('mutant_crawl_growl', { x: 0, y: 0.9, z: 10.5 });
            this.resetMutantTransientState();
            this.mutantState = 'vault_boss';
            this.mutantPos.set(0, 0, 9.8);
            const safeStart = this.mutantNavGrid.resolveOverlap(this.mutantPos.x, this.mutantPos.z);
            this.mutantPos.set(safeStart.x, 0, safeStart.z);
            this.mutantHeadingYaw = Math.atan2(
              this.playerPos.x - this.mutantPos.x,
              this.playerPos.z - this.mutantPos.z
            );
            this.mutantGroup.visible = true;
            this.manualCutTear = 0.92;
            this.showWhisper(
              'Recording complete! The blast door burst open behind you — TURN AROUND!'
            );
            this.emitHud();
          }
        } else {
          this.screenAimLocked = false;
        }
      } else if (this.vaultStage === 'boss_waiting_turn') {
        this.vaultBreachTurnTimer -= dt;
        const lookX = -Math.sin(this.yaw);
        const lookZ = -Math.cos(this.yaw);
        const toMutX = this.mutantPos.x - this.playerPos.x;
        const toMutZ = this.mutantPos.z - this.playerPos.z;
        const toMutLen = Math.hypot(toMutX, toMutZ) || 1;
        const dot = (lookX * toMutX + lookZ * toMutZ) / toMutLen;
        if (dot > 0.35 || this.vaultBreachTurnTimer <= 0) {
          this.vaultBreachWaitingTurn = false;
          this.vaultStage = 'boss_fight';
          this.audio.playUiSound('mutant_roar');
          this.manualCutTear = 0.85;
          this.showWhisper(
            'Subject #408 is crawling at you! Shoot it with your .38 revolver [G] until it retreats!'
          );
          this.emitHud();
        }
      }
    } else {
      this.screenAimLocked = false;
    }

    // Update player scent breadcrumbs, active deodorant clouds & aerosol mist puffs
    this.updateScentAndDeodorant(dt);

    // Dedicated Mutant AI State Machine (Part 4 Sensory Crawler / Part 5 Vault & Sewer Bosses / Dead)
    this.updateMutantBehavior(dt);

    const rawVisuals = this.isRawVisualsActive();

    // Smooth optical zoom, subtle sprint push, & camcorder FOV
    this.zoomLevel = THREE.MathUtils.damp(this.zoomLevel, this.targetZoom, 8.5, dt);
    const targetSprintFov =
      !Boolean(this.activeLocker) && sprinting && !this.settings.reducedFlash && !rawVisuals
        ? 4.5
        : 0;
    this.sprintFovOffset = THREE.MathUtils.damp(this.sprintFovOffset, targetSprintFov, 7.0, dt);
    const targetFov = (62 + this.sprintFovOffset) / this.zoomLevel;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }

    // Horror Director update (yields random stalker when climax/sewer/scripted-incident owns scene)
    const isHiding = Boolean(this.activeLocker);
    const suppressDirectorStalker =
      this.mutantState !== 'idle' ||
      this.cctvActivated ||
      this.soundOverloadDone ||
      this.zoneId === 'sewer' ||
      this.tape05IncidentPhase !== 'none';
    const diffCfg = DIFFICULTY_CONFIG[normalizeDifficulty(this.settings.difficulty)];
    const playerInLitRoom = this.getIndoorLitRoomRatio() > 0.25;
    const hasCrucifix = this.inventoryItems.has('item_crucifix');
    const dirOut = this.currentZone
      ? this.director.update(
          dt,
          this.elapsed,
          this.currentZone,
          this.entityGroup,
          this.playerPos,
          this.yaw,
          this.pitch,
          this.flashlightOn,
          this.nightVisionOn,
          this.zoomLevel,
          this.escapeActive,
          this.settings.reducedFlash || rawVisuals,
          this.sanity,
          isHiding,
          this.audio,
          this.directorsPass,
          suppressDirectorStalker,
          false,
          diffCfg.sanityDropMult,
          playerInLitRoom,
          this.heavyTorchOn,
          hasCrucifix
        )
      : {
          tension: 0.1,
          trackingTear: 0.04,
          flash: 0,
          blackout: 0,
          lightsBlackout: 1.0,
          whisperText: null,
          cameraNudgeYaw: 0,
          cameraNudgePitch: 0,
          batteryDrain: 0,
          scareTriggered: false,
          crucifixWarded: false,
          doorSlamTriggered: false,
          sanityDelta: 0,
          sanityWarp: 0,
          blackoutTriggered: false,
        };

    this.previewLightsBlackout = rawVisuals ? 1.0 : dirOut.lightsBlackout;
    if (this.tape05IncidentPhase === 'none') {
      this.sanity = THREE.MathUtils.clamp(this.sanity + dirOut.sanityDelta, 0, 100);
    } else {
      this.sanity = THREE.MathUtils.clamp(this.sanity, 18, 100);
    }
    this.lastSanityWarp = rawVisuals ? 0 : dirOut.sanityWarp;

    if (dirOut.crucifixWarded) {
      this.audio.playUiSound('crucifix_ward');
    }

    if (dirOut.scareTriggered) {
      this.scaresEndured += 1;
      this.battery = Math.max(6, this.battery - dirOut.batteryDrain * diffCfg.batteryDrainMult);
      if (!this.settings.reducedFlash && !rawVisuals && !this.activeLocker) {
        this.yaw += dirOut.cameraNudgeYaw;
        this.pitch = THREE.MathUtils.clamp(
          this.pitch + dirOut.cameraNudgePitch,
          -Math.PI * 0.43,
          Math.PI * 0.43
        );
      }
    }

    if (dirOut.blackoutTriggered && this.tape05IncidentPhase === 'none' && !rawVisuals) {
      this.triggerSignalBlackout();
      return;
    }

    if (rawVisuals) {
      this.manualCutTear = 0;
      this.blackoutFlashTimer = 0;
      this.blackoutBanner = null;
      this.cutBanner = null;
    }

    // Camera position with handheld sway/bob, turn roll inertia, & dip during 2.5s battery swap
    const reloadEase = this.batteryReloading
      ? Math.sin(Math.min(1, this.batteryReloadTimer / this.batteryReloadDuration) * Math.PI)
      : 0;
    const motionAtten = this.settings.reducedFlash || rawVisuals ? 0.35 : 1.0;
    const bobAmp = isHiding
      ? 0.004
      : (moving ? (sprinting ? 0.055 : 0.032) : 0.008) * motionAtten;
    const bobY = Math.sin(this.bobPhase * 2) * bobAmp - 0.028 * reloadEase;
    const swayX = Math.cos(this.bobPhase) * bobAmp * 0.6;
    this.camera.position.set(this.playerPos.x + swayX, this.playerPos.y + bobY, this.playerPos.z);

    const yawRate = THREE.MathUtils.clamp((this.yaw - this.prevYawForBank) / Math.max(0.001, dt), -6, 6);
    this.prevYawForBank = this.yaw;
    const maxBank = isHiding || this.settings.reducedFlash || rawVisuals ? 0 : 0.022;
    const targetBank = THREE.MathUtils.clamp(-yawRate * 0.0045, -maxBank, maxBank);
    this.rollBank = THREE.MathUtils.damp(this.rollBank, targetBank, 9.0, dt);
    const stepRoll =
      isHiding || this.settings.reducedFlash || rawVisuals
        ? 0
        : Math.cos(this.bobPhase) * (moving ? (sprinting ? 0.014 : 0.0065) : 0.0015);

    const euler = new THREE.Euler(
      this.pitch - 0.075 * reloadEase,
      this.yaw,
      0.05 * reloadEase + this.rollBank + stepRoll,
      'YXZ'
    );
    this.camera.quaternion.setFromEuler(euler);
    this.camera.getWorldDirection(_forwardVec);

    // Matte-dark water tuning: soft diffuse lamp falloff without blinding specular sun glare
    if (this.currentZone) {
      const applyWaterMat = (mesh: THREE.Mesh) => {
        const wMat = mesh.material as THREE.MeshStandardMaterial;
        wMat.envMapIntensity = 0;
        if (this.flashlightOn) {
          wMat.roughness = 0.76;
          wMat.metalness = 0.04;
        } else {
          wMat.roughness = 0.94;
          wMat.metalness = 0.02;
        }
      };
      if (this.currentZone.waterMesh) applyWaterMat(this.currentZone.waterMesh);
      if (this.currentZone.extraWaterMeshes) {
        for (const extraW of this.currentZone.extraWaterMeshes) {
          applyWaterMat(extraW);
        }
      }
    }

    // High-output halogen camcorder lamp & spill (zero light indoors when lamp + IR are off)
    const lowFlicker = this.battery < 12 ? (Math.sin(this.elapsed * 25) > 0 ? 1 : 0.35) : 1;
    const incidentFlicker = this.tape05IncidentPhase === 'flicker' ? this.incidentFlickerMult : 1.0;
    const approachGlow = this.tape05IncidentPhase === 'approach' ? 0.35 : 0.0;
    this.camcorderSpot.position.copy(this.camera.position);
    this.camcorderSpillSpot.position.copy(this.camera.position);
    this.camcorderTarget.position.copy(this.camera.position).addScaledVector(_forwardVec, 8);
    this.camcorderSpot.intensity = this.flashlightOn
      ? 28.0 * lowFlicker * incidentFlicker
      : this.nightVisionOn
        ? 4.6 * incidentFlicker
        : approachGlow;

    this.camcorderSpillSpot.intensity = this.flashlightOn
      ? 5.4 * lowFlicker * incidentFlicker
      : this.nightVisionOn
        ? 1.7 * incidentFlicker
        : approachGlow * 0.4;

    this.camcorderFillLight.position
      .copy(this.camera.position)
      .addScaledVector(_forwardVec, 0.55);
    this.camcorderFillLight.intensity = this.flashlightOn
      ? 0.95 * lowFlicker * incidentFlicker
      : this.heavyTorchOn
        ? 1.15 * lowFlicker * incidentFlicker
        : this.nightVisionOn
          ? 0.72 * incidentFlicker
          : approachGlow * 0.35;

    this.heavyTorchSpot.position.copy(this.camera.position);
    this.heavyTorchSpill.position.copy(this.camera.position);
    this.heavyTorchSpot.intensity = this.heavyTorchOn ? 58.0 * lowFlicker * incidentFlicker : 0;
    this.heavyTorchSpill.intensity = this.heavyTorchOn ? 11.0 * lowFlicker * incidentFlicker : 0;

    // Revolver tactical timers, reload & viewmodel recoil animation
    if (this.revolverShotCooldown > 0) {
      this.revolverShotCooldown = Math.max(0, this.revolverShotCooldown - dt);
    }
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
    }
    if (this.mutantStunTimer > 0) {
      this.mutantStunTimer = Math.max(0, this.mutantStunTimer - dt);
    }
    this.recoilKick = Math.max(0, this.recoilKick - dt * 5.2);
    if (this.revolverReloading) {
      this.revolverReloadTimer += dt;
      if (this.revolverReloadTimer >= this.revolverReloadDuration) {
        const needed = this.revolverMax - this.revolverAmmo;
        const loaded = Math.min(needed, this.revolverReserve);
        this.revolverAmmo += loaded;
        this.revolverReserve -= loaded;
        this.revolverReloading = false;
        this.revolverReloadTimer = 0;
        this.audio.playUiSound('click');
        this.showWhisper(`.38 Cylinder loaded (${this.revolverAmmo}/${this.revolverMax}).`);
        this.saveCheckpoint();
        this.emitHud();
      }
    }
    const showWeapon = !isHiding;
    this.revolverGroup.visible = showWeapon;
    if (showWeapon) {
      const gunReloadDip = this.revolverReloading
        ? Math.sin(Math.min(1, this.revolverReloadTimer / this.revolverReloadDuration) * Math.PI)
        : 0;
      this.revolverGroup.position.set(
        0.24 + swayX * 0.16,
        -0.22 - Math.abs(bobY) * 0.25 - gunReloadDip * 0.14 + this.recoilKick * 0.015,
        -0.44 + this.recoilKick * 0.065
      );
      this.revolverGroup.rotation.set(
        this.recoilKick * 0.34 - gunReloadDip * 0.52,
        0.08,
        -gunReloadDip * 0.36
      );
      this.muzzleFlashLight.intensity =
        this.muzzleFlashTimer > 0 ? 14.0 * (this.muzzleFlashTimer / 0.075) : 0;
      this.muzzleFlashMesh.visible = this.muzzleFlashTimer > 0;
      if (this.muzzleFlashMesh.visible) {
        this.muzzleFlashMesh.rotation.z = this.elapsed * 45;
      }
    } else {
      this.muzzleFlashLight.intensity = 0;
      this.muzzleFlashMesh.visible = false;
    }

    // Sync HRTF AudioListener to camera orientation
    this.audio.updateListener(
      {
        x: this.camera.position.x,
        y: this.camera.position.y,
        z: this.camera.position.z,
      },
      { x: _forwardVec.x, y: _forwardVec.y, z: _forwardVec.z },
      { x: _upVec.x, y: _upVec.y, z: _upVec.z }
    );
    this.audio.updateAtmosphere(this.zoneId, dirOut.tension, this.nightVisionOn);

    // Update VHS Shader uniforms
    this.lockerSlitBlend = THREE.MathUtils.damp(this.lockerSlitBlend, isHiding ? 1.0 : 0.0, 12, dt);
    const lowBatTear = this.battery < 15 ? 0.14 : 0;
    const collapseBlackout = this.blackoutFlashTimer > 0 ? Math.min(0.95, this.blackoutFlashTimer * 0.8) : 0;

    this.vhsPipeline.uniforms.uTime.value = this.elapsed;
    this.vhsPipeline.uniforms.uGrain.value = this.settings.vhsGrain;
    this.vhsPipeline.uniforms.uTrackingTear.value = Math.min(
      1.0,
      Math.max(dirOut.trackingTear, this.manualCutTear, lowBatTear)
    );
    this.vhsPipeline.uniforms.uNightVision.value = this.nightVisionOn ? incidentFlicker : 0.0;
    this.vhsPipeline.uniforms.uFlash.value = dirOut.flash;
    this.vhsPipeline.uniforms.uBlackout.value = Math.max(dirOut.blackout, collapseBlackout);
    this.vhsPipeline.uniforms.uZoom.value = this.zoomLevel;
    this.vhsPipeline.uniforms.uSanityWarp.value = this.lastSanityWarp;
    this.vhsPipeline.uniforms.uLockerSlits.value = this.lockerSlitBlend;

    // Throttled interactable raycast (15 Hz)
    this.raycastAccum += dt;
    if (this.raycastAccum >= 0.065 && this.currentZone) {
      this.raycastAccum = 0;
      if (this.activeLocker) {
        this.hoveredInteractable = this.activeLocker.interactable;
      } else {
        this.raycaster.setFromCamera(_rayCenter, this.camera);
        const targets = this.currentZone.interactables
          .filter((i) => !i.collected)
          .map((i) => i.hitBox);
        const hits = this.raycaster.intersectObjects(targets, false);
        this.hoveredInteractable =
          hits.length > 0 ? (hits[0].object.userData.interactable as WorldInteractable) : null;
      }
    }

    // Throttled HUD snapshot emission (12 Hz)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud(dirOut.tension, dirOut.whisperText);
    }
  }

  private startTape05Incident(): void {
    if (!this.flashlightOn && !this.nightVisionOn) {
      this.flashlightOn = true;
    }
    this.tape05IncidentPhase = 'flicker';
    this.tape05IncidentTimer = 1.8;
    this.incidentFlickerMult = 1.0;
    this.audio.playSpatialCue('static_pop', {
      x: this.playerPos.x,
      y: 1.65,
      z: this.playerPos.z,
    });
    this.showWhisper('Camcorder interference surging — something is in the water...');
  }

  private findClearIncidentSpawn(): void {
    const candidateAngles = [
      this.yaw,
      this.yaw + Math.PI * 0.35,
      this.yaw - Math.PI * 0.35,
      this.yaw + Math.PI,
    ];
    for (const dist of [6.4, 5.2, 4.0]) {
      for (const ang of candidateAngles) {
        const tx = this.playerPos.x - Math.sin(ang) * dist;
        const tz = this.playerPos.z - Math.cos(ang) * dist;
        if (!this.hasActiveOverlap(tx, tz)) {
          this.incidentPos.set(tx, 0, tz);
          return;
        }
      }
    }
    const fallback = this.findClearPosition(this.playerPos.x, this.playerPos.z - 4.2, 'basement');
    this.incidentPos.set(fallback.x, 0, fallback.z);
  }

  private updateTape05Incident(dt: number): void {
    if (this.lightLockoutTimer > 0) {
      this.lightLockoutTimer = Math.max(0, this.lightLockoutTimer - dt);
    }

    if (this.tape05IncidentPhase === 'none') return;

    const diffCfg = DIFFICULTY_CONFIG[normalizeDifficulty(this.settings.difficulty)];
    if (this.tape05IncidentPhase === 'flicker') {
      this.tape05IncidentTimer -= dt;
      this.sanity = Math.max(18, this.sanity - 14 * diffCfg.sanityDropMult * dt);
      this.manualCutTear = Math.max(this.manualCutTear, 0.36);

      if (this.settings.reducedFlash) {
        this.incidentFlickerMult = 0.35 + Math.sin(this.elapsed * 9) * 0.25;
      } else {
        this.incidentFlickerMult =
          Math.sin(this.elapsed * 47) * Math.cos(this.elapsed * 31) > -0.15 ? 0.95 : 0.06;
      }

      if (this.tape05IncidentTimer <= 0) {
        this.flashlightOn = false;
        this.heavyTorchOn = false;
        this.nightVisionOn = false;
        this.syncNvVisibility();
        this.lightLockoutTimer = 3.0;
        this.incidentFlickerMult = 1.0;
        this.manualCutTear = 0.85;
        this.audio.playUiSound('blackout_collapse');

        this.findClearIncidentSpawn();
        this.entityGroup.position.set(this.incidentPos.x, 0, this.incidentPos.z);
        this.entityGroup.lookAt(this.playerPos.x, 0, this.playerPos.z);
        this.entityGroup.visible = true;

        this.tape05IncidentPhase = 'approach';
        this.tape05IncidentTimer = 0;
        this.incidentStepTimer = 0.22;
        this.showWhisper('Camcorder optics failed! Something is walking toward you through the water...');
      }
      return;
    }

    // Approach phase: ghost walks slowly toward player while sanity drops quickly, culminating in a single jumpscare
    this.tape05IncidentTimer += dt;
    this.sanity = Math.max(18, this.sanity - 18 * diffCfg.sanityDropMult * dt);

    const dx = this.playerPos.x - this.incidentPos.x;
    const dz = this.playerPos.z - this.incidentPos.z;
    const dist = Math.hypot(dx, dz);
    const speed = 1.55;

    if (dist > 0.2) {
      const stepX = (dx / dist) * speed * dt;
      const stepZ = (dz / dist) * speed * dt;
      if (!this.hasActiveOverlap(this.incidentPos.x + stepX, this.incidentPos.z)) {
        this.incidentPos.x += stepX;
      }
      if (!this.hasActiveOverlap(this.incidentPos.x, this.incidentPos.z + stepZ)) {
        this.incidentPos.z += stepZ;
      }
    }

    this.entityGroup.position.set(
      this.incidentPos.x,
      Math.abs(Math.sin(this.elapsed * 4.5)) * 0.04,
      this.incidentPos.z
    );
    this.entityGroup.lookAt(this.playerPos.x, 0, this.playerPos.z);
    {
      const torsoG = this.entityGroup.userData.torsoGroup as THREE.Group | undefined;
      const headG = this.entityGroup.userData.headGroup as THREE.Group | undefined;
      const lArm = this.entityGroup.userData.leftArm as THREE.Group | undefined;
      const rArm = this.entityGroup.userData.rightArm as THREE.Group | undefined;
      const lLeg = this.entityGroup.userData.leftLeg as THREE.Group | undefined;
      const rLeg = this.entityGroup.userData.rightLeg as THREE.Group | undefined;
      if (headG) headG.rotation.z = 0.19 + Math.sin(this.elapsed * 20) * 0.07;
      if (torsoG) torsoG.rotation.z = Math.sin(this.elapsed * 4.5) * 0.07;
      if (lLeg && rLeg) {
        const stride = Math.sin(this.elapsed * 5.2) * 0.4;
        lLeg.rotation.x = stride;
        rLeg.rotation.x = -stride;
      }
      if (lArm && rArm) {
        const swing = Math.sin(this.elapsed * 5.2) * 0.34;
        lArm.rotation.x = -0.32 - swing;
        rArm.rotation.x = -0.32 + swing;
      }
    }

    this.incidentStepTimer -= dt;
    if (this.incidentStepTimer <= 0) {
      this.incidentStepTimer = 0.56;
      this.audio.playFootstep(
        'water',
        { x: this.incidentPos.x, y: 0.2, z: this.incidentPos.z },
        0.38
      );
    }

    if (dist < 5.5) {
      this.manualCutTear = Math.max(this.manualCutTear, (5.5 - dist) / 7.5);
    }

    if (dist < 1.45 || this.tape05IncidentTimer >= 8.5) {
      this.subBasementIncidentDone = true;
      this.tape05IncidentPhase = 'none';
      this.tape05IncidentTimer = 0;
      this.scaresEndured += 1;
      this.director.triggerScriptedScare(
        this.entityGroup,
        this.playerPos,
        this.yaw,
        this.audio,
        'Your optics died—and it walked straight out of the dark water.'
      );
      this.saveCheckpoint();
    }
  }

  private isCrawlerIndoorZone(zoneId: ZoneId): boolean {
    return (
      zoneId === 'reception' ||
      zoneId === 'cells' ||
      zoneId === 'infirmary' ||
      zoneId === 'second_floor' ||
      zoneId === 'hydrotherapy' ||
      zoneId === 'basement'
    );
  }

  private isPointInLitRoom(x: number, z: number): boolean {
    if (!this.currentZone) {
      return false;
    }
    for (const fl of this.currentZone.flickerLights) {
      if (!fl.active || !fl.roomBounds || fl.light.intensity <= 0.5) continue;
      for (const b of fl.roomBounds) {
        if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {
          return true;
        }
      }
    }
    return false;
  }

  private pickDarkIndoorPoint(minDist: number, maxDist: number): THREE.Vector3 {
    const pt = this.mutantNavGrid.pickDarkPoint(this.playerPos.x, this.playerPos.z, minDist, maxDist);
    return new THREE.Vector3(pt.x, 0, pt.z);
  }

  private resetMutantTransientState(): void {
    this.mutantPath = [];
    this.mutantPathIndex = 0;
    this.mutantPathRepathTimer = 0;
    this.mutantPathGoalKey = '';
    this.mutantStuckProgressTimer = 0;
    this.mutantLastProgressPos.copy(this.mutantPos);
    this.mutantAttackPhase = 'none';
    this.mutantAttackTimer = 0;
    this.mutantAttackTotal = 0;
    this.mutantAttackCooldown = 0;
    this.mutantLungeHitApplied = false;
    this.mutantLungeWallCrash = false;
  }

  private dampAngle(current: number, target: number, speed: number, dt: number): number {
    let diff = (target - current) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    const factor = 1 - Math.exp(-speed * dt);
    return current + diff * factor;
  }

  private moveMutantWithCollision(
    dirX: number,
    dirZ: number,
    distance: number,
    allowLit: boolean
  ): boolean {
    const len = Math.hypot(dirX, dirZ);
    if (len < 1e-5 || distance <= 0) return false;
    const nx = dirX / len;
    const nz = dirZ / len;
    const subSteps = Math.max(1, Math.ceil(distance / 0.12));
    const stepLen = distance / subSteps;
    let blocked = false;

    for (let s = 0; s < subSteps; s++) {
      let movedThisStep = false;
      const candX = this.mutantPos.x + nx * stepLen;
      if (
        !this.mutantNavGrid.hasOverlap(candX, this.mutantPos.z, MUTANT_BODY_RADIUS) &&
        (allowLit || !this.isPointInLitRoom(candX, this.mutantPos.z))
      ) {
        this.mutantPos.x = candX;
        movedThisStep = true;
      }
      const candZ = this.mutantPos.z + nz * stepLen;
      if (
        !this.mutantNavGrid.hasOverlap(this.mutantPos.x, candZ, MUTANT_BODY_RADIUS) &&
        (allowLit || !this.isPointInLitRoom(this.mutantPos.x, candZ))
      ) {
        this.mutantPos.z = candZ;
        movedThisStep = true;
      }
      if (!movedThisStep) {
        blocked = true;
        break;
      }
    }
    return !blocked;
  }

  private stepMutantWithPath(
    goalX: number,
    goalZ: number,
    speed: number,
    dt: number,
    allowLit: boolean,
    repathInterval = 0.4
  ): { movedDist: number; steerX: number; steerZ: number; stuck: boolean } {
    // Always guarantee mutant center is never trapped inside a wall/closed door
    if (this.mutantNavGrid.hasOverlap(this.mutantPos.x, this.mutantPos.z, MUTANT_BODY_RADIUS)) {
      const safe = this.mutantNavGrid.resolveOverlap(
        this.mutantPos.x,
        this.mutantPos.z,
        MUTANT_BODY_RADIUS
      );
      this.mutantPos.set(safe.x, 0, safe.z);
      this.mutantPath = [];
      this.mutantPathRepathTimer = 0;
    }

    this.mutantPathRepathTimer -= dt;
    const goalKey = `${Math.round(goalX * 1.4)},${Math.round(goalZ * 1.4)},${allowLit ? 1 : 0}`;
    if (
      this.mutantPathRepathTimer <= 0 ||
      this.mutantPathIndex >= this.mutantPath.length ||
      goalKey !== this.mutantPathGoalKey
    ) {
      this.mutantPath = this.mutantNavGrid.findPath(
        this.mutantPos.x,
        this.mutantPos.z,
        goalX,
        goalZ,
        allowLit
      );
      this.mutantPathIndex = 0;
      this.mutantPathRepathTimer = repathInterval;
      this.mutantPathGoalKey = goalKey;
    }

    while (this.mutantPathIndex < this.mutantPath.length) {
      const wp = this.mutantPath[this.mutantPathIndex];
      if (Math.hypot(wp.x - this.mutantPos.x, wp.z - this.mutantPos.z) < 0.42) {
        this.mutantPathIndex++;
      } else {
        break;
      }
    }

    const activeWp =
      this.mutantPathIndex < this.mutantPath.length
        ? this.mutantPath[this.mutantPathIndex]
        : { x: goalX, z: goalZ };

    const dx = activeWp.x - this.mutantPos.x;
    const dz = activeWp.z - this.mutantPos.z;
    const distToWp = Math.hypot(dx, dz);

    const prevX = this.mutantPos.x;
    const prevZ = this.mutantPos.z;
    if (distToWp > 0.08 && speed > 0) {
      const maxStep = Math.min(distToWp, speed * dt);
      this.moveMutantWithCollision(dx, dz, maxStep, allowLit);
      const targetYaw = Math.atan2(dx, dz);
      this.mutantHeadingYaw = this.dampAngle(this.mutantHeadingYaw, targetYaw, 10.5, dt);
    }

    const movedDist = Math.hypot(this.mutantPos.x - prevX, this.mutantPos.z - prevZ);

    // Stuck detection: if progress stalls for >0.6s while trying to move, force fresh repath
    let stuck = false;
    if (speed > 0.25 && distToWp > 0.25) {
      this.mutantStuckProgressTimer += dt;
      if (this.mutantStuckProgressTimer >= 0.65) {
        const netProg = Math.hypot(
          this.mutantPos.x - this.mutantLastProgressPos.x,
          this.mutantPos.z - this.mutantLastProgressPos.z
        );
        this.mutantLastProgressPos.copy(this.mutantPos);
        this.mutantStuckProgressTimer = 0;
        if (netProg < 0.14) {
          stuck = true;
          this.mutantPath = [];
          this.mutantPathRepathTimer = 0;
        }
      }
    } else {
      this.mutantStuckProgressTimer = 0;
      this.mutantLastProgressPos.copy(this.mutantPos);
    }

    return {
      movedDist,
      steerX: distToWp > 0.05 ? dx / distToWp : Math.sin(this.mutantHeadingYaw),
      steerZ: distToWp > 0.05 ? dz / distToWp : Math.cos(this.mutantHeadingYaw),
      stuck,
    };
  }

  private beginMutantWindup(isBoss: boolean): void {
    const diff = normalizeDifficulty(this.settings.difficulty);
    const dur = isBoss
      ? diff === 'easy'
        ? 0.85
        : diff === 'hard'
          ? 0.66
          : 0.75
      : diff === 'easy'
        ? 0.92
        : diff === 'hard'
          ? 0.7
          : 0.8;
    this.mutantAttackPhase = 'windup';
    this.mutantAttackTimer = dur;
    this.mutantAttackTotal = dur;
    this.mutantLungeHitApplied = false;
    this.mutantLungeWallCrash = false;

    const toPx = this.playerPos.x - this.mutantPos.x;
    const toPz = this.playerPos.z - this.mutantPos.z;
    const len = Math.hypot(toPx, toPz) || 1;
    this.mutantLungeDirX = toPx / len;
    this.mutantLungeDirZ = toPz / len;
    this.mutantHeadingYaw = Math.atan2(this.mutantLungeDirX, this.mutantLungeDirZ);

    this.audio.playSpatialCue(
      'mutant_attack_shriek',
      { x: this.mutantPos.x, y: 0.45, z: this.mutantPos.z },
      1.15
    );
    this.manualCutTear = Math.max(this.manualCutTear, 0.55);
  }

  private clearScentAndDeodorantVisuals(): void {
    this.playerScentTrail = [];
    for (const c of this.deodorantClouds) {
      this.deodorantSprayGroup.remove(c.decalMesh);
      (c.decalMesh.material as THREE.Material).dispose();
    }
    this.deodorantClouds = [];
    for (const p of this.deodorantPuffs) {
      this.deodorantSprayGroup.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    }
    this.deodorantPuffs = [];
  }

  public sprayDeodorant(): void {
    if (
      !this.isPlaying ||
      this.isPaused ||
      this.prologueActive ||
      this.elevatorRideActive
    ) {
      return;
    }
    this.audio.resume();
    if (this.activeLocker) {
      this.audio.playUiSound('locked');
      this.showWhisper('Step outside the locker to spray deodorant.');
      return;
    }
    if (!this.directorsPass && this.deodorantSprays <= 0) {
      this.audio.playUiSound('locked');
      this.showWhisper('Out of aerosol deodorant! Search desks & scrub rooms for cans.');
      this.emitHud();
      return;
    }

    if (!this.directorsPass) {
      this.deodorantSprays -= 1;
    }
    this.scentMaskTimer = Math.max(this.scentMaskTimer, 18.0);
    this.audio.playUiSound('deodorant_spray');

    this.camera.getWorldDirection(_forwardVec);
    const flatX = _forwardVec.x;
    const flatZ = _forwardVec.z;
    const flatLen = Math.hypot(flatX, flatZ) || 1;
    const fx = flatX / flatLen;
    const fz = flatZ / flatLen;

    // Find hit surface up to 2.2m forward (wall or floor) without clipping inside colliders
    let hitWall = false;
    let spotX = this.playerPos.x + fx * 1.1;
    let spotZ = this.playerPos.z + fz * 1.1;
    for (let step = 0.45; step <= 2.25; step += 0.2) {
      const tx = this.playerPos.x + fx * step;
      const tz = this.playerPos.z + fz * step;
      if (this.hasActiveOverlap(tx, tz)) {
        hitWall = true;
        break;
      }
      spotX = tx;
      spotZ = tz;
    }

    // Mask player's recent scent trail around the sprayed area
    for (const crumb of this.playerScentTrail) {
      if (Math.hypot(crumb.x - spotX, crumb.z - spotZ) <= 4.6) {
        crumb.masked = true;
      }
    }

    const decalMat = new THREE.MeshBasicMaterial({
      color: 0xe6e6e6,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const decalMesh = new THREE.Mesh(this.deodorantDecalGeo, decalMat);
    if (hitWall) {
      decalMesh.position.set(spotX, 1.05, spotZ);
      decalMesh.lookAt(this.playerPos.x, 1.05, this.playerPos.z);
    } else {
      decalMesh.position.set(spotX, 0.03, spotZ);
      decalMesh.rotation.x = -Math.PI / 2;
    }
    this.deodorantSprayGroup.add(decalMesh);
    this.deodorantClouds.push({
      x: spotX,
      z: spotZ,
      radius: 5.5,
      remaining: 38.0,
      decalMesh,
    });
    if (this.deodorantClouds.length > 8) {
      const oldest = this.deodorantClouds.shift();
      if (oldest) {
        this.deodorantSprayGroup.remove(oldest.decalMesh);
        (oldest.decalMesh.material as THREE.Material).dispose();
      }
    }

    // Visual pressurized mist burst in front of camera
    for (let i = 0; i < 12; i++) {
      const pMat = new THREE.MeshBasicMaterial({
        color: 0xf0f0f0,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      });
      const puff = new THREE.Mesh(this.deodorantPuffGeo, pMat);
      puff.position
        .copy(this.camera.position)
        .addScaledVector(_forwardVec, 0.42)
        .add(new THREE.Vector3((Math.random() - 0.5) * 0.14, -0.14 + (Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.14));
      puff.scale.setScalar(0.55 + Math.random() * 0.5);
      this.deodorantSprayGroup.add(puff);
      this.deodorantPuffs.push({
        mesh: puff,
        vx: _forwardVec.x * (1.8 + Math.random() * 1.1) + (Math.random() - 0.5) * 0.6,
        vy: _forwardVec.y * (1.2 + Math.random() * 0.8) + (Math.random() - 0.5) * 0.35,
        vz: _forwardVec.z * (1.8 + Math.random() * 1.1) + (Math.random() - 0.5) * 0.6,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.4,
      });
    }

    if (this.mutantState === 'crawling_stalker' && this.mutantAttackPhase === 'windup') {
      this.mutantAttackPhase = 'none';
      this.mutantAttackTimer = 0;
      this.mutantAttackCooldown = 1.6;
      this.mutantPath = [];
      this.mutantPathRepathTimer = 0;
    }

    this.showWhisper(
      this.mutantState === 'crawling_stalker'
        ? 'Sprayed deodorant mist! Your scent is masked & the blind crawler is drawn to the wall/floor.'
        : 'Sprayed aerosol deodorant — scent masked for 18s.'
    );
    this.saveCheckpoint();
    this.emitHud();
  }

  private updateScentAndDeodorant(dt: number): void {
    if (this.scentMaskTimer > 0) {
      this.scentMaskTimer = Math.max(0, this.scentMaskTimer - dt);
    }

    if (this.mutantCrawlMaulCooldown > 0) {
      this.mutantCrawlMaulCooldown = Math.max(0, this.mutantCrawlMaulCooldown - dt);
    }

    // Record player scent trail breadcrumbs indoors (skipped while hiding in locker)
    if (!this.activeLocker && this.isCrawlerIndoorZone(this.zoneId)) {
      this.scentTrailAccum += dt;
      const lastCrumb = this.playerScentTrail[this.playerScentTrail.length - 1];
      const movedFromLast = lastCrumb
        ? Math.hypot(this.playerPos.x - lastCrumb.x, this.playerPos.z - lastCrumb.z)
        : 99;
      if (movedFromLast >= 1.15 || this.scentTrailAccum >= 1.8) {
        this.scentTrailAccum = 0;
        const nearDecoy = this.deodorantClouds.some(
          (c) => Math.hypot(c.x - this.playerPos.x, c.z - this.playerPos.z) < 4.0
        );
        this.playerScentTrail.push({
          x: this.playerPos.x,
          z: this.playerPos.z,
          time: this.elapsed,
          masked: this.scentMaskTimer > 0 || nearDecoy,
        });
        if (this.playerScentTrail.length > 26) {
          this.playerScentTrail.shift();
        }
      }
    }
    while (this.playerScentTrail.length > 0 && this.elapsed - this.playerScentTrail[0].time > 26.0) {
      this.playerScentTrail.shift();
    }

    // Decay active deodorant decoy clouds
    for (let i = this.deodorantClouds.length - 1; i >= 0; i--) {
      const c = this.deodorantClouds[i];
      c.remaining -= dt;
      if (c.remaining <= 0) {
        this.deodorantSprayGroup.remove(c.decalMesh);
        (c.decalMesh.material as THREE.Material).dispose();
        this.deodorantClouds.splice(i, 1);
      } else {
        const mat = c.decalMesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.min(0.34, (c.remaining / 10.0) * 0.34);
      }
    }

    // Animate airborne aerosol mist puffs
    for (let i = this.deodorantPuffs.length - 1; i >= 0; i--) {
      const p = this.deodorantPuffs[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.deodorantSprayGroup.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.deodorantPuffs.splice(i, 1);
      } else {
        const u = p.life / p.maxLife;
        p.mesh.position.x += p.vx * dt * (1 - u * 0.65);
        p.mesh.position.y += p.vy * dt * (1 - u * 0.65);
        p.mesh.position.z += p.vz * dt * (1 - u * 0.65);
        p.mesh.scale.setScalar(0.6 + u * 2.4);
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = 0.46 * (1 - u);
      }
    }
  }

  private emitNoiseImpulse(x: number, z: number, radius: number): void {
    this.noiseImpulses.push({ x, z, radius, time: this.elapsed });
    if (this.noiseImpulses.length > 8) {
      this.noiseImpulses.shift();
    }
  }

  private updateMutantBehavior(dt: number): void {
    while (this.noiseImpulses.length > 0 && this.elapsed - this.noiseImpulses[0].time > 7.5) {
      this.noiseImpulses.shift();
    }

    if (this.crucifixWardCooldown > 0) {
      this.crucifixWardCooldown = Math.max(0, this.crucifixWardCooldown - dt);
    }
    if (this.mutantAttackCooldown > 0) {
      this.mutantAttackCooldown = Math.max(0, this.mutantAttackCooldown - dt);
    }

    if (this.mutantState === 'idle' || this.elevatorRideActive) {
      if (this.mutantState === 'idle') this.mutantGroup.visible = false;
      return;
    }

    const bodyPivot = this.mutantGroup.userData.bodyPivot as THREE.Group | undefined;
    const pelvisGroup = this.mutantGroup.userData.pelvisGroup as THREE.Group | undefined;
    const leftLeg = this.mutantGroup.userData.leftLeg as THREE.Group | undefined;
    const rightLeg = this.mutantGroup.userData.rightLeg as THREE.Group | undefined;
    const torsoGroup = this.mutantGroup.userData.torsoGroup as THREE.Group | undefined;
    const headGroup = this.mutantGroup.userData.headGroup as THREE.Group | undefined;
    const leftArm = this.mutantGroup.userData.leftArm as THREE.Group | undefined;
    const rightArm = this.mutantGroup.userData.rightArm as THREE.Group | undefined;
    const jawMesh = this.mutantGroup.userData.jawMesh as THREE.Group | undefined;
    const spineSegments = this.mutantGroup.userData.spineSegments as THREE.Mesh[] | undefined;

    if (this.mutantState === 'dead') {
      this.mutantGroup.visible = true;
      this.mutantGroup.position.set(this.mutantPos.x, 0.08, this.mutantPos.z);
      if (bodyPivot) {
        bodyPivot.position.set(0, 0, 0);
        bodyPivot.rotation.set(0.18, 0.35, Math.PI * 0.48);
      }
      if (jawMesh) jawMesh.rotation.x = 0.45;
      if (leftArm) leftArm.rotation.x = -0.9;
      if (rightArm) rightArm.rotation.x = -1.2;
      return;
    }

    if (bodyPivot) {
      bodyPivot.position.set(0, 0, -0.26);
      bodyPivot.rotation.set(0, 0, 0);
    }

    if (this.mutantState === 'vent_hidden') {
      this.mutantGroup.visible = false;
      if (
        !this.directorsPass &&
        !this.cctvActivated &&
        !this.soundOverloadDone &&
        this.tape05IncidentPhase === 'none' &&
        this.isCrawlerIndoorZone(this.zoneId)
      ) {
        this.mutantVentCooldown -= dt;
        if (this.mutantVentCooldown <= 0) {
          const spawn = this.pickDarkIndoorPoint(9.5, 16.5);
          if (
            !this.mutantNavGrid.hasOverlap(spawn.x, spawn.z) &&
            !this.isPointInLitRoom(spawn.x, spawn.z)
          ) {
            this.mutantPos.copy(spawn);
            this.resetMutantTransientState();
            this.mutantState = 'crawling_stalker';
            this.mutantSubMode = 'patrol';
            this.mutantSearchLocker = null;
            this.mutantSearchTimer = 0;
            this.mutantLightExposure = 0;
            this.mutantPatrolPhaseTimer = 26.0;
            this.mutantPatrolTarget.copy(this.pickDarkIndoorPoint(4.5, 12.5));
            this.mutantHeadingYaw = Math.atan2(
              this.mutantPatrolTarget.x - this.mutantPos.x,
              this.mutantPatrolTarget.z - this.mutantPos.z
            );
            this.mutantStepTimer = 0.3;
            this.mutantBreathTimer = 1.1;
            this.mutantGroup.visible = true;
            this.audio.playSpatialCue(
              'mutant_crawl_scrape',
              { x: this.mutantPos.x, y: 0.3, z: this.mutantPos.z },
              0.75
            );
          } else {
            this.mutantVentCooldown = 3.0;
          }
        }
      }
      return;
    }

    this.mutantGroup.visible = true;
    const dx = this.playerPos.x - this.mutantPos.x;
    const dz = this.playerPos.z - this.mutantPos.z;
    const dist = Math.hypot(dx, dz);
    const closeness = THREE.MathUtils.clamp(1 - dist / 18.0, 0, 1);

    // Distance-scaled ragged breathing loop (faster & sharper as the mutant closes in)
    this.mutantBreathTimer -= dt;
    if (this.mutantBreathTimer <= 0 && dist < 20.0) {
      const isBossMode = this.mutantState === 'vault_boss' || this.mutantState === 'sewer_boss';
      const maxIntv = isBossMode ? 1.95 : 2.95;
      const minIntv = isBossMode ? 0.68 : 0.82;
      this.mutantBreathTimer =
        this.mutantAttackPhase === 'recover'
          ? 0.58
          : THREE.MathUtils.lerp(maxIntv, minIntv, closeness);
      this.audio.playSpatialCue(
        'mutant_ragged_breath',
        { x: this.mutantPos.x, y: 0.45, z: this.mutantPos.z },
        0.45 + closeness * 0.95
      );
    }

    const applyCrawlPose = (
      mode: 'crawl' | 'flee' | 'windup' | 'lunge' | 'recover' | 'stunned',
      speedScale = 1
    ) => {
      if (mode === 'windup') {
        const progress =
          this.mutantAttackTotal > 0
            ? 1 - this.mutantAttackTimer / this.mutantAttackTotal
            : 0.5;
        const coil = Math.sin(Math.min(1, progress) * Math.PI * 0.5);
        this.mutantGroup.position.set(this.mutantPos.x, 0.14 - coil * 0.03, this.mutantPos.z);
        this.mutantGroup.rotation.set(0, this.mutantHeadingYaw, 0);
        if (pelvisGroup) pelvisGroup.rotation.z = Math.sin(this.elapsed * 26) * 0.06;
        if (leftLeg) leftLeg.rotation.x = 1.48;
        if (rightLeg) rightLeg.rotation.x = 1.48;
        if (torsoGroup) torsoGroup.rotation.x = 1.05 - coil * 0.14;
        if (headGroup) {
          headGroup.rotation.x = -0.64;
          headGroup.rotation.z = Math.sin(this.elapsed * 34) * 0.24;
        }
        if (jawMesh) jawMesh.rotation.x = 0.78 + Math.abs(Math.sin(this.elapsed * 18)) * 0.16;
        if (spineSegments) {
          for (let i = 0; i < spineSegments.length; i++) {
            spineSegments[i].rotation.z = Math.sin(this.elapsed * 22 - i * 0.4) * 0.07;
          }
        }
        if (leftArm) {
          leftArm.rotation.x = -2.35;
          leftArm.rotation.z = -0.44;
        }
        if (rightArm) {
          rightArm.rotation.x = -2.35;
          rightArm.rotation.z = 0.44;
        }
        return;
      }

      if (mode === 'lunge') {
        this.mutantGroup.position.set(this.mutantPos.x, 0.34, this.mutantPos.z);
        this.mutantGroup.rotation.set(0, this.mutantHeadingYaw, 0);
        if (pelvisGroup) pelvisGroup.rotation.z = 0;
        if (leftLeg) leftLeg.rotation.x = 0.62;
        if (rightLeg) rightLeg.rotation.x = 0.62;
        if (torsoGroup) torsoGroup.rotation.x = 1.66;
        if (headGroup) {
          headGroup.rotation.x = -1.08;
          headGroup.rotation.z = 0;
        }
        if (jawMesh) jawMesh.rotation.x = 0.85;
        if (leftArm) {
          leftArm.rotation.x = -1.15;
          leftArm.rotation.z = -0.22;
        }
        if (rightArm) {
          rightArm.rotation.x = -1.15;
          rightArm.rotation.z = 0.22;
        }
        return;
      }

      if (mode === 'recover' || mode === 'stunned') {
        const heave = Math.sin(this.elapsed * 11);
        this.mutantGroup.position.set(this.mutantPos.x, 0.16, this.mutantPos.z);
        this.mutantGroup.rotation.set(0, this.mutantHeadingYaw, 0);
        if (pelvisGroup) pelvisGroup.rotation.z = heave * 0.08;
        if (leftLeg) leftLeg.rotation.x = 1.28;
        if (rightLeg) rightLeg.rotation.x = 1.28;
        if (torsoGroup) torsoGroup.rotation.x = 1.24 + heave * 0.07;
        if (headGroup) {
          headGroup.rotation.x = -0.74;
          headGroup.rotation.z = Math.sin(this.elapsed * 16) * (mode === 'stunned' ? 0.34 : 0.16);
        }
        if (jawMesh) jawMesh.rotation.x = 0.45 + Math.abs(heave) * 0.28;
        if (leftArm) {
          leftArm.rotation.x = -1.98;
          leftArm.rotation.z = -0.3;
        }
        if (rightArm) {
          rightArm.rotation.x = -1.98;
          rightArm.rotation.z = 0.3;
        }
        return;
      }

      const isFlee = mode === 'flee';
      const crawlFreq = (isFlee ? 15.0 : 6.4) * speedScale;
      const crawlPhase = this.elapsed * crawlFreq;
      this.mutantGroup.position.set(
        this.mutantPos.x,
        0.21 + Math.abs(Math.sin(crawlPhase)) * 0.038,
        this.mutantPos.z
      );
      this.mutantGroup.rotation.set(0, this.mutantHeadingYaw, 0);

      if (pelvisGroup) pelvisGroup.rotation.z = Math.sin(crawlPhase) * 0.15;
      if (leftLeg) leftLeg.rotation.x = 1.15 - Math.sin(crawlPhase) * 0.28;
      if (rightLeg) rightLeg.rotation.x = 1.15 + Math.sin(crawlPhase) * 0.28;
      if (torsoGroup) torsoGroup.rotation.x = 1.46 + Math.sin(crawlPhase * 2) * 0.05;
      if (headGroup) {
        headGroup.rotation.x = -0.92;
        headGroup.rotation.z =
          Math.sin(this.elapsed * 14) *
          (isFlee ? 0.3 : this.mutantSubMode === 'search_locker' ? 0.24 : 0.14);
      }
      if (jawMesh) {
        jawMesh.rotation.x =
          0.18 + Math.abs(Math.sin(this.elapsed * 4.2)) * (0.24 + closeness * 0.22);
      }
      if (spineSegments) {
        for (let i = 0; i < spineSegments.length; i++) {
          spineSegments[i].rotation.z = Math.sin(crawlPhase - i * 0.45) * 0.09;
        }
      }
      if (leftArm) {
        leftArm.rotation.x = -1.78 + Math.sin(crawlPhase) * 0.62;
        leftArm.rotation.z = -0.18;
      }
      if (rightArm) {
        rightArm.rotation.x = -1.78 - Math.sin(crawlPhase) * 0.62;
        rightArm.rotation.z = 0.18;
      }
    };

    if (this.mutantState === 'crawling_stalker' || this.mutantState === 'fleeing_vent') {
      const isFleeing = this.mutantState === 'fleeing_vent';
      const inLitRoomNow = this.isPointInLitRoom(this.mutantPos.x, this.mutantPos.z);

      // Light burn check (even during windup/recover, strong light repels the stalker)
      if (!isFleeing) {
        this.camera.getWorldDirection(_forwardVec);
        const vx = this.mutantPos.x - this.camera.position.x;
        const vy = 0.42 - this.camera.position.y;
        const vz = this.mutantPos.z - this.camera.position.z;
        const beamDist = Math.hypot(vx, vy, vz) || 1;
        const dot = (vx * _forwardVec.x + vy * _forwardVec.y + vz * _forwardVec.z) / beamDist;
        const maxBeamDist = this.heavyTorchOn ? 15.5 : 10.5;
        const minDot = this.heavyTorchOn ? 0.8 : 0.85;
        const hitByBeam =
          !this.activeLocker &&
          (this.flashlightOn || this.heavyTorchOn) &&
          beamDist <= maxBeamDist &&
          dot >= minDot &&
          !this.hasWallOcclusion(this.mutantPos.x, this.mutantPos.z);

        const prevExposure = this.mutantLightExposure;
        if (inLitRoomNow || hitByBeam) {
          const windupBonus = this.mutantAttackPhase === 'windup' ? 1.45 : 1.0;
          this.mutantLightExposure +=
            dt * (inLitRoomNow ? 2.8 : this.heavyTorchOn ? 1.95 : 1.2) * windupBonus;
          if (prevExposure < 0.2 && this.mutantLightExposure >= 0.2) {
            this.audio.playSpatialCue('mutant_light_hiss', {
              x: this.mutantPos.x,
              y: 0.45,
              z: this.mutantPos.z,
            });
          }
          if (this.mutantLightExposure >= 0.78) {
            this.mutantState = 'fleeing_vent';
            this.mutantAttackPhase = 'none';
            this.mutantAttackTimer = 0;
            this.mutantPath = [];
            this.mutantPathRepathTimer = 0;
            this.mutantSearchLocker = null;
            this.mutantSearchTimer = 0;
            this.mutantRetreatTarget.copy(this.pickDarkIndoorPoint(11.0, 17.0));
            this.mutantPatrolPhaseTimer = 4.2;
            this.mutantLightExposure = 0;
            this.audio.playSpatialCue('mutant_light_hiss', {
              x: this.mutantPos.x,
              y: 0.45,
              z: this.mutantPos.z,
            });
            this.showWhisper(
              inLitRoomNow
                ? 'Room lights burned the mutant — it scrambled toward dark shadow vents!'
                : 'Your beam drove the crawling mutant back into shadow vents!'
            );
            return;
          }
        } else {
          this.mutantLightExposure = Math.max(0, this.mutantLightExposure - dt * 0.7);
        }
      }

      // Active telegraphed lunge phases for crawling_stalker
      if (!isFleeing && this.mutantAttackPhase !== 'none') {
        if (this.mutantAttackPhase === 'windup') {
          this.mutantAttackTimer -= dt;
          // Abort cleanly if player escaped into a lit room or locker
          if (
            this.activeLocker ||
            this.scentMaskTimer > 0 ||
            this.isPointInLitRoom(this.playerPos.x, this.playerPos.z)
          ) {
            this.mutantAttackPhase = 'none';
            this.mutantAttackTimer = 0;
            this.mutantAttackCooldown = 1.2;
            return;
          }
          // Track player heading during first 55% of crouch windup, then lock vector so player can sidestep!
          if (this.mutantAttackTimer > this.mutantAttackTotal * 0.45) {
            const tx = this.playerPos.x - this.mutantPos.x;
            const tz = this.playerPos.z - this.mutantPos.z;
            const tlen = Math.hypot(tx, tz) || 1;
            this.mutantLungeDirX = tx / tlen;
            this.mutantLungeDirZ = tz / tlen;
            this.mutantHeadingYaw = this.dampAngle(
              this.mutantHeadingYaw,
              Math.atan2(this.mutantLungeDirX, this.mutantLungeDirZ),
              14.0,
              dt
            );
          }
          applyCrawlPose('windup');
          this.manualCutTear = Math.max(this.manualCutTear, 0.58);
          if (this.mutantAttackTimer <= 0) {
            this.mutantAttackPhase = 'lunge';
            this.mutantAttackTimer = 0.36;
            this.mutantAttackTotal = 0.36;
            this.mutantLungeHitApplied = false;
            this.mutantLungeWallCrash = false;
            this.audio.playSpatialCue(
              'mutant_crawl_scrape',
              { x: this.mutantPos.x, y: 0.3, z: this.mutantPos.z },
              1.35
            );
          }
          return;
        }

        if (this.mutantAttackPhase === 'lunge') {
          this.mutantAttackTimer -= dt;
          const lungeSpeed = 7.4;
          const clearStep = this.moveMutantWithCollision(
            this.mutantLungeDirX,
            this.mutantLungeDirZ,
            lungeSpeed * dt,
            false
          );
          if (!clearStep) {
            this.mutantLungeWallCrash = true;
            this.audio.playSpatialCue(
              'mutant_crawl_scrape',
              { x: this.mutantPos.x, y: 0.3, z: this.mutantPos.z },
              1.2
            );
          }

          const hitDist = Math.hypot(
            this.playerPos.x - this.mutantPos.x,
            this.playerPos.z - this.mutantPos.z
          );
          if (
            !this.mutantLungeHitApplied &&
            hitDist <= 0.92 &&
            !this.activeLocker &&
            !this.isPointInLitRoom(this.playerPos.x, this.playerPos.z)
          ) {
            this.mutantLungeHitApplied = true;
            if (this.inventoryItems.has('item_crucifix') && this.crucifixWardCooldown <= 0) {
              this.crucifixWardCooldown = 55.0;
              this.audio.playUiSound('crucifix_ward');
              this.mutantState = 'fleeing_vent';
              this.mutantAttackPhase = 'none';
              this.mutantPath = [];
              this.mutantRetreatTarget.copy(this.pickDarkIndoorPoint(11.0, 17.0));
              this.mutantPatrolPhaseTimer = 4.2;
              this.showWhisper(
                'Your Chapel Crucifix flared ice-cold, shattering its lunge! (Recharging 55s)'
              );
              return;
            }
            const diff = normalizeDifficulty(this.settings.difficulty);
            const lacerationDmg = diff === 'easy' ? 42 : 55;
            if (this.sanity <= lacerationDmg && !this.directorsPass) {
              this.triggerDeath(
                'Subject #408 caught you with a lunging ambush in the unlit corridor.',
                false,
                true
              );
              return;
            }
            this.sanity = Math.max(10, this.sanity - lacerationDmg);
            this.scaresEndured += 1;
            this.mutantCrawlMaulCooldown = 4.5;
            this.manualCutTear = 0.96;
            this.audio.playUiSound('mutant_roar');
            this.mutantState = 'fleeing_vent';
            this.mutantAttackPhase = 'none';
            this.mutantPath = [];
            this.mutantRetreatTarget.copy(this.pickDarkIndoorPoint(11.0, 17.0));
            this.mutantPatrolPhaseTimer = 4.0;
            this.showWhisper(
              'Lunge lacerated you! Another hit at low sanity is fatal — dodge when it crouches!'
            );
            return;
          }

          applyCrawlPose('lunge');
          this.manualCutTear = Math.max(this.manualCutTear, 0.65);

          if (this.mutantLungeWallCrash || this.mutantAttackTimer <= 0) {
            this.mutantAttackPhase = 'recover';
            this.mutantAttackTimer = this.mutantLungeWallCrash ? 1.35 : 1.08;
            this.mutantAttackTotal = this.mutantAttackTimer;
          }
          return;
        }

        if (this.mutantAttackPhase === 'recover') {
          this.mutantAttackTimer -= dt;
          applyCrawlPose('recover');
          if (this.mutantAttackTimer <= 0) {
            this.mutantAttackPhase = 'none';
            this.mutantAttackCooldown = 1.65;
            this.mutantPath = [];
            this.mutantPathRepathTimer = 0;
          }
          return;
        }
      }

      let targetX = this.mutantPatrolTarget.x;
      let targetZ = this.mutantPatrolTarget.z;
      let crawlSpeed = 1.05;

      if (isFleeing) {
        targetX = this.mutantRetreatTarget.x;
        targetZ = this.mutantRetreatTarget.z;
        crawlSpeed = 3.2;
        this.mutantPatrolPhaseTimer -= dt;
        if (
          Math.hypot(targetX - this.mutantPos.x, targetZ - this.mutantPos.z) < 1.25 ||
          this.mutantPatrolPhaseTimer <= 0
        ) {
          if (this.zoneId === 'vault') {
            this.mutantState = 'idle';
            this.mutantGroup.visible = false;
            return;
          }
          this.mutantState = 'vent_hidden';
          this.mutantGroup.visible = false;
          this.mutantVentCooldown = 16.0 + Math.random() * 8.0;
          return;
        }
      } else {
        // 1. Deodorant decoy clouds mislead the blind creature first
        let decoy: (typeof this.deodorantClouds)[number] | null = null;
        let bestDecoyDist = 22.0;
        for (const c of this.deodorantClouds) {
          if (this.isPointInLitRoom(c.x, c.z)) continue;
          const d = Math.hypot(c.x - this.mutantPos.x, c.z - this.mutantPos.z);
          if (d < bestDecoyDist) {
            bestDecoyDist = d;
            decoy = c;
          }
        }

        // 2. Check recent noise impulses (sprinting, doors, lockers, gunshots)
        let recentNoise: (typeof this.noiseImpulses)[number] | null = null;
        for (let i = this.noiseImpulses.length - 1; i >= 0; i--) {
          const imp = this.noiseImpulses[i];
          if (this.isPointInLitRoom(imp.x, imp.z)) continue;
          const d = Math.hypot(imp.x - this.mutantPos.x, imp.z - this.mutantPos.z);
          if (d <= imp.radius) {
            recentNoise = imp;
            break;
          }
        }

        const playerSafeInLightOrLocker =
          Boolean(this.activeLocker) ||
          this.isPointInLitRoom(this.playerPos.x, this.playerPos.z) ||
          this.scentMaskTimer > 0;

        if (decoy) {
          this.mutantSubMode = 'investigate_deodorant';
          this.mutantSearchLocker = null;
          if (bestDecoyDist > 1.15) {
            targetX = decoy.x;
            targetZ = decoy.z;
            crawlSpeed = 1.32;
          } else {
            targetX = decoy.x + Math.cos(this.elapsed * 1.4) * 1.1;
            targetZ = decoy.z + Math.sin(this.elapsed * 1.4) * 1.1;
            crawlSpeed = 0.72;
          }
          this.mutantPatrolPhaseTimer = Math.max(this.mutantPatrolPhaseTimer, 10.0);
        } else if (this.mutantSearchLocker && this.mutantSearchTimer > 0) {
          this.mutantSubMode = 'search_locker';
          this.mutantSearchTimer -= dt;
          const lk = this.mutantSearchLocker;
          targetX = lk.outsidePos.x + Math.cos(this.elapsed * 1.2) * 0.55;
          targetZ = lk.outsidePos.z + Math.sin(this.elapsed * 1.2) * 0.55;
          crawlSpeed = 0.9;
          const distLocker = Math.hypot(
            lk.outsidePos.x - this.mutantPos.x,
            lk.outsidePos.z - this.mutantPos.z
          );
          if (
            distLocker < 2.2 &&
            Math.floor((this.mutantSearchTimer + dt) * 0.5) !==
              Math.floor(this.mutantSearchTimer * 0.5)
          ) {
            this.audio.playSpatialCue('mutant_locker_sniff', {
              x: this.mutantPos.x,
              y: 0.7,
              z: this.mutantPos.z,
            });
            if (this.activeLocker === lk && (this.flashlightOn || this.heavyTorchOn)) {
              this.showWhisper('Kill your lamp [F] — it hears the ballast outside the locker!');
            }
          }
          if (this.mutantSearchTimer <= 0) {
            this.mutantSearchLocker = null;
            this.mutantSubMode = 'patrol';
            this.mutantPatrolTarget.copy(this.pickDarkIndoorPoint(6.0, 13.0));
          }
        } else if (recentNoise) {
          this.mutantSubMode = 'investigate_noise';
          targetX = recentNoise.x;
          targetZ = recentNoise.z;
          crawlSpeed = 1.48;
          this.mutantPatrolPhaseTimer = Math.max(this.mutantPatrolPhaseTimer, 14.0);
          if (
            this.activeLocker &&
            Math.hypot(
              this.activeLocker.outsidePos.x - recentNoise.x,
              this.activeLocker.outsidePos.z - recentNoise.z
            ) < 4.5 &&
            Math.hypot(
              this.activeLocker.outsidePos.x - this.mutantPos.x,
              this.activeLocker.outsidePos.z - this.mutantPos.z
            ) < 3.5 &&
            !this.isPointInLitRoom(
              this.activeLocker.outsidePos.x,
              this.activeLocker.outsidePos.z
            )
          ) {
            this.mutantSubMode = 'search_locker';
            this.mutantSearchLocker = this.activeLocker;
            this.mutantSearchTimer = 5.2;
            this.audio.playSpatialCue('mutant_locker_sniff', {
              x: this.mutantPos.x,
              y: 0.7,
              z: this.mutantPos.z,
            });
          }
        } else if (!playerSafeInLightOrLocker) {
          let bestCrumb: (typeof this.playerScentTrail)[number] | null = null;
          for (let i = this.playerScentTrail.length - 1; i >= 0; i--) {
            const cr = this.playerScentTrail[i];
            if (cr.masked || this.isPointInLitRoom(cr.x, cr.z)) continue;
            if (Math.hypot(cr.x - this.mutantPos.x, cr.z - this.mutantPos.z) < 20.0) {
              bestCrumb = cr;
              break;
            }
          }
          const pitchDarkUnlit = !this.flashlightOn && !this.heavyTorchOn;
          if (dist < (pitchDarkUnlit ? 10.5 : 6.8)) {
            this.mutantSubMode = 'stalk_scent';
            targetX = this.playerPos.x;
            targetZ = this.playerPos.z;
            crawlSpeed = 1.52;
            this.mutantPatrolPhaseTimer = 18.0;
          } else if (bestCrumb) {
            this.mutantSubMode = 'stalk_scent';
            targetX = bestCrumb.x;
            targetZ = bestCrumb.z;
            crawlSpeed = 1.38;
            this.mutantPatrolPhaseTimer = 16.0;
          } else {
            this.mutantSubMode = 'patrol';
            this.mutantPatrolPhaseTimer -= dt;
          }
        } else {
          this.mutantSubMode = 'patrol';
          this.mutantPatrolPhaseTimer -= dt;
        }

        if (
          Math.hypot(targetX - this.mutantPos.x, targetZ - this.mutantPos.z) < 1.15 &&
          !decoy &&
          !this.mutantSearchLocker
        ) {
          this.mutantPatrolTarget.copy(this.pickDarkIndoorPoint(4.5, 13.0));
        }

        if (this.mutantPatrolPhaseTimer <= 0) {
          this.mutantState = 'vent_hidden';
          this.mutantGroup.visible = false;
          this.mutantVentCooldown = 14.0 + Math.random() * 8.0;
          return;
        }
      }

      const allowLit = isFleeing && inLitRoomNow;
      const stepRes = this.stepMutantWithPath(
        targetX,
        targetZ,
        crawlSpeed,
        dt,
        allowLit,
        isFleeing || this.mutantSubMode === 'stalk_scent' ? 0.35 : 0.75
      );
      if (stepRes.stuck && !isFleeing && this.mutantSubMode === 'patrol') {
        this.mutantPatrolTarget.copy(this.pickDarkIndoorPoint(4.5, 13.0));
      }

      applyCrawlPose(isFleeing ? 'flee' : 'crawl', Math.max(0.8, crawlSpeed / 1.25));

      this.mutantStepTimer -= dt;
      if (this.mutantStepTimer <= 0 && dist < 22) {
        this.mutantStepTimer = isFleeing
          ? 0.25
          : THREE.MathUtils.lerp(0.66, 0.34, closeness);
        this.audio.playSpatialCue(
          'mutant_crawl_scrape',
          { x: this.mutantPos.x, y: 0.25, z: this.mutantPos.z },
          0.45 + closeness * 0.9
        );
      }

      if (!isFleeing && dist < 6.0) {
        this.manualCutTear = Math.max(this.manualCutTear, (6.0 - dist) / 7.8);
      }

      // Trigger telegraphed crouch windup when within lunge distance with clear line of sight
      if (
        !isFleeing &&
        !this.activeLocker &&
        this.scentMaskTimer <= 0 &&
        this.mutantSubMode !== 'investigate_deodorant' &&
        !this.isPointInLitRoom(this.playerPos.x, this.playerPos.z) &&
        this.mutantCrawlMaulCooldown <= 0 &&
        this.mutantAttackCooldown <= 0 &&
        dist <= 2.95 &&
        !this.hasWallOcclusion(this.mutantPos.x, this.mutantPos.z)
      ) {
        this.beginMutantWindup(false);
      }
      return;
    }

    // Two-Stage Climax Boss Crawl (CCTV Room: vault_boss | Flooded Storm Sewer: sewer_boss)
    if (this.mutantState === 'vault_boss' || this.mutantState === 'sewer_boss') {
      const isSewer = this.mutantState === 'sewer_boss';
      const waitingTurn = !isSewer && this.vaultBreachWaitingTurn;
      const stunned = this.mutantStunTimer > 0;

      if (waitingTurn) {
        const swayX = Math.sin(this.elapsed * 3.8) * 0.35;
        if (!this.mutantNavGrid.hasOverlap(swayX, 9.8)) {
          this.mutantPos.x = swayX;
        }
        this.mutantHeadingYaw = this.dampAngle(
          this.mutantHeadingYaw,
          Math.atan2(dx, dz),
          12.0,
          dt
        );
        applyCrawlPose('crawl', 0.85);
        this.mutantStepTimer -= dt;
        if (this.mutantStepTimer <= 0 && dist < 24) {
          this.mutantStepTimer = 0.42;
          this.audio.playSpatialCue(
            'mutant_crawl_scrape',
            { x: this.mutantPos.x, y: 0.25, z: this.mutantPos.z },
            0.95
          );
        }
        return;
      }

      if (stunned) {
        this.mutantHeadingYaw = this.dampAngle(
          this.mutantHeadingYaw,
          Math.atan2(dx, dz),
          8.0,
          dt
        );
        applyCrawlPose('stunned');
        return;
      }

      // Active boss windup / lunge / recovery combat states
      if (this.mutantAttackPhase === 'windup') {
        this.mutantAttackTimer -= dt;
        if (this.mutantAttackTimer > this.mutantAttackTotal * 0.45) {
          const tx = this.playerPos.x - this.mutantPos.x;
          const tz = this.playerPos.z - this.mutantPos.z;
          const tlen = Math.hypot(tx, tz) || 1;
          this.mutantLungeDirX = tx / tlen;
          this.mutantLungeDirZ = tz / tlen;
          this.mutantHeadingYaw = this.dampAngle(
            this.mutantHeadingYaw,
            Math.atan2(this.mutantLungeDirX, this.mutantLungeDirZ),
            14.0,
            dt
          );
        }
        applyCrawlPose('windup');
        this.manualCutTear = Math.max(this.manualCutTear, 0.65);
        if (this.mutantAttackTimer <= 0) {
          this.mutantAttackPhase = 'lunge';
          this.mutantAttackTimer = 0.38;
          this.mutantAttackTotal = 0.38;
          this.mutantLungeHitApplied = false;
          this.mutantLungeWallCrash = false;
          this.audio.playSpatialCue(
            'mutant_crawl_scrape',
            { x: this.mutantPos.x, y: 0.3, z: this.mutantPos.z },
            1.45
          );
        }
        return;
      }

      if (this.mutantAttackPhase === 'lunge') {
        this.mutantAttackTimer -= dt;
        const bossLungeSpeed = isSewer ? 8.2 : 7.8;
        const clearStep = this.moveMutantWithCollision(
          this.mutantLungeDirX,
          this.mutantLungeDirZ,
          bossLungeSpeed * dt,
          true
        );
        if (!clearStep) {
          this.mutantLungeWallCrash = true;
          this.audio.playSpatialCue(
            'mutant_crawl_scrape',
            { x: this.mutantPos.x, y: 0.3, z: this.mutantPos.z },
            1.35
          );
        }

        const hitDist = Math.hypot(
          this.playerPos.x - this.mutantPos.x,
          this.playerPos.z - this.mutantPos.z
        );
        if (!this.mutantLungeHitApplied && hitDist <= (isSewer ? 0.96 : 0.92)) {
          this.mutantLungeHitApplied = true;
          if (!this.directorsPass) {
            this.triggerDeath(
              isSewer
                ? 'Wounded Subject #408 tore through you with a sewer lunge before your .38 finished it.'
                : 'Subject #408 lunged across the CCTV Screening Room and overwhelmed you.',
              false,
              true
            );
            return;
          }
        }

        applyCrawlPose('lunge');
        this.manualCutTear = Math.max(this.manualCutTear, 0.78);
        if (this.mutantLungeWallCrash || this.mutantAttackTimer <= 0) {
          this.mutantAttackPhase = 'recover';
          this.mutantAttackTimer = this.mutantLungeWallCrash ? 1.3 : 1.02;
          this.mutantAttackTotal = this.mutantAttackTimer;
        }
        return;
      }

      if (this.mutantAttackPhase === 'recover') {
        this.mutantAttackTimer -= dt;
        applyCrawlPose('recover');
        if (this.mutantAttackTimer <= 0) {
          this.mutantAttackPhase = 'none';
          this.mutantAttackCooldown = 1.35;
          this.mutantPath = [];
          this.mutantPathRepathTimer = 0;
        }
        return;
      }

      // Normal A* pursuit around CCTV console / desks / sewer walls
      const bossSpeed = isSewer ? 2.05 : 1.92;
      this.stepMutantWithPath(this.playerPos.x, this.playerPos.z, bossSpeed, dt, true, 0.3);
      applyCrawlPose('crawl', 1.45);

      this.mutantStepTimer -= dt;
      if (this.mutantStepTimer <= 0 && dist < 24) {
        this.mutantStepTimer = THREE.MathUtils.lerp(0.52, 0.28, closeness);
        this.audio.playSpatialCue(
          'mutant_crawl_scrape',
          { x: this.mutantPos.x, y: 0.25, z: this.mutantPos.z },
          0.6 + closeness * 0.95
        );
      }

      if (dist < 6.0) {
        this.manualCutTear = Math.max(this.manualCutTear, (6.0 - dist) / 6.5);
      }

      // Enter telegraphed boss windup within 3.25m with unobstructed line of sight
      if (
        this.mutantAttackCooldown <= 0 &&
        dist <= 3.25 &&
        !this.hasWallOcclusion(this.mutantPos.x, this.mutantPos.z)
      ) {
        this.beginMutantWindup(true);
      }
    }
  }

  private emitHud(tension = 0.15, directorWhisper: string | null = null): void {
    const zoneTitles: Record<ZoneId, string> = {
      reception: 'Main Reception & Isolation Ward',
      cells: 'Patient Detention Block ("The Cells")',
      infirmary: 'St. Jude Large Infirmary Ward',
      second_floor: 'Second Floor: Offices, Wards & Lab',
      attic: 'Concealed Rafters & Clock Loft Attic',
      hydrotherapy: 'Hydrotherapy & Observation Wing',
      basement: 'Flooded Sub-Basement & Boilers',
      vault: 'CCTV Security & Screening Room',
      sewer: 'Flooded Storm Sewer Culvert',
    };

    const onboardingTips: OnboardingTipData[] = [
      {
        stepLabel: 'GUIDE 1 / 3',
        title: 'Move, Look & Inspect',
        detail:
          'WASD move · Shift sprint · Mouse look · E or Left-Click opens doors, steel lockers & collects evidence across the sanatorium.',
      },
      {
        stepLabel: 'GUIDE 2 / 3',
        title: 'Lamp, Torch & IR Battery',
        detail:
          'F toggles Halogen Lamp (Q toggles Heavy Torch once found). N toggles IR Night Vision (reveals UV clues — fast battery drain). R swaps a NiCd cell.',
      },
      {
        stepLabel: 'GUIDE 3 / 3',
        title: 'Notes, .38, Deodorant & Lockers',
        detail:
          'J opens Case Notes. Press C to spray deodorant (masks scent), G to fire .38 rounds (X reloads), or hide inside Steel Lockers.',
      },
    ];
    const onboardingTip =
      !this.prologueActive &&
      !this.chapterCard &&
      this.onboardingStep >= 0 &&
      this.onboardingStep < onboardingTips.length
        ? onboardingTips[this.onboardingStep]
        : null;

    const reloadProgress = this.batteryReloading
      ? Math.min(1, this.batteryReloadTimer / this.batteryReloadDuration)
      : 0;
    const displayBattery = this.directorsPass
      ? 100
      : this.batteryReloading
        ? THREE.MathUtils.lerp(this.batteryReloadStartPct, 100, reloadProgress)
        : this.battery;

    const highAlert =
      this.vaultStage === 'jammed' ||
      this.vaultStage === 'recording' ||
      this.vaultStage === 'boss_waiting_turn' ||
      this.vaultStage === 'boss_fight' ||
      this.mutantState === 'sewer_boss' ||
      this.tape05IncidentPhase !== 'none';

    const lowLightWarning =
      !this.flashlightOn &&
      !this.heavyTorchOn &&
      !this.nightVisionOn &&
      this.getIndoorLitRoomRatio() <= 0.25;

    this.callbacks.onHudUpdate({
      isPlaying: this.isPlaying,
      isPaused: this.isPaused,
      pointerLocked: this.pointerLocked,
      zone: this.zoneId,
      zoneTitle: zoneTitles[this.zoneId],
      battery: Math.round(displayBattery),
      sanity: Math.round(this.directorsPass ? 100 : this.sanity),
      spareCells: this.spareCells,
      flashlightOn: this.flashlightOn,
      hasHeavyTorch: this.directorsPass || this.inventoryItems.has('item_heavy_torch'),
      heavyTorchOn: this.heavyTorchOn,
      hasCrucifix: this.inventoryItems.has('item_crucifix'),
      hasCrowbar: this.inventoryItems.has('item_crowbar'),
      nightVisionOn: this.nightVisionOn,
      lowLightWarning,
      isHiding: Boolean(this.activeLocker),
      directorsPass: this.directorsPass,
      rawVisuals: this.isRawVisualsActive(),
      zoomLevel: Number(this.zoomLevel.toFixed(1)),
      stamina: Math.round(this.stamina),
      elapsedTapeSeconds: Math.floor(this.elapsedTapeSeconds),
      targetPrompt: this.hoveredInteractable?.label ?? null,
      targetSubPrompt: this.hoveredInteractable?.subLabel ?? null,
      objectiveWhisper: this.getObjectiveWhisper(),
      whisperText: this.activeWhisper ?? directorWhisper,
      tension: highAlert ? Math.max(0.85, tension) : tension,
      escapeActive: this.escapeActive,
      escapeTimer: Math.max(0, Math.ceil(this.escapeTimer)),
      cctvActivated: this.cctvActivated,
      soundOverloadActive: false,
      soundOverloadTimer: 0,
      soundOverloadDone: this.soundOverloadDone,
      vaultBreachAwaitingTurn: this.vaultBreachWaitingTurn,
      mutantState: this.mutantState,
      collectedNotesCount: this.collectedNotes.size,
      scaresEndured: this.scaresEndured,
      cutBanner: this.isRawVisualsActive() ? null : this.cutBanner,
      prologueActive: this.prologueActive,
      prologueCaption: this.prologueCaption,
      chapterCard: this.chapterCard,
      blackoutBanner: this.isRawVisualsActive() ? null : this.blackoutBanner,
      onboardingTip,
      isReloadingBattery: this.batteryReloading,
      batteryReloadProgress: reloadProgress,
      difficulty: normalizeDifficulty(this.settings.difficulty),
      irUnlocked: this.isIrUnlocked(),
      revolverAmmo: this.revolverAmmo,
      revolverMax: this.revolverMax,
      revolverReserve: this.revolverReserve,
      isReloadingRevolver: this.revolverReloading,
      mutantStunned: this.mutantStunTimer > 0,
      deodorantSprays: this.directorsPass ? 99 : this.deodorantSprays,
      scentMaskTimer: Number(this.scentMaskTimer.toFixed(1)),
      mutantHuntUnlocked: this.mutantHuntUnlocked,
      vaultStage: this.vaultStage,
      screenDubProgress: Number(this.screenDubProgress.toFixed(3)),
      screenAimLocked: this.screenAimLocked,
      vaultBossHp: this.vaultBossHp,
      vaultBossMaxHp: this.vaultBossMaxHp,
      sewerBossHp: this.sewerBossHp,
      sewerBossMaxHp: this.sewerBossMaxHp,
      mutantDead: this.mutantDead,
      sewerMapCollected: this.collectedNotes.has('note_10'),
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(this.clock.getDelta(), 0.08);
      this.updateFrame(dt);
      if (this.isRawVisualsActive()) {
        this.renderer.setRenderTarget(null);
        this.renderer.render(this.scene, this.camera);
      } else {
        this.vhsPipeline.render(this.renderer, this.scene, this.camera);
      }
      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    this.clock.start();
    tick();
  }


  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('beforeunload', this.handleBeforeUnload);
    window.removeEventListener('pagehide', this.handleBeforeUnload);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('pointerlockerror', this.handlePointerLockError);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mouseup', this.handleMouseUp);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('mousedown', this.handleCanvasMouseDown);
    canvas.removeEventListener('contextmenu', this.handleContextMenu);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.exitPointerLock();
    this.camera.remove(this.revolverGroup);
    this.scene.remove(this.camera);
    for (const d of this.revolverDisposables) {
      d.dispose();
    }
    this.clearScentAndDeodorantVisuals();
    this.deodorantDecalGeo.dispose();
    this.deodorantPuffGeo.dispose();
    this.surgeryVideo.dispose();
    this.currentZone?.dispose();
    this.vhsPipeline.dispose();
    this.textures.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
