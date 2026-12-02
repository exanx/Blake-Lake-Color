import * as THREE from 'three';
import {
  createAnatomicalChartTexture,
  createBloodStainTexture,
  createChalkboardTexture,
  createCorkboardTexture,
  createCrtMonitorTexture,
  createNightVisionWallMark,
  createRoomPlaqueTexture,
  createSignPlateTexture,
  createVintageElevatorDialTexture,
  createVintagePosterTexture,
  createWarningSignTexture,
  createWovenRugTexture,
  createXrayLightboxTexture,
  ProceduralTextureSet,
} from './textures';
import { FloorSurface, InteractableKind, ZoneId } from './types';

export interface AabbCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  id?: string;
  active: boolean;
}

export interface WorldInteractable {
  id: string;
  kind: InteractableKind;
  label: string;
  subLabel?: string;
  targetId?: string;
  mesh: THREE.Object3D;
  hitBox: THREE.Mesh;
  collected?: boolean;
}

export interface SwingingDoor {
  id: string;
  pivot: THREE.Group;
  baseRotY: number;
  secondPivot?: THREE.Group;
  secondBaseRotY?: number;
  currentAngle: number;
  targetAngle: number;
  isOpen: boolean;
  locked: boolean;
  requiredItem?: string;
  collider: AabbCollider;
  interactable: WorldInteractable;
  worldPos: THREE.Vector3;
}

export interface RoomLightBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface FlickerLight {
  light: THREE.PointLight;
  bulbMesh?: THREE.Mesh;
  bulbMat?: THREE.MeshBasicMaterial;
  baseIntensity: number;
  speed: number;
  phase: number;
  active: boolean;
  circuitId?: string;
  steady?: boolean;
  permanentlyDead?: boolean;
  unstableFlicker?: boolean;
  strobePulse?: boolean;
  cutoutTimer?: number;
  nextCutoutCooldown?: number;
  requiresGenerator?: boolean;
  litColorHex?: number;
  roomBounds?: RoomLightBounds[];
}

export interface LightSwitch {
  id: string;
  circuitId: string;
  leverPivot: THREE.Group;
  indicatorMat: THREE.MeshBasicMaterial;
  isOn: boolean;
  requiresBreakerId?: string;
  requiresGenerator?: boolean;
  interactable: WorldInteractable;
  worldPos: THREE.Vector3;
}

export interface SlidingDoor {
  id: string;
  axis: 'x' | 'z';
  leftLeaf: THREE.Object3D;
  rightLeaf?: THREE.Object3D;
  leftClosedCoord: number;
  rightClosedCoord?: number;
  slideDist: number;
  currentSlide: number;
  targetSlide: number;
  isOpen: boolean;
  collider: AabbCollider;
  interactable: WorldInteractable;
}

export interface BuiltZone {
  zoneId: ZoneId;
  root: THREE.Group;
  spawnPos: THREE.Vector3;
  spawnYaw: number;
  defaultSurface: FloorSurface;
  surfaceZones: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; surface: FloorSurface }>;
  colliders: AabbCollider[];
  interactables: WorldInteractable[];
  swingingDoors: SwingingDoor[];
  slidingDoors: SlidingDoor[];
  flickerLights: FlickerLight[];
  lightSwitches: LightSwitch[];
  displaceableProps: THREE.Object3D[];
  particles?: THREE.Points;
  particleDriftY?: number;
  fogDensity: number;
  ambientIntensity: number;
  dispose: () => void;
}

export interface ZoneRuntimeState {
  collectedNotes: Set<string>;
  inventoryItems: Set<string>;
  unlockedDoors: Set<string>;
  solvedPuzzles: Set<string>;
  activeLightSwitches?: Set<string>;
  generatorOn?: boolean;
  directorsPass?: boolean;
}

export function buildZoneWorld(
  zoneId: ZoneId,
  textures: ProceduralTextureSet,
  state: ZoneRuntimeState,
  isSoftwareGl: boolean
): BuiltZone {
  const root = new THREE.Group();
  const colliders: AabbCollider[] = [];
  const interactables: WorldInteractable[] = [];
  const swingingDoors: SwingingDoor[] = [];
  const slidingDoors: SlidingDoor[] = [];
  const flickerLights: FlickerLight[] = [];
  const lightSwitches: LightSwitch[] = [];
  const displaceableProps: THREE.Object3D[] = [];
  const surfaceZones: BuiltZone['surfaceZones'] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Shared 1950s–1980s St. Luke's Hospital PBR materials
  const matPlaster = track(
    new THREE.MeshStandardMaterial({ map: textures.plasterWall, roughness: 0.88, metalness: 0.02 })
  );
  const matSageWall = track(
    new THREE.MeshStandardMaterial({ map: textures.sageWainscotWall, roughness: 0.82, metalness: 0.02 })
  );
  const matTileWall = track(
    new THREE.MeshStandardMaterial({ map: textures.hydroTile, roughness: 0.36, metalness: 0.08 })
  );
  const matLinoleum = track(
    new THREE.MeshStandardMaterial({ map: textures.linoleumFloor, roughness: 0.48, metalness: 0.05 })
  );
  const matTerrazzo = track(
    new THREE.MeshStandardMaterial({ map: textures.terrazzoFloor, roughness: 0.42, metalness: 0.06 })
  );
  const matConcrete = track(
    new THREE.MeshStandardMaterial({ map: textures.concreteFloor, roughness: 0.86, metalness: 0.04 })
  );
  const matPrisonWall = track(
    new THREE.MeshStandardMaterial({
      map: textures.prisonCinderblockWall,
      roughness: 0.88,
      metalness: 0.03,
    })
  );
  const matPrisonFloor = track(
    new THREE.MeshStandardMaterial({
      map: textures.prisonJointedConcreteFloor,
      roughness: 0.82,
      metalness: 0.04,
    })
  );
  const matExteriorStone = track(
    new THREE.MeshStandardMaterial({ map: textures.ashlarStone, roughness: 0.9, metalness: 0.03 })
  );
  const matExteriorBrick = track(
    new THREE.MeshStandardMaterial({ map: textures.agedBrick, roughness: 0.92, metalness: 0.03 })
  );
  const matRoofSlate = track(
    new THREE.MeshStandardMaterial({ map: textures.slateRoof, roughness: 0.86, metalness: 0.05 })
  );
  const matGravel = track(
    new THREE.MeshStandardMaterial({ map: textures.gravelGround, roughness: 0.96, metalness: 0.01 })
  );
  const matHazardYellow = track(
    new THREE.MeshStandardMaterial({ color: 0xb9831c, roughness: 0.62, metalness: 0.14 })
  );
  const matPipeRed = track(
    new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.52, metalness: 0.32 })
  );
  const matPipeBlue = track(
    new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.52, metalness: 0.32 })
  );
  const matPipeCopper = track(
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.44, metalness: 0.54 })
  );
  const matBrickFurnace = track(
    new THREE.MeshStandardMaterial({ color: 0x4b241d, roughness: 0.9, metalness: 0.04 })
  );
  const matMetal = track(
    new THREE.MeshStandardMaterial({ map: textures.rustedMetal, roughness: 0.48, metalness: 0.42 })
  );
  const matStainless = track(
    new THREE.MeshStandardMaterial({ color: 0xbcc4ca, roughness: 0.28, metalness: 0.82 })
  );
  const matDarkMetal = track(
    new THREE.MeshStandardMaterial({ color: 0x2c3338, roughness: 0.54, metalness: 0.38 })
  );
  const matTorchAlloy = track(
    new THREE.MeshStandardMaterial({ color: 0x6f7982, roughness: 0.34, metalness: 0.78 })
  );
  const matBrass = track(
    new THREE.MeshStandardMaterial({ color: 0xb98d44, roughness: 0.38, metalness: 0.68 })
  );
  const matVintageBronze = track(
    new THREE.MeshStandardMaterial({ color: 0x5c4429, roughness: 0.42, metalness: 0.56 })
  );
  const matWood = track(
    new THREE.MeshStandardMaterial({ map: textures.darkWood, roughness: 0.76, metalness: 0.04 })
  );
  const matMahogany = track(
    new THREE.MeshStandardMaterial({ map: textures.mahoganyWood, roughness: 0.36, metalness: 0.08 })
  );
  const matCreamPanel = track(
    new THREE.MeshStandardMaterial({ color: 0xdcd4bf, roughness: 0.72, metalness: 0.03 })
  );
  const matCurtain = track(
    new THREE.MeshStandardMaterial({
      map: textures.curtainFabric,
      roughness: 0.9,
      metalness: 0.01,
      side: THREE.DoubleSide,
    })
  );
  const matDoorSage = track(
    new THREE.MeshStandardMaterial({ color: 0x5c635b, roughness: 0.72, metalness: 0.08 })
  );
  const matCeilingAcoustic = track(
    new THREE.MeshStandardMaterial({
      map: textures.ceilingAcousticTile,
      color: 0xbab4a4,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  const matCeilingConcrete = track(
    new THREE.MeshStandardMaterial({
      map: textures.ceilingConcreteSlab,
      roughness: 0.95,
      metalness: 0.03,
    })
  );
  const matDoorGlass = track(
    new THREE.MeshStandardMaterial({
      color: 0x101c22,
      roughness: 0.18,
      metalness: 0.38,
      transparent: true,
      opacity: 0.62,
    })
  );
  const matServiceGlass = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x90b6c2,
      roughness: 0.12,
      metalness: 0.08,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );
  const matNightBackdrop = track(
    new THREE.MeshStandardMaterial({
      color: 0x04070a,
      roughness: 0.96,
      metalness: 0.0,
    })
  );
  const matFrostedWindow = track(
    new THREE.MeshStandardMaterial({
      color: 0x262d30,
      roughness: 0.65,
      metalness: 0.08,
    })
  );
  const matPaper = track(
    new THREE.MeshStandardMaterial({ map: textures.paperSheet, roughness: 0.88, metalness: 0.0 })
  );
  const matTapeLabel = track(
    new THREE.MeshStandardMaterial({ color: 0xcac3b2, roughness: 0.74, metalness: 0.04 })
  );
  const matTrim = track(
    new THREE.MeshStandardMaterial({ color: 0x453e34, roughness: 0.74, metalness: 0.06 })
  );
  const matAmber = track(
    new THREE.MeshStandardMaterial({ color: 0x7d5a26, roughness: 0.58, metalness: 0.12 })
  );
  const matTeal = track(
    new THREE.MeshStandardMaterial({ color: 0x244947, roughness: 0.72, metalness: 0.08 })
  );
  const matCobalt = track(
    new THREE.MeshStandardMaterial({ color: 0x243b55, roughness: 0.72, metalness: 0.08 })
  );
  const matFrostSteel = track(
    new THREE.MeshStandardMaterial({ color: 0x8097a5, roughness: 0.34, metalness: 0.72 })
  );
  const matBloodStainTex = track(createBloodStainTexture('blood'));
  const matRustStainTex = track(createBloodStainTexture('rust'));
  const matBloodDecal = track(
    new THREE.MeshStandardMaterial({
      map: matBloodStainTex,
      transparent: true,
      opacity: 0.88,
      roughness: 0.36,
      metalness: 0.08,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  const matRustDecal = track(
    new THREE.MeshStandardMaterial({
      map: matRustStainTex,
      transparent: true,
      opacity: 0.78,
      roughness: 0.78,
      metalness: 0.04,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );

  // World-metric UV tile span (in meters per repeat)
  const worldUvScale = new Map<THREE.Material, [number, number]>([
    [matPlaster, [3.4, 3.6]],
    [matSageWall, [3.6, 3.6]],
    [matTileWall, [2.2, 2.2]],
    [matLinoleum, [2.4, 2.4]],
    [matTerrazzo, [2.6, 2.6]],
    [matConcrete, [2.8, 2.8]],
    [matPrisonWall, [2.6, 2.6]],
    [matPrisonFloor, [2.8, 2.8]],
    [matWood, [2.2, 2.2]],
    [matMahogany, [2.0, 2.0]],
    [matMetal, [2.2, 2.2]],
    [matCeilingAcoustic, [2.4, 2.4]],
    [matCeilingConcrete, [2.8, 2.8]],
    [matExteriorStone, [3.6, 3.6]],
    [matExteriorBrick, [2.8, 2.8]],
    [matRoofSlate, [4.0, 4.0]],
    [matGravel, [4.5, 4.5]],
  ]);

  const getTexRepeat = (mat: THREE.Material): [number, number] => {
    const std = mat as THREE.MeshStandardMaterial;
    const map = std.map;
    return [map?.repeat?.x || 1, map?.repeat?.y || 1];
  };

  const applyPlaneWorldUvs = (
    geo: THREE.PlaneGeometry,
    w: number,
    h: number,
    mat: THREE.Material
  ) => {
    const span = worldUvScale.get(mat);
    if (!span) return;
    const [rx, ry] = getTexRepeat(mat);
    const sx = w / (span[0] * rx);
    const sy = h / (span[1] * ry);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy);
    }
    uv.needsUpdate = true;
  };

  const applyBoxWorldUvs = (
    geo: THREE.BoxGeometry,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    baseY = 0
  ) => {
    const span = worldUvScale.get(mat);
    if (!span) return;
    const [rx, ry] = getTexRepeat(mat);
    const vBase = baseY / (span[1] * ry);
    const uv = geo.attributes.uv;
    const norm = geo.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const nx = Math.abs(norm.getX(i));
      const ny = Math.abs(norm.getY(i));
      let faceW = w;
      let faceH = h;
      if (nx > 0.5) {
        faceW = d;
        faceH = h;
      } else if (ny > 0.5) {
        faceW = w;
        faceH = d;
      }
      const vCoord =
        ny > 0.5 ? uv.getY(i) * (faceH / (span[1] * ry)) : vBase + uv.getY(i) * (faceH / (span[1] * ry));
      uv.setXY(i, uv.getX(i) * (faceW / (span[0] * rx)), vCoord);
    }
    uv.needsUpdate = true;
  };

  const registerInteractable = (
    id: string,
    kind: InteractableKind,
    label: string,
    mesh: THREE.Object3D,
    hitPos: THREE.Vector3,
    hitSize: [number, number, number],
    subLabel?: string,
    targetId?: string
  ): WorldInteractable => {
    const hitGeo = track(new THREE.BoxGeometry(...hitSize));
    const hitMat = track(new THREE.MeshBasicMaterial({ visible: false }));
    const hitBox = new THREE.Mesh(hitGeo, hitMat);
    hitBox.position.copy(hitPos);
    hitBox.layers.enable(1);
    root.add(hitBox);

    const item: WorldInteractable = {
      id,
      kind,
      label,
      subLabel,
      targetId,
      mesh,
      hitBox,
      collected: false,
    };
    hitBox.userData.interactable = item;
    interactables.push(item);
    return item;
  };

  const addWall = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    height = 3.6,
    mat: THREE.Material = matSageWall,
    addCollider = true,
    colliderId?: string,
    baseY = 0
  ): THREE.Mesh => {
    const dx = Math.abs(x2 - x1);
    const dz = Math.abs(z2 - z1);
    const isEW = dx >= dz;
    const meshW = Math.max(isEW ? 0.18 : 0.176, dx);
    const meshD = Math.max(isEW ? 0.184 : 0.18, dz);
    const meshH = isEW ? height + 0.002 : height - 0.002;
    const colW = Math.max(0.18, dx);
    const colD = Math.max(0.18, dz);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const geo = track(new THREE.BoxGeometry(meshW, meshH, meshD));
    applyBoxWorldUvs(geo, meshW, meshH, meshD, mat, baseY);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, baseY + meshH / 2, cz);
    mesh.receiveShadow = !isSoftwareGl;
    mesh.castShadow = !isSoftwareGl;
    root.add(mesh);
    if (addCollider) {
      colliders.push({
        minX: cx - colW / 2,
        maxX: cx + colW / 2,
        minZ: cz - colD / 2,
        maxZ: cz + colD / 2,
        id: colliderId,
        active: true,
      });
    }
    return mesh;
  };

  const addDoorLintel = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    doorTop = 2.62,
    ceilY = 3.6,
    mat: THREE.Material = matSageWall
  ) => {
    const h = Math.max(0.2, ceilY - doorTop - 0.004);
    const w = Math.max(0.18, Math.abs(x2 - x1));
    const d = Math.max(0.18, Math.abs(z2 - z1));
    const geo = track(new THREE.BoxGeometry(w, h, d));
    applyBoxWorldUvs(geo, w, h, d, mat, doorTop);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((x1 + x2) / 2, doorTop + h / 2, (z1 + z2) / 2);
    root.add(mesh);
  };

  const addOpenDoorway = (
    axis: 'x' | 'z',
    cx: number,
    cz: number,
    width: number,
    mat: THREE.Material = matSageWall
  ) => {
    if (axis === 'x') {
      addDoorLintel(cx - width / 2, cz, cx + width / 2, cz, 2.62, 3.6, mat);
      for (const side of [-1, 1]) {
        const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 2.64, 0.22)), matDarkMetal);
        jamb.position.set(cx + side * (width / 2 - 0.04), 1.32, cz);
        root.add(jamb);
      }
    } else {
      addDoorLintel(cx, cz - width / 2, cx, cz + width / 2, 2.62, 3.6, mat);
      for (const side of [-1, 1]) {
        const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 2.64, 0.1)), matDarkMetal);
        jamb.position.set(cx, 1.32, cz + side * (width / 2 - 0.04));
        root.add(jamb);
      }
    }
  };

  const addFloorCeiling = (
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    floorMat: THREE.Material,
    hasCeiling = true,
    ceilingY = 3.6,
    floorY = 0,
    ceilingMatOverride?: THREE.Material
  ) => {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;

    const floorGeo = track(new THREE.PlaneGeometry(w, d));
    applyPlaneWorldUvs(floorGeo, w, d, floorMat);
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, floorY, cz);
    floor.receiveShadow = !isSoftwareGl;
    root.add(floor);

    if (hasCeiling) {
      const cMat = ceilingMatOverride ?? matCeilingAcoustic;
      const ceilGeo = track(new THREE.PlaneGeometry(w, d));
      applyPlaneWorldUvs(ceilGeo, w, d, cMat);
      const ceil = new THREE.Mesh(ceilGeo, cMat);
      ceil.rotation.x = Math.PI / 2;
      ceil.position.set(cx, ceilingY, cz);
      root.add(ceil);
    }
  };

  const addFlickerLight = (
    x: number,
    y: number,
    z: number,
    intensity: number,
    distance: number,
    speed = 1.6,
    withFixture = true,
    options?: {
      circuitId?: string;
      initialOn?: boolean;
      color?: number;
      steady?: boolean;
      decay?: number;
      roomBounds?: RoomLightBounds[];
      hangingCordLen?: number;
      circularSurgicalHood?: boolean;
      schoolhouseGlobe?: boolean;
      permanentlyDead?: boolean;
      unstableFlicker?: boolean;
      strobePulse?: boolean;
      requiresGenerator?: boolean;
    }
  ) => {
    const permanentlyDead = Boolean(options?.permanentlyDead);
    const requiresGenerator = options?.requiresGenerator ?? true;
    const genPowered = !requiresGenerator || Boolean(state.generatorOn);
    const initialOn = !permanentlyDead && genPowered && Boolean(options?.initialOn);
    const litColorHex = options?.color ?? 0xf6ebd2;
    const light = new THREE.PointLight(
      litColorHex,
      initialOn ? intensity : 0,
      distance,
      options?.decay ?? 1.65
    );
    light.position.set(x, y, z);
    root.add(light);

    let bulbMesh: THREE.Mesh | undefined;
    let bulbMat: THREE.MeshBasicMaterial | undefined;
    if (withFixture) {
      const fixture = new THREE.Group();
      fixture.position.set(x, y + 0.14, z);
      bulbMat = track(
        new THREE.MeshBasicMaterial({ color: initialOn ? litColorHex : 0x0b0d0e })
      );
      if (options?.schoolhouseGlobe) {
        const stemLen = 0.56;
        const canopy = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.11, 0.14, 0.05, 14)),
          matBrass
        );
        canopy.position.y = stemLen;
        const stem = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.018, 0.018, stemLen, 8)),
          matBrass
        );
        stem.position.y = stemLen / 2;
        const fitter = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.08, 0.12, 0.08, 12)),
          matBrass
        );
        fitter.position.y = 0.04;
        bulbMesh = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.24, 16, 12)),
          bulbMat
        );
        bulbMesh.scale.set(1.18, 0.78, 1.18);
        bulbMesh.position.y = -0.14;
        fixture.position.set(x, 3.02, z);
        if (permanentlyDead) {
          fixture.rotation.z = 0.11;
        }
        fixture.add(canopy, stem, fitter, bulbMesh);
      } else if (options?.circularSurgicalHood) {
        const cordLen = options.hangingCordLen ?? 1.4;
        const rod = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.032, 0.032, cordLen, 8)),
          matStainless
        );
        rod.position.y = cordLen / 2;
        const dish = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.46, 0.56, 0.14, 18)),
          matStainless
        );
        dish.position.y = 0.04;
        bulbMesh = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 18)),
          bulbMat
        );
        bulbMesh.position.y = -0.04;
        const centerHandle = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 8)),
          matDarkMetal
        );
        centerHandle.position.y = -0.13;
        if (permanentlyDead) {
          fixture.rotation.z = -0.18;
        }
        fixture.add(rod, dish, bulbMesh, centerHandle);
      } else {
        const housing = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.08, 0.22)), matDarkMetal);
        bulbMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.82, 0.04, 0.1)), bulbMat);
        bulbMesh.position.y = -0.05;
        if (permanentlyDead) {
          fixture.rotation.z = 0.14;
          fixture.rotation.x = 0.08;
        }
        fixture.add(housing, bulbMesh);
      }
      root.add(fixture);
    }

    flickerLights.push({
      light,
      bulbMesh,
      bulbMat,
      baseIntensity: intensity,
      speed,
      phase: Math.random() * Math.PI * 2,
      active: initialOn,
      circuitId: options?.circuitId,
      steady: options?.steady ?? false,
      permanentlyDead,
      unstableFlicker: options?.unstableFlicker ?? !permanentlyDead,
      strobePulse: Boolean(options?.strobePulse),
      cutoutTimer: 0,
      nextCutoutCooldown: 7 + Math.random() * 19,
      requiresGenerator,
      litColorHex,
      roomBounds: options?.roomBounds,
    });
  };

  const addAtmosphericParticles = (
    count: number,
    spanX: number,
    spanZ: number,
    minY: number,
    maxY: number,
    size = 0.032,
    opacity = 0.22,
    colorHex = 0xcac4b5,
    centerX = 0,
    centerZ = 0
  ): THREE.Points => {
    const actualCount = isSoftwareGl ? Math.min(count, 45) : count;
    const positions = new Float32Array(actualCount * 3);
    for (let i = 0; i < actualCount; i += 1) {
      positions[i * 3] = centerX + (Math.random() - 0.5) * spanX;
      positions[i * 3 + 1] = minY + Math.random() * (maxY - minY);
      positions[i * 3 + 2] = centerZ + (Math.random() - 0.5) * spanZ;
    }
    const geo = track(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = track(
      new THREE.PointsMaterial({
        color: colorHex,
        size,
        transparent: true,
        opacity,
        depthWrite: false,
      })
    );
    const pts = new THREE.Points(geo, mat);
    root.add(pts);
    return pts;
  };

  const addWallLightSwitch = (
    id: string,
    circuitId: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    label: string,
    requiresBreakerId?: string,
    defaultOnIfUnset = false,
    requiresGenerator = true
  ): boolean => {
    const genReady = !requiresGenerator || Boolean(state.generatorOn);
    const breakerReady = !requiresBreakerId || state.solvedPuzzles.has(requiresBreakerId);
    const hasExplicit = state.activeLightSwitches?.has(circuitId);
    const isOn = genReady && breakerReady && (hasExplicit || defaultOnIfUnset);

    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    const conduit = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, 2.05, 0.03)), matDarkMetal);
    conduit.position.set(0, 1.12, -0.01);
    const plate = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.3, 0.06)), matDarkMetal);
    const trim = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.22, 0.02)), matMetal);
    trim.position.z = 0.042;

    const leverPivot = new THREE.Group();
    leverPivot.position.set(0, 0, 0.05);
    leverPivot.rotation.x = isOn ? 0.55 : -0.55;
    const lever = new THREE.Mesh(track(new THREE.BoxGeometry(0.038, 0.085, 0.06)), matTapeLabel);
    lever.position.z = 0.028;
    leverPivot.add(lever);

    const indicatorMat = track(
      new THREE.MeshBasicMaterial({ color: isOn ? 0xf5ecd5 : !genReady ? 0x181a1b : 0x3b2220 })
    );
    const indicator = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.024, 0.02)), indicatorMat);
    indicator.position.set(0, 0.085, 0.048);

    g.add(conduit, plate, trim, leverPivot, indicator);
    root.add(g);

    const subLabel = !genReady
      ? 'Power Out — Start Backup Generator (East Alcove)'
      : !breakerReady
        ? 'Requires Service Spine Breaker Power'
        : isOn
          ? 'Turn Lights OFF'
          : 'Turn Lights ON';

    const interactable = registerInteractable(
      id,
      'light_switch',
      label,
      g,
      new THREE.Vector3(x, y, z),
      [0.62, 0.78, 0.62],
      subLabel,
      circuitId
    );

    lightSwitches.push({
      id,
      circuitId,
      leverPivot,
      indicatorMat,
      isOn,
      requiresBreakerId,
      requiresGenerator,
      interactable,
      worldPos: new THREE.Vector3(x, y, z),
    });

    return isOn;
  };

  const buildDoorLeaf = (
    leafW: number,
    mat: THREE.Material,
    options?: {
      hasViewport?: boolean;
      astragal?: boolean;
      isDouble?: boolean;
      kickplateBrass?: boolean;
      frostedGlass?: boolean;
    }
  ): THREE.Group => {
    const leaf = new THREE.Group();
    const isDouble = Boolean(options?.isDouble);
    const startX = 0.03;
    const endX = leafW - (isDouble ? 0.008 : 0.03);
    const actualW = Math.max(0.45, endX - startX);
    const midX = (startX + endX) / 2;

    const addPart = (
      pw: number,
      ph: number,
      pd: number,
      px: number,
      py: number,
      pz: number,
      pMat: THREE.Material
    ) => {
      const geo = track(new THREE.BoxGeometry(pw, ph, pd));
      applyBoxWorldUvs(geo, pw, ph, pd, pMat);
      const m = new THREE.Mesh(geo, pMat);
      m.position.set(px, py, pz);
      leaf.add(m);
    };

    addPart(actualW - 0.04, 2.52, 0.068, midX, 1.29, 0, mat);
    addPart(0.08, 2.58, 0.08, startX + 0.04, 1.29, 0, matTrim);
    addPart(0.08, 2.58, 0.08, endX - 0.04, 1.29, 0, matTrim);
    addPart(actualW, 0.14, 0.08, midX, 0.09, 0, matTrim);
    addPart(actualW, 0.12, 0.08, midX, 2.53, 0, matTrim);

    if (options?.kickplateBrass) {
      addPart(actualW - 0.14, 0.38, 0.078, midX, 0.28, 0, matBrass);
    }

    if (options?.hasViewport) {
      const glassMat = options.frostedGlass ? matFrostedWindow : matDoorGlass;
      const vw = options.frostedGlass ? Math.max(0.44, actualW * 0.62) : Math.min(0.32, actualW * 0.4);
      const vh = options.frostedGlass ? 0.96 : 0.42;
      const vy = options.frostedGlass ? 1.72 : 1.78;
      addPart(vw, vh, 0.084, midX, vy, 0, glassMat);
    }
    if (options?.astragal) {
      addPart(0.04, 2.56, 0.095, endX, 1.29, 0, matDarkMetal);
    }

    const handleX = endX - 0.11;
    const plate = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.22, 0.092)), matBrass);
    plate.position.set(handleX, 1.05, 0);
    const knob = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 0.04, 0.16)), matBrass);
    knob.position.set(handleX, 1.05, 0);
    leaf.add(plate, knob);
    return leaf;
  };

  const addSwingingDoor = (
    id: string,
    axis: 'x' | 'z',
    cx: number,
    cz: number,
    width: number,
    mat: THREE.Material,
    label: string,
    options?: {
      startOpen?: boolean;
      locked?: boolean;
      requiredItem?: string;
      doubleLeaf?: boolean;
      hasViewport?: boolean;
      ceilY?: number;
      baseY?: number;
    }
  ) => {
    const baseY = options?.baseY ?? 0;
    const ceilY = options?.ceilY ?? baseY + 3.6;
    const locked = Boolean(options?.locked && !state.unlockedDoors.has(id) && !state.directorsPass);
    const startOpen = Boolean(options?.startOpen && !locked);
    const doubleLeaf = Boolean(options?.doubleLeaf || width >= 1.95);
    const baseRotY = axis === 'x' ? 0 : -Math.PI / 2;
    const secondBaseRotY = baseRotY + Math.PI;

    if (axis === 'x') {
      addDoorLintel(cx - width / 2, cz, cx + width / 2, cz, baseY + 2.62, ceilY);
      for (const side of [-1, 1]) {
        const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 2.64, 0.22)), matDarkMetal);
        jamb.position.set(cx + side * (width / 2 - 0.04), baseY + 1.32, cz);
        root.add(jamb);
      }
    } else {
      addDoorLintel(cx, cz - width / 2, cx, cz + width / 2, baseY + 2.62, ceilY);
      for (const side of [-1, 1]) {
        const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 2.64, 0.1)), matDarkMetal);
        jamb.position.set(cx, baseY + 1.32, cz + side * (width / 2 - 0.04));
        root.add(jamb);
      }
    }

    const pivot = new THREE.Group();
    if (axis === 'x') {
      pivot.position.set(cx - width / 2, baseY, cz);
    } else {
      pivot.position.set(cx, baseY, cz - width / 2);
    }
    const initAngle = startOpen ? 1.48 : 0;
    pivot.rotation.y = baseRotY + initAngle;

    let secondPivot: THREE.Group | undefined;
    if (doubleLeaf) {
      const leafW = width / 2;
      pivot.add(
        buildDoorLeaf(leafW, mat, {
          hasViewport: options?.hasViewport,
          astragal: true,
          isDouble: true,
        })
      );
      secondPivot = new THREE.Group();
      if (axis === 'x') {
        secondPivot.position.set(cx + width / 2, baseY, cz);
      } else {
        secondPivot.position.set(cx, baseY, cz + width / 2);
      }
      secondPivot.rotation.y = secondBaseRotY - initAngle;
      secondPivot.add(
        buildDoorLeaf(leafW, mat, {
          hasViewport: options?.hasViewport,
          astragal: false,
          isDouble: true,
        })
      );
      root.add(secondPivot);
    } else {
      pivot.add(
        buildDoorLeaf(width, mat, {
          hasViewport: options?.hasViewport,
          astragal: false,
          isDouble: false,
        })
      );
    }
    root.add(pivot);

    const collider: AabbCollider =
      axis === 'x'
        ? {
            minX: cx - width / 2,
            maxX: cx + width / 2,
            minZ: cz - 0.14,
            maxZ: cz + 0.14,
            id,
            active: !startOpen,
          }
        : {
            minX: cx - 0.14,
            maxX: cx + 0.14,
            minZ: cz - width / 2,
            maxZ: cz + width / 2,
            id,
            active: !startOpen,
          };
    colliders.push(collider);

    const keyHintMap: Record<string, [string, string]> = {
      item_opd_key: ['Unlock with OPD Room Key', 'Locked — Key at Reception Desk'],
      item_ward1_key: ['Unlock with Ward 01 Key', 'Locked — Key in OPD Room'],
      item_nurses_card: ['Unlock with Nurses’ Station Keycard', 'Locked — Keycard in Ward 01 Male'],
      item_ward2_key: ['Unlock with Ward 02 Key', 'Locked — Key in Nurses’ Station Records'],
      item_prison_key: ['Unlock with Prisoner Block Key', 'Locked — Key in Nurses’ Station Records'],
      item_med_card: ['Unlock with Medicine Storage Keycard', 'Locked — Keycard in Ward 02 Female'],
      item_autopsy_key: ['Unlock with Autopsy Wing Passkey', 'Locked — Passkey in Medicine Storage Room 01'],
      item_mortuary_key: ['Unlock with Mortuary 01 Key', 'Locked — Key in Room Z (Autopsy Wing)'],
      item_cold_key: ['Unlock with Cold Storage Key', 'Locked — Key in Mortuary 01'],
    };

    const req = options?.requiredItem;
    let sub = startOpen ? 'Close Door' : 'Open Door';
    if (locked && req && keyHintMap[req]) {
      sub = state.inventoryItems.has(req) ? keyHintMap[req][0] : keyHintMap[req][1];
    } else if (locked) {
      sub = 'Locked';
    }

    const hitBoxSize: [number, number, number] =
      axis === 'x' ? [width * 0.9, 2.4, 0.72] : [0.72, 2.4, width * 0.9];

    const interactable = registerInteractable(
      id,
      'swing_door',
      locked ? `${label} [Locked]` : label,
      pivot,
      new THREE.Vector3(cx, baseY + 1.3, cz),
      hitBoxSize,
      sub,
      id
    );

    swingingDoors.push({
      id,
      pivot,
      baseRotY,
      secondPivot,
      secondBaseRotY: doubleLeaf ? secondBaseRotY : undefined,
      currentAngle: initAngle,
      targetAngle: initAngle,
      isOpen: startOpen,
      locked,
      requiredItem: req,
      collider,
      interactable,
      worldPos: new THREE.Vector3(cx, baseY + 1.3, cz),
    });
  };

  const addToiletStallDoor = (
    id: string,
    cx: number,
    cz: number,
    width: number,
    label: string
  ) => {
    const baseRotY = 0;
    const pivot = new THREE.Group();
    pivot.position.set(cx - width / 2, 0, cz);
    pivot.rotation.y = baseRotY;

    const panelW = Math.max(0.5, width - 0.06);
    const panel = new THREE.Mesh(track(new THREE.BoxGeometry(panelW, 1.68, 0.042)), matCreamPanel);
    panel.position.set(width / 2, 1.11, 0);
    const topCap = new THREE.Mesh(track(new THREE.BoxGeometry(panelW + 0.02, 0.035, 0.05)), matStainless);
    topCap.position.set(width / 2, 1.96, 0);
    const botCap = new THREE.Mesh(track(new THREE.BoxGeometry(panelW + 0.02, 0.035, 0.05)), matStainless);
    botCap.position.set(width / 2, 0.26, 0);
    const hingeStile = new THREE.Mesh(track(new THREE.BoxGeometry(0.035, 1.72, 0.05)), matStainless);
    hingeStile.position.set(0.03, 1.11, 0);
    const latchStile = new THREE.Mesh(track(new THREE.BoxGeometry(0.035, 1.72, 0.05)), matStainless);
    latchStile.position.set(width - 0.03, 1.11, 0);
    const latchBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.14, 0.072)), matBrass);
    latchBody.position.set(width - 0.11, 1.05, 0);
    const pullKnob = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 0.11, 8)), matBrass);
    pullKnob.rotation.x = Math.PI / 2;
    pullKnob.position.set(width - 0.11, 1.05, 0);
    pivot.add(panel, topCap, botCap, hingeStile, latchStile, latchBody, pullKnob);
    root.add(pivot);

    const collider: AabbCollider = {
      minX: cx - width / 2,
      maxX: cx + width / 2,
      minZ: cz - 0.08,
      maxZ: cz + 0.08,
      id,
      active: true,
    };
    colliders.push(collider);

    const interactable = registerInteractable(
      id,
      'swing_door',
      label,
      pivot,
      new THREE.Vector3(cx, 1.12, cz),
      [width * 0.92, 1.88, 0.56],
      'Open Door',
      id
    );

    swingingDoors.push({
      id,
      pivot,
      baseRotY,
      currentAngle: 0,
      targetAngle: 0,
      isOpen: false,
      locked: false,
      collider,
      interactable,
      worldPos: new THREE.Vector3(cx, 1.12, cz),
    });
  };

  // Helper: Room Doorway Plaque (MeshStandardMaterial so plaques stay dark when lights are off)
  const addRoomPlaque = (x: number, y: number, z: number, rotY: number, title: string, code?: string) => {
    const plaqueGroup = new THREE.Group();
    plaqueGroup.position.set(x, y, z);
    plaqueGroup.rotation.y = rotY;
    const backing = new THREE.Mesh(track(new THREE.BoxGeometry(1.18, 0.36, 0.03)), matDarkMetal);
    const faceMat = track(
      new THREE.MeshStandardMaterial({
        map: track(createRoomPlaqueTexture(title, code)),
        roughness: 0.68,
        metalness: 0.08,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const face = new THREE.Mesh(track(new THREE.PlaneGeometry(1.12, 0.31)), faceMat);
    face.position.z = 0.022;
    plaqueGroup.add(backing, face);
    root.add(plaqueGroup);
  };

  // Helper: Multi-pane Architectural Exterior Window (proud hollow casing, zero wall Z-fighting)
  const addExteriorWindow = (wx: number, wy: number, wz: number, rotY: number, w = 2.1, h = 1.55) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    const barT = 0.09;
    const frameD = 0.06;
    const frameZ = 0.086;

    const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(w, barT, frameD)), matTrim);
    topBar.position.set(0, h / 2 - barT / 2, frameZ);
    const botBar = new THREE.Mesh(track(new THREE.BoxGeometry(w, barT, frameD)), matTrim);
    botBar.position.set(0, -h / 2 + barT / 2, frameZ);
    const leftBar = new THREE.Mesh(track(new THREE.BoxGeometry(barT, h - barT * 2, frameD)), matTrim);
    leftBar.position.set(-w / 2 + barT / 2, 0, frameZ);
    const rightBar = new THREE.Mesh(track(new THREE.BoxGeometry(barT, h - barT * 2, frameD)), matTrim);
    rightBar.position.set(w / 2 - barT / 2, 0, frameZ);

    const sill = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.16, 0.07, 0.12)), matTrim);
    sill.position.set(0, -h / 2 - 0.025, 0.11);

    const backdrop = new THREE.Mesh(
      track(new THREE.PlaneGeometry(w - barT * 1.9, h - barT * 1.9)),
      matNightBackdrop
    );
    backdrop.position.z = 0.068;

    const glass = new THREE.Mesh(
      track(new THREE.PlaneGeometry(w - barT * 1.9, h - barT * 1.9)),
      matDoorGlass
    );
    glass.position.z = 0.088;

    const mullionH = new THREE.Mesh(track(new THREE.BoxGeometry(w - barT * 1.8, 0.042, 0.036)), matDarkMetal);
    mullionH.position.z = 0.104;
    const mullionV = new THREE.Mesh(track(new THREE.BoxGeometry(0.042, h - barT * 1.8, 0.036)), matDarkMetal);
    mullionV.position.z = 0.104;

    wg.add(topBar, botBar, leftBar, rightBar, sill, backdrop, glass, mullionH, mullionV);
    root.add(wg);
  };

  const addCeilingConduit = (x1: number, z1: number, x2: number, z2: number, y = 3.45) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.045, len, 7)), matDarkMetal);
    pipe.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    pipe.rotation.x = Math.PI / 2;
    pipe.rotation.z = -Math.atan2(dx, dz);
    root.add(pipe);
  };

  const addDesk = (x: number, z: number, rotY = 0, addCol = true, baseY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, baseY, z);
    g.rotation.y = rotY;
    const top = new THREE.Mesh(track(new THREE.BoxGeometry(1.78, 0.08, 0.86)), matWood);
    top.position.y = 0.78;
    const legL = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.74, 0.78)), matDarkMetal);
    legL.position.set(-0.62, 0.37, 0);
    const legR = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.74, 0.78)), matDarkMetal);
    legR.position.set(0.62, 0.37, 0);
    const lampBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.1, 0.04, 10)), matBrass);
    lampBase.position.set(-0.55, 0.84, -0.18);
    const lampNeck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 0.32, 6)), matBrass);
    lampNeck.position.set(-0.55, 1.0, -0.18);
    const lampShade = new THREE.Mesh(track(new THREE.ConeGeometry(0.14, 0.12, 10)), matTeal);
    lampShade.position.set(-0.55, 1.15, -0.18);
    g.add(top, legL, legR, lampBase, lampNeck, lampShade);
    root.add(g);
    if (addCol) {
      const halfW = Math.abs(Math.cos(rotY)) * 0.9 + Math.abs(Math.sin(rotY)) * 0.45;
      const halfD = Math.abs(Math.sin(rotY)) * 0.9 + Math.abs(Math.cos(rotY)) * 0.45;
      colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
    }
    return g;
  };

  const addChair = (x: number, z: number, rotY = 0, baseY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, baseY, z);
    g.rotation.y = rotY;
    const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 0.06, 0.46)), matWood);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.48, 0.05)), matWood);
    back.position.set(0, 0.72, -0.2);
    for (const sx of [-0.19, 0.19]) {
      for (const sz of [-0.19, 0.19]) {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 6)), matDarkMetal);
        leg.position.set(sx, 0.225, sz);
        g.add(leg);
      }
    }
    g.add(seat, back);
    root.add(g);
    return g;
  };

  const addWaitingBench = (x: number, z: number, rotY = 0, len = 2.0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const seatCount = Math.max(2, Math.round(len / 0.54));
    const seatW = (len - 0.14) / seatCount - 0.04;
    const beam = new THREE.Mesh(track(new THREE.BoxGeometry(len - 0.06, 0.05, 0.1)), matStainless);
    beam.position.set(0, 0.4, 0);
    g.add(beam);

    for (let i = 0; i < seatCount; i++) {
      const sx = -len / 2 + 0.09 + (i + 0.5) * ((len - 0.18) / seatCount);
      const seat = new THREE.Mesh(track(new THREE.BoxGeometry(seatW, 0.055, 0.46)), matMahogany);
      seat.position.set(sx, 0.45, 0.03);
      const back = new THREE.Mesh(track(new THREE.BoxGeometry(seatW, 0.42, 0.045)), matMahogany);
      back.position.set(sx, 0.72, -0.2);
      back.rotation.x = -0.08;
      g.add(seat, back);
    }
    for (const sx of [-len / 2 + 0.16, len / 2 - 0.16]) {
      const legL = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.42, 0.44)), matStainless);
      legL.position.set(sx, 0.21, 0);
      const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.04, 0.4)), matStainless);
      arm.position.set(sx, 0.62, 0);
      g.add(legL, arm);
    }
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * (len / 2) + Math.abs(Math.sin(rotY)) * 0.28;
    const halfD = Math.abs(Math.sin(rotY)) * (len / 2) + Math.abs(Math.cos(rotY)) * 0.28;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addRotaryPhone = (x: number, y: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.09, 0.2)), matDarkMetal);
    base.position.y = 0.045;
    const dial = new THREE.Mesh(track(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 12)), matStainless);
    dial.position.set(0, 0.092, 0.045);
    dial.rotation.x = 0.45;
    const handset = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.04, 0.05)), matDarkMetal);
    handset.position.set(0, 0.125, -0.045);
    g.add(base, dial, handset);
    root.add(g);
  };

  const addServiceBell = (x: number, y: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.065, 0.075, 0.02, 14)), matDarkMetal);
    base.position.y = 0.01;
    const dome = new THREE.Mesh(track(new THREE.SphereGeometry(0.056, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2)), matBrass);
    dome.position.y = 0.02;
    const knob = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.025, 8)), matBrass);
    knob.position.y = 0.08;
    g.add(base, dome, knob);
    root.add(g);
  };

  const addFramedPoster = (x: number, y: number, z: number, rotY: number, variant: 0 | 1 | 2) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 1.02, 0.03)), matWood);
    const art = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.66, 0.9)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createVintagePosterTexture(variant)),
          roughness: 0.78,
          metalness: 0.02,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    art.position.z = 0.018;
    g.add(frame, art);
    root.add(g);
  };

  const addHangingSign = (x: number, y: number, z: number, rotY: number, text: string) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const board = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.38, 0.07)), matMahogany);
    const signTex = track(createSignPlateTexture(text, { bg: '#3e291b', fg: '#e5dfd2', border: '#a89066', fontPx: 44 }));
    const signMat = track(
      new THREE.MeshStandardMaterial({
        map: signTex,
        roughness: 0.72,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const faceF = new THREE.Mesh(track(new THREE.PlaneGeometry(1.68, 0.32)), signMat);
    faceF.position.z = 0.038;
    const faceB = new THREE.Mesh(track(new THREE.PlaneGeometry(1.68, 0.32)), signMat);
    faceB.rotation.y = Math.PI;
    faceB.position.z = -0.038;
    for (const sx of [-0.65, 0.65]) {
      const rod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.014, 0.72, 6)), matBrass);
      rod.position.set(sx, 0.52, 0);
      g.add(rod);
    }
    g.add(board, faceF, faceB);
    root.add(g);
  };

  // Abandoned & Haunted Storytelling Props
  const addStainDecal = (
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    rotY = 0,
    variant: 'blood' | 'rust' = 'rust'
  ) => {
    const plane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(w, d)),
      variant === 'blood' ? matBloodDecal : matRustDecal
    );
    plane.rotation.x = -Math.PI / 2;
    plane.rotation.z = rotY;
    plane.position.set(x, y, z);
    root.add(plane);
  };

  const addDebrisScatter = (cx: number, cz: number, spread = 2.0, count = 6) => {
    for (let i = 0; i < count; i++) {
      const rx = cx + (Math.sin(i * 17.3 + cx) * 0.5) * spread;
      const rz = cz + (Math.cos(i * 11.7 + cz) * 0.5) * spread;
      const ry = ((i * 1.9) % (Math.PI * 2));
      if (i % 3 === 0) {
        // Fallen acoustic ceiling tile
        const tile = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.025, 0.58)), matCeilingAcoustic);
        tile.position.set(rx, 0.016, rz);
        tile.rotation.y = ry;
        root.add(tile);
      } else {
        // Crumpled / scattered hospital intake paper
        const sheet = new THREE.Mesh(track(new THREE.PlaneGeometry(0.24, 0.31)), matPaper);
        sheet.rotation.x = -Math.PI / 2;
        sheet.rotation.z = ry;
        sheet.position.set(rx, 0.011 + (i % 3) * 0.002, rz);
        root.add(sheet);
      }
    }
  };

  const addOverturnedChair = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0.24, z);
    g.rotation.set(Math.PI / 2 - 0.14, rotY, 0.18);
    const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 0.06, 0.46)), matWood);
    seat.position.y = 0.22;
    const back = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.46, 0.05)), matWood);
    back.position.set(0, 0.48, -0.2);
    for (const sx of [-0.19, 0.19]) {
      for (const sz of [-0.19, 0.19]) {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.44, 6)), matDarkMetal);
        leg.position.set(sx, 0, sz);
        g.add(leg);
      }
    }
    g.add(seat, back);
    root.add(g);
  };

  const addTippedGurney = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0.82, z);
    g.rotation.set(0.24, rotY, 0.08);
    const deck = new THREE.Mesh(track(new THREE.BoxGeometry(0.78, 0.08, 1.98)), matStainless);
    const pad = new THREE.Mesh(track(new THREE.BoxGeometry(0.72, 0.09, 1.88)), matDarkMetal);
    pad.position.y = 0.08;
    for (const sx of [-0.32, 0.32]) {
      for (const sz of [-0.82, 0.82]) {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 0.64, 6)), matStainless);
        leg.position.set(sx, -0.34, sz);
        g.add(leg);
      }
    }
    g.add(deck, pad);
    root.add(g);
    colliders.push({ minX: x - 0.72, maxX: x + 0.72, minZ: z - 0.72, maxZ: z + 0.72, active: true });
  };

  const addIrWallMessage = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    lines: string[],
    w = 1.9,
    h = 0.95
  ) => {
    const tex = track(createNightVisionWallMark(lines));
    const mat = track(
      new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        opacity: 0.72,
        roughness: 0.9,
        metalness: 0.0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    const plane = new THREE.Mesh(track(new THREE.PlaneGeometry(w, h)), mat);
    plane.position.set(x, y, z);
    plane.rotation.y = rotY;
    root.add(plane);
  };

  const addWallCorkboard = (x: number, y: number, z: number, rotY: number, w = 1.35, h = 0.85) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    g.rotation.z = -0.04;
    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, 0.04)), matWood);
    const cork = new THREE.Mesh(
      track(new THREE.PlaneGeometry(w - 0.1, h - 0.1)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createCorkboardTexture()),
          roughness: 0.88,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    cork.position.z = 0.023;
    g.add(frame, cork);
    root.add(g);
  };

  const addTypewriter = (x: number, y: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const chassis = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.12, 0.32)), matDarkMetal);
    chassis.position.y = 0.06;
    const carriage = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 10)), matDarkMetal);
    carriage.rotation.z = Math.PI / 2;
    carriage.position.set(0, 0.15, -0.08);
    const sheet = new THREE.Mesh(track(new THREE.BoxGeometry(0.21, 0.2, 0.008)), matPaper);
    sheet.position.set(0, 0.24, -0.08);
    sheet.rotation.x = -0.25;
    g.add(chassis, carriage, sheet);
    root.add(g);
  };

  const addPigeonholeRack = (x: number, z: number, rotY = 0, width = 2.6, height = 2.2) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const back = new THREE.Mesh(track(new THREE.BoxGeometry(width, height, 0.05)), matWood);
    back.position.y = height / 2 + 0.1;
    g.add(back);
    for (let r = 0; r <= 5; r++) {
      const sy = 0.2 + r * ((height - 0.2) / 5);
      const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(width, 0.035, 0.34)), matMahogany);
      shelf.position.set(0, sy, 0.16);
      g.add(shelf);
    }
    const cols = 6;
    for (let c = 0; c <= cols; c++) {
      const sx = -width / 2 + (c / cols) * width;
      const div = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, height - 0.18, 0.34)), matMahogany);
      div.position.set(sx, height / 2 + 0.1, 0.16);
      g.add(div);
    }
    for (let s = 0; s < 14; s++) {
      const cx = -width / 2 + 0.22 + ((s * 0.41) % (width - 0.44));
      const cy = 0.36 + (s % 4) * 0.4;
      const folder = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.26, 0.06)), s % 2 === 0 ? matPaper : matAmber);
      folder.position.set(cx, cy, 0.18);
      folder.rotation.z = (s % 3 - 1) * 0.09;
      g.add(folder);
    }
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * (width / 2) + Math.abs(Math.sin(rotY)) * 0.22;
    const halfD = Math.abs(Math.sin(rotY)) * (width / 2) + Math.abs(Math.cos(rotY)) * 0.22;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addSpecimenShelf = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 2.2, 0.44)), matStainless);
    frame.position.y = 1.1;
    const backing = new THREE.Mesh(track(new THREE.BoxGeometry(1.52, 2.1, 0.38)), matDarkMetal);
    backing.position.y = 1.1;
    g.add(frame, backing);
    for (let row = 0; row < 4; row++) {
      const sy = 0.4 + row * 0.48;
      const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(1.54, 0.03, 0.48)), matStainless);
      shelf.position.set(0, sy, 0.04);
      g.add(shelf);
      for (let j = 0; j < 4; j++) {
        const jx = -0.52 + j * 0.34;
        const jar = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.08, 0.08, 0.26, 10)),
          j % 2 === 0 ? matAmber : matServiceGlass
        );
        jar.position.set(jx, sy + 0.145, 0.14);
        const lid = new THREE.Mesh(track(new THREE.CylinderGeometry(0.084, 0.084, 0.03, 10)), matDarkMetal);
        lid.position.set(jx, sy + 0.28, 0.14);
        g.add(jar, lid);
      }
    }
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.8 + Math.abs(Math.sin(rotY)) * 0.26;
    const halfD = Math.abs(Math.sin(rotY)) * 0.8 + Math.abs(Math.cos(rotY)) * 0.26;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addMayoInstrumentTray = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.04, 0.46)), matStainless);
    base.position.y = 0.04;
    const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.88, 8)), matStainless);
    stem.position.y = 0.48;
    const tray = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.035, 0.38)), matStainless);
    tray.position.y = 0.92;
    const cloth = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 0.012, 0.31)), matTeal);
    cloth.position.y = 0.942;
    const saw = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.018, 0.06)), matFrostSteel);
    saw.position.set(-0.08, 0.955, 0.04);
    saw.rotation.y = 0.3;
    const dish = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.06, 0.03, 10)), matStainless);
    dish.position.set(0.14, 0.96, -0.04);
    g.add(base, stem, tray, cloth, saw, dish);
    root.add(g);
  };

  const addBackupGenerator = (
    id: string,
    x: number,
    z: number,
    rotY = 0
  ) => {
    const isRunning = Boolean(state.generatorOn) || Boolean(state.directorsPass);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const skid = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.12, 1.02)), matDarkMetal);
    skid.position.y = 0.06;
    const engineBlock = new THREE.Mesh(track(new THREE.BoxGeometry(1.42, 0.92, 0.78)), matMetal);
    engineBlock.position.y = 0.58;
    const radiator = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.76, 0.68)), matDarkMetal);
    radiator.position.set(-0.74, 0.58, 0);
    const muffler = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.11, 0.68, 10)), matDarkMetal);
    muffler.rotation.z = Math.PI / 2;
    muffler.position.set(0.1, 1.18, -0.15);
    const exhaustPipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.055, 2.35, 8)), matDarkMetal);
    exhaustPipe.position.set(0.45, 2.35, -0.15);

    const ctrlBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.52, 0.18)), matDarkMetal);
    ctrlBox.position.set(0, 0.88, 0.44);
    const signPlane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.52, 0.26)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createWarningSignTexture('DIESEL GEN 480V', 'EMERGENCY BUS')),
          roughness: 0.65,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    signPlane.position.set(0, 0.62, 0.42);

    const pilotMat = track(
      new THREE.MeshBasicMaterial({ color: isRunning ? 0x34d399 : 0x7f1d1d })
    );
    const pilot = new THREE.Mesh(track(new THREE.SphereGeometry(0.036, 10, 10)), pilotMat);
    pilot.position.set(-0.16, 1.02, 0.54);

    const lever = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.24, 0.05)), matBrass);
    lever.position.set(0.16, 0.92, 0.56);
    lever.rotation.x = isRunning ? -0.45 : 0.45;

    g.add(skid, engineBlock, radiator, muffler, exhaustPipe, ctrlBox, signPlane, pilot, lever);
    root.add(g);

    const halfW = Math.abs(Math.cos(rotY)) * 0.9 + Math.abs(Math.sin(rotY)) * 0.54;
    const halfD = Math.abs(Math.sin(rotY)) * 0.9 + Math.abs(Math.cos(rotY)) * 0.54;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });

    registerInteractable(
      id,
      'generator',
      isRunning ? 'Auxiliary Diesel Generator [RUNNING]' : 'Auxiliary Diesel Generator [OFFLINE]',
      g,
      new THREE.Vector3(x, 0.95, z),
      [1.85, 1.6, 1.35],
      isRunning
        ? 'Unstable Backup Power Active — Wall Switches Enabled'
        : 'Pull Crank Lever to Restore Emergency Building Power',
      id
    );
  };

  const addNightstand = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 0.72, 0.44)), matCreamPanel);
    body.position.y = 0.36;
    const top = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.04, 0.48)), matMahogany);
    top.position.y = 0.74;
    const pitcher = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.068, 0.18, 10)), matStainless);
    pitcher.position.set(-0.09, 0.85, 0);
    const chart = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.015, 0.24)), matPaper);
    chart.position.set(0.1, 0.77, 0.03);
    g.add(body, top, pitcher, chart);
    root.add(g);
    colliders.push({ minX: x - 0.28, maxX: x + 0.28, minZ: z - 0.28, maxZ: z + 0.28, active: true });
  };

  const addPrivacyCurtainDivider = (x: number, z: number, length = 2.6, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const rail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, length, 8)), matStainless);
    rail.rotation.z = Math.PI / 2;
    rail.position.y = 2.52;
    for (const sx of [-length / 2 + 0.1, length / 2 - 0.1]) {
      const hanger = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 1.08, 6)), matStainless);
      hanger.position.set(sx, 3.06, 0);
      g.add(hanger);
    }
    const drape = new THREE.Mesh(track(new THREE.PlaneGeometry(length - 0.15, 2.02)), matCurtain);
    drape.position.set(0, 1.48, 0);
    g.add(rail, drape);
    root.add(g);
  };

  const addSinkWithMirror = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const basin = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.18, 0.46)), matTapeLabel);
    basin.position.set(0, 0.84, 0.22);
    const ped = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.14, 0.76, 10)), matTapeLabel);
    ped.position.set(0, 0.38, 0.2);
    const faucet = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8)), matStainless);
    faucet.position.set(0, 0.98, 0.06);
    const mirrorFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.66, 0.88, 0.04)), matStainless);
    mirrorFrame.position.set(0, 1.56, 0.02);
    const mirrorGlass = new THREE.Mesh(track(new THREE.PlaneGeometry(0.58, 0.8)), matFrostSteel);
    mirrorGlass.position.set(0, 1.56, 0.045);
    g.add(basin, ped, faucet, mirrorFrame, mirrorGlass);
    root.add(g);
    colliders.push({ minX: x - 0.35, maxX: x + 0.35, minZ: z - 0.35, maxZ: z + 0.35, active: true });
  };

  const addMedicalCabinet = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 1.86, 0.46)), matStainless);
    body.position.y = 0.93;
    const glass = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.86, 0.04)), matDoorGlass);
    glass.position.set(0, 1.32, 0.22);
    const drawer = new THREE.Mesh(track(new THREE.BoxGeometry(0.94, 0.56, 0.04)), matDarkMetal);
    drawer.position.set(0, 0.42, 0.22);
    g.add(body, glass, drawer);
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.56 + Math.abs(Math.sin(rotY)) * 0.25;
    const halfD = Math.abs(Math.sin(rotY)) * 0.56 + Math.abs(Math.cos(rotY)) * 0.25;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addFilingCabinet = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 1.48, 0.62)), matMetal);
    body.position.y = 0.74;
    g.add(body);
    for (let d = 0; d < 4; d++) {
      const drawer = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.28, 0.03)), matDarkMetal);
      drawer.position.set(0, 0.25 + d * 0.33, 0.315);
      const pull = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.03, 0.03)), matBrass);
      pull.position.set(0, 0.25 + d * 0.33, 0.335);
      g.add(drawer, pull);
    }
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.3 + Math.abs(Math.sin(rotY)) * 0.33;
    const halfD = Math.abs(Math.sin(rotY)) * 0.3 + Math.abs(Math.cos(rotY)) * 0.33;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addFloorToCeilingShelves = (
    x: number,
    z: number,
    length: number,
    rotY = 0,
    height = 3.15
  ) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const depth = 0.56;
    const shelfLevels = 6;

    const bayCount = Math.max(1, Math.round(length / 1.2));
    for (let i = 0; i <= bayCount; i++) {
      const px = -length / 2 + (i / bayCount) * length;
      for (const sz of [-depth / 2 + 0.03, depth / 2 - 0.03]) {
        const post = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.05, height, 0.05)),
          matDarkMetal
        );
        post.position.set(px, height / 2, sz);
        g.add(post);
      }
    }

    const boxColors = [matPaper, matTapeLabel, matAmber, matTeal, matCobalt];
    for (let s = 0; s < shelfLevels; s++) {
      const sy = 0.24 + s * ((height - 0.55) / (shelfLevels - 1));
      const plank = new THREE.Mesh(
        track(new THREE.BoxGeometry(length, 0.04, depth)),
        matMetal
      );
      plank.position.set(0, sy, 0);
      g.add(plank);

      const itemsOnRow = Math.max(3, Math.floor(length / 0.42));
      for (let b = 0; b < itemsOnRow; b++) {
        if ((s * 7 + b * 3) % 5 === 0) continue;
        const bx = -length / 2 + 0.25 + (b / itemsOnRow) * (length - 0.42);
        const boxH = 0.24 + ((b + s) % 3) * 0.05;
        const boxW = 0.28;
        const boxMat = boxColors[(b + s) % boxColors.length];
        const box = new THREE.Mesh(
          track(new THREE.BoxGeometry(boxW, boxH, depth * 0.72)),
          boxMat
        );
        box.position.set(bx, sy + boxH / 2 + 0.02, 0);
        g.add(box);
      }
    }

    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * (length / 2) + Math.abs(Math.sin(rotY)) * (depth / 2);
    const halfD = Math.abs(Math.sin(rotY)) * (length / 2) + Math.abs(Math.cos(rotY)) * (depth / 2);
    colliders.push({
      minX: x - halfW,
      maxX: x + halfW,
      minZ: z - halfD,
      maxZ: z + halfD,
      active: true,
    });
  };

  const addHospitalBed = (x: number, z: number, rotY = 0, addCol = true) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.08, 2.02)), matStainless);
    frame.position.y = 0.62;
    const mattress = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.14, 1.92)), matTapeLabel);
    mattress.position.y = 0.72;
    const blanket = new THREE.Mesh(track(new THREE.BoxGeometry(0.87, 0.08, 1.18)), matTeal);
    blanket.position.set(0, 0.76, 0.34);
    const pillow = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.09, 0.34)), matPaper);
    pillow.position.set(0, 0.83, -0.68);
    const headboard = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.68, 0.05)), matStainless);
    headboard.position.set(0, 0.74, -1.0);
    g.add(frame, mattress, blanket, pillow, headboard);
    for (const sx of [-0.4, 0.4]) {
      for (const sz of [-0.9, 0.9]) {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8)), matDarkMetal);
        leg.position.set(sx, 0.3, sz);
        g.add(leg);
      }
    }
    root.add(g);
    if (addCol) {
      const halfW = Math.abs(Math.cos(rotY)) * 0.48 + Math.abs(Math.sin(rotY)) * 1.02;
      const halfD = Math.abs(Math.sin(rotY)) * 0.48 + Math.abs(Math.cos(rotY)) * 1.02;
      colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
    }
    return g;
  };

  const addIvStand = (x: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 6)), matDarkMetal);
    base.position.y = 0.03;
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 1.95, 6)), matStainless);
    pole.position.y = 1.0;
    const bag = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.22, 0.06)), matPaper);
    bag.position.set(0.12, 1.72, 0);
    g.add(base, pole, bag);
    root.add(g);
  };

  const addWheelchair = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.06, 0.52)), matDarkMetal);
    seat.position.y = 0.48;
    const back = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.56, 0.05)), matDarkMetal);
    back.position.set(0, 0.78, -0.24);
    for (const side of [-1, 1]) {
      const wheel = new THREE.Mesh(track(new THREE.TorusGeometry(0.32, 0.03, 8, 16)), matStainless);
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(side * 0.32, 0.34, -0.04);
      const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.04, 0.48)), matStainless);
      arm.position.set(side * 0.28, 0.68, 0);
      g.add(wheel, arm);
    }
    g.add(seat, back);
    root.add(g);
    displaceableProps.push(g);
    return g;
  };

  const addBathTubAndSinks = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const tubOuter = new THREE.Mesh(track(new THREE.BoxGeometry(1.72, 0.62, 0.86)), matTapeLabel);
    tubOuter.position.y = 0.31;
    const tubInner = new THREE.Mesh(track(new THREE.BoxGeometry(1.52, 0.14, 0.66)), matCobalt);
    tubInner.position.y = 0.58;
    const faucet = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 8)), matStainless);
    faucet.position.set(-0.75, 0.72, 0);
    g.add(tubOuter, tubInner, faucet);
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.88 + Math.abs(Math.sin(rotY)) * 0.45;
    const halfD = Math.abs(Math.sin(rotY)) * 0.88 + Math.abs(Math.cos(rotY)) * 0.45;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addBathroomFixture = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const bowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.15, 0.44, 12)), matTapeLabel);
    bowl.position.set(0, 0.22, 0.12);
    const tank = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.48, 0.2)), matTapeLabel);
    tank.position.set(0, 0.62, -0.14);
    g.add(bowl, tank);
    root.add(g);
    colliders.push({ minX: x - 0.3, maxX: x + 0.3, minZ: z - 0.3, maxZ: z + 0.3, active: true });
  };

  const addStainlessTable = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const baseFoot = new THREE.Mesh(track(new THREE.BoxGeometry(0.74, 0.08, 1.1)), matDarkMetal);
    baseFoot.position.y = 0.04;
    const pedCol = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.2, 0.74, 12)), matStainless);
    pedCol.position.y = 0.44;
    const tableTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.08, 2.08)), matStainless);
    tableTop.position.y = 0.84;
    g.add(baseFoot, pedCol, tableTop);
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.46 + Math.abs(Math.sin(rotY)) * 1.06;
    const halfD = Math.abs(Math.sin(rotY)) * 0.46 + Math.abs(Math.cos(rotY)) * 1.06;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addMortuaryFreezerBank = (x: number, z: number, bays = 3) => {
    const width = bays * 1.15;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const housing = new THREE.Mesh(track(new THREE.BoxGeometry(width, 2.35, 1.05)), matStainless);
    housing.position.y = 1.175;
    g.add(housing);
    for (let b = 0; b < bays; b++) {
      const bx = -width / 2 + 0.575 + b * 1.15;
      for (const dy of [0.58, 1.32, 2.0]) {
        const door = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.56, 0.05)), matFrostSteel);
        door.position.set(bx, dy, 0.53);
        const latch = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.05, 0.04)), matDarkMetal);
        latch.position.set(bx + 0.3, dy, 0.56);
        g.add(door, latch);
      }
    }
    root.add(g);
    colliders.push({
      minX: x - width / 2,
      maxX: x + width / 2,
      minZ: z - 0.54,
      maxZ: z + 0.54,
      active: true,
    });
  };

  // Collectibles: Notes, Batteries, Keys, Keycards, Fuse, Heavy Torch
  const addNoteProp = (noteId: string, label: string, x: number, y: number, z: number, rotY = 0) => {
    if (state.collectedNotes.has(noteId)) return;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const page1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.008, 0.31)), matPaper);
    page1.position.y = 0.004;
    const page2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.008, 0.29)), matTapeLabel);
    page2.position.set(0.02, 0.013, -0.01);
    page2.rotation.y = 0.18;
    g.add(page1, page2);
    root.add(g);

    registerInteractable(
      noteId,
      'note',
      `Read ${label}`,
      g,
      new THREE.Vector3(x, y + 0.06, z),
      [0.52, 0.42, 0.52],
      'Facility Record',
      noteId
    );
  };

  const addBatteryProp = (id: string, x: number, y: number, z: number) => {
    if (state.inventoryItems.has(id)) return;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const pack = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.09, 0.08)), matDarkMetal);
    pack.position.y = 0.045;
    const cap = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.02, 0.06)), matTapeLabel);
    cap.position.y = 0.095;
    const termA = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.025, 8)), matBrass);
    termA.position.set(-0.03, 0.11, 0);
    const termB = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.025, 8)), matBrass);
    termB.position.set(0.03, 0.11, 0);
    g.add(pack, cap, termA, termB);
    root.add(g);

    registerInteractable(
      id,
      'battery',
      'Collect NiCd Battery Cell',
      g,
      new THREE.Vector3(x, y + 0.08, z),
      [0.44, 0.44, 0.44],
      'Betamovie Power +1 Cell',
      id
    );
  };

  const addKeyItemProp = (
    id: string,
    label: string,
    subLabel: string,
    x: number,
    y: number,
    z: number,
    variant: 'brass_key' | 'keycard' | 'fuse' | 'torch'
  ) => {
    if (state.inventoryItems.has(id)) return;
    const g = new THREE.Group();
    g.position.set(x, y, z);

    if (variant === 'brass_key') {
      const tag = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.012, 0.07)), matTapeLabel);
      tag.position.set(-0.05, 0.012, 0);
      const bow = new THREE.Mesh(track(new THREE.TorusGeometry(0.034, 0.008, 6, 12)), matBrass);
      bow.rotation.x = Math.PI / 2;
      bow.position.set(0.05, 0.014, 0);
      const shaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.008, 0.008, 0.11, 6)), matBrass);
      shaft.rotation.z = Math.PI / 2;
      shaft.position.set(0.12, 0.014, 0);
      g.add(tag, bow, shaft);
    } else if (variant === 'keycard') {
      const card = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.01, 0.11)), matTapeLabel);
      card.position.y = 0.008;
      const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.162, 0.012, 0.025)), matCobalt);
      stripe.position.set(0, 0.009, -0.028);
      g.add(card, stripe);
    } else if (variant === 'fuse') {
      const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 10)), matTapeLabel);
      body.rotation.z = Math.PI / 2;
      body.position.y = 0.034;
      for (const sx of [-0.08, 0.08]) {
        const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.034, 0.034, 0.035, 10)), matBrass);
        cap.rotation.z = Math.PI / 2;
        cap.position.set(sx, 0.034, 0);
        g.add(cap);
      }
      g.add(body);
    } else {
      const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.042, 0.046, 0.28, 12)), matTorchAlloy);
      body.rotation.z = Math.PI / 2;
      body.position.y = 0.048;
      const head = new THREE.Mesh(track(new THREE.CylinderGeometry(0.068, 0.046, 0.1, 14)), matDarkMetal);
      head.rotation.z = Math.PI / 2;
      head.position.set(0.17, 0.048, 0);
      g.add(body, head);
    }

    root.add(g);
    registerInteractable(
      id,
      'item',
      `Collect ${label}`,
      g,
      new THREE.Vector3(x, y + 0.08, z),
      [0.48, 0.44, 0.48],
      subLabel,
      id
    );
  };

  const addKeypadPanel = (
    id: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    label: string,
    subLabel: string,
    targetId: string
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const box = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.34, 0.06)), matDarkMetal);
    const plate = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.26, 0.02)), matStainless);
    plate.position.z = 0.036;
    const led = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.08, 0.03, 0.015)),
      track(
        new THREE.MeshBasicMaterial({
          color: state.solvedPuzzles.has(targetId) || state.directorsPass ? 0x5ee090 : 0xd98e3b,
        })
      )
    );
    led.position.set(0, 0.09, 0.048);
    g.add(box, plate, led);
    root.add(g);

    registerInteractable(
      id,
      'keypad',
      label,
      g,
      new THREE.Vector3(x, y, z),
      [0.64, 0.72, 0.64],
      subLabel,
      targetId
    );
  };

  const addBreakerCabinet = (
    id: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    label: string,
    subLabel: string,
    targetId: string
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const cabinet = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 1.04, 0.14)), matDarkMetal);
    const door = new THREE.Mesh(track(new THREE.BoxGeometry(0.66, 0.94, 0.04)), matMetal);
    door.position.z = 0.075;
    const pilot = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.035, 8, 8)),
      track(
        new THREE.MeshBasicMaterial({
          color: state.solvedPuzzles.has(targetId) || state.directorsPass ? 0x62e894 : 0xe06d44,
        })
      )
    );
    pilot.position.set(0.2, 0.34, 0.1);
    const handle = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.16, 0.05)), matBrass);
    handle.position.set(0.24, 0, 0.11);
    g.add(cabinet, door, pilot, handle);
    root.add(g);

    registerInteractable(
      id,
      'breaker',
      label,
      g,
      new THREE.Vector3(x, y, z),
      [0.95, 1.2, 0.75],
      subLabel,
      targetId
    );
  };

  const addDoorPortal = (
    id: string,
    x: number,
    z: number,
    rotY: number,
    label: string,
    subLabel: string,
    targetZone: ZoneId,
    mat: THREE.Material = matMetal,
    locked = false,
    baseY = 0,
    options?: {
      singleWidth?: number;
      kickplateBrass?: boolean;
      frostedGlass?: boolean;
      doorLabel?: string;
    }
  ) => {
    const g = new THREE.Group();
    g.position.set(x, baseY, z);
    g.rotation.y = rotY;
    const singleW = options?.singleWidth;
    if (singleW) {
      const frameL = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 2.72, 0.24)), matTrim);
      frameL.position.set(-singleW / 2 - 0.05, 1.36, 0);
      const frameR = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 2.72, 0.24)), matTrim);
      frameR.position.set(singleW / 2 + 0.05, 1.36, 0);
      const header = new THREE.Mesh(track(new THREE.BoxGeometry(singleW + 0.22, 0.16, 0.24)), matTrim);
      header.position.set(0, 2.68, 0);
      const leaf = buildDoorLeaf(singleW, mat, {
        hasViewport: true,
        astragal: false,
        isDouble: false,
        kickplateBrass: options?.kickplateBrass ?? true,
        frostedGlass: options?.frostedGlass,
      });
      leaf.position.set(-singleW / 2, 0, 0);
      g.add(frameL, frameR, header, leaf);

      if (options?.doorLabel) {
        const lblTex = track(
          createSignPlateTexture(options.doorLabel, {
            bg: '#404540',
            fg: '#e5e2d9',
            border: '#757a72',
            fontPx: 38,
          })
        );
        const lblMat = track(
          new THREE.MeshStandardMaterial({
            map: lblTex,
            roughness: 0.7,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          })
        );
        const plaque = new THREE.Mesh(track(new THREE.PlaneGeometry(0.68, 0.15)), lblMat);
        plaque.position.set(0, 2.16, 0.044);
        g.add(plaque);
      }

      root.add(g);
      registerInteractable(
        id,
        'door',
        locked ? `${label} [Locked]` : label,
        g,
        new THREE.Vector3(x, baseY + 1.3, z),
        [1.8, 2.7, 1.8],
        subLabel,
        targetZone
      );
      return;
    }

    const frameL = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 2.72, 0.24)), matTrim);
    frameL.position.set(-0.94, 1.36, 0);
    const frameR = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 2.72, 0.24)), matTrim);
    frameR.position.set(0.94, 1.36, 0);
    const header = new THREE.Mesh(track(new THREE.BoxGeometry(2.02, 0.16, 0.24)), matTrim);
    header.position.set(0, 2.68, 0);

    const leftLeaf = buildDoorLeaf(0.87, mat, {
      hasViewport: true,
      astragal: true,
      isDouble: true,
      kickplateBrass: options?.kickplateBrass,
      frostedGlass: options?.frostedGlass,
    });
    leftLeaf.position.set(-0.87, 0, 0);
    const rightLeaf = buildDoorLeaf(0.87, mat, {
      hasViewport: true,
      astragal: false,
      isDouble: true,
      kickplateBrass: options?.kickplateBrass,
      frostedGlass: options?.frostedGlass,
    });
    rightLeaf.position.set(0.87, 0, 0);
    rightLeaf.rotation.y = Math.PI;
    g.add(frameL, frameR, header, leftLeaf, rightLeaf);

    if (options?.doorLabel) {
      const lblTex = track(
        createSignPlateTexture(options.doorLabel, {
          bg: '#404540',
          fg: '#e5e2d9',
          border: '#757a72',
          fontPx: 38,
        })
      );
      const lblMat = track(
        new THREE.MeshStandardMaterial({
          map: lblTex,
          roughness: 0.7,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      const plaque = new THREE.Mesh(track(new THREE.PlaneGeometry(0.68, 0.15)), lblMat);
      plaque.position.set(-0.44, 2.16, 0.044);
      g.add(plaque);
    }

    root.add(g);

    registerInteractable(
      id,
      'door',
      locked ? `${label} [Locked]` : label,
      g,
      new THREE.Vector3(x, baseY + 1.3, z),
      [2.1, 2.7, 1.9],
      subLabel,
      targetZone
    );
  };

  // ============================================================================
  // ZONE ROUTING: FLOOR PLAN 1X | WARD 01 | WARD 02 | AUTOPSY | MORTUARY
  // ============================================================================
  let spawnPos = new THREE.Vector3(2.8, 1.65, 10.8);
  let spawnYaw = 0;
  const defaultSurface: FloorSurface = 'tile';
  const fogDensity = zoneId === 'mortuary' ? 0.026 : 0.024;
  const ambientIntensity = 0.004;

  const isSetActive = (cid: string) =>
    Boolean((state.generatorOn || state.directorsPass) && state.activeLightSwitches?.has(cid));

  if (zoneId === 'first_floor') {
    // --------------------------------------------------------------------------
    // A. FLOORS & CEILINGS (Exact Floor Plan 1X; Autopsy & Mortuary are Separate)
    // --------------------------------------------------------------------------
    // 1. Entrance & Flanking Waiting Alcoves
    addFloorCeiling(-6.2, 6.2, 7.2, 12.6, matTerrazzo, true, 3.6);
    addFloorCeiling(-14.8, -6.2, 7.2, 9.4, matTerrazzo, true, 3.6);
    addFloorCeiling(6.2, 14.8, 7.2, 9.4, matTerrazzo, true, 3.6);

    // 2. Reception, OPD Room, Nurses' Station Records & Surrounding 6ft Corridor Loop
    addFloorCeiling(-14.8, 14.8, -1.8, 7.2, matTerrazzo, true, 3.6);
    addFloorCeiling(-17.4, -14.8, -13.0, 0.4, matTerrazzo, true, 3.6); // Extended NW Prisoner Vestibule
    addFloorCeiling(14.8, 18.5, -1.8, 0.4, matTerrazzo, true, 3.6); // East Service Corridor
    addFloorCeiling(18.5, 29.5, -10.1, 0.4, matConcrete, true, 3.6, 0, matCeilingConcrete); // Hospital Power & Utility Plant
    surfaceZones.push({ minX: 18.5, maxX: 29.5, minZ: -10.1, maxZ: 0.4, surface: 'concrete' });

    // 5. Patient Rooms 1–4, Medicine Storage Room 01 & Extended North Service Spine
    addFloorCeiling(-8.8, 7.0, -14.0, -1.8, matTerrazzo, true, 3.6);
    addFloorCeiling(7.0, 9.4, -46.5, -1.8, matTerrazzo, true, 3.6);

    // --------------------------------------------------------------------------
    // B. ENTRANCE, WAITING ALCOVES & PATIENT ELEVATOR (z: +7.2..+12.6)
    // --------------------------------------------------------------------------
    // Entrance South Wall with cleanly carved window openings (x: -4.9..-2.7, +2.7..+4.9) & door transom
    addWall(-6.2, 12.6, -4.9, 12.6);
    addWall(-2.7, 12.6, -1.05, 12.6);
    addWall(1.05, 12.6, 2.7, 12.6);
    addWall(4.9, 12.6, 6.2, 12.6);

    addWall(-4.9, 12.6, -2.7, 12.6, 1.0, matSageWall, true);
    addWall(2.7, 12.6, 4.9, 12.6, 1.0, matSageWall, true);
    addDoorLintel(-4.9, 12.6, -2.7, 12.6, 2.5, 3.6);
    addDoorLintel(2.7, 12.6, 4.9, 12.6, 2.5, 3.6);

    const addCarvedEntranceWindow = (cx: number, w = 2.2, h = 1.5, cy = 1.75) => {
      const wg = new THREE.Group();
      wg.position.set(cx, cy, 12.6);
      const barT = 0.085;
      const frameD = 0.20;
      const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(w, barT, frameD)), matTrim);
      topBar.position.y = h / 2 - barT / 2;
      const botBar = new THREE.Mesh(track(new THREE.BoxGeometry(w, barT, frameD)), matTrim);
      botBar.position.y = -h / 2 + barT / 2;
      const leftBar = new THREE.Mesh(track(new THREE.BoxGeometry(barT, h - barT * 2, frameD)), matTrim);
      leftBar.position.x = -w / 2 + barT / 2;
      const rightBar = new THREE.Mesh(track(new THREE.BoxGeometry(barT, h - barT * 2, frameD)), matTrim);
      rightBar.position.x = w / 2 - barT / 2;
      const sill = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.18, 0.065, 0.28)), matTrim);
      sill.position.set(0, -h / 2 - 0.015, -0.04);

      const glass = new THREE.Mesh(
        track(new THREE.BoxGeometry(w - barT * 1.8, h - barT * 1.8, 0.025)),
        matServiceGlass
      );

      const mullionH = new THREE.Mesh(track(new THREE.BoxGeometry(w - barT * 1.8, 0.045, 0.05)), matDarkMetal);
      const mullionV = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, h - barT * 1.8, 0.05)), matDarkMetal);

      wg.add(topBar, botBar, leftBar, rightBar, sill, glass, mullionH, mullionV);
      root.add(wg);
    };
    addCarvedEntranceWindow(-3.8);
    addCarvedEntranceWindow(3.8);

    // Door transom opening cleanly carved above Entrance Exit Doors (y: 2.74..3.30)
    addDoorLintel(-1.05, 12.6, 1.05, 12.6, 3.3, 3.6);
    const transomTop = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.06, 0.2)), matCreamPanel);
    transomTop.position.set(0, 3.27, 12.6);
    const transomBot = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.06, 0.2)), matCreamPanel);
    transomBot.position.set(0, 2.77, 12.6);
    const transomL = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.44, 0.2)), matCreamPanel);
    transomL.position.set(-1.02, 3.02, 12.6);
    const transomR = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.44, 0.2)), matCreamPanel);
    transomR.position.set(1.02, 3.02, 12.6);
    const transomMid = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.44, 0.08)), matCreamPanel);
    transomMid.position.set(0, 3.02, 12.59);
    const transomGlass = new THREE.Mesh(track(new THREE.BoxGeometry(1.98, 0.44, 0.025)), matServiceGlass);
    transomGlass.position.set(0, 3.02, 12.6);
    root.add(transomTop, transomBot, transomL, transomR, transomMid, transomGlass);

    const hasExitKey = state.inventoryItems.has('item_exit_key') || Boolean(state.directorsPass);
    addDoorPortal(
      'door_entrance_exit',
      0,
      12.6,
      Math.PI,
      'Main Entrance Exit Doors',
      hasExitKey ? 'Exit & Complete Floor 1X Survey' : 'Locked — Main Entrance Exit Key in Cold Storage',
      'first_floor',
      matDoorSage,
      !hasExitKey,
      0,
      { kickplateBrass: true, frostedGlass: true }
    );
    colliders.push({ minX: -1.08, maxX: 1.08, minZ: 12.46, maxZ: 12.74, active: true });

    addHangingSign(0, 3.06, 11.45, 0, 'ENTRANCE');

    // Clean open Entrance-to-West-Alcove transition & Elevator West Wall facing Reception (x = +6.2)
    addWall(-6.2, 9.4, -6.2, 12.6);
    addWall(6.2, 7.2, 6.2, 7.6);
    addDoorLintel(6.2, 7.6, 6.2, 9.0, 2.45, 3.6);
    addWall(6.2, 9.0, 6.2, 12.6);

    addWall(-14.8, 9.4, -6.2, 9.4);
    addWall(-14.8, 7.2, -14.8, 9.4);
    addWall(6.2, 9.4, 14.8, 9.4);
    addWall(14.8, 7.2, 14.8, 9.4);

    // 1970s Patient Elevator Shaft (x: +6.2..+8.6, z: +7.2..+9.4) — Faces West toward Reception/Entrance
    addWall(6.2, 7.2, 8.6, 7.2);
    addWall(8.6, 7.2, 8.6, 9.4);

    // 1970s Bronze Portal Surround, Half-Moon Mechanical Floor Dial & Brass Call Plate
    for (const jz of [7.58, 9.02]) {
      const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 2.46, 0.08)), matVintageBronze);
      jamb.position.set(6.2, 1.23, jz);
      root.add(jamb);
    }
    const elevHeader = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.14, 1.54)), matVintageBronze);
    elevHeader.position.set(6.2, 2.5, 8.3);
    const elevThreshold = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.018, 1.44)), matBrass);
    elevThreshold.position.set(6.2, 0.009, 8.3);
    root.add(elevHeader, elevThreshold);

    const dialHousing = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.42, 0.72)), matVintageBronze);
    dialHousing.position.set(6.08, 2.78, 8.3);
    const dialMat = track(
      new THREE.MeshStandardMaterial({
        map: track(createVintageElevatorDialTexture()),
        roughness: 0.42,
        metalness: 0.18,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const dialFace = new THREE.Mesh(track(new THREE.PlaneGeometry(0.66, 0.37)), dialMat);
    dialFace.rotation.y = -Math.PI / 2;
    dialFace.position.set(6.046, 2.78, 8.3);
    root.add(dialHousing, dialFace);

    const callBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.28, 0.15)), matBrass);
    callBox.position.set(6.085, 1.24, 7.38);
    const callBtnUp = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 0.024, 10)), matAmber);
    callBtnUp.rotation.z = Math.PI / 2;
    callBtnUp.position.set(6.055, 1.29, 7.38);
    const callBtnDn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 0.024, 10)), matDarkMetal);
    callBtnDn.rotation.z = Math.PI / 2;
    callBtnDn.position.set(6.055, 1.19, 7.38);
    root.add(callBox, callBtnUp, callBtnDn);

    const buildElevatorLeaf = (): THREE.Group => {
      const leaf = new THREE.Group();
      const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 2.42, 0.05)), matVintageBronze);
      const walnutInset = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 2.12, 0.054)), matWood);
      walnutInset.position.set(-0.04, 0, 0);
      const trimEdge = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 2.42, 0.06)), matDarkMetal);
      trimEdge.position.x = 0.32;
      const visionFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.72, 0.06)), matBrass);
      visionFrame.position.set(0.04, 0.42, 0);
      const visionGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.085, 0.64, 0.066)), matDoorGlass);
      visionGlass.position.set(0.04, 0.42, 0);
      leaf.add(body, walnutInset, trimEdge, visionFrame, visionGlass);
      return leaf;
    };

    const elevDoorGroup = new THREE.Group();
    const elevLeftLeaf = buildElevatorLeaf();
    elevLeftLeaf.rotation.y = -Math.PI / 2;
    elevLeftLeaf.position.set(6.2, 1.21, 7.96);
    const elevRightLeaf = buildElevatorLeaf();
    elevRightLeaf.rotation.y = Math.PI / 2;
    elevRightLeaf.position.set(6.2, 1.21, 8.64);
    elevDoorGroup.add(elevLeftLeaf, elevRightLeaf);
    root.add(elevDoorGroup);

    const elevCollider: AabbCollider = {
      minX: 6.06,
      maxX: 6.34,
      minZ: 7.6,
      maxZ: 9.0,
      id: 'sliding_elevator_door',
      active: true,
    };
    colliders.push(elevCollider);

    const elevInteractable = registerInteractable(
      'sliding_elevator_door',
      'elevator_door',
      '1970s Patient Elevator',
      elevDoorGroup,
      new THREE.Vector3(6.2, 1.26, 8.3),
      [0.85, 2.4, 1.5],
      'Open Elevator Doors',
      'sliding_elevator_door'
    );
    registerInteractable(
      'elevator_call_button',
      'elevator_door',
      'Brass Elevator Call Plate',
      callBox,
      new THREE.Vector3(6.05, 1.24, 7.38),
      [0.44, 0.56, 0.44],
      'Open / Close Elevator Doors',
      'sliding_elevator_door'
    );

    slidingDoors.push({
      id: 'sliding_elevator_door',
      axis: 'z',
      leftLeaf: elevLeftLeaf,
      rightLeaf: elevRightLeaf,
      leftClosedCoord: 7.96,
      rightClosedCoord: 8.64,
      slideDist: 0.54,
      currentSlide: 0,
      targetSlide: 0,
      isOpen: false,
      collider: elevCollider,
      interactable: elevInteractable,
    });

    // 1970s Walnut & Brass Elevator Cab Interior (x: 6.32..8.48, z: 7.32..9.28)
    const cabFloor = new THREE.Mesh(track(new THREE.BoxGeometry(2.14, 0.03, 1.94)), matLinoleum);
    cabFloor.position.set(7.4, 0.015, 8.3);
    const cabCeilCanopy = new THREE.Mesh(track(new THREE.BoxGeometry(2.14, 0.06, 1.94)), matMahogany);
    cabCeilCanopy.position.set(7.4, 2.74, 8.3);
    const cabDiffuser = new THREE.Mesh(track(new THREE.BoxGeometry(1.52, 0.03, 1.32)), matCreamPanel);
    cabDiffuser.position.set(7.4, 2.69, 8.3);
    const cabBaseTrimE = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.16, 1.92)), matVintageBronze);
    cabBaseTrimE.position.set(8.46, 0.09, 8.3);
    const cabPanelEast = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, 2.68, 1.92)), matMahogany);
    cabPanelEast.position.set(8.475, 1.37, 8.3);
    const cabPanelN = new THREE.Mesh(track(new THREE.BoxGeometry(2.12, 2.68, 0.03)), matMahogany);
    cabPanelN.position.set(7.4, 1.37, 7.325);
    const cabPanelS = new THREE.Mesh(track(new THREE.BoxGeometry(2.12, 2.68, 0.03)), matMahogany);
    cabPanelS.position.set(7.4, 1.37, 9.275);
    root.add(cabFloor, cabCeilCanopy, cabDiffuser, cabBaseTrimE, cabPanelEast, cabPanelN, cabPanelS);

    for (const rz of [7.68, 8.3, 8.92]) {
      const brassReveal = new THREE.Mesh(track(new THREE.BoxGeometry(0.025, 2.62, 0.035)), matBrass);
      brassReveal.position.set(8.455, 1.37, rz);
      root.add(brassReveal);
    }
    for (const rx of [6.95, 7.85]) {
      const revealN = new THREE.Mesh(track(new THREE.BoxGeometry(0.035, 2.62, 0.025)), matBrass);
      revealN.position.set(rx, 1.37, 7.345);
      const revealS = new THREE.Mesh(track(new THREE.BoxGeometry(0.035, 2.62, 0.025)), matBrass);
      revealS.position.set(rx, 1.37, 9.255);
      root.add(revealN, revealS);
    }

    const cabRailEast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 1.72, 10)), matBrass);
    cabRailEast.rotation.x = Math.PI / 2;
    cabRailEast.position.set(8.36, 0.94, 8.3);
    const cabRailSouth = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 1.84, 10)), matBrass);
    cabRailSouth.rotation.z = Math.PI / 2;
    cabRailSouth.position.set(7.46, 0.94, 9.17);
    const cabPanelCtrl = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.56, 0.045)), matBrass);
    cabPanelCtrl.position.set(6.58, 1.26, 7.365);
    for (const [by, colMat] of [
      [1.4, matCreamPanel],
      [1.31, matAmber],
      [1.22, matCreamPanel],
      [1.11, matDarkMetal],
    ] as const) {
      const btn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.025, 10)), colMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(6.58, by, 7.392);
      root.add(btn);
    }
    root.add(cabRailEast, cabRailSouth, cabPanelCtrl);

    registerInteractable(
      'elevator_floor_panel',
      'elevator_panel',
      '1970s Brass Car Panel (B · 1 · 2)',
      cabPanelCtrl,
      new THREE.Vector3(6.58, 1.26, 7.39),
      [0.44, 0.68, 0.4],
      'Inspect 1974 Lift Controls',
      'elevator_floor_panel'
    );
    addStainDecal(7.45, 0.033, 8.35, 1.05, 0.88, 0.28, 'rust');

    addFramedPoster(-14.68, 1.85, 8.3, Math.PI / 2, 0);
    addFramedPoster(-6.08, 1.85, 9.95, Math.PI / 2, 1);
    addFramedPoster(-6.08, 1.85, 11.2, Math.PI / 2, 2);
    addFramedPoster(6.08, 1.85, 10.6, -Math.PI / 2, 1);
    addFramedPoster(8.71, 1.85, 8.3, Math.PI / 2, 0);
    addFramedPoster(-10.5, 1.85, 9.28, Math.PI, 0);
    addFramedPoster(11.7, 1.85, 9.28, Math.PI, 2);

    const rugMat = track(
      new THREE.MeshStandardMaterial({
        map: track(createWovenRugTexture()),
        roughness: 0.94,
        metalness: 0.02,
      })
    );
    const rug = new THREE.Mesh(track(new THREE.PlaneGeometry(3.1, 1.5)), rugMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.012, 11.45);
    root.add(rug);

    addWaitingBench(-5.45, 10.45, Math.PI / 2, 1.9);
    addWaitingBench(5.45, 10.6, -Math.PI / 2, 2.0);
    addWaitingBench(-10.5, 8.95, 0, 2.5);
    addWaitingBench(11.7, 8.95, 0, 2.5);
    addWheelchair(-4.0, 10.8, 0.45);
    addOverturnedChair(-8.2, 8.15, 0.52);
    addDebrisScatter(1.4, 9.4, 2.4, 7);
    addDebrisScatter(-9.6, 8.2, 1.8, 5);
    addStainDecal(-3.4, 0.012, 10.6, 1.5, 1.1, 0.4, 'rust');
    addIrWallMessage(-12.6, 1.82, 9.28, Math.PI, [
      'POWER DIED AT 02:14',
      'DO NOT FOLLOW THE HUM',
    ]);
    addBatteryProp('bat_entrance', -5.42, 0.48, 10.1);

    const swLobbyOn = addWallLightSwitch(
      'sw_lobby_lights',
      'circuit_lobby',
      -6.08,
      1.35,
      11.75,
      Math.PI / 2,
      'Entrance & Reception Lighting',
      undefined,
      isSetActive('circuit_lobby'),
      true
    );
    addFlickerLight(0, 3.0, 10.4, 3.8, 16, 1.4, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      schoolhouseGlobe: true,
      roomBounds: [{ minX: -6.2, maxX: 6.2, minZ: 7.2, maxZ: 12.6 }],
    });
    addFlickerLight(-10.2, 3.0, 8.2, 2.2, 12, 1.6, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      schoolhouseGlobe: true,
    });
    addFlickerLight(11.7, 3.0, 8.2, 2.2, 12, 1.6, true, {
      circuitId: 'circuit_lobby',
      initialOn: false,
      permanentlyDead: true,
      schoolhouseGlobe: true,
    });
    addFlickerLight(7.4, 2.54, 8.3, 2.3, 8, 2.2, false, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      color: 0xf4cf8b,
      unstableFlicker: true,
      roomBounds: [{ minX: 6.2, maxX: 8.6, minZ: 7.2, maxZ: 9.4 }],
    });

    // --------------------------------------------------------------------------
    // C. REAL-LIFE GLASS-PROTECTED RECEPTION (x: -4.6..+4.6, z: +0.4..+6.8)
    // --------------------------------------------------------------------------
    addWall(-4.6, 0.4, -4.6, 6.8); // West wall (1.8m clearance to OPD East wall x = -6.4)
    addWall(4.6, 0.4, 4.6, 6.8); // East wall (1.8m clearance to Nurses' West wall x = +6.4)

    // South Partition (z = 6.8): Staff Gate (x: -4.2..-2.9) + Public Glass Counter Bay (x: -2.6..+4.2)
    addWall(-4.6, 6.8, -4.2, 6.8);
    addSwingingDoor('swing_reception_door', 'x', -3.55, 6.8, 1.3, matDoorSage, 'Reception Staff Gate', {
      locked: false,
      hasViewport: true,
    });
    addWall(-2.9, 6.8, -2.6, 6.8);
    addWall(4.2, 6.8, 4.6, 6.8);

    // Lower counter wall & upper soffit header for the 6.8m Glass-Protected Admissions Window
    addWall(-2.6, 6.8, 4.2, 6.8, 0.98, matCreamPanel, true);
    addDoorLintel(-2.6, 6.8, 4.2, 6.8, 2.52, 3.6, matSageWall);

    // Front Mahogany Transaction Sill, Front Parcel Shelf, Kickplate & Steel Mullions
    const recOuterTop = new THREE.Mesh(track(new THREE.BoxGeometry(6.88, 0.06, 0.56)), matMahogany);
    recOuterTop.position.set(0.8, 0.99, 6.82);
    const recParcelShelf = new THREE.Mesh(track(new THREE.BoxGeometry(6.5, 0.04, 0.24)), matMahogany);
    recParcelShelf.position.set(0.8, 0.76, 7.12);
    const recKickplate = new THREE.Mesh(track(new THREE.BoxGeometry(6.82, 0.14, 0.24)), matStainless);
    recKickplate.position.set(0.8, 0.07, 6.82);
    const recGlassBottomTrack = new THREE.Mesh(track(new THREE.BoxGeometry(6.82, 0.03, 0.09)), matDarkMetal);
    recGlassBottomTrack.position.set(0.8, 1.035, 6.8);
    const recGlassTopTrack = new THREE.Mesh(track(new THREE.BoxGeometry(6.82, 0.06, 0.1)), matDarkMetal);
    recGlassTopTrack.position.set(0.8, 2.5, 6.8);
    root.add(recOuterTop, recParcelShelf, recKickplate, recGlassBottomTrack, recGlassTopTrack);

    // 5 Vertical Steel Mullions dividing x = -2.6..+4.2 into 4 1.7m bays
    for (const mx of [-2.6, -0.9, 0.8, 2.5, 4.2]) {
      const mullion = new THREE.Mesh(track(new THREE.BoxGeometry(0.065, 1.52, 0.1)), matDarkMetal);
      mullion.position.set(mx, 1.77, 6.8);
      root.add(mullion);
    }

    // Bays 0, 1, 2: Intact Reinforced Safety Glass Panes
    for (const bayCx of [-1.75, -0.05, 1.65]) {
      const pane = new THREE.Mesh(track(new THREE.BoxGeometry(1.64, 1.42, 0.03)), matServiceGlass);
      pane.position.set(bayCx, 1.76, 6.8);
      root.add(pane);
    }

    // Bay 3 (x = +3.35): Fractured / Shattered Safety Glass with jagged shards
    const shardLeft = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 1.38, 0.03)), matServiceGlass);
    shardLeft.position.set(2.74, 1.76, 6.8);
    shardLeft.rotation.z = 0.09;
    const shardRight = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 1.34, 0.03)), matServiceGlass);
    shardRight.position.set(3.96, 1.78, 6.8);
    shardRight.rotation.z = -0.11;
    const shardTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.34, 0.03)), matServiceGlass);
    shardTop.position.set(3.35, 2.31, 6.8);
    root.add(shardLeft, shardRight, shardTop);

    // Brass Speaking Grilles (double-sided rings) & Stainless Document Pass-Through Trays (Bays 1 & 2)
    for (const gx of [-0.05, 1.65]) {
      const ringF = new THREE.Mesh(track(new THREE.TorusGeometry(0.11, 0.018, 8, 16)), matBrass);
      ringF.position.set(gx, 1.62, 6.82);
      const ringB = new THREE.Mesh(track(new THREE.TorusGeometry(0.11, 0.018, 8, 16)), matBrass);
      ringB.position.set(gx, 1.62, 6.78);
      const disc = new THREE.Mesh(track(new THREE.CylinderGeometry(0.095, 0.095, 0.038, 14)), matDarkMetal);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(gx, 1.62, 6.8);
      const passTray = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.022, 0.38)), matStainless);
      passTray.position.set(gx, 1.028, 6.82);
      root.add(ringF, ringB, disc, passTray);
    }

    addRoomPlaque(0.8, 2.86, 6.91, 0, 'RECEPTION / ADMISSIONS', 'FLOOR 1X');

    // North wall (z = 0.4) — Framed Glass Service Window (green rectangle on floor plan)
    addWall(-4.6, 0.4, -1.5, 0.4);
    addWall(1.5, 0.4, 4.6, 0.4);
    addWall(-1.5, 0.4, 1.5, 0.4, 1.05, matSageWall, true);
    addDoorLintel(-1.5, 0.4, 1.5, 0.4, 2.38, 3.6);
    const windowSill = new THREE.Mesh(track(new THREE.BoxGeometry(3.06, 0.08, 0.34)), matMahogany);
    windowSill.position.set(0, 1.08, 0.4);
    const windowHeader = new THREE.Mesh(track(new THREE.BoxGeometry(3.06, 0.08, 0.24)), matCreamPanel);
    windowHeader.position.set(0, 2.36, 0.4);
    const serviceGlassPane = new THREE.Mesh(track(new THREE.BoxGeometry(2.94, 1.24, 0.04)), matServiceGlass);
    serviceGlassPane.position.set(0, 1.72, 0.4);
    root.add(windowSill, windowHeader, serviceGlassPane);
    for (const mx of [-1.46, 0, 1.46]) {
      const mullion = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 1.28, 0.14)), matDarkMetal);
      mullion.position.set(mx, 1.72, 0.4);
      root.add(mullion);
    }
    addFramedPoster(-3.05, 1.88, 0.52, 0, 1);
    addFramedPoster(3.05, 1.88, 0.52, 0, 2);

    // Interior L-Shaped Mahogany Staff Counter (joined flush to glass partition, clear of staff aisle x = -3.55)
    const staffMainCounter = new THREE.Group();
    staffMainCounter.position.set(0.8, 0, 6.26);
    const smBody = new THREE.Mesh(track(new THREE.BoxGeometry(6.5, 0.88, 0.88)), matCreamPanel);
    smBody.position.y = 0.44;
    const smTop = new THREE.Mesh(track(new THREE.BoxGeometry(6.62, 0.06, 0.96)), matMahogany);
    smTop.position.y = 0.91;
    staffMainCounter.add(smBody, smTop);
    root.add(staffMainCounter);
    colliders.push({ minX: -2.52, maxX: 4.12, minZ: 5.76, maxZ: 6.76, active: true });

    const staffWestReturn = new THREE.Group();
    staffWestReturn.position.set(-2.22, 0, 5.05);
    const swBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.88, 1.75)), matCreamPanel);
    swBody.position.y = 0.44;
    const swTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.7, 0.06, 1.82)), matMahogany);
    swTop.position.y = 0.91;
    staffWestReturn.add(swBody, swTop);
    root.add(staffWestReturn);
    colliders.push({ minX: -2.58, maxX: -1.86, minZ: 4.12, maxZ: 5.98, active: true });

    // Counter Equipment & Pickups (service bell mounted on public outer ledge)
    addTypewriter(-0.95, 0.94, 6.18, 0.14);
    addRotaryPhone(-0.1, 0.94, 6.22, 0.28);
    addRotaryPhone(1.45, 0.94, 6.22, -0.18);
    addServiceBell(-0.05, 1.02, 6.96);
    for (const cx of [-1.6, 0.35, 2.25]) {
      const clipBoard = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.014, 0.32)), matWood);
      clipBoard.position.set(cx, 0.945, 6.14);
      const sheet = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.01, 0.27)), matPaper);
      sheet.position.set(cx, 0.954, 6.15);
      root.add(clipBoard, sheet);
    }

    addNoteProp('note_reception', 'Reception Directory (LOG-01)', -2.22, 0.945, 4.95, 0.2);
    addKeyItemProp(
      'item_opd_key',
      'OPD Room Key',
      'Unlocks OPD Room (West of Reception)',
      0.18,
      0.945,
      6.16,
      'brass_key'
    );

    // Rear Work Credenza, Pigeonhole Key/Chart Rack, Corkboard, Abandoned Clutter
    const credenza = new THREE.Group();
    credenza.position.set(0, 0, 1.95);
    const credBody = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.76, 0.64)), matMahogany);
    credBody.position.y = 0.38;
    const credTop = new THREE.Mesh(track(new THREE.BoxGeometry(2.68, 0.05, 0.7)), matMahogany);
    credTop.position.y = 0.785;
    credenza.add(credBody, credTop);
    root.add(credenza);
    colliders.push({ minX: -1.35, maxX: 1.35, minZ: 1.58, maxZ: 2.32, active: true });

    addBatteryProp('bat_reception', 0.92, 0.81, 1.95);
    addPigeonholeRack(4.32, 3.2, -Math.PI / 2, 2.8, 2.25);
    addWallCorkboard(-4.46, 1.85, 3.2, Math.PI / 2);
    addFilingCabinet(-3.95, 1.15, Math.PI / 2);
    addFilingCabinet(3.95, 1.15, -Math.PI / 2);
    addChair(0.65, 5.1, Math.PI - 0.18);
    addOverturnedChair(-0.75, 4.35, 0.68);
    addDebrisScatter(0.4, 3.4, 2.8, 9);
    addStainDecal(1.85, 0.012, 3.65, 1.5, 1.25, 0.35, 'rust');
    addIrWallMessage(-3.1, 1.82, 0.52, 0, ['THE GLASS DID NOT STOP THEM']);

    addFlickerLight(0.2, 3.0, 3.8, 3.8, 14, 1.5, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      schoolhouseGlobe: true,
      roomBounds: [{ minX: -4.6, maxX: 4.6, minZ: 0.4, maxZ: 6.8 }],
    });

    // --------------------------------------------------------------------------
    // D. OPD ROOM (x: -12.4..-6.4, z: +0.4..+4.8)
    // --------------------------------------------------------------------------
    addWall(-12.4, 0.4, -6.4, 0.4);
    addWall(-12.4, 4.8, -6.4, 4.8);
    addWall(-12.4, 0.4, -12.4, 4.8);
    addWall(-6.4, 0.4, -6.4, 0.55);
    addWall(-6.4, 2.25, -6.4, 4.8);
    addSwingingDoor('swing_opd_door', 'z', -6.4, 1.4, 1.7, matWood, 'OPD Room', {
      locked: true,
      requiredItem: 'item_opd_key',
      hasViewport: true,
    });
    addRoomPlaque(-6.28, 2.75, 1.4, Math.PI / 2, 'OPD ROOM');

    addDesk(-10.8, 3.7, 0.25, true);
    addOverturnedChair(-10.7, 4.35, 0.3);
    addHospitalBed(-8.4, 3.4, Math.PI / 2, true);
    addMedicalCabinet(-11.8, 1.4, Math.PI / 2);
    addDebrisScatter(-9.4, 2.1, 2.0, 6);
    addStainDecal(-8.4, 0.012, 2.1, 1.2, 0.9, 0.5, 'rust');

    const opdChart = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.4, 0.9)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createAnatomicalChartTexture()),
          roughness: 0.78,
          metalness: 0.02,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    opdChart.position.set(-9.4, 1.85, 0.51);
    root.add(opdChart);

    addNoteProp('note_opd', 'OPD Intake Log (LOG-02)', -11.0, 0.83, 3.65, 0.2);
    addKeyItemProp(
      'item_ward1_key',
      'Ward 01 Key',
      'Unlocks Ward 01 Male (South-West Wing)',
      -10.35,
      0.83,
      3.68,
      'brass_key'
    );
    const swOpdOn = addWallLightSwitch(
      'sw_opd_lights',
      'circuit_opd',
      -6.52,
      1.35,
      2.65,
      -Math.PI / 2,
      'OPD Room Lighting',
      undefined,
      isSetActive('circuit_opd'),
      true
    );
    addFlickerLight(-9.4, 3.35, 2.6, 3.1, 12, 1.8, true, {
      circuitId: 'circuit_opd',
      initialOn: swOpdOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -12.4, maxX: -6.4, minZ: 0.4, maxZ: 4.8 }],
    });

    // --------------------------------------------------------------------------
    // E. NURSES' STATION RECORDS (x: +6.4..+12.4, z: +0.4..+4.8)
    // --------------------------------------------------------------------------
    addWall(6.4, 0.4, 12.4, 0.4);
    addWall(6.4, 4.8, 12.4, 4.8);
    addWall(12.4, 0.4, 12.4, 4.8);
    addWall(6.4, 0.4, 6.4, 0.55);
    addWall(6.4, 2.25, 6.4, 4.8);
    addSwingingDoor('swing_nurses_door', 'z', 6.4, 1.4, 1.7, matWood, 'Nurses’ Station Records', {
      locked: true,
      requiredItem: 'item_nurses_card',
      hasViewport: true,
    });
    addRoomPlaque(6.28, 2.75, 1.4, -Math.PI / 2, 'NURSES’ STATION', 'RECORDS');

    addDesk(10.6, 3.6, -0.15, true);
    addChair(10.6, 4.25, Math.PI);
    addTypewriter(10.05, 0.83, 3.62, 0.15);
    addFloorToCeilingShelves(10.3, 1.15, 3.2, 0, 2.8);
    addFilingCabinet(11.8, 2.4, -Math.PI / 2);
    addWallCorkboard(12.28, 1.85, 3.8, -Math.PI / 2, 1.1, 0.78);
    addDebrisScatter(8.6, 2.8, 2.2, 7);
    addStainDecal(8.8, 0.012, 2.9, 1.3, 1.0, -0.4, 'rust');

    addNoteProp('note_nurses', 'Records Binder (LOG-04)', 10.35, 0.83, 3.55, -0.15);
    addKeyItemProp(
      'item_ward2_key',
      'Ward 02 Key',
      'Unlocks Ward 02 Female (South-East Wing)',
      10.85,
      0.83,
      3.48,
      'brass_key'
    );
    addKeyItemProp(
      'item_prison_key',
      'Prisoner Block Gate Key',
      'Unlocks Prisoner Patients Cells (North-West)',
      11.15,
      0.83,
      3.68,
      'brass_key'
    );
    addBatteryProp('bat_nurses', 11.8, 1.49, 2.4);

    const swNursesOn = addWallLightSwitch(
      'sw_nurses_lights',
      'circuit_nurses',
      6.52,
      1.35,
      2.65,
      Math.PI / 2,
      'Nurses’ Station Lighting',
      undefined,
      isSetActive('circuit_nurses'),
      true
    );
    addFlickerLight(9.4, 3.35, 2.6, 3.1, 12, 1.7, true, {
      circuitId: 'circuit_nurses',
      initialOn: swNursesOn,
      unstableFlicker: true,
      roomBounds: [{ minX: 6.4, maxX: 12.4, minZ: 0.4, maxZ: 4.8 }],
    });

    // --------------------------------------------------------------------------
    // F. CORRIDOR 6FT WIDE LIGHTING, TRIM & ABANDONED CLUTTER
    // --------------------------------------------------------------------------
    addFlickerLight(-5.5, 3.0, 3.6, 2.2, 12, 1.8, true, {
      circuitId: 'circuit_lobby',
      initialOn: false,
      permanentlyDead: true,
      schoolhouseGlobe: true,
    });
    addFlickerLight(5.5, 3.0, 3.6, 2.4, 12, 1.8, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      schoolhouseGlobe: true,
    });
    addFlickerLight(-13.6, 3.0, 3.8, 2.4, 12, 1.7, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      schoolhouseGlobe: true,
    });
    addFlickerLight(13.6, 3.0, 3.8, 2.2, 12, 1.7, true, {
      circuitId: 'circuit_lobby',
      initialOn: false,
      permanentlyDead: true,
      schoolhouseGlobe: true,
    });
    for (let i = 0; i < 4; i++) {
      const cx = [-11.5, -4.0, 3.5, 11.5][i];
      const dead = i === 1 || i === 3;
      addFlickerLight(cx, 3.35, -0.7, 2.3, 12, 1.9, true, {
        circuitId: 'circuit_lobby',
        initialOn: dead ? false : swLobbyOn,
        permanentlyDead: dead,
        unstableFlicker: !dead,
      });
    }
    addCeilingConduit(-16.1, -0.7, 18.4, -0.7, 3.45);
    addDebrisScatter(-5.5, 2.2, 1.0, 4);
    addDebrisScatter(5.5, 5.2, 1.0, 4);
    addDebrisScatter(-3.5, -0.7, 2.4, 6);
    addStainDecal(2.2, 0.012, -0.7, 1.8, 0.9, 0.15, 'rust');
    addTippedGurney(-9.5, -0.75, 0.24);

    // --------------------------------------------------------------------------
    // G. WARD 01 MALE DOUBLE PORTAL (Corridor West Wall x = -14.8)
    // --------------------------------------------------------------------------
    addWall(-17.4, 0.4, -14.8, 0.4);
    addWall(-14.8, 0.4, -14.8, 4.22);
    addWall(-14.8, 6.18, -14.8, 7.2);
    addDoorLintel(-14.8, 4.22, -14.8, 6.18, 2.68, 3.6);
    const hasWard1Access =
      state.inventoryItems.has('item_ward1_key') ||
      state.unlockedDoors.has('door_ward1_enter') ||
      Boolean(state.directorsPass);
    addDoorPortal(
      'door_ward1_enter',
      -14.8,
      5.2,
      Math.PI / 2,
      'Ward 01 Male',
      hasWard1Access ? 'Enter Ward 01 Male' : 'Locked — Ward 01 Key in OPD Room',
      'ward_01',
      matDoorSage,
      !hasWard1Access,
      0,
      { kickplateBrass: true, frostedGlass: false, doorLabel: 'ward 01 MALE' }
    );
    colliders.push({ minX: -14.94, maxX: -14.66, minZ: 4.2, maxZ: 6.2, active: true });
    addRoomPlaque(-14.68, 2.94, 5.2, Math.PI / 2, 'WARD 01 MALE');
    addFramedPoster(-14.68, 1.85, 3.6, Math.PI / 2, 2);

    // --------------------------------------------------------------------------
    // H. WARD 02 FEMALE CLOSED PORTAL & EXPANDED HOSPITAL POWER & UTILITY PLANT
    // --------------------------------------------------------------------------
    // East Service Corridor Walls (x: 14.8..18.5)
    addWall(14.8, -1.8, 18.5, -1.8);
    addWall(14.8, 0.4, 18.5, 0.4);

    // Steel Entry Threshold at x = 18.5 into Power & Utility Plant (x: 18.5..29.5, z: -10.1..+0.4)
    addWall(18.5, -10.1, 18.5, -1.48, 3.6, matConcrete);
    addWall(18.5, 0.08, 18.5, 0.4, 3.6, matConcrete);
    addDoorLintel(18.5, -1.48, 18.5, 0.08, 2.68, 3.6, matMetal);
    for (const tz of [-1.48, 0.08]) {
      const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 2.68, 0.09)), matDarkMetal);
      jamb.position.set(18.5, 1.34, tz);
      root.add(jamb);
    }
    addRoomPlaque(18.38, 2.86, -0.7, -Math.PI / 2, 'POWER & UTILITY', 'GEN / SWITCHGEAR');

    // Power & Utility Plant Perimeter Walls
    addWall(18.5, 0.4, 29.5, 0.4, 3.6, matConcrete);
    addWall(29.5, -10.1, 29.5, 0.4, 3.6, matConcrete);
    addWall(18.5, -10.1, 23.36, -10.1, 3.6, matConcrete);
    addWall(24.64, -10.1, 29.5, -10.1, 3.6, matConcrete);
    addDoorLintel(23.36, -10.1, 24.64, -10.1, 2.68, 3.6, matConcrete);

    // Sealed Steel Basement Stairwell Portal on North Wall (x = 24.0, z = -10.1)
    addDoorPortal(
      'door_basement_enter',
      24.0,
      -10.1,
      0,
      'Hospital Basement',
      'Descend Stairwell to Boiler Plant, Tunnels, Laundry & Storage',
      'basement',
      matMetal,
      false,
      0,
      { singleWidth: 1.24, kickplateBrass: true, frostedGlass: true, doorLabel: 'BASEMENT' }
    );
    colliders.push({ minX: 23.34, maxX: 24.66, minZ: -10.24, maxZ: -9.96, active: true });
    addRoomPlaque(24.0, 2.94, -9.98, 0, 'BASEMENT STAIRWELL', 'BOILER & STEAM');

    // Raised Concrete Plinth & Hazard Bollards for Auxiliary Diesel Generator (gen_main)
    const genPlinth = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.06, 1.4)), matDarkMetal);
    genPlinth.position.set(21.5, 0.03, -4.4);
    root.add(genPlinth);
    for (const [bx, bz] of [
      [20.4, -5.15],
      [22.6, -5.15],
      [20.4, -3.65],
      [22.6, -3.65],
    ]) {
      const bollard = new THREE.Mesh(track(new THREE.CylinderGeometry(0.065, 0.075, 0.78, 10)), matHazardYellow);
      bollard.position.set(bx, 0.39, bz);
      root.add(bollard);
    }
    addBackupGenerator('gen_main', 21.5, -4.4, 0);

    // Twin Bulk Diesel Storage Tanks + Fuel Manifold Piping (x: 19.2..21.8, z: -9.1..-6.3)
    for (const tz of [-8.5, -6.9]) {
      const tank = new THREE.Mesh(track(new THREE.CylinderGeometry(0.54, 0.54, 2.35, 16)), matDarkMetal);
      tank.rotation.z = Math.PI / 2;
      tank.position.set(20.45, 0.88, tz);
      const bandA = new THREE.Mesh(track(new THREE.CylinderGeometry(0.555, 0.555, 0.08, 16)), matHazardYellow);
      bandA.rotation.z = Math.PI / 2;
      bandA.position.set(19.65, 0.88, tz);
      const bandB = new THREE.Mesh(track(new THREE.CylinderGeometry(0.555, 0.555, 0.08, 16)), matHazardYellow);
      bandB.rotation.z = Math.PI / 2;
      bandB.position.set(21.25, 0.88, tz);
      root.add(tank, bandA, bandB);
      for (const cx of [19.65, 21.25]) {
        const cradle = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.55, 0.95)), matMetal);
        cradle.position.set(cx, 0.275, tz);
        root.add(cradle);
      }
      const valve = new THREE.Mesh(track(new THREE.TorusGeometry(0.11, 0.022, 6, 12)), matPipeRed);
      valve.position.set(21.75, 0.85, tz);
      valve.rotation.y = Math.PI / 2;
      root.add(valve);
    }
    const fuelHeader = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.04, 3.9, 8)), matPipeRed);
    fuelHeader.rotation.x = Math.PI / 2;
    fuelHeader.position.set(21.65, 1.55, -6.6);
    root.add(fuelHeader);
    colliders.push({ minX: 19.1, maxX: 21.8, minZ: -9.15, maxZ: -6.25, active: true });

    // High-Voltage Switchgear & Distribution Cabinets along NE Wall (x: 25.8..29.1, z: -9.4)
    for (let s = 0; s < 3; s++) {
      const sx = 26.15 + s * 1.25;
      const cab = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 2.28, 0.78)), matDarkMetal);
      cab.position.set(sx, 1.14, -9.48);
      const doorTrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.96, 1.98, 0.04)), matMetal);
      doorTrim.position.set(sx, 1.14, -9.08);
      const gauge = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 12)), matPaper);
      gauge.rotation.x = Math.PI / 2;
      gauge.position.set(sx - 0.22, 1.72, -9.05);
      const switchBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.28, 0.08)), matHazardYellow);
      switchBar.position.set(sx + 0.34, 1.24, -9.03);
      const riser = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.055, 1.3, 8)), matDarkMetal);
      riser.position.set(sx, 2.93, -9.48);
      root.add(cab, doorTrim, gauge, switchBar, riser);
    }
    colliders.push({ minX: 25.5, maxX: 29.35, minZ: -9.95, maxZ: -8.95, active: true });

    // Oil-Cooled Step-Down Transformer (x: 27.6, z: -4.8) with Cooling Fins & HV Bushings
    const xfmrPlinth = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.08, 2.2)), matDarkMetal);
    xfmrPlinth.position.set(27.65, 0.04, -4.8);
    const xfmrCore = new THREE.Mesh(track(new THREE.BoxGeometry(1.32, 1.56, 1.58)), matMetal);
    xfmrCore.position.set(27.65, 0.86, -4.8);
    const xfmrSign = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.66, 0.32)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createWarningSignTexture('HIGH VOLTAGE', 'STEP-DOWN XFMR')),
          roughness: 0.65,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    xfmrSign.rotation.y = -Math.PI / 2;
    xfmrSign.position.set(26.98, 1.15, -4.8);
    root.add(xfmrPlinth, xfmrCore, xfmrSign);
    for (let f = -3; f <= 3; f++) {
      const fin = new THREE.Mesh(track(new THREE.BoxGeometry(1.56, 1.25, 0.04)), matDarkMetal);
      fin.position.set(27.65, 0.86, -4.8 + f * 0.22);
      root.add(fin);
    }
    for (const bz of [-5.25, -4.8, -4.35]) {
      const bushing = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.09, 0.42, 10)), matCreamPanel);
      bushing.position.set(27.65, 1.85, bz);
      const busbar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 1.5, 8)), matPipeCopper);
      busbar.position.set(27.65, 2.75, bz);
      root.add(bushing, busbar);
    }
    colliders.push({ minX: 26.62, maxX: 28.7, minZ: -5.95, maxZ: -3.65, active: true });

    // Inverter Battery Rack & Maintenance Workbench along South Utility Wall (z = +0.4)
    const invRack = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 1.95, 0.62)), matDarkMetal);
    invRack.position.set(26.2, 0.975, -0.1);
    root.add(invRack);
    for (let r = 0; r < 3; r++) {
      for (let b = 0; b < 4; b++) {
        const cell = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.28, 0.46)), matMetal);
        cell.position.set(25.35 + b * 0.56, 0.38 + r * 0.54, -0.14);
        root.add(cell);
      }
    }
    colliders.push({ minX: 24.95, maxX: 27.45, minZ: -0.45, maxZ: 0.3, active: true });

    const utilBench = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.88, 0.72)), matWood);
    utilBench.position.set(21.4, 0.44, -0.08);
    const benchVise = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.18, 0.28)), matDarkMetal);
    benchVise.position.set(20.6, 0.97, -0.28);
    root.add(utilBench, benchVise);
    colliders.push({ minX: 20.32, maxX: 22.48, minZ: -0.48, maxZ: 0.35, active: true });

    // Overhead Power Conduit Trays & Floor Stains / Props
    addCeilingConduit(18.7, -0.7, 27.6, -0.7, 3.4);
    addCeilingConduit(24.0, -9.8, 24.0, -0.2, 3.4);
    addCeilingConduit(20.5, -8.1, 27.6, -8.1, 3.35);
    addWheelchair(16.8, -0.7, -Math.PI / 2);
    addStainDecal(21.5, 0.012, -3.25, 2.2, 1.3, 0.2, 'rust');
    addStainDecal(27.2, 0.012, -4.8, 1.8, 1.4, -0.3, 'rust');
    addDebrisScatter(23.5, -6.1, 2.4, 6);
    addIrWallMessage(18.38, 1.85, -1.25, -Math.PI / 2, ['CRANK DIESEL FOR LIGHTS'], 1.1, 0.6);

    addWallLightSwitch(
      'sw_utility_lights',
      'circuit_generator',
      18.64,
      1.35,
      -1.85,
      Math.PI / 2,
      'Power & Utility Plant Lighting',
      undefined,
      isSetActive('circuit_generator'),
      true
    );
    addFlickerLight(16.8, 3.35, -0.7, 2.0, 10, 1.6, true, {
      circuitId: 'circuit_lobby',
      initialOn: false,
      permanentlyDead: true,
    });
    for (const [ux, uz] of [
      [21.5, -4.1],
      [26.8, -7.0],
      [24.0, -8.0],
    ] as const) {
      addFlickerLight(ux, 3.25, uz, 3.1, 14, 2.2, true, {
        circuitId: 'circuit_generator',
        initialOn: Boolean(state.generatorOn || state.directorsPass),
        color: 0xe8a848,
        unstableFlicker: true,
        requiresGenerator: true,
        roomBounds: [{ minX: 18.5, maxX: 29.5, minZ: -10.1, maxZ: 0.4 }],
      });
    }

    // Sealed Ward 02 East Corridor Wall (x = +14.8, z: +0.4..+7.2) — Double Doors
    addWall(14.8, 0.4, 14.8, 2.22);
    addWall(14.8, 4.18, 14.8, 7.2);
    addDoorLintel(14.8, 2.22, 14.8, 4.18, 2.68, 3.6);
    const hasWard2Access =
      state.inventoryItems.has('item_ward2_key') ||
      state.unlockedDoors.has('door_ward2_enter') ||
      Boolean(state.directorsPass);
    addDoorPortal(
      'door_ward2_enter',
      14.8,
      3.2,
      -Math.PI / 2,
      'Ward 02 Female',
      hasWard2Access ? 'Enter Ward 02 Female' : 'Locked — Ward 02 Key in Nurses’ Station Records',
      'ward_02',
      matDoorSage,
      !hasWard2Access,
      0,
      { kickplateBrass: true, frostedGlass: false, doorLabel: 'ward 02 FEMALE' }
    );
    colliders.push({ minX: 14.66, maxX: 14.94, minZ: 2.2, maxZ: 4.2, active: true });
    addRoomPlaque(14.68, 2.94, 3.2, -Math.PI / 2, 'WARD 02 FEMALE');
    addFramedPoster(14.68, 1.85, 5.1, -Math.PI / 2, 1);

    // --------------------------------------------------------------------------
    // I. PRISONER DETENTION BLOCK VESTIBULE & WEST-FACING-EAST PORTAL (x = -17.4, z = -9.8)
    // Matches Prisoner Entry Hall East Exit Door (x = +14.0, z = 0) 1:1
    // --------------------------------------------------------------------------
    const addCarvedSightlineWindow = (
      axis: 'x' | 'z',
      fixedCoord: number,
      centerAlong: number,
      spanStart: number,
      spanEnd: number,
      w = 2.2,
      h = 1.45,
      cy = 1.82,
      wallMat: THREE.Material = matSageWall
    ) => {
      const wg = new THREE.Group();
      const barT = 0.085;
      const frameD = 0.2;
      const wHalf = w / 2;

      if (axis === 'z') {
        // Wall along Z at x = fixedCoord
        addWall(fixedCoord, spanStart, fixedCoord, centerAlong - wHalf, 3.6, wallMat);
        addWall(fixedCoord, centerAlong + wHalf, fixedCoord, spanEnd, 3.6, wallMat);
        addWall(fixedCoord, centerAlong - wHalf, fixedCoord, centerAlong + wHalf, cy - h / 2, wallMat, true);
        addDoorLintel(fixedCoord, centerAlong - wHalf, fixedCoord, centerAlong + wHalf, cy + h / 2, 3.6, wallMat);
        wg.position.set(fixedCoord, cy, centerAlong);
        wg.rotation.y = Math.PI / 2;
      } else {
        // Wall along X at z = fixedCoord
        addWall(spanStart, fixedCoord, centerAlong - wHalf, fixedCoord, 3.6, wallMat);
        addWall(centerAlong + wHalf, fixedCoord, spanEnd, fixedCoord, 3.6, wallMat);
        addWall(centerAlong - wHalf, fixedCoord, centerAlong + wHalf, fixedCoord, cy - h / 2, wallMat, true);
        addDoorLintel(centerAlong - wHalf, fixedCoord, centerAlong + wHalf, fixedCoord, cy + h / 2, 3.6, wallMat);
        wg.position.set(centerAlong, cy, fixedCoord);
      }

      const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(w, barT, frameD)), matTrim);
      topBar.position.y = h / 2 - barT / 2;
      const botBar = new THREE.Mesh(track(new THREE.BoxGeometry(w, barT, frameD)), matTrim);
      botBar.position.y = -h / 2 + barT / 2;
      const leftBar = new THREE.Mesh(track(new THREE.BoxGeometry(barT, h - barT * 2, frameD)), matTrim);
      leftBar.position.x = -w / 2 + barT / 2;
      const rightBar = new THREE.Mesh(track(new THREE.BoxGeometry(barT, h - barT * 2, frameD)), matTrim);
      rightBar.position.x = w / 2 - barT / 2;
      const sill = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.16, 0.065, 0.26)), matTrim);
      sill.position.set(0, -h / 2 - 0.015, 0);
      const glass = new THREE.Mesh(
        track(new THREE.BoxGeometry(w - barT * 1.8, h - barT * 1.8, 0.024)),
        matServiceGlass
      );
      const mullionH = new THREE.Mesh(track(new THREE.BoxGeometry(w - barT * 1.8, 0.042, 0.05)), matDarkMetal);
      const mullionV = new THREE.Mesh(track(new THREE.BoxGeometry(0.042, h - barT * 1.8, 0.05)), matDarkMetal);
      wg.add(topBar, botBar, leftBar, rightBar, sill, glass, mullionH, mullionV);
      root.add(wg);
    };

    // Extended NW Vestibule Walls (x: -17.4..-14.8, z: -13.0..+0.4)
    addOpenDoorway('x', -16.1, -1.8, 2.6, matSageWall);
    addRoomPlaque(-16.1, 2.94, -1.68, 0, 'PRISONER VESTIBULE', 'NORTH ->');
    addWall(-17.4, -13.0, -14.8, -13.0, 3.6, matSageWall);
    // Vestibule East Wall (x = -14.8, z: -13.0..-1.8) with see-through courtyard window
    addCarvedSightlineWindow('z', -14.8, -6.5, -13.0, -1.8, 2.2, 1.45, 1.82, matSageWall);
    // Vestibule West Wall (x = -17.4, z: -13.0..+0.4) with E-facing portal at z = -9.8
    addWall(-17.4, -13.0, -17.4, -10.78, 3.6, matSageWall);
    addWall(-17.4, -8.82, -17.4, 0.4, 3.6, matSageWall);
    addDoorLintel(-17.4, -10.78, -17.4, -8.82, 2.68, 3.6, matSageWall);

    const hasPrisonAccess =
      state.inventoryItems.has('item_prison_key') ||
      state.unlockedDoors.has('door_prison_enter') ||
      state.unlockedDoors.has('swing_prison_door') ||
      Boolean(state.directorsPass);
    addDoorPortal(
      'door_prison_enter',
      -17.4,
      -9.8,
      Math.PI / 2,
      'Prisoner Detention Block',
      hasPrisonAccess
        ? 'Enter Prisoner Block (Cells 1–8, Guards & Sanatory)'
        : 'Locked — Prisoner Block Gate Key in Nurses’ Station Records',
      'prison',
      matMetal,
      !hasPrisonAccess,
      0,
      { kickplateBrass: true, frostedGlass: true, doorLabel: 'PRISONER BLOCK' }
    );
    colliders.push({ minX: -17.54, maxX: -17.26, minZ: -10.78, maxZ: -8.82, active: true });
    addRoomPlaque(-17.28, 2.94, -9.8, Math.PI / 2, 'PRISONER BLOCK', 'CELLS 1-8');

    addCeilingConduit(-16.1, -12.6, -16.1, -0.7, 3.45);
    addFlickerLight(-16.1, 3.35, -4.5, 2.3, 12, 1.8, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -17.4, maxX: -14.8, minZ: -13.0, maxZ: 0.4 }],
    });
    addFlickerLight(-16.1, 3.35, -9.8, 2.5, 12, 1.7, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -17.4, maxX: -14.8, minZ: -13.0, maxZ: 0.4 }],
    });

    // Sealed Corridor North Wall & West Wall of Patient Room 1 / Medicine Storage Room 01
    addWall(-14.8, -1.8, -8.8, -1.8, 3.6, matSageWall);
    addWall(-8.8, -14.0, -8.8, -1.8, 3.6, matSageWall);
    addFramedPoster(-11.8, 1.85, -1.68, 0, 2);

    // --------------------------------------------------------------------------
    // J. PATIENT ROOMS 1–4 (x: -8.8..+7.0, z: -7.5..-1.8)
    // --------------------------------------------------------------------------
    addWall(-8.8, -7.5, 7.0, -7.5);
    const patientRooms = [
      { id: 'pr1', label: 'PATIENT ROOM 1', x1: -8.8, x2: -4.85, dead: false },
      { id: 'pr2', label: 'PATIENT ROOM 2', x1: -4.85, x2: -0.9, dead: true },
      { id: 'pr3', label: 'PATIENT ROOM 3', x1: -0.9, x2: 3.05, dead: false },
      { id: 'pr4', label: 'PATIENT ROOM 4', x1: 3.05, x2: 7.0, dead: true },
    ];
    for (let idx = 0; idx < patientRooms.length; idx++) {
      const pr = patientRooms[idx];
      const cx = (pr.x1 + pr.x2) / 2;
      if (idx > 0) {
        addWall(pr.x1, -7.5, pr.x1, -1.8);
      }
      addWall(pr.x1, -1.8, cx - 0.72, -1.8);
      addWall(cx + 0.72, -1.8, pr.x2, -1.8);
      addSwingingDoor(`swing_${pr.id}`, 'x', cx, -1.8, 1.44, matWood, pr.label, {
        hasViewport: true,
      });
      addRoomPlaque(cx, 2.75, -1.68, 0, pr.label);
      addHospitalBed(pr.x1 + 1.05, -5.85, 0, true);
      if (idx % 2 === 1) {
        addOverturnedChair(pr.x2 - 0.95, -5.6, 0.55);
      } else {
        addChair(pr.x2 - 0.85, -5.8, -0.4);
      }
      addDebrisScatter(cx, -3.8, 1.3, 4);
      addFlickerLight(cx, 3.35, -4.6, 2.3, 9.5, 1.7, true, {
        circuitId: 'circuit_lobby',
        initialOn: pr.dead ? false : swLobbyOn,
        permanentlyDead: pr.dead,
        unstableFlicker: !pr.dead,
        roomBounds: [{ minX: pr.x1, maxX: pr.x2, minZ: -7.5, maxZ: -1.8 }],
      });
    }
    addStainDecal(-2.8, 0.012, -4.8, 1.2, 1.0, 0.4, 'rust');
    addIrWallMessage(2.93, 1.82, -4.6, -Math.PI / 2, ['4812', 'DO NOT COUNT THE BEDS']);

    const pr3Board = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.65, 1.0)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createChalkboardTexture()),
          roughness: 0.84,
          metalness: 0.02,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    pr3Board.position.set(1.5, 1.85, -7.39);
    root.add(pr3Board);

    // --------------------------------------------------------------------------
    // K. MEDICINE STORAGE ROOM 01 (x: -8.8..+7.0, z: -14.0..-7.5)
    // --------------------------------------------------------------------------
    addWall(-8.8, -14.0, 7.0, -14.0);
    addWall(7.0, -14.0, 7.0, -13.05);
    addWall(7.0, -11.35, 7.0, -7.5);
    addWall(7.0, -7.5, 7.0, -1.8);
    addSwingingDoor('swing_med_door', 'z', 7.0, -12.2, 1.7, matWood, 'Medicine Storage Room 01', {
      locked: true,
      requiredItem: 'item_med_card',
      hasViewport: true,
    });
    addRoomPlaque(7.12, 2.75, -12.2, Math.PI / 2, 'MEDICINE STORAGE', 'ROOM 01');

    addFloorToCeilingShelves(-5.8, -11.8, 3.6, 0, 3.0);
    addFloorToCeilingShelves(-5.8, -9.5, 3.6, 0, 3.0);
    addFloorToCeilingShelves(0.2, -11.8, 4.2, 0, 3.0);
    addDesk(3.8, -9.2, 0, true);
    addChair(3.8, -8.55, Math.PI);
    addDebrisScatter(-2.2, -10.4, 2.8, 8);
    addStainDecal(1.8, 0.012, -9.8, 1.3, 1.1, 0.2, 'rust');

    addNoteProp('note_medicine', 'Medicine Storage Slip (LOG-07)', 3.45, 0.83, -9.2, 0.15);
    addKeyItemProp(
      'item_autopsy_key',
      'Autopsy Wing Passkey',
      'Unlocks Autopsy & Prepare Room (with Keypad 4812 & Breaker Power)',
      4.15,
      0.83,
      -9.2,
      'brass_key'
    );
    addBatteryProp('bat_med', 4.45, 0.83, -9.1);
    addFlickerLight(-1.0, 3.35, -10.8, 3.2, 15, 1.8, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -8.8, maxX: 7.0, minZ: -14.0, maxZ: -7.5 }],
    });

    // --------------------------------------------------------------------------
    // L. EXTENDED NORTH SERVICE SPINE (x: +7.0..+9.4, z: -46.5..-1.8) + EAST CORRIDOR NORTH WALL
    // Houses full-length Mortuary 01 (z: -27.5..-11.5) & Autopsy Wing (z: -45.5..-29.5) with 2.0m Airwell
    // --------------------------------------------------------------------------
    addWall(7.0, -46.5, 9.4, -46.5);
    addOpenDoorway('x', 8.2, -1.8, 2.4);
    addRoomPlaque(8.2, 2.86, -1.68, 0, 'SERVICE SPINE', 'MORTUARY / AUTOPSY');
    addWall(9.4, -1.8, 14.8, -1.8); // Closes missing 5.4m north wall above East Corridor
    addFramedPoster(12.1, 1.85, -1.68, 0, 0);
    addIrWallMessage(11.6, 1.82, -1.68, 0, ['GENERATOR ALCOVE EAST ->'], 1.4, 0.7);

    // West wall of Spine north of Medicine Storage (x = 7.0, z: -46.5..-14.0) with 3 Courtyard Windows
    addCarvedSightlineWindow('z', 7.0, -19.5, -24.0, -14.0, 2.4, 1.45, 1.82, matSageWall);
    addCarvedSightlineWindow('z', 7.0, -28.5, -33.0, -24.0, 2.4, 1.45, 1.82, matSageWall);
    addCarvedSightlineWindow('z', 7.0, -37.5, -46.5, -33.0, 2.4, 1.45, 1.82, matSageWall);

    // East wall of Spine (x = 9.4) with Alley Window (z = -6.6), Mortuary (z = -19.5), Airwell Window (z = -28.5) & Autopsy (z = -37.5)
    addCarvedSightlineWindow('z', 9.4, -6.6, -11.5, -1.8, 2.0, 1.45, 1.82, matSageWall);
    addWall(9.4, -18.55, 9.4, -11.5);
    addDoorLintel(9.4, -20.45, 9.4, -18.55, 2.68, 3.6);
    addWall(9.4, -27.5, 9.4, -20.45);
    addCarvedSightlineWindow('z', 9.4, -28.5, -29.5, -27.5, 1.4, 1.45, 1.82, matSageWall);
    addWall(9.4, -36.55, 9.4, -29.5);
    addDoorLintel(9.4, -38.45, 9.4, -36.55, 2.68, 3.6);
    addWall(9.4, -46.5, 9.4, -38.45);

    const serviceBreakerSolved = state.solvedPuzzles.has('service_breaker') || Boolean(state.directorsPass);
    const autopsyCodeSolved = state.solvedPuzzles.has('keypad_autopsy') || Boolean(state.directorsPass);
    const hasAutopsyKey = state.inventoryItems.has('item_autopsy_key') || Boolean(state.directorsPass);
    const autopsyUnlocked =
      state.unlockedDoors.has('door_autopsy_enter') ||
      (serviceBreakerSolved && autopsyCodeSolved && hasAutopsyKey) ||
      Boolean(state.directorsPass);

    addDoorPortal(
      'door_autopsy_enter',
      9.4,
      -37.5,
      -Math.PI / 2,
      'Autopsy & Prepare Room',
      autopsyUnlocked
        ? 'Enter Autopsy Wing & Room Z'
        : 'Locked — Requires Service Breaker, Keypad 4812 & Autopsy Passkey',
      'autopsy',
      matStainless,
      !autopsyUnlocked,
      0,
      { kickplateBrass: true, frostedGlass: true }
    );
    colliders.push({ minX: 9.24, maxX: 9.56, minZ: -38.48, maxZ: -36.52, active: true });
    addRoomPlaque(9.28, 2.94, -37.5, -Math.PI / 2, 'AUTOPSY WING', 'ROOM Z');

    const hasMortuaryAccess =
      state.unlockedDoors.has('door_mortuary_enter') ||
      state.inventoryItems.has('item_mortuary_key') ||
      Boolean(state.directorsPass);
    addDoorPortal(
      'door_mortuary_enter',
      9.4,
      -19.5,
      -Math.PI / 2,
      'Mortuary 01 & Cold Storage',
      hasMortuaryAccess
        ? 'Enter Mortuary 01'
        : 'Locked — Mortuary 01 Key in Room Z (Autopsy Wing)',
      'mortuary',
      matStainless,
      !hasMortuaryAccess,
      0,
      { kickplateBrass: true, frostedGlass: true }
    );
    colliders.push({ minX: 9.24, maxX: 9.56, minZ: -20.48, maxZ: -18.52, active: true });
    addRoomPlaque(9.28, 2.94, -19.5, -Math.PI / 2, 'MORTUARY 01', 'COLD STORAGE');

    addBreakerCabinet(
      'breaker_service_cabinet',
      7.12,
      1.48,
      -5.6,
      Math.PI / 2,
      'Service Spine Breaker Cabinet',
      serviceBreakerSolved
        ? 'Main Relay: ENERGIZED'
        : state.inventoryItems.has('item_relay_fuse')
          ? 'Install 30A Fuse & Set Main Relay (I UP · II DN · III UP)'
          : 'Requires 30A Main Relay Fuse (Cell Guards Room)',
      'service_breaker'
    );

    addKeypadPanel(
      'keypad_autopsy',
      9.28,
      1.45,
      -36.15,
      -Math.PI / 2,
      'Autopsy Wing Security Keypad',
      !serviceBreakerSolved
        ? 'Offline — Energize Service Spine Breaker Cabinet First'
        : autopsyCodeSolved
          ? 'Code 4812 Verified'
          : 'Enter 4-Digit Code (Patient Room 3 Board)',
      'keypad_autopsy'
    );

    addCeilingConduit(8.2, -46.0, 8.2, -2.2, 3.45);
    addDebrisScatter(8.2, -7.8, 1.2, 5);
    addDebrisScatter(8.2, -17.0, 1.1, 4);
    addDebrisScatter(8.2, -33.5, 1.1, 4);
    addOverturnedChair(7.6, -24.5, 0.35);
    addStainDecal(8.2, 0.012, -31.8, 1.6, 1.2, 0.2, 'rust');

    for (const [sz, dead] of [
      [-7.0, false],
      [-15.0, false],
      [-23.0, true],
      [-31.0, false],
      [-39.0, false],
    ] as const) {
      addFlickerLight(8.2, 3.35, sz, 2.4, 12, 1.9, true, {
        circuitId: 'circuit_lobby',
        initialOn: dead ? false : swLobbyOn,
        permanentlyDead: dead,
        unstableFlicker: !dead,
        roomBounds: [{ minX: 7.0, maxX: 9.4, minZ: -46.5, maxZ: -1.8 }],
      });
    }

    // --------------------------------------------------------------------------
    // M. 1:1 EXTERIOR HOSPITAL SHELLS, ROOFS, COURTYARD & MATCHING WINDOWS
    // --------------------------------------------------------------------------
    const addExteriorSkin = (
      x1: number,
      z1: number,
      x2: number,
      z2: number,
      height = 3.74,
      mat: THREE.Material = matExteriorBrick,
      baseY = 0
    ) => {
      const dx = Math.abs(x2 - x1);
      const dz = Math.abs(z2 - z1);
      const isEW = dx >= dz;
      const w = Math.max(0.06, dx);
      const d = Math.max(0.06, dz);
      const geo = track(new THREE.BoxGeometry(w, height, d));
      applyBoxWorldUvs(geo, w, height, d, mat, baseY);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set((x1 + x2) / 2, baseY + height / 2, (z1 + z2) / 2);
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = !isSoftwareGl;
      root.add(mesh);
      if (!isEW || w > 0.2 || d > 0.2) {
        // Decorative stone foundation plinth at ground level
        const plinth = new THREE.Mesh(
          track(new THREE.BoxGeometry(isEW ? w : 0.1, 0.34, isEW ? 0.1 : d)),
          matExteriorStone
        );
        plinth.position.set((x1 + x2) / 2, 0.15, (z1 + z2) / 2);
        root.add(plinth);
      }
    };

    const addRoofSlab = (minX: number, maxX: number, minZ: number, maxZ: number, withParapet = true) => {
      const w = maxX - minX;
      const d = maxZ - minZ;
      const cx = (minX + maxX) / 2;
      const cz = (minZ + maxZ) / 2;
      const roofGeo = track(new THREE.BoxGeometry(w, 0.14, d));
      applyBoxWorldUvs(roofGeo, w, 0.14, d, matRoofSlate, 3.65);
      const roof = new THREE.Mesh(roofGeo, matRoofSlate);
      roof.position.set(cx, 3.72, cz);
      root.add(roof);
      if (withParapet) {
        const capH = 0.32;
        const capY = 3.95;
        const nCap = new THREE.Mesh(track(new THREE.BoxGeometry(w, capH, 0.22)), matExteriorStone);
        nCap.position.set(cx, capY, minZ + 0.11);
        const sCap = new THREE.Mesh(track(new THREE.BoxGeometry(w, capH, 0.22)), matExteriorStone);
        sCap.position.set(cx, capY, maxZ - 0.11);
        const wCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, capH, d)), matExteriorStone);
        wCap.position.set(minX + 0.11, capY, cz);
        const eCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, capH, d)), matExteriorStone);
        eCap.position.set(maxX - 0.11, capY, cz);
        root.add(nCap, sCap, wCap, eCap);
      }
    };

    const addExteriorFacadeWindow = (
      wx: number,
      wz: number,
      rotY: number,
      w = 2.1,
      h = 1.55,
      wy = 1.85,
      barred = false
    ) => {
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      wg.rotation.y = rotY;
      const barT = 0.085;
      const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(w, barT, 0.07)), matTrim);
      topBar.position.y = h / 2 - barT / 2;
      const botBar = new THREE.Mesh(track(new THREE.BoxGeometry(w, barT, 0.07)), matTrim);
      botBar.position.y = -h / 2 + barT / 2;
      const leftBar = new THREE.Mesh(track(new THREE.BoxGeometry(barT, h - barT * 2, 0.07)), matTrim);
      leftBar.position.x = -w / 2 + barT / 2;
      const rightBar = new THREE.Mesh(track(new THREE.BoxGeometry(barT, h - barT * 2, 0.07)), matTrim);
      rightBar.position.x = w / 2 - barT / 2;
      const sill = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.16, 0.08, 0.14)), matExteriorStone);
      sill.position.set(0, -h / 2 - 0.03, 0.03);
      const back = new THREE.Mesh(
        track(new THREE.PlaneGeometry(w - barT * 1.8, h - barT * 1.8)),
        matNightBackdrop
      );
      back.position.z = 0.015;
      const glass = new THREE.Mesh(
        track(new THREE.PlaneGeometry(w - barT * 1.8, h - barT * 1.8)),
        matDoorGlass
      );
      glass.position.z = 0.028;
      const mullH = new THREE.Mesh(track(new THREE.BoxGeometry(w - barT * 1.8, 0.04, 0.04)), matDarkMetal);
      mullH.position.z = 0.04;
      const mullV = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, h - barT * 1.8, 0.04)), matDarkMetal);
      mullV.position.z = 0.04;
      wg.add(topBar, botBar, leftBar, rightBar, sill, back, glass, mullH, mullV);
      if (barred) {
        for (const bx of [-0.45, -0.15, 0.15, 0.45]) {
          const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, h - 0.1, 6)), matDarkMetal);
          bar.position.set(bx, 0, 0.055);
          wg.add(bar);
        }
      }
      root.add(wg);
    };

    // Darkened Hospital Courtyard Ground, Stone Boundary Fence & Distant Pines
    const courtyardGroundGeo = track(new THREE.PlaneGeometry(160, 150));
    applyPlaneWorldUvs(courtyardGroundGeo, 160, 150, matGravel);
    const courtyardGround = new THREE.Mesh(courtyardGroundGeo, matGravel);
    courtyardGround.rotation.x = -Math.PI / 2;
    courtyardGround.position.set(0, -0.04, -10);
    courtyardGround.receiveShadow = !isSoftwareGl;
    root.add(courtyardGround);

    addWall(-66, 52, 66, 52, 2.5, matExteriorStone, false);
    addWall(-66, -60, 66, -60, 2.5, matExteriorStone, false);
    addWall(-66, -60, -66, 52, 2.5, matExteriorStone, false);
    addWall(66, -60, 66, 52, 2.5, matExteriorStone, false);

    // Paved Entrance Driveway Apron & Front Steps outside South Entrance Doors
    const entryApronGeo = track(new THREE.PlaneGeometry(11.6, 16.0));
    applyPlaneWorldUvs(entryApronGeo, 11.6, 16.0, matConcrete);
    const entryApron = new THREE.Mesh(entryApronGeo, matConcrete);
    entryApron.rotation.x = -Math.PI / 2;
    entryApron.position.set(0, -0.025, 20.8);
    root.add(entryApron);

    const entryCanopy = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 0.22, 2.0)), matExteriorStone);
    entryCanopy.position.set(0, 3.45, 13.6);
    root.add(entryCanopy);
    for (const px of [-1.95, 1.95]) {
      const col = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 3.4, 0.24)), matExteriorStone);
      col.position.set(px, 1.7, 14.42);
      root.add(col);
    }

    const pineSpots: Array<[number, number]> = [
      [-12, 24], [-22, 26], [-36, 25], [-49, 21], [12, 24], [24, 27], [38, 24], [50, 20],
      [-57, 6], [-58, -14], [-56, -32], [53, 8], [52, -16], [46, -36],
      [-32, -46], [-16, -42], [0, -48], [16, -54], [34, -52], [-48, -50], [48, -50], [-8, 38],
    ];
    const maxPines = isSoftwareGl ? 10 : pineSpots.length;
    for (let i = 0; i < maxPines; i++) {
      const [tx, tz] = pineSpots[i];
      const scale = 0.85 + ((i * 37) % 10) * 0.04;
      const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.26, 2.4 * scale, 6)), matWood);
      trunk.position.set(tx, 1.2 * scale, tz);
      const coneA = new THREE.Mesh(track(new THREE.ConeGeometry(1.5 * scale, 3.6 * scale, 7)), matDoorSage);
      coneA.position.set(tx, 3.6 * scale, tz);
      const coneB = new THREE.Mesh(track(new THREE.ConeGeometry(1.1 * scale, 2.8 * scale, 7)), matDoorSage);
      coneB.position.set(tx, 5.2 * scale, tz);
      root.add(trunk, coneA, coneB);
    }

    // Core Hospital Exterior Cladding (offset outside interior walls to prevent Z-fighting)
    addExteriorSkin(-6.2, 12.73, -4.9, 12.73, 3.74, matExteriorBrick);
    addExteriorSkin(-4.9, 12.73, -2.7, 12.73, 1.0, matExteriorStone);
    addExteriorSkin(-4.9, 12.73, -2.7, 12.73, 1.24, matExteriorBrick, 2.5);
    addExteriorSkin(-2.7, 12.73, -1.05, 12.73, 3.74, matExteriorBrick);
    addExteriorSkin(-1.05, 12.73, 1.05, 12.73, 0.44, matExteriorBrick, 3.3);
    addExteriorSkin(1.05, 12.73, 2.7, 12.73, 3.74, matExteriorBrick);
    addExteriorSkin(2.7, 12.73, 4.9, 12.73, 1.0, matExteriorStone);
    addExteriorSkin(2.7, 12.73, 4.9, 12.73, 1.24, matExteriorBrick, 2.5);
    addExteriorSkin(4.9, 12.73, 6.2, 12.73, 3.74, matExteriorBrick);
    addExteriorSkin(-6.33, 9.4, -6.33, 12.73, 3.74, matExteriorBrick);
    addExteriorSkin(6.33, 9.4, 6.33, 12.73, 3.74, matExteriorBrick);
    addExteriorSkin(-14.8, 9.53, -6.2, 9.53, 3.74, matExteriorBrick);
    addExteriorSkin(6.2, 9.53, 14.8, 9.53, 3.74, matExteriorBrick);
    addExteriorFacadeWindow(-10.5, 9.57, 0, 2.1, 1.55);
    addExteriorFacadeWindow(11.2, 9.57, 0, 2.1, 1.55);

    // Core Patient Rooms, Medicine Storage, Spine & Power Plant Exterior Cladding
    addExteriorSkin(-8.93, -14.0, -8.93, -1.8, 3.74, matExteriorStone);
    addExteriorSkin(-8.93, -14.13, 7.0, -14.13, 3.74, matExteriorStone);
    addExteriorSkin(-14.8, -1.93, -8.9, -1.93, 3.74, matExteriorStone);
    addExteriorSkin(9.4, -1.93, 18.5, -1.93, 3.74, matExteriorStone);
    addExteriorFacadeWindow(-8.97, -4.6, -Math.PI / 2, 1.9, 1.45);
    addExteriorFacadeWindow(-8.97, -10.8, -Math.PI / 2, 1.9, 1.45);
    addExteriorFacadeWindow(-4.0, -14.17, Math.PI, 2.1, 1.45);
    addExteriorFacadeWindow(2.0, -14.17, Math.PI, 2.1, 1.45);

    // Power & Utility Plant Cladding + Industrial Roof Vents (x: 18.5..29.5, z: -10.1..+0.4)
    addExteriorSkin(18.37, -10.1, 18.37, -1.8, 3.74, matExteriorStone);
    addExteriorSkin(18.37, -10.23, 29.63, -10.23, 3.74, matExteriorStone);
    addExteriorSkin(29.63, -10.1, 29.63, 0.4, 3.74, matExteriorStone);
    addExteriorFacadeWindow(18.33, -4.4, -Math.PI / 2, 1.8, 0.75, 2.55, true);
    addExteriorFacadeWindow(18.33, -8.2, -Math.PI / 2, 1.8, 0.75, 2.55, true);
    for (const vz of [-7.5, -3.5]) {
      const vent = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.75, 1.5)), matDarkMetal);
      vent.position.set(24.0, 4.16, vz);
      root.add(vent);
    }

    // Disjoint Roof Slabs & Stone Parapets for Core Volumes
    addRoofSlab(-6.2, 6.2, 7.2, 12.6);
    addRoofSlab(-14.8, -6.2, 7.2, 9.4, false);
    addRoofSlab(6.2, 14.8, 7.2, 9.4, false);
    addRoofSlab(-14.8, 14.8, -1.8, 7.2, false);
    addRoofSlab(-17.4, -14.8, -13.0, 0.4);
    addRoofSlab(-8.8, 7.0, -14.0, -1.8);
    addRoofSlab(7.0, 9.4, -46.5, -1.8);
    addRoofSlab(14.8, 18.5, -1.8, 0.4, false);
    addRoofSlab(18.5, 29.5, -10.1, 0.4);

    // 1. WARD 01 MALE EXTERIOR SHELL (30m x 15m: x: -44.8..-14.8, z: +0.4..+15.4)
    addWall(-44.8, 0.4, -26.8, 0.4, 3.74, matExteriorBrick, false);
    addWall(-44.8, 15.4, -14.8, 15.4, 3.74, matExteriorBrick, false);
    addWall(-44.8, 0.4, -44.8, 15.4, 3.74, matExteriorBrick, false);
    addWall(-14.8, 9.4, -14.8, 15.4, 3.74, matExteriorBrick, false);
    addRoofSlab(-44.8, -14.8, 0.4, 15.4);
    for (const wx of [-31.8, -27.4, -23.0]) {
      addExteriorFacadeWindow(wx, 0.28, Math.PI, 2.1, 1.55);
      addExteriorFacadeWindow(wx, 15.52, 0, 2.1, 1.55);
    }
    addExteriorFacadeWindow(-44.92, 4.7, -Math.PI / 2, 2.1, 1.5);
    addExteriorFacadeWindow(-44.92, 11.1, -Math.PI / 2, 2.1, 1.5);

    // 2. WARD 02 FEMALE EXTERIOR SHELL (30m x 15m: x: +14.8..+44.8, z: +0.4..+15.4)
    addWall(29.5, 0.4, 44.8, 0.4, 3.74, matExteriorBrick, false);
    addWall(14.8, 15.4, 44.8, 15.4, 3.74, matExteriorBrick, false);
    addWall(44.8, 0.4, 44.8, 15.4, 3.74, matExteriorBrick, false);
    addWall(14.8, 9.4, 14.8, 15.4, 3.74, matExteriorBrick, false);
    addRoofSlab(14.8, 44.8, 0.4, 15.4);
    addExteriorFacadeWindow(31.8, 0.28, Math.PI, 2.1, 1.55);
    addExteriorFacadeWindow(41.1, 0.28, Math.PI, 2.1, 1.5);
    for (const wx of [23.0, 27.4, 31.8]) {
      addExteriorFacadeWindow(wx, 15.52, 0, 2.1, 1.55);
    }
    addExteriorFacadeWindow(44.92, 4.7, Math.PI / 2, 2.1, 1.5);
    addExteriorFacadeWindow(44.92, 11.1, Math.PI / 2, 2.1, 1.5);

    // 3. PRISONER DETENTION BLOCK EXTERIOR SHELL (worldX = localX - 31.4, worldZ = localZ - 9.8)
    // Entry Hall (x: -27.4..-17.4, z: -13.0..-6.6)
    addWall(-27.4, -13.0, -17.4, -13.0, 3.74, matPrisonWall, false);
    addExteriorFacadeWindow(-22.2, -13.12, Math.PI, 2.1, 1.35, 1.9);
    // Sanatory (x: -26.8..-17.4, z: -6.6..+0.4) — South wall flush with Ward 01 (+0.4)
    addWall(-26.8, -6.6, -26.8, 0.4, 3.74, matPrisonWall, false);
    addWall(-27.4, -6.6, -26.8, -6.6, 3.74, matPrisonWall, false);
    // Cells 1-8 (x: -45.4..-27.4, z: -18.2..-1.4)
    addWall(-45.4, -18.2, -27.4, -18.2, 3.74, matPrisonWall, false);
    addWall(-45.4, -1.4, -27.4, -1.4, 3.74, matPrisonWall, false);
    addWall(-27.4, -18.2, -27.4, -13.0, 3.74, matPrisonWall, false);
    addWall(-27.4, -6.6, -27.4, -1.4, 3.74, matPrisonWall, false);
    addWall(-45.4, -18.2, -45.4, -16.0, 3.74, matPrisonWall, false);
    addWall(-45.4, -3.6, -45.4, -1.4, 3.74, matPrisonWall, false);
    for (const cx of [-43.15, -38.65, -34.15, -29.65]) {
      addExteriorFacadeWindow(cx, -18.32, Math.PI, 1.45, 0.78, 2.25, true);
      addExteriorFacadeWindow(cx, -1.28, 0, 1.45, 0.78, 2.25, true);
    }
    // Guards Control Booth (x: -51.9..-45.4, z: -16.0..-3.6)
    addWall(-51.9, -16.0, -51.9, -3.6, 3.74, matPrisonWall, false);
    addWall(-51.9, -16.0, -45.4, -16.0, 3.74, matPrisonWall, false);
    addWall(-51.9, -3.6, -45.4, -3.6, 3.74, matPrisonWall, false);
    addExteriorFacadeWindow(-52.02, -12.4, -Math.PI / 2, 2.0, 1.4);
    addExteriorFacadeWindow(-52.02, -7.2, -Math.PI / 2, 2.0, 1.4);
    addRoofSlab(-27.4, -17.4, -13.0, -6.6);
    addRoofSlab(-26.8, -17.4, -6.6, 0.4);
    addRoofSlab(-45.4, -27.4, -18.2, -1.4);
    addRoofSlab(-51.9, -45.4, -16.0, -3.6);

    // 4. MORTUARY 01 & COLD STORAGE EXTERIOR SHELL (24m x 16m: x: +9.4..+33.4, z: -27.5..-11.5)
    addWall(9.4, -11.5, 33.4, -11.5, 3.74, matExteriorStone, false);
    addWall(9.4, -27.5, 33.4, -27.5, 3.74, matExteriorStone, false);
    addWall(33.4, -27.5, 33.4, -11.5, 3.74, matExteriorStone, false);
    addRoofSlab(9.4, 33.4, -27.5, -11.5);
    for (const cz of [-23.0, -16.0]) {
      const chiller = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 1.45, 2.4)), matDarkMetal);
      chiller.position.set(33.76, 1.6, cz);
      root.add(chiller);
    }

    // 5. AUTOPSY WING & ROOM Z EXTERIOR SHELL (22m x 16m: x: +9.4..+31.4, z: -45.5..-29.5)
    addWall(9.4, -29.5, 31.4, -29.5, 3.74, matExteriorBrick, false);
    addWall(9.4, -45.5, 31.4, -45.5, 3.74, matExteriorBrick, false);
    addWall(31.4, -45.5, 31.4, -29.5, 3.74, matExteriorBrick, false);
    addRoofSlab(9.4, 31.4, -45.5, -29.5);
    addExteriorFacadeWindow(27.5, -29.38, 0, 2.0, 1.4, 1.9);
    addExteriorFacadeWindow(27.5, -45.62, Math.PI, 2.0, 1.4, 1.9);
  } else if (zoneId === 'ward_01') {
    // ==========================================================================
    // STANDALONE INTERIOR: WARD 01 MALE (22m x 15m) & WARD 1 BATHROOMS (8m x 15m)
    // Door offset 4.8m from north wall (z = -2.7) matches Floor 1X (z = +5.2 vs +0.4) 1:1
    // ==========================================================================
    spawnPos = new THREE.Vector3(9.3, 1.65, -2.7);
    spawnYaw = Math.PI / 2;

    addFloorCeiling(-11.0, 11.0, -7.5, 7.5, matTerrazzo, true, 3.6);
    addFloorCeiling(-19.0, -11.0, -7.5, 7.5, matTileWall, true, 3.6);
    surfaceZones.push({ minX: -19.0, maxX: -11.0, minZ: -7.5, maxZ: 7.5, surface: 'tile' });

    addWall(-11.0, -7.5, 11.0, -7.5);
    addWall(-11.0, 7.5, 11.0, 7.5);
    addWall(11.0, -7.5, 11.0, -3.68);
    addWall(11.0, -1.72, 11.0, 7.5);
    addDoorLintel(11.0, -3.68, 11.0, -1.72, 2.68, 3.6);
    addDoorPortal(
      'door_ward1_exit',
      11.0,
      -2.7,
      -Math.PI / 2,
      'Return to Floor 1X Corridor',
      'Step back into First Floor West Corridor',
      'first_floor',
      matDoorSage,
      false,
      0,
      { kickplateBrass: true, frostedGlass: false, doorLabel: 'CORRIDOR 1X' }
    );
    colliders.push({ minX: 10.86, maxX: 11.14, minZ: -3.7, maxZ: -1.7, active: true });
    addRoomPlaque(10.88, 2.94, -2.7, -Math.PI / 2, 'CORRIDOR 1X');

    addWall(-11.0, -7.5, -11.0, -0.7);
    addSwingingDoor('swing_ward1_bath', 'z', -11.0, 0, 1.4, matDoorSage, 'Ward 1 Bathrooms', {
      hasViewport: true,
    });
    addWall(-11.0, 0.7, -11.0, 7.5);
    addRoomPlaque(-10.88, 2.86, 0, Math.PI / 2, 'WARD 1 BATHROOMS');

    addWall(-19.0, -7.5, -11.0, -7.5, 3.6, matTileWall);
    addWall(-19.0, 7.5, -11.0, 7.5, 3.6, matTileWall);
    addWall(-19.0, -7.5, -19.0, 7.5, 3.6, matTileWall);

    for (const wx of [-6.0, -1.6, 2.8]) {
      addExteriorWindow(wx, 1.85, -7.46, 0, 2.1, 1.55);
      addExteriorWindow(wx, 1.85, 7.46, Math.PI, 2.1, 1.55);
    }
    addExteriorWindow(-18.96, 1.85, -3.2, Math.PI / 2, 2.1, 1.5);
    addExteriorWindow(-18.96, 1.85, 3.2, Math.PI / 2, 2.1, 1.5);

    const bayXs = [-8.2, -3.8, 0.6, 5.0];
    for (let i = 0; i < bayXs.length; i++) {
      const bx = bayXs[i];
      addHospitalBed(bx, -6.0, 0, true);
      addNightstand(bx + 1.15, -6.85, 0);
      addHospitalBed(bx, 6.0, Math.PI, true);
      addNightstand(bx + 1.15, 6.85, Math.PI);
    }
    for (const cx of [-6.0, -1.6, 2.8, 7.2]) {
      addPrivacyCurtainDivider(cx, -5.85, 2.6, Math.PI / 2);
      addPrivacyCurtainDivider(cx, 5.85, 2.6, Math.PI / 2);
    }
    addIvStand(-6.7, -5.2);
    addIvStand(-2.3, 5.2);
    addIvStand(2.1, -5.2);

    addDesk(8.8, 3.6, -Math.PI / 2, true);
    addOverturnedChair(9.55, 3.6, 0.5);
    addMedicalCabinet(10.35, -4.6, -Math.PI / 2);
    addWheelchair(7.6, -4.2, -0.45);
    addFramedPoster(10.88, 1.88, -0.3, -Math.PI / 2, 0);
    addFramedPoster(10.88, 1.88, 2.5, -Math.PI / 2, 2);
    addDebrisScatter(0, 0, 5.0, 10);
    addStainDecal(-3.8, 0.012, -3.2, 1.4, 1.1, 0.3, 'rust');
    addStainDecal(-15.0, 0.012, -4.2, 1.6, 1.2, 0.6, 'blood');
    addIrWallMessage(-18.86, 1.82, 0, Math.PI / 2, ['WATER NEVER STOPPED RUNNING']);

    addNoteProp('note_ward1', 'Ward 01 Handover (LOG-03)', 8.75, 0.83, 3.25, -Math.PI / 2);
    addKeyItemProp(
      'item_nurses_card',
      'Nurses’ Station Keycard',
      'Unlocks Nurses’ Station Records (East of Reception)',
      8.8,
      0.83,
      3.9,
      'keycard'
    );
    addBatteryProp('bat_ward1', -7.05, 0.76, -6.85);

    addBathTubAndSinks(-16.8, -6.4, 0);
    addBathTubAndSinks(-13.8, -6.4, 0);
    addSinkWithMirror(-18.9, -3.2, Math.PI / 2);
    addSinkWithMirror(-18.9, -1.3, Math.PI / 2);
    addSinkWithMirror(-18.9, 0.6, Math.PI / 2);
    const ward1Toilets = [-17.2, -15.0, -12.8];
    for (let i = 0; i < ward1Toilets.length; i++) {
      const tx = ward1Toilets[i];
      addBathroomFixture(tx, 7.12, Math.PI);
      const leftPilaster = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 2.05, 0.06)), matStainless);
      leftPilaster.position.set(tx - 0.81, 1.025, 5.78);
      const rightPilaster = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 2.05, 0.06)), matStainless);
      rightPilaster.position.set(tx + 0.81, 1.025, 5.78);
      const topRail = new THREE.Mesh(track(new THREE.BoxGeometry(2.26, 0.07, 0.07)), matStainless);
      topRail.position.set(tx, 2.015, 5.78);
      root.add(leftPilaster, rightPilaster, topRail);
      colliders.push(
        { minX: tx - 1.1, maxX: tx - 0.5, minZ: 5.72, maxZ: 5.84, active: true },
        { minX: tx + 0.5, maxX: tx + 1.1, minZ: 5.72, maxZ: 5.84, active: true }
      );
      addToiletStallDoor(`stall_ward1_${i}`, tx, 5.78, 1.04, `Ward 1 Toilet Stall ${i + 1}`);
    }
    for (const px of [-18.3, -16.1, -13.9, -11.7]) {
      const part = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.05, 1.65)), matStainless);
      part.position.set(px, 1.025, 6.6);
      root.add(part);
      colliders.push({ minX: px - 0.06, maxX: px + 0.06, minZ: 5.75, maxZ: 7.45, active: true });
    }

    const swWard1On = addWallLightSwitch(
      'sw_ward1_lights',
      'circuit_ward1',
      10.88,
      1.35,
      -1.35,
      -Math.PI / 2,
      'Ward 01 & Bath Wing Lighting',
      undefined,
      isSetActive('circuit_ward1'),
      true
    );
    for (const lx of [-6.0, 0.0, 6.0]) {
      const dead = lx === 0.0;
      addFlickerLight(lx, 3.0, 0, 3.4, 15, 1.7, true, {
        circuitId: 'circuit_ward1',
        initialOn: dead ? false : swWard1On,
        permanentlyDead: dead,
        unstableFlicker: !dead,
        schoolhouseGlobe: true,
        roomBounds: [{ minX: -11.0, maxX: 11.0, minZ: -7.5, maxZ: 7.5 }],
      });
    }
    addFlickerLight(-15.0, 3.35, -3.2, 2.7, 13, 1.9, true, {
      circuitId: 'circuit_ward1',
      initialOn: swWard1On,
      unstableFlicker: true,
      roomBounds: [{ minX: -19.0, maxX: -11.0, minZ: -7.5, maxZ: 7.5 }],
    });
    addFlickerLight(-15.0, 3.35, 3.2, 2.7, 13, 1.9, true, {
      circuitId: 'circuit_ward1',
      initialOn: false,
      permanentlyDead: true,
      roomBounds: [{ minX: -19.0, maxX: -11.0, minZ: -7.5, maxZ: 7.5 }],
    });
  } else if (zoneId === 'ward_02') {
    // ==========================================================================
    // STANDALONE INTERIOR: WARD 02 FEMALE (22m x 15m) & WARD 2 BATHROOMS (8m x 15m)
    // Door offset 2.8m from north wall (z = -4.7) matches Floor 1X (z = +3.2 vs +0.4) 1:1
    // ==========================================================================
    spawnPos = new THREE.Vector3(-9.3, 1.65, -4.7);
    spawnYaw = -Math.PI / 2;

    addFloorCeiling(-11.0, 11.0, -7.5, 7.5, matTerrazzo, true, 3.6);
    addFloorCeiling(11.0, 19.0, -7.5, 7.5, matTileWall, true, 3.6);
    surfaceZones.push({ minX: 11.0, maxX: 19.0, minZ: -7.5, maxZ: 7.5, surface: 'tile' });

    addWall(-11.0, -7.5, 11.0, -7.5);
    addWall(-11.0, 7.5, 11.0, 7.5);
    addWall(-11.0, -7.5, -11.0, -5.68);
    addWall(-11.0, -3.72, -11.0, 7.5);
    addDoorLintel(-11.0, -5.68, -11.0, -3.72, 2.68, 3.6);
    addDoorPortal(
      'door_ward2_exit',
      -11.0,
      -4.7,
      Math.PI / 2,
      'Return to Floor 1X Corridor',
      'Step back into First Floor East Corridor',
      'first_floor',
      matDoorSage,
      false,
      0,
      { kickplateBrass: true, frostedGlass: false, doorLabel: 'CORRIDOR 1X' }
    );
    colliders.push({ minX: -11.14, maxX: -10.86, minZ: -5.7, maxZ: -3.7, active: true });
    addRoomPlaque(-10.88, 2.94, -4.7, Math.PI / 2, 'CORRIDOR 1X');

    addWall(11.0, -7.5, 11.0, -0.7);
    addSwingingDoor('swing_ward2_bath', 'z', 11.0, 0, 1.4, matDoorSage, 'Ward 2 Bathrooms', {
      hasViewport: true,
    });
    addWall(11.0, 0.7, 11.0, 7.5);
    addRoomPlaque(10.88, 2.86, 0, -Math.PI / 2, 'WARD 2 BATHROOMS');

    addWall(11.0, -7.5, 19.0, -7.5, 3.6, matTileWall);
    addWall(11.0, 7.5, 19.0, 7.5, 3.6, matTileWall);
    addWall(19.0, -7.5, 19.0, 7.5, 3.6, matTileWall);

    // North exterior windows only east of Power & Utility Plant (x_world > 29.5 => x_local > +3.7)
    addExteriorWindow(6.0, 1.85, -7.46, 0, 2.1, 1.55);
    addExteriorWindow(15.3, 1.85, -7.46, 0, 2.1, 1.5);
    for (const wx of [-2.8, 1.6, 6.0]) {
      addExteriorWindow(wx, 1.85, 7.46, Math.PI, 2.1, 1.55);
    }
    addExteriorWindow(18.96, 1.85, -3.2, -Math.PI / 2, 2.1, 1.5);
    addExteriorWindow(18.96, 1.85, 3.2, -Math.PI / 2, 2.1, 1.5);

    const bayXs = [-5.0, -0.6, 3.8, 8.2];
    for (let i = 0; i < bayXs.length; i++) {
      const bx = bayXs[i];
      addHospitalBed(bx, -6.0, 0, true);
      addNightstand(bx - 1.15, -6.85, 0);
      addHospitalBed(bx, 6.0, Math.PI, true);
      addNightstand(bx - 1.15, 6.85, Math.PI);
    }
    for (const cx of [-7.2, -2.8, 1.6, 6.0]) {
      addPrivacyCurtainDivider(cx, -5.85, 2.6, Math.PI / 2);
      addPrivacyCurtainDivider(cx, 5.85, 2.6, Math.PI / 2);
    }
    addIvStand(-3.5, -5.2);
    addIvStand(0.9, 5.2);
    addIvStand(5.3, -5.2);

    addDesk(-8.8, 3.6, Math.PI / 2, true);
    addChair(-9.55, 3.6, Math.PI / 2);
    addMedicalCabinet(-10.35, -1.6, Math.PI / 2);
    addWheelchair(-7.6, -2.1, 0.45);
    addFramedPoster(-10.88, 1.88, 0.2, Math.PI / 2, 1);
    addFramedPoster(-10.88, 1.88, 2.5, Math.PI / 2, 0);
    addDebrisScatter(0, 0, 5.0, 10);
    addOverturnedChair(2.2, 1.2, -0.6);
    addStainDecal(3.8, 0.012, 3.2, 1.4, 1.1, 0.2, 'rust');
    addStainDecal(15.2, 0.012, -3.5, 1.5, 1.3, -0.4, 'blood');
    addIrWallMessage(18.86, 1.82, 0, -Math.PI / 2, ['SOMEONE IS STILL IN BED 7']);

    addNoteProp('note_ward2', 'Ward 02 Supply Note (LOG-05)', -8.75, 0.83, 3.25, Math.PI / 2);
    addKeyItemProp(
      'item_med_card',
      'Medicine Storage Keycard',
      'Unlocks Medicine Storage Room 01 (North Service Spine)',
      -8.8,
      0.83,
      3.9,
      'keycard'
    );
    addBatteryProp('bat_ward2', 7.05, 0.76, 6.85);

    addBathTubAndSinks(13.8, -6.4, 0);
    addBathTubAndSinks(16.8, -6.4, 0);
    addSinkWithMirror(18.9, -3.2, -Math.PI / 2);
    addSinkWithMirror(18.9, -1.3, -Math.PI / 2);
    addSinkWithMirror(18.9, 0.6, -Math.PI / 2);
    const ward2Toilets = [12.8, 15.0, 17.2];
    for (let i = 0; i < ward2Toilets.length; i++) {
      const tx = ward2Toilets[i];
      addBathroomFixture(tx, 7.12, Math.PI);
      const leftPilaster = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 2.05, 0.06)), matStainless);
      leftPilaster.position.set(tx - 0.81, 1.025, 5.78);
      const rightPilaster = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 2.05, 0.06)), matStainless);
      rightPilaster.position.set(tx + 0.81, 1.025, 5.78);
      const topRail = new THREE.Mesh(track(new THREE.BoxGeometry(2.26, 0.07, 0.07)), matStainless);
      topRail.position.set(tx, 2.015, 5.78);
      root.add(leftPilaster, rightPilaster, topRail);
      colliders.push(
        { minX: tx - 1.1, maxX: tx - 0.5, minZ: 5.72, maxZ: 5.84, active: true },
        { minX: tx + 0.5, maxX: tx + 1.1, minZ: 5.72, maxZ: 5.84, active: true }
      );
      addToiletStallDoor(`stall_ward2_${i}`, tx, 5.78, 1.04, `Ward 2 Toilet Stall ${i + 1}`);
    }
    for (const px of [11.7, 13.9, 16.1, 18.3]) {
      const part = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.05, 1.65)), matStainless);
      part.position.set(px, 1.025, 6.6);
      root.add(part);
      colliders.push({ minX: px - 0.06, maxX: px + 0.06, minZ: 5.75, maxZ: 7.45, active: true });
    }

    const swWard2On = addWallLightSwitch(
      'sw_ward2_lights',
      'circuit_ward2',
      -10.88,
      1.35,
      -3.35,
      Math.PI / 2,
      'Ward 02 & Bath Wing Lighting',
      undefined,
      isSetActive('circuit_ward2'),
      true
    );
    for (const lx of [-6.0, 0.0, 6.0]) {
      const dead = lx === 6.0;
      addFlickerLight(lx, 3.0, 0, 3.4, 15, 1.8, true, {
        circuitId: 'circuit_ward2',
        initialOn: dead ? false : swWard2On,
        permanentlyDead: dead,
        unstableFlicker: !dead,
        schoolhouseGlobe: true,
        roomBounds: [{ minX: -11.0, maxX: 11.0, minZ: -7.5, maxZ: 7.5 }],
      });
    }
    addFlickerLight(15.0, 3.35, -3.2, 2.7, 13, 1.8, true, {
      circuitId: 'circuit_ward2',
      initialOn: false,
      permanentlyDead: true,
      roomBounds: [{ minX: 11.0, maxX: 19.0, minZ: -7.5, maxZ: 7.5 }],
    });
    addFlickerLight(15.0, 3.35, 3.2, 2.7, 13, 1.8, true, {
      circuitId: 'circuit_ward2',
      initialOn: swWard2On,
      unstableFlicker: true,
      roomBounds: [{ minX: 11.0, maxX: 19.0, minZ: -7.5, maxZ: 7.5 }],
    });
  } else if (zoneId === 'prison') {
    // ==========================================================================
    // STANDALONE INTERIOR: PRISONER DETENTION BLOCK (CELLS 1–8, GUARDS BOOTH & SANATORY)
    // ==========================================================================
    spawnPos = new THREE.Vector3(12.2, 1.65, 0);
    spawnYaw = Math.PI / 2;

    surfaceZones.push({ minX: 4.6, maxX: 14.0, minZ: 3.2, maxZ: 10.2, surface: 'tile' });
    surfaceZones.push({ minX: -20.5, maxX: 14.0, minZ: -8.4, maxZ: 8.4, surface: 'concrete' });

    // Floors & Ceilings (Jointed Concrete + Ceramic Sanatory Tile)
    addFloorCeiling(-20.5, -14.0, -6.2, 6.2, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // Guards Booth
    addFloorCeiling(-14.0, 4.0, -8.4, 8.4, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // Cells 1–8 & Grand Hall
    addFloorCeiling(4.0, 14.0, -3.2, 3.2, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // East Entry Hall
    addFloorCeiling(4.6, 14.0, 3.2, 10.2, matTileWall, true, 3.6, 0, matCeilingConcrete); // Prisoner Sanatory

    // East Entry Wall (x = +14.0) with Return Double Portal to Floor 1X Corridor
    addWall(14.0, -3.2, 14.0, -0.98, 3.6, matPrisonWall);
    addWall(14.0, 0.98, 14.0, 3.2, 3.6, matPrisonWall);
    addDoorLintel(14.0, -0.98, 14.0, 0.98, 2.68, 3.6, matPrisonWall);
    addDoorPortal(
      'door_prison_exit',
      14.0,
      0,
      -Math.PI / 2,
      'Return to Floor 1X Corridor',
      'Step back into First Floor West Corridor',
      'first_floor',
      matMetal,
      false,
      0,
      { kickplateBrass: true, frostedGlass: true, doorLabel: 'CORRIDOR 1X' }
    );
    colliders.push({ minX: 13.86, maxX: 14.14, minZ: -1.0, maxZ: 1.0, active: true });
    addRoomPlaque(13.88, 2.94, 0, -Math.PI / 2, 'CORRIDOR 1X');

    // Entry Hall North Wall & Intake/Locker Furnishings
    addWall(4.0, -3.2, 14.0, -3.2, 3.6, matPrisonWall);
    addExteriorWindow(9.2, 1.9, -3.16, 0, 2.1, 1.35);
    addDesk(10.4, -2.35, 0, true);
    addOverturnedChair(10.4, -1.4, 0.6);
    addMedicalCabinet(6.6, -2.85, 0);
    addFilingCabinet(5.4, -2.75, 0);
    addWallCorkboard(12.3, 1.85, -3.08, 0, 1.2, 0.8);

    // Entry Hall South Wall (z = +3.2) & Sanatory Room (x: +4.6..+14.0, z: +3.2..+10.2)
    addWall(4.0, 3.2, 8.2, 3.2, 3.6, matPrisonWall);
    addOpenDoorway('x', 9.2, 3.2, 2.0, matPrisonWall);
    addWall(10.2, 3.2, 14.0, 3.2, 3.6, matPrisonWall);
    addRoomPlaque(9.2, 2.86, 3.08, Math.PI, 'PRISONER SANATORY', 'TOILETS & BATH');

    addWall(4.6, 3.2, 4.6, 10.2, 3.6, matPrisonWall);
    addWall(4.6, 10.2, 14.0, 10.2, 3.6, matPrisonWall);
    addWall(14.0, 3.2, 14.0, 10.2, 3.6, matPrisonWall);

    const addSanatoryTileLiner = (cx: number, cz: number, w: number, d: number) => {
      const geo = track(new THREE.BoxGeometry(w, 3.58, d));
      applyBoxWorldUvs(geo, w, 3.58, d, matTileWall);
      const liner = new THREE.Mesh(geo, matTileWall);
      liner.position.set(cx, 1.79, cz);
      root.add(liner);
    };
    addSanatoryTileLiner(6.4, 3.302, 3.56, 0.024);
    addSanatoryTileLiner(12.1, 3.302, 3.76, 0.024);
    addSanatoryTileLiner(4.702, 6.7, 0.024, 6.96);
    addSanatoryTileLiner(13.898, 6.7, 0.024, 6.96);
    addSanatoryTileLiner(9.3, 10.098, 9.36, 0.024);

    // Open Prisoner Sanatory Toilets (no stall doors), Washbasins & Bath
    for (const tz of [4.8, 6.8, 8.8]) {
      addBathroomFixture(13.48, tz, -Math.PI / 2);
    }
    for (const pz of [3.85, 5.8, 7.8, 9.75]) {
      const div = new THREE.Mesh(track(new THREE.BoxGeometry(1.65, 2.05, 0.06)), matStainless);
      div.position.set(13.05, 1.025, pz);
      root.add(div);
      colliders.push({ minX: 12.2, maxX: 13.9, minZ: pz - 0.06, maxZ: pz + 0.06, active: true });
    }
    for (const sz of [4.8, 6.7, 8.6]) {
      addSinkWithMirror(4.76, sz, Math.PI / 2);
    }
    addBathTubAndSinks(7.4, 9.52, 0);
    addBathTubAndSinks(10.0, 9.52, 0);
    const sanDrain = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.015, 0.45)), matDarkMetal);
    sanDrain.position.set(9.2, 0.01, 6.7);
    root.add(sanDrain);
    addStainDecal(8.8, 0.012, 6.5, 1.7, 1.4, 0.35, 'blood');
    addDebrisScatter(9.2, 6.2, 2.2, 5);

    // Cell Block Outer & Divider Walls (8 Large Cells: x = -14.0..+4.0)
    addWall(-14.0, -8.4, 4.0, -8.4, 3.6, matPrisonWall);
    addWall(-14.0, 8.4, 4.0, 8.4, 3.6, matPrisonWall);
    addWall(4.0, -8.4, 4.0, -3.2, 3.6, matPrisonWall);
    addWall(4.0, 3.2, 4.0, 8.4, 3.6, matPrisonWall);
    for (const dx of [-9.5, -5.0, -0.5]) {
      addWall(dx, -8.4, dx, -3.2, 3.6, matPrisonWall);
      addWall(dx, 3.2, dx, 8.4, 3.6, matPrisonWall);
    }

    const addCellComboFixture = (fx: number, fz: number, rotY: number) => {
      const g = new THREE.Group();
      g.position.set(fx, 0, fz);
      g.rotation.y = rotY;
      const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.78, 0.52)), matStainless);
      body.position.y = 0.39;
      const bowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.14, 0.38, 10)), matStainless);
      bowl.position.set(0, 0.22, 0.32);
      const faucet = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 8)), matDarkMetal);
      faucet.position.set(0, 0.84, -0.1);
      g.add(body, bowl, faucet);
      root.add(g);
      colliders.push({ minX: fx - 0.34, maxX: fx + 0.34, minZ: fz - 0.34, maxZ: fz + 0.34, active: true });
    };

    const addBarredCellFront = (
      id: string,
      x1: number,
      z: number,
      label: string,
      isSolitary = false
    ) => {
      const x2 = x1 + 4.5;
      addWall(x1, z, x1 + 0.9, z, 3.6, matPrisonWall);
      addWall(x2 - 0.9, z, x2, z, 3.6, matPrisonWall);
      addDoorLintel(x1 + 0.9, z, x2 - 0.9, z, 2.55, 3.6, matPrisonWall);

      // Horizontal steel track headers across full 2.7m bay
      const topTrack = new THREE.Mesh(track(new THREE.BoxGeometry(2.74, 0.09, 0.14)), matDarkMetal);
      topTrack.position.set(x1 + 2.25, 2.52, z);
      const botTrack = new THREE.Mesh(track(new THREE.BoxGeometry(2.74, 0.04, 0.14)), matDarkMetal);
      botTrack.position.set(x1 + 2.25, 0.02, z);
      root.add(topTrack, botTrack);

      // Fixed Left Barred Grille (x1 + 0.9 .. x1 + 2.25)
      const midRail = new THREE.Mesh(track(new THREE.BoxGeometry(1.36, 0.06, 0.05)), matDarkMetal);
      midRail.position.set(x1 + 1.575, 1.25, z);
      root.add(midRail);
      for (let b = 0; b <= 6; b++) {
        const bx = x1 + 0.95 + b * 0.21;
        const bar = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.022, 0.022, 2.48, 8)),
          isSolitary ? matMetal : matDarkMetal
        );
        bar.position.set(bx, 1.26, z);
        root.add(bar);
      }
      colliders.push({
        minX: x1 + 0.88,
        maxX: x1 + 2.26,
        minZ: z - 0.11,
        maxZ: z + 0.11,
        active: true,
      });

      // Interactive Sliding Right Bar Gate (slides -X behind fixed bars)
      const gateZ = z > 0 ? z + 0.065 : z - 0.065;
      const gateGroup = new THREE.Group();
      gateGroup.position.set(x1 + 2.925, 0, gateZ);

      const gTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.36, 0.06, 0.045)), matDarkMetal);
      gTop.position.y = 2.44;
      const gBot = new THREE.Mesh(track(new THREE.BoxGeometry(1.36, 0.06, 0.045)), matDarkMetal);
      gBot.position.y = 0.07;
      const gMid = new THREE.Mesh(track(new THREE.BoxGeometry(1.36, 0.06, 0.045)), matDarkMetal);
      gMid.position.y = 1.22;
      const gLeft = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 2.42, 0.05)), matDarkMetal);
      gLeft.position.set(-0.655, 1.25, 0);
      const gRight = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 2.42, 0.05)), matDarkMetal);
      gRight.position.set(0.655, 1.25, 0);
      const lockPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.24, 0.068)), matBrass);
      lockPlate.position.set(0.56, 1.12, 0);
      gateGroup.add(gTop, gBot, gMid, gLeft, gRight, lockPlate);

      for (let b = 1; b <= 5; b++) {
        const bx = -0.655 + b * 0.218;
        const bar = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.02, 0.02, 2.38, 8)),
          isSolitary ? matMetal : matDarkMetal
        );
        bar.position.set(bx, 1.25, 0);
        gateGroup.add(bar);
      }
      root.add(gateGroup);

      const gateCollider: AabbCollider = {
        minX: x1 + 2.24,
        maxX: x2 - 0.88,
        minZ: z - 0.11,
        maxZ: z + 0.11,
        id,
        active: true,
      };
      colliders.push(gateCollider);

      const gateInteractable = registerInteractable(
        id,
        'cell_gate',
        `${label} Bar Gate`,
        gateGroup,
        new THREE.Vector3(x1 + 2.925, 1.26, z),
        [1.36, 2.42, 0.62],
        'Slide Cell Gate Open',
        id
      );

      slidingDoors.push({
        id,
        axis: 'x',
        leftLeaf: gateGroup,
        leftClosedCoord: x1 + 2.925,
        slideDist: 1.28,
        currentSlide: 0,
        targetSlide: 0,
        isOpen: false,
        collider: gateCollider,
        interactable: gateInteractable,
      });
    };

    const addBarredSlitWindow = (wx: number, wz: number, rotY: number) => {
      addExteriorWindow(wx, 2.25, wz, rotY, 1.45, 0.78);
      for (const bx of [-0.45, -0.15, 0.15, 0.45]) {
        const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 0.72, 6)), matDarkMetal);
        bar.position.set(wx + bx, 2.25, wz + (rotY === 0 ? 0.12 : -0.12));
        root.add(bar);
      }
    };

    // North Cells: Cell 5 (Solitary) .. Cell 8
    const northCellList = [
      { id: 'cell_5', name: 'SOLITARY CELL 5', x1: -14.0, solitary: true },
      { id: 'cell_6', name: 'CELL 6', x1: -9.5, solitary: false },
      { id: 'cell_7', name: 'CELL 7', x1: -5.0, solitary: false },
      { id: 'cell_8', name: 'CELL 8', x1: -0.5, solitary: false },
    ];
    for (let idx = 0; idx < northCellList.length; idx++) {
      const c = northCellList[idx];
      const cx = c.x1 + 2.25;
      addBarredCellFront(`gate_${c.id}`, c.x1, -3.2, c.name, c.solitary);
      addRoomPlaque(cx, 2.92, -3.08, 0, c.name, c.solitary ? 'ISOLATION' : undefined);
      addBarredSlitWindow(cx, -8.36, 0);

      if (c.solitary) {
        // Solitary Cell 5: Central bolted restraint table/chair with iron wrist & ankle cuffs
        const plate = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.03, 2.3)), matDarkMetal);
        plate.position.set(cx, 0.015, -5.8);
        const grate = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.02, 0.42)), matMetal);
        grate.position.set(cx, 0.03, -4.9);
        const ped = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.56, 1.2)), matDarkMetal);
        ped.position.set(cx, 0.3, -5.95);
        const slab = new THREE.Mesh(track(new THREE.BoxGeometry(0.88, 0.09, 2.02)), matMetal);
        slab.position.set(cx, 0.62, -5.95);
        const headrest = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 0.14, 0.28)), matDarkMetal);
        headrest.position.set(cx, 0.72, -6.78);
        root.add(plate, grate, ped, slab, headrest);

        for (const [rx, rz] of [
          [-0.36, -6.22],
          [0.36, -6.22],
          [-0.26, -5.18],
          [0.26, -5.18],
        ]) {
          const cuff = new THREE.Mesh(track(new THREE.TorusGeometry(0.065, 0.018, 8, 12)), matBrass);
          cuff.rotation.x = Math.PI / 2;
          cuff.position.set(cx + rx, 0.7, rz);
          root.add(cuff);
        }
        colliders.push({
          minX: cx - 0.5,
          maxX: cx + 0.5,
          minZ: -7.02,
          maxZ: -4.88,
          active: true,
        });
        addCellComboFixture(c.x1 + 3.85, -7.8, 0);
        addStainDecal(cx, 0.032, -5.9, 1.85, 1.65, 0.3, 'blood');
        addIrWallMessage(cx, 1.82, -8.25, 0, ['LOCKED FROM OUTSIDE', 'NOBODY CHECKED CELL 5']);
      } else {
        const bunk = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.45, 2.0)), matConcrete);
        bunk.position.set(c.x1 + 0.62, 0.225, -6.85);
        const pad = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.08, 1.9)), matTapeLabel);
        pad.position.set(c.x1 + 0.62, 0.49, -6.85);
        const pillow = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.07, 0.3)), matPaper);
        pillow.position.set(c.x1 + 0.62, 0.56, -7.62);
        root.add(bunk, pad, pillow);
        colliders.push({
          minX: c.x1 + 0.14,
          maxX: c.x1 + 1.1,
          minZ: -7.88,
          maxZ: -5.82,
          active: true,
        });
        addCellComboFixture(c.x1 + 3.85, -7.8, 0);
        addDebrisScatter(cx + 0.3, -5.6, 1.0, 3);
        if (idx === 2) {
          addStainDecal(cx + 0.2, 0.012, -5.8, 1.25, 0.95, -0.3, 'rust');
        }
      }
    }

    // South Cells: Cell 4 .. Cell 1
    const southCellList = [
      { id: 'cell_4', name: 'CELL 4', x1: -14.0 },
      { id: 'cell_3', name: 'CELL 3', x1: -9.5 },
      { id: 'cell_2', name: 'CELL 2', x1: -5.0 },
      { id: 'cell_1', name: 'CELL 1', x1: -0.5 },
    ];
    for (let idx = 0; idx < southCellList.length; idx++) {
      const c = southCellList[idx];
      const cx = c.x1 + 2.25;
      addBarredCellFront(`gate_${c.id}`, c.x1, 3.2, c.name, false);
      addRoomPlaque(cx, 2.92, 3.08, Math.PI, c.name);
      addBarredSlitWindow(cx, 8.36, Math.PI);

      const bunk = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.45, 2.0)), matConcrete);
      bunk.position.set(c.x1 + 0.62, 0.225, 6.85);
      const pad = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.08, 1.9)), matTapeLabel);
      pad.position.set(c.x1 + 0.62, 0.49, 6.85);
      const pillow = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.07, 0.3)), matPaper);
      pillow.position.set(c.x1 + 0.62, 0.56, 7.62);
      root.add(bunk, pad, pillow);
      colliders.push({
        minX: c.x1 + 0.14,
        maxX: c.x1 + 1.1,
        minZ: 5.82,
        maxZ: 7.88,
        active: true,
      });
      addCellComboFixture(c.x1 + 3.85, 7.8, Math.PI);
      addDebrisScatter(cx + 0.3, 5.6, 1.0, 3);
      if (idx === 1 || idx === 2) {
        addStainDecal(cx + 0.2, 0.012, 5.8, 1.2, 1.0, 0.25, idx === 1 ? 'blood' : 'rust');
      }
    }

    // Grand Central Cell Hall Conduit, Grates & Debris
    addCeilingConduit(-13.2, 0, 13.2, 0, 3.44);
    addDebrisScatter(-4.5, 0.2, 4.8, 10);
    addStainDecal(-9.2, 0.012, -1.6, 1.9, 1.3, 0.4, 'blood');

    // Glass-Fronted Cell Guards Control Booth (x: -20.5..-14.0, z: -6.2..+6.2)
    addWall(-20.5, -6.2, -20.5, 6.2, 3.6, matPrisonWall);
    addWall(-20.5, -6.2, -14.0, -6.2, 3.6, matPrisonWall);
    addWall(-20.5, 6.2, -14.0, 6.2, 3.6, matPrisonWall);
    addWall(-14.0, -6.2, -14.0, -3.2, 3.6, matPrisonWall);
    addWall(-14.0, 3.2, -14.0, 6.2, 3.6, matPrisonWall);

    // Steel Control Booth Entry Door (z = +2.3) & Armored Glass Observation Bay (z: -3.2..+1.65)
    addWall(-14.0, 2.95, -14.0, 3.2, 3.6, matPrisonWall);
    addSwingingDoor('swing_guards_door', 'z', -14.0, 2.3, 1.3, matMetal, 'Cell Guards Control Booth', {
      hasViewport: true,
    });
    addRoomPlaque(-13.88, 2.86, 2.3, Math.PI / 2, 'CELL GUARDS', 'CONTROL BOOTH');

    addWall(-14.0, -3.2, -14.0, 1.65, 1.05, matPrisonWall, true);
    addDoorLintel(-14.0, -3.2, -14.0, 1.65, 2.52, 3.6, matPrisonWall);
    const boothGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 1.44, 4.78)), matServiceGlass);
    boothGlass.position.set(-14.0, 1.78, -0.775);
    root.add(boothGlass);
    for (const mz of [-3.15, -1.55, 0.05, 1.6]) {
      const mullion = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 1.48, 0.065)), matDarkMetal);
      mullion.position.set(-14.0, 1.78, mz);
      root.add(mullion);
    }

    addExteriorWindow(-20.46, 1.85, -2.6, Math.PI / 2, 2.0, 1.4);
    addExteriorWindow(-20.46, 1.85, 2.6, Math.PI / 2, 2.0, 1.4);

    // Guards Control Desk + 3-Screen CRT Surveillance Monitor Bank facing East/Interior
    addDesk(-15.5, -0.65, Math.PI / 2, true);
    addDesk(-15.5, -2.5, Math.PI / 2, true);
    addChair(-16.45, -1.1, Math.PI / 2);
    addRotaryPhone(-15.5, 0.83, -2.95, Math.PI / 2);

    const crtSpecs: Array<{ z: number; cam: string; sub: string; variant: 'hall' | 'solitary' | 'static' }> = [
      { z: -2.05, cam: 'CAM-01 // HALL', sub: 'CELLS 1-8 CORRIDOR', variant: 'hall' },
      { z: -1.42, cam: 'CAM-02 // CELL 5', sub: 'SOLITARY MOTION', variant: 'solitary' },
      { z: -0.79, cam: 'CAM-03 // ENTRY', sub: 'NO SIGNAL 02:14', variant: 'static' },
    ];
    for (const crt of crtSpecs) {
      const casing = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.42, 0.48)), matDarkMetal);
      casing.position.set(-15.32, 1.03, crt.z);
      const bezel = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.36, 0.42)), matTrim);
      bezel.position.set(-15.54, 1.03, crt.z);
      const screen = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.36, 0.28)),
        track(
          new THREE.MeshStandardMaterial({
            map: track(createCrtMonitorTexture(crt.cam, crt.sub, crt.variant)),
            emissive: crt.variant === 'solitary' ? 0x450a0a : 0x062e1a,
            emissiveIntensity: 0.45,
            roughness: 0.28,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          })
        )
      );
      screen.rotation.y = -Math.PI / 2;
      screen.position.set(-15.565, 1.03, crt.z);
      root.add(casing, bezel, screen);
    }

    addFilingCabinet(-19.8, -4.6, Math.PI / 2);
    addMedicalCabinet(-19.8, 4.4, Math.PI / 2);
    addWallCorkboard(-20.36, 1.85, 0, Math.PI / 2, 1.25, 0.85);
    addOverturnedChair(-17.8, 4.1, 0.55);
    addDebrisScatter(-17.8, 0.6, 2.4, 7);

    // Required Progression Loot inside Cell Guards Control Booth
    addNoteProp('note_guards', 'Cell Guards Roster (LOG-06)', -15.4, 0.83, -0.1, -Math.PI / 2);
    addKeyItemProp(
      'item_relay_fuse',
      '30A Main Relay Fuse',
      'Install in North Service Spine Breaker Cabinet',
      -15.45,
      0.83,
      -0.48,
      'fuse'
    );
    addKeyItemProp(
      'item_heavy_torch',
      'Heavy Inspection Torch [Q]',
      'High-output inspection beam — toggle with [Q]',
      -15.45,
      0.83,
      -2.55,
      'torch'
    );
    addBatteryProp('bat_guards', -19.8, 1.49, -4.6);

    // Prisoner Block Lighting + Solitary Cell 5 Red Warning Strobe Beacon
    const swPrisonOn = addWallLightSwitch(
      'sw_prison_lights',
      'circuit_prison',
      13.88,
      1.35,
      -1.45,
      -Math.PI / 2,
      'Prisoner Block Lighting',
      undefined,
      isSetActive('circuit_prison'),
      true
    );
    for (const lx of [7.5, -2.0, -9.5]) {
      addFlickerLight(lx, 3.35, 0, 4.7, 18, 1.9, true, {
        circuitId: 'circuit_prison',
        initialOn: swPrisonOn,
        decay: 1.55,
        unstableFlicker: true,
        roomBounds: [{ minX: -14.0, maxX: 14.0, minZ: -8.4, maxZ: 8.4 }],
      });
    }
    // Individual Caged Cell Overhead Fixtures (Cells 6–8 North & Cells 1–4 South)
    for (const c of northCellList) {
      if (c.solitary) continue;
      addFlickerLight(c.x1 + 2.25, 3.35, -5.8, 3.55, 9.8, 2.0, true, {
        circuitId: 'circuit_prison',
        initialOn: swPrisonOn,
        color: 0xf4efe2,
        decay: 1.55,
        unstableFlicker: true,
        roomBounds: [{ minX: c.x1, maxX: c.x1 + 4.5, minZ: -8.4, maxZ: -3.2 }],
      });
    }
    for (const c of southCellList) {
      addFlickerLight(c.x1 + 2.25, 3.35, 5.8, 3.55, 9.8, 2.0, true, {
        circuitId: 'circuit_prison',
        initialOn: swPrisonOn,
        color: 0xf4efe2,
        decay: 1.55,
        unstableFlicker: true,
        roomBounds: [{ minX: c.x1, maxX: c.x1 + 4.5, minZ: 3.2, maxZ: 8.4 }],
      });
    }
    addFlickerLight(-17.3, 3.35, -0.4, 4.0, 14, 1.8, true, {
      circuitId: 'circuit_prison',
      initialOn: swPrisonOn,
      decay: 1.55,
      unstableFlicker: true,
      roomBounds: [{ minX: -20.5, maxX: -14.0, minZ: -6.2, maxZ: 6.2 }],
    });
    addFlickerLight(9.2, 3.35, 6.7, 3.8, 13, 1.7, true, {
      circuitId: 'circuit_prison',
      initialOn: swPrisonOn,
      decay: 1.55,
      unstableFlicker: true,
      roomBounds: [{ minX: 4.6, maxX: 14.0, minZ: 3.2, maxZ: 10.2 }],
    });

    // Solitary Cell 5 Caged Red Warning Strobe Beacon (isolated crimson contrast)
    const strobeCage = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 10)), matDarkMetal);
    strobeCage.position.set(-11.75, 3.45, -4.1);
    root.add(strobeCage);
    addFlickerLight(-11.75, 3.22, -4.1, 4.4, 13, 3.6, true, {
      circuitId: 'circuit_prison',
      initialOn: swPrisonOn,
      color: 0xdc2626,
      strobePulse: true,
      unstableFlicker: false,
      roomBounds: [{ minX: -14.0, maxX: -9.5, minZ: -8.4, maxZ: -3.2 }],
    });
  } else if (zoneId === 'autopsy') {
    // ==========================================================================
    // STANDALONE INTERIOR: AUTOPSY & PREPARE ROOM (16m x 16m) + ROOM Z OFFICE (6m x 16m)
    // ==========================================================================
    spawnPos = new THREE.Vector3(-9.2, 1.65, 0);
    spawnYaw = -Math.PI / 2;

    addFloorCeiling(-11.0, 5.0, -8.0, 8.0, matTileWall, true, 3.6);
    addFloorCeiling(5.0, 11.0, -8.0, 8.0, matLinoleum, true, 3.6);
    surfaceZones.push({ minX: -11.0, maxX: 11.0, minZ: -8.0, maxZ: 8.0, surface: 'tile' });

    // Outer Perimeter
    addWall(-11.0, -8.0, 11.0, -8.0, 3.6, matTileWall);
    addWall(-11.0, 8.0, 11.0, 8.0, 3.6, matTileWall);
    addWall(11.0, -8.0, 11.0, 8.0, 3.6, matSageWall);

    // West wall (x = -11.0) with return portal to Floor 1X Service Spine
    addWall(-11.0, -8.0, -11.0, -0.95, 3.6, matTileWall);
    addWall(-11.0, 0.95, -11.0, 8.0, 3.6, matTileWall);
    addDoorLintel(-11.0, -0.95, -11.0, 0.95, 2.68, 3.6, matTileWall);
    addDoorPortal(
      'door_autopsy_exit',
      -11.0,
      0,
      Math.PI / 2,
      'Return to Floor 1X Service Spine',
      'Step back into North Service Spine',
      'first_floor',
      matStainless,
      false,
      0,
      { kickplateBrass: true, frostedGlass: true }
    );
    colliders.push({ minX: -11.16, maxX: -10.84, minZ: -0.98, maxZ: 0.98, active: true });
    addRoomPlaque(-10.88, 2.94, 0, Math.PI / 2, 'SERVICE SPINE');

    // Divider between Autopsy Hall and Room Z Observation Office (x = +5.0)
    addWall(5.0, -8.0, 5.0, -5.0, 3.6, matSageWall);
    addSwingingDoor('swing_room_z', 'z', 5.0, -4.2, 1.6, matWood, 'Room Z Observation Office', {
      hasViewport: true,
    });
    addRoomPlaque(4.88, 2.75, -4.2, -Math.PI / 2, 'ROOM Z', 'OBSERVATION');
    addWall(5.0, -3.4, 5.0, -1.6, 3.6, matSageWall);
    addWall(5.0, -1.6, 5.0, 4.6, 1.05, matSageWall, true);
    addDoorLintel(5.0, -1.6, 5.0, 4.6, 2.45, 3.6, matSageWall);
    addWall(5.0, 4.6, 5.0, 8.0, 3.6, matSageWall);

    const obsGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 1.36, 6.14)), matServiceGlass);
    obsGlass.position.set(5.0, 1.75, 1.5);
    root.add(obsGlass);
    for (const mz of [-1.55, 0.5, 2.55, 4.55]) {
      const mullion = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 1.4, 0.06)), matDarkMetal);
      mullion.position.set(5.0, 1.75, mz);
      root.add(mullion);
    }

    // Main Autopsy Prep Hall Tables, Drains, Fluid Buckets, Instrument Trays & Specimen Racks
    addStainlessTable(-5.2, -2.8, 0);
    addStainlessTable(-0.4, 2.2, Math.PI / 2);
    addMayoInstrumentTray(-4.1, -2.9, 0.35);
    addMayoInstrumentTray(-0.6, 3.25, -0.4);
    addSpecimenShelf(-8.5, -7.45, 0);
    addSpecimenShelf(-3.2, -7.45, 0);
    addSpecimenShelf(2.2, -7.45, 0);
    addMedicalCabinet(-10.4, -4.8, Math.PI / 2);
    addMedicalCabinet(-10.4, 4.8, Math.PI / 2);
    addTippedGurney(-6.4, 4.8, 0.38);
    addOverturnedChair(-1.4, -4.6, 0.85);

    // Floor Drains & Fluid Buckets
    for (const [dx, dz] of [
      [-5.2, -2.8],
      [-0.4, 2.2],
    ]) {
      const grate = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.015, 0.42)), matDarkMetal);
      grate.position.set(dx, 0.01, dz + 0.55);
      const bucket = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.13, 0.34, 12)), matStainless);
      bucket.position.set(dx + 0.65, 0.17, dz + 0.72);
      root.add(grate, bucket);
    }

    // Triple Stainless Scrub Sink Bank along South Wall
    const scrubBank = new THREE.Group();
    scrubBank.position.set(-4.5, 0, 7.45);
    const scrubBasin = new THREE.Mesh(track(new THREE.BoxGeometry(3.1, 0.28, 0.64)), matStainless);
    scrubBasin.position.y = 0.86;
    const scrubBack = new THREE.Mesh(track(new THREE.BoxGeometry(3.1, 0.48, 0.08)), matStainless);
    scrubBack.position.set(0, 1.2, 0.28);
    scrubBank.add(scrubBasin, scrubBack);
    for (const fx of [-1.0, 0, 1.0]) {
      const faucet = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 8)), matStainless);
      faucet.position.set(fx, 1.12, 0.14);
      scrubBank.add(faucet);
    }
    root.add(scrubBank);
    colliders.push({ minX: -6.1, maxX: -2.9, minZ: 7.05, maxZ: 7.85, active: true });

    // Dimmed Wall X-ray Lightboxes (unlit in blackness)
    for (const lx of [1.2, 3.2]) {
      const xrayBox = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.9, 0.08)), matStainless);
      xrayBox.position.set(lx, 1.85, 7.88);
      const xrayFace = new THREE.Mesh(
        track(new THREE.PlaneGeometry(1.36, 0.78)),
        track(
          new THREE.MeshStandardMaterial({
            map: track(createXrayLightboxTexture()),
            roughness: 0.45,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          })
        )
      );
      xrayFace.rotation.y = Math.PI;
      xrayFace.position.set(lx, 1.85, 7.83);
      root.add(xrayBox, xrayFace);
    }

    const autopsyBoard = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.8, 1.05)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createChalkboardTexture()),
          roughness: 0.86,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    autopsyBoard.rotation.y = Math.PI / 2;
    autopsyBoard.position.set(-10.87, 1.9, -2.95);
    root.add(autopsyBoard);

    addStainDecal(-5.2, 0.012, -2.8, 2.2, 1.8, 0.3, 'blood');
    addStainDecal(-0.4, 0.012, 2.2, 2.0, 1.5, -0.5, 'blood');
    addDebrisScatter(-3.0, 0.4, 4.5, 11);
    addIrWallMessage(-3.0, 1.9, 7.86, Math.PI, [
      'SPECIMEN Z MOVED AT 03:11',
      'DO NOT OPEN FLOOR DRAIN',
    ]);

    // Room Z Observation Office Props (x: +5..+11)
    addDesk(8.2, 2.2, -Math.PI / 2, true);
    addChair(9.05, 2.2, -Math.PI / 2);
    addTypewriter(8.15, 0.83, 1.72, -Math.PI / 2);
    addRotaryPhone(8.25, 0.83, 2.68, -1.2);
    addFloorToCeilingShelves(10.4, 5.5, 3.6, Math.PI / 2, 2.9);
    addFilingCabinet(10.2, -5.8, -Math.PI / 2);
    addWallCorkboard(10.88, 1.85, 1.8, -Math.PI / 2);
    addDebrisScatter(8.0, -1.0, 2.4, 6);

    addNoteProp('note_autopsy', 'Pathology Log (LOG-08)', 8.05, 0.83, 2.15, -Math.PI / 2);
    addKeyItemProp(
      'item_mortuary_key',
      'Mortuary 01 Key',
      'Unlocks Mortuary 01 (North-East Spine)',
      8.35,
      0.83,
      2.4,
      'brass_key'
    );
    addBatteryProp('bat_autopsy', 10.2, 1.49, -5.8);

    const swAutopsyOn = addWallLightSwitch(
      'sw_autopsy_lights',
      'circuit_autopsy',
      -10.88,
      1.35,
      -1.45,
      Math.PI / 2,
      'Autopsy & Room Z Lighting',
      'service_breaker',
      isSetActive('circuit_autopsy'),
      true
    );
    addFlickerLight(-5.2, 2.15, -2.8, 4.2, 14, 1.6, true, {
      circuitId: 'circuit_autopsy',
      initialOn: false,
      permanentlyDead: true,
      circularSurgicalHood: true,
      hangingCordLen: 1.32,
      roomBounds: [{ minX: -11.0, maxX: 5.0, minZ: -8.0, maxZ: 8.0 }],
    });
    addFlickerLight(-0.4, 2.25, 2.2, 4.4, 15, 2.2, true, {
      circuitId: 'circuit_autopsy',
      initialOn: swAutopsyOn,
      color: 0xdff5ea,
      unstableFlicker: true,
      circularSurgicalHood: true,
      hangingCordLen: 1.25,
      roomBounds: [{ minX: -11.0, maxX: 5.0, minZ: -8.0, maxZ: 8.0 }],
    });
    addFlickerLight(8.0, 3.35, 2.0, 2.8, 12, 1.8, true, {
      circuitId: 'circuit_autopsy',
      initialOn: swAutopsyOn,
      unstableFlicker: true,
      roomBounds: [{ minX: 5.0, maxX: 11.0, minZ: -8.0, maxZ: 8.0 }],
    });
    addFlickerLight(8.0, 3.35, -4.5, 2.6, 12, 1.8, true, {
      circuitId: 'circuit_autopsy',
      initialOn: false,
      permanentlyDead: true,
      roomBounds: [{ minX: 5.0, maxX: 11.0, minZ: -8.0, maxZ: 8.0 }],
    });
  } else if (zoneId === 'basement') {
    // ==========================================================================
    // STANDALONE INTERIOR: HOSPITAL SUB-LEVEL BASEMENT
    // (Stairwell Landing, Main Pipe Spine, Boiler & Incinerator Plant,
    //  Sump & Pipe Tunnels, Central Laundry & Linen Chute, Storage & Shop)
    // ==========================================================================
    spawnPos = new THREE.Vector3(14.5, 1.65, 0);
    spawnYaw = Math.PI / 2;

    surfaceZones.push({ minX: 2.0, maxX: 14.0, minZ: 3.2, maxZ: 12.0, surface: 'tile' });
    surfaceZones.push({ minX: -16.0, maxX: 18.0, minZ: -12.5, maxZ: 12.0, surface: 'concrete' });

    // Floors & Ceilings
    addFloorCeiling(-2.0, 18.0, -3.2, 3.2, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // Main Pipe Spine & Landing
    addFloorCeiling(-16.0, -2.0, -12.5, 7.5, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // Boiler Plant & Incinerator
    addFloorCeiling(-2.0, 10.0, -12.5, -3.2, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // Pipe & Sump Tunnels
    addFloorCeiling(2.0, 14.0, 3.2, 12.0, matTileWall, true, 3.6, 0, matCeilingConcrete); // Central Laundry & Linen Chute
    addFloorCeiling(10.0, 18.0, -12.5, -3.2, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // Maintenance & Archive Vault

    // 1. East Stairwell Landing (x: 13.5..18.0) & Return Portal to Floor 1X Utility Plant
    addWall(18.0, -3.2, 18.0, -0.64, 3.6, matPrisonWall);
    addWall(18.0, 0.64, 18.0, 3.2, 3.6, matPrisonWall);
    addDoorLintel(18.0, -0.64, 18.0, 0.64, 2.68, 3.6, matPrisonWall);
    addDoorPortal(
      'door_basement_exit',
      18.0,
      0,
      -Math.PI / 2,
      'Return to Floor 1X Utility Plant',
      'Ascend Stairwell to Power & Utility Plant',
      'first_floor',
      matMetal,
      false,
      0,
      { singleWidth: 1.24, kickplateBrass: true, frostedGlass: true, doorLabel: 'FLOOR 1X' }
    );
    colliders.push({ minX: 17.86, maxX: 18.14, minZ: -0.68, maxZ: 0.68, active: true });
    addRoomPlaque(17.88, 2.94, 0, -Math.PI / 2, 'FLOOR 1X', 'UTILITY PLANT');

    // Parallel Concrete Staircase Rising Eastward beside South Landing Rail
    for (let st = 0; st < 10; st++) {
      const treadX = 14.0 + st * 0.38;
      const treadH = 0.2 + st * 0.2;
      const step = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, treadH, 1.5)), matPrisonFloor);
      step.position.set(treadX, treadH / 2, 2.38);
      const nosing = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.025, 1.5)), matHazardYellow);
      nosing.position.set(treadX - 0.175, treadH + 0.008, 2.38);
      root.add(step, nosing);
    }
    const stairRailTop = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 4.4, 8)), matDarkMetal);
    stairRailTop.rotation.z = Math.PI / 2 - 0.44;
    stairRailTop.position.set(15.75, 1.85, 1.62);
    root.add(stairRailTop);
    for (let rp = 0; rp <= 4; rp++) {
      const rx = 13.85 + rp * 0.95;
      const ry = 0.55 + rp * 0.44;
      const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 1.0, 8)), matDarkMetal);
      post.position.set(rx, ry, 1.62);
      root.add(post);
    }
    colliders.push({ minX: 13.75, maxX: 18.0, minZ: 1.54, maxZ: 3.2, active: true });

    // 2. Main Pipe Spine Perimeter Walls & Multi-Color Overhead Utility Pipe Runs
    addWall(-2.0, -3.2, 2.9, -3.2, 3.6, matPrisonWall);
    addOpenDoorway('x', 4.0, -3.2, 2.2, matPrisonWall);
    addWall(5.1, -3.2, 11.85, -3.2, 3.6, matPrisonWall);
    addSwingingDoor('swing_basement_storage', 'x', 12.5, -3.2, 1.3, matMetal, 'Maintenance & Archive Vault', {
      hasViewport: true,
    });
    addWall(13.15, -3.2, 18.0, -3.2, 3.6, matPrisonWall);
    addRoomPlaque(4.0, 2.86, -3.08, 0, 'PIPE & SUMP', 'TUNNELS');
    addRoomPlaque(12.5, 2.86, -3.08, 0, 'MAINTENANCE', 'ARCHIVE VAULT');

    addWall(-2.0, 3.2, 7.05, 3.2, 3.6, matPrisonWall);
    addSwingingDoor('swing_basement_laundry', 'x', 8.0, 3.2, 1.9, matStainless, 'Central Hospital Laundry', {
      doubleLeaf: true,
      hasViewport: true,
    });
    addWall(8.95, 3.2, 18.0, 3.2, 3.6, matPrisonWall);
    addRoomPlaque(8.0, 2.86, 3.08, Math.PI, 'CENTRAL LAUNDRY', 'LINEN CHUTE');

    const addPipeRun = (
      x1: number,
      z1: number,
      x2: number,
      z2: number,
      y: number,
      radius: number,
      mat: THREE.Material
    ) => {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 0.2) return;
      const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(radius, radius, len, 10)), mat);
      pipe.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
      pipe.rotation.x = Math.PI / 2;
      pipe.rotation.z = -Math.atan2(dx, dz);
      root.add(pipe);
    };

    // Main Spine Overhead Steam (Lagged White), Chilled Water (Blue) & Condensate/Copper Mains
    addPipeRun(-14.0, -2.55, 17.6, -2.55, 3.16, 0.11, matPaper);
    addPipeRun(-14.0, -2.15, 17.6, -2.15, 3.22, 0.075, matPipeBlue);
    addPipeRun(-14.0, -1.85, 17.6, -1.85, 3.24, 0.055, matPipeCopper);
    addPipeRun(-14.0, 2.45, 13.2, 2.45, 3.18, 0.09, matPipeRed);
    for (let px = -1.0; px <= 16.0; px += 4.2) {
      const hanger = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.42, 1.1)), matDarkMetal);
      hanger.position.set(px, 3.38, -2.2);
      root.add(hanger);
    }
    // Wall Valve Manifold inside Main Pipe Spine
    for (let vx = 0.4; vx <= 2.0; vx += 0.8) {
      const riser = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.04, 3.2, 8)), matPipeRed);
      riser.position.set(vx, 1.6, -3.02);
      const wheel = new THREE.Mesh(track(new THREE.TorusGeometry(0.14, 0.024, 8, 14)), matHazardYellow);
      wheel.position.set(vx, 1.45, -2.92);
      root.add(riser, wheel);
    }
    addStainDecal(6.2, 0.012, -0.4, 2.2, 1.4, 0.25, 'rust');
    addDebrisScatter(10.5, 0.4, 2.8, 7);

    // 3. Central Boiler & Chiller Plant + Clinical Waste Incinerator (x: -16.0..-2.0, z: -12.5..+7.5)
    addDoorLintel(-2.0, -3.2, -2.0, 3.2, 2.85, 3.6, matPrisonWall);
    for (const pz of [-3.08, 3.08]) {
      const pilaster = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 3.6, 0.28)), matDarkMetal);
      pilaster.position.set(-2.0, 1.8, pz);
      root.add(pilaster);
    }
    addRoomPlaque(-1.88, 3.05, 0, -Math.PI / 2, 'BOILER & CHILLER', 'STEAM PLANT');

    addWall(-16.0, -12.5, -16.0, 7.5, 3.6, matPrisonWall);
    addWall(-16.0, 7.5, -2.0, 7.5, 3.6, matPrisonWall);
    addWall(-16.0, -12.5, -2.0, -12.5, 3.6, matPrisonWall);
    addWall(-2.0, 3.2, -2.0, 7.5, 3.6, matPrisonWall);
    addWall(-2.0, -12.5, -2.0, -8.9, 3.6, matPrisonWall);
    addOpenDoorway('z', -2.0, -7.8, 2.2, matPrisonWall);
    addWall(-2.0, -6.7, -2.0, -3.2, 3.6, matPrisonWall);

    // Incinerator Alcove Partition (x: -16.0..-9.5, z: -12.5..-8.0)
    addWall(-16.0, -8.0, -13.6, -8.0, 3.6, matPrisonWall);
    addOpenDoorway('x', -12.4, -8.0, 2.4, matPrisonWall);
    addWall(-11.2, -8.0, -9.5, -8.0, 3.6, matPrisonWall);
    addWall(-9.5, -12.5, -9.5, -8.0, 3.6, matPrisonWall);
    addRoomPlaque(-12.4, 2.86, -7.88, 0, 'INCINERATOR BAY', 'CLINICAL WASTE');

    // Twin Heavy Steam Boilers at (-10.8, -2.2) & (-10.8, +2.4)
    for (const bz of [-2.2, 2.4]) {
      const cradleF = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.65, 1.55)), matDarkMetal);
      cradleF.position.set(-8.8, 0.325, bz);
      const cradleR = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.65, 1.55)), matDarkMetal);
      cradleR.position.set(-12.6, 0.325, bz);
      const drum = new THREE.Mesh(track(new THREE.CylinderGeometry(0.88, 0.88, 4.4, 18)), matDarkMetal);
      drum.rotation.z = Math.PI / 2;
      drum.position.set(-10.8, 1.38, bz);
      for (const bandX of [-12.2, -10.8, -9.4]) {
        const band = new THREE.Mesh(track(new THREE.CylinderGeometry(0.91, 0.91, 0.11, 18)), matMetal);
        band.rotation.z = Math.PI / 2;
        band.position.set(bandX, 1.38, bz);
        root.add(band);
      }
      const burner = new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.48, 0.72, 12)), matMetal);
      burner.rotation.z = Math.PI / 2;
      burner.position.set(-8.35, 1.05, bz);
      const fireboxGlow = new THREE.Mesh(
        track(new THREE.CircleGeometry(0.14, 12)),
        track(
          new THREE.MeshStandardMaterial({
            color: 0xb45309,
            emissive: 0x993300,
            emissiveIntensity: 0.75,
            roughness: 0.4,
          })
        )
      );
      fireboxGlow.rotation.y = Math.PI / 2;
      fireboxGlow.position.set(-7.98, 1.08, bz);
      const dial = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12)), matPaper);
      dial.rotation.z = Math.PI / 2;
      dial.position.set(-8.55, 2.02, bz + 0.34);
      const flue = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.26, 1.45, 12)), matDarkMetal);
      flue.position.set(-12.2, 2.88, bz);
      root.add(cradleF, cradleR, drum, burner, fireboxGlow, dial, flue);

      colliders.push({
        minX: -13.15,
        maxX: -8.0,
        minZ: bz - 0.95,
        maxZ: bz + 0.95,
        active: true,
      });
    }

    // Condensate Surge Tank & Duplex Feedwater Pumps (x: -5.2, z: +5.4)
    const surgeTank = new THREE.Mesh(track(new THREE.CylinderGeometry(0.62, 0.62, 2.5, 14)), matMetal);
    surgeTank.rotation.z = Math.PI / 2;
    surgeTank.position.set(-5.2, 1.15, 5.5);
    const pumpSkid = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.14, 1.4)), matDarkMetal);
    pumpSkid.position.set(-5.2, 0.07, 5.5);
    root.add(surgeTank, pumpSkid);
    for (const px of [-5.8, -4.6]) {
      const pump = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.22, 0.56, 10)), matPipeBlue);
      pump.rotation.x = Math.PI / 2;
      pump.position.set(px, 0.36, 4.95);
      const riser = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 8)), matPipeCopper);
      riser.position.set(px, 1.9, 5.5);
      root.add(pump, riser);
    }
    colliders.push({ minX: -6.6, maxX: -3.8, minZ: 4.65, maxZ: 6.35, active: true });

    // Clinical Waste Incinerator Furnace & Rolling Ash Cart (x: -12.8, z: -11.4)
    const furnaceBody = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 2.35, 1.85)), matBrickFurnace);
    furnaceBody.position.set(-12.8, 1.175, -11.45);
    const furnaceFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.45, 1.25, 0.12)), matDarkMetal);
    furnaceFrame.position.set(-12.8, 0.98, -10.48);
    const emberSlit = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.75, 0.14, 0.06)),
      track(
        new THREE.MeshStandardMaterial({
          color: 0x7f1d1d,
          emissive: 0x991b1b,
          emissiveIntensity: 0.9,
          roughness: 0.4,
        })
      )
    );
    emberSlit.position.set(-12.8, 0.55, -10.42);
    const furnaceChimney = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.36, 1.3, 12)), matDarkMetal);
    furnaceChimney.position.set(-12.8, 2.95, -11.55);
    root.add(furnaceBody, furnaceFrame, emberSlit, furnaceChimney);
    colliders.push({ minX: -14.28, maxX: -11.32, minZ: -12.42, maxZ: -10.35, active: true });

    const ashCart = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.72, 0.65)), matMetal);
    ashCart.position.set(-10.35, 0.38, -10.65);
    root.add(ashCart);
    colliders.push({ minX: -10.88, maxX: -9.82, minZ: -11.02, maxZ: -10.28, active: true });
    addStainDecal(-12.8, 0.012, -9.6, 2.1, 1.5, 0.1, 'rust');
    addIrWallMessage(-15.86, 1.85, -10.2, Math.PI / 2, ['ASHES DO NOT', 'CLEAR THE LOGS'], 1.4, 0.7);

    // 4. Sub-Level Pipe & Sump Utility Tunnels (x: -2.0..10.0, z: -12.5..-3.2)
    addWall(-2.0, -12.5, 10.0, -12.5, 3.6, matPrisonWall);
    addWall(10.0, -12.5, 10.0, -9.0, 3.6, matPrisonWall);
    addOpenDoorway('z', 10.0, -8.0, 2.0, matPrisonWall);
    addWall(10.0, -7.0, 10.0, -3.2, 3.6, matPrisonWall);

    // Concrete Support Piers & Overhead Tunnel Pipe Banks
    for (const px of [1.2, 6.8]) {
      const pier = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 3.6, 0.55)), matPrisonWall);
      pier.position.set(px, 1.8, -6.2);
      root.add(pier);
      colliders.push({ minX: px - 0.3, maxX: px + 0.3, minZ: -6.5, maxZ: -5.9, active: true });
    }
    addPipeRun(-1.8, -7.2, 9.8, -7.2, 3.15, 0.095, matPaper);
    addPipeRun(-1.8, -6.7, 9.8, -6.7, 3.2, 0.075, matPipeBlue);
    addPipeRun(4.0, -12.0, 4.0, -3.4, 3.1, 0.08, matPipeRed);

    // Recessed Grated Sump Pit & Duplex Submersible Pumps (x: 5.8, z: -9.5)
    const sumpBorder = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.08, 2.1)), matHazardYellow);
    sumpBorder.position.set(5.8, 0.04, -9.5);
    const sumpBasin = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.09, 1.75)), matNightBackdrop);
    sumpBasin.position.set(5.8, 0.045, -9.5);
    root.add(sumpBorder, sumpBasin);
    for (let gBar = -3; gBar <= 3; gBar++) {
      const bar = new THREE.Mesh(track(new THREE.BoxGeometry(1.78, 0.025, 0.04)), matDarkMetal);
      bar.position.set(5.8, 0.09, -9.5 + gBar * 0.24);
      root.add(bar);
    }
    for (const sx of [5.3, 6.3]) {
      const riser = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 8)), matPipeBlue);
      riser.position.set(sx, 1.7, -9.5);
      const valve = new THREE.Mesh(track(new THREE.TorusGeometry(0.12, 0.022, 6, 12)), matPipeRed);
      valve.position.set(sx, 1.25, -9.42);
      root.add(riser, valve);
    }
    const floatPanel = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.72, 0.22)), matDarkMetal);
    floatPanel.position.set(5.8, 1.55, -12.35);
    root.add(floatPanel);
    colliders.push({ minX: 4.72, maxX: 6.88, minZ: -10.58, maxZ: -8.42, active: true });
    addStainDecal(3.2, 0.012, -7.8, 2.4, 1.8, 0.4, 'rust');

    // 5. Central Hospital Laundry & Linen Chute Bay (x: +2.0..14.0, z: +3.2..12.0)
    addWall(2.0, 3.2, 2.0, 12.0, 3.6, matPrisonWall);
    addWall(14.0, 3.2, 14.0, 12.0, 3.6, matPrisonWall);
    addWall(2.0, 12.0, 14.0, 12.0, 3.6, matPrisonWall);

    // 4 Commercial Stainless Drum Washers & Steam Extractors along South Wall (z = +11.1)
    for (let w = 0; w < 4; w++) {
      const wx = 3.4 + w * 2.0;
      const cab = new THREE.Mesh(track(new THREE.BoxGeometry(1.38, 1.62, 1.18)), matStainless);
      cab.position.set(wx, 0.81, 11.25);
      const doorRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.32, 0.045, 8, 18)), matDarkMetal);
      doorRing.position.set(wx, 0.84, 10.65);
      const porthole = new THREE.Mesh(track(new THREE.CircleGeometry(0.28, 14)), matDoorGlass);
      porthole.rotation.y = Math.PI;
      porthole.position.set(wx, 0.84, 10.64);
      const ventPipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 2.0, 8)), matMetal);
      ventPipe.position.set(wx, 2.6, 11.45);
      root.add(cab, doorRing, porthole, ventPipe);
    }
    colliders.push({ minX: 2.55, maxX: 10.2, minZ: 10.55, maxZ: 11.9, active: true });

    // Overhead Galvanized Linen Chute Shaft & Rolling Canvas Carts (x: 12.4, z: 10.6)
    const chuteShaft = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 2.35, 1.1)), matStainless);
    chuteShaft.position.set(12.4, 2.42, 10.8);
    const chuteMouth = new THREE.Mesh(track(new THREE.BoxGeometry(1.22, 0.22, 1.22)), matDarkMetal);
    chuteMouth.position.set(12.4, 1.28, 10.8);
    root.add(chuteShaft, chuteMouth);
    for (const [cx, cz] of [
      [12.4, 9.65],
      [12.4, 7.65],
    ]) {
      const bin = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 0.82, 0.82)), matPaper);
      bin.position.set(cx, 0.49, cz);
      const rim = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 0.06, 0.87)), matStainless);
      rim.position.set(cx, 0.9, cz);
      root.add(bin, rim);
      colliders.push({ minX: cx - 0.64, maxX: cx + 0.64, minZ: cz - 0.46, maxZ: cz + 0.46, active: true });
    }

    // Stainless Linen Folding Tables & Wall Sinks
    for (const tx of [5.4, 9.2]) {
      const top = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.06, 0.96)), matStainless);
      top.position.set(tx, 0.86, 6.6);
      const legBox = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.82, 0.78)), matDarkMetal);
      legBox.position.set(tx, 0.41, 6.6);
      const linenStack = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.24, 0.42)), matPaper);
      linenStack.position.set(tx - 0.45, 1.01, 6.6);
      root.add(top, legBox, linenStack);
      colliders.push({ minX: tx - 1.1, maxX: tx + 1.1, minZ: 6.08, maxZ: 7.12, active: true });
    }
    addSinkWithMirror(2.16, 5.4, Math.PI / 2);
    addSinkWithMirror(2.16, 8.0, Math.PI / 2);
    const laundryDrain = new THREE.Mesh(track(new THREE.BoxGeometry(0.5, 0.015, 0.5)), matDarkMetal);
    laundryDrain.position.set(7.4, 0.01, 8.8);
    root.add(laundryDrain);
    addStainDecal(7.4, 0.012, 8.8, 1.8, 1.5, 0.3, 'rust');

    // 6. Basement Maintenance Shop & Archive/Supply Storage Vault (x: +10.0..18.0, z: -12.5..-3.2)
    addWall(10.0, -12.5, 18.0, -12.5, 3.6, matPrisonWall);
    addWall(18.0, -12.5, 18.0, -3.2, 3.6, matPrisonWall);

    // Wire-Mesh Archive Cage Divider along z = -8.0 (x: 13.8..18.0)
    const cageFrameTop = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.08, 0.08)), matDarkMetal);
    cageFrameTop.position.set(15.9, 2.8, -8.0);
    const cageFrameMid = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.06, 0.06)), matDarkMetal);
    cageFrameMid.position.set(15.9, 1.4, -8.0);
    root.add(cageFrameTop, cageFrameMid);
    for (let cx = 13.9; cx <= 17.9; cx += 0.32) {
      const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.014, 2.8, 6)), matDarkMetal);
      bar.position.set(cx, 1.4, -8.0);
      root.add(bar);
    }
    colliders.push({ minX: 13.8, maxX: 18.0, minZ: -8.1, maxZ: -7.9, active: true });

    // Archive Shelves, Spare Bed, Wheelchair, Maintenance Workbench & Basement Collectibles
    addFloorToCeilingShelves(14.0, -11.95, 6.2, 0, 2.95);
    addHospitalBed(16.0, -10.1, Math.PI / 2, true);
    addWheelchair(11.4, -10.8, 0.55);
    addDebrisScatter(13.2, -5.8, 2.2, 6);

    const shopBench = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.88, 2.4)), matWood);
    shopBench.position.set(17.35, 0.44, -5.5);
    const shopVise = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.18, 0.24)), matDarkMetal);
    shopVise.position.set(17.05, 0.97, -6.2);
    root.add(shopBench, shopVise);
    colliders.push({ minX: 16.88, maxX: 17.88, minZ: -6.75, maxZ: -4.25, active: true });

    addNoteProp('note_basement', 'Sub-Level Engineering Log (LOG-11)', 17.3, 0.89, -5.55, -Math.PI / 2);
    addBatteryProp('bat_basement', 17.3, 0.89, -4.75);

    // 7. Basement Lighting & Circuit Switch (circuit_basement)
    const swBasementOn = addWallLightSwitch(
      'sw_basement_lights',
      'circuit_basement',
      16.4,
      1.35,
      -3.08,
      0,
      'Hospital Basement Lighting',
      undefined,
      isSetActive('circuit_basement'),
      true
    );

    // Main Pipe Spine & Stairwell Landing Lights
    for (const [lx, lz, dead] of [
      [15.2, 0, false],
      [8.0, 0, false],
      [1.0, 0, false],
    ] as const) {
      addFlickerLight(lx, 3.35, lz, 3.6, 15, 1.9, true, {
        circuitId: 'circuit_basement',
        initialOn: dead ? false : swBasementOn,
        permanentlyDead: dead,
        unstableFlicker: !dead,
        color: 0xeadfc6,
        roomBounds: [{ minX: -2.0, maxX: 18.0, minZ: -3.2, maxZ: 3.2 }],
      });
    }
    // Central Boiler Plant Lights (warm amber + incinerator ember glow)
    addFlickerLight(-6.0, 3.35, 0, 3.6, 16, 2.0, true, {
      circuitId: 'circuit_basement',
      initialOn: swBasementOn,
      color: 0xf2c98a,
      unstableFlicker: true,
      roomBounds: [{ minX: -16.0, maxX: -2.0, minZ: -12.5, maxZ: 7.5 }],
    });
    addFlickerLight(-11.2, 3.35, 4.8, 3.2, 14, 1.8, true, {
      circuitId: 'circuit_basement',
      initialOn: swBasementOn,
      color: 0xf2c98a,
      unstableFlicker: true,
      roomBounds: [{ minX: -16.0, maxX: -2.0, minZ: -12.5, maxZ: 7.5 }],
    });
    addFlickerLight(-12.6, 2.6, -9.8, 2.4, 9, 2.4, true, {
      circuitId: 'circuit_basement',
      initialOn: swBasementOn,
      color: 0xd97706,
      unstableFlicker: true,
      roomBounds: [{ minX: -16.0, maxX: -9.5, minZ: -12.5, maxZ: -8.0 }],
    });
    // Pipe & Sump Tunnels Lights (with 1 burnt fixture)
    addFlickerLight(3.8, 3.35, -7.8, 3.2, 14, 2.1, true, {
      circuitId: 'circuit_basement',
      initialOn: swBasementOn,
      color: 0xdfeae8,
      unstableFlicker: true,
      roomBounds: [{ minX: -2.0, maxX: 10.0, minZ: -12.5, maxZ: -3.2 }],
    });
    addFlickerLight(8.2, 3.35, -10.2, 2.6, 12, 1.7, true, {
      circuitId: 'circuit_basement',
      initialOn: false,
      permanentlyDead: true,
      roomBounds: [{ minX: -2.0, maxX: 10.0, minZ: -12.5, maxZ: -3.2 }],
    });
    // Central Laundry & Maintenance/Storage Vault Lights
    addFlickerLight(8.0, 3.35, 7.6, 3.6, 15, 1.8, true, {
      circuitId: 'circuit_basement',
      initialOn: swBasementOn,
      color: 0xf0f4f8,
      unstableFlicker: true,
      roomBounds: [{ minX: 2.0, maxX: 14.0, minZ: 3.2, maxZ: 12.0 }],
    });
    addFlickerLight(14.5, 3.35, -6.5, 3.4, 14, 1.9, true, {
      circuitId: 'circuit_basement',
      initialOn: swBasementOn,
      color: 0xeadfc6,
      unstableFlicker: true,
      roomBounds: [{ minX: 10.0, maxX: 18.0, minZ: -12.5, maxZ: -3.2 }],
    });
  } else {
    // ==========================================================================
    // STANDALONE INTERIOR: MORTUARY 01 (16m x 16m) & COLD STORAGE FREEZER (8m x 16m)
    // ==========================================================================
    spawnPos = new THREE.Vector3(-10.2, 1.65, 0);
    spawnYaw = -Math.PI / 2;

    addFloorCeiling(-12.0, 4.0, -8.0, 8.0, matTileWall, true, 3.6);
    addFloorCeiling(4.0, 12.0, -8.0, 8.0, matConcrete, true, 3.6, 0, matCeilingConcrete);
    surfaceZones.push({ minX: -12.0, maxX: 4.0, minZ: -8.0, maxZ: 8.0, surface: 'tile' });
    surfaceZones.push({ minX: 4.0, maxX: 12.0, minZ: -8.0, maxZ: 8.0, surface: 'concrete' });

    // Outer Perimeter
    addWall(-12.0, -8.0, 4.0, -8.0, 3.6, matTileWall);
    addWall(4.0, -8.0, 12.0, -8.0, 3.6, matStainless);
    addWall(-12.0, 8.0, 4.0, 8.0, 3.6, matTileWall);
    addWall(4.0, 8.0, 12.0, 8.0, 3.6, matStainless);
    addWall(12.0, -8.0, 12.0, 8.0, 3.6, matStainless);

    // West wall (x = -12.0) with return portal to Floor 1X Service Spine
    addWall(-12.0, -8.0, -12.0, -0.95, 3.6, matTileWall);
    addWall(-12.0, 0.95, -12.0, 8.0, 3.6, matTileWall);
    addDoorLintel(-12.0, -0.95, -12.0, 0.95, 2.68, 3.6, matTileWall);
    addDoorPortal(
      'door_mortuary_exit',
      -12.0,
      0,
      Math.PI / 2,
      'Return to Floor 1X Service Spine',
      'Step back into North Service Spine',
      'first_floor',
      matStainless,
      false,
      0,
      { kickplateBrass: true, frostedGlass: true }
    );
    colliders.push({ minX: -12.16, maxX: -11.84, minZ: -0.98, maxZ: 0.98, active: true });
    addRoomPlaque(-11.88, 2.94, 0, Math.PI / 2, 'SERVICE SPINE');

    // Insulated Cold Storage Divider Wall (x = +4.0)
    addWall(4.0, -8.0, 4.0, -0.95, 3.6, matStainless);
    addWall(4.0, 0.95, 4.0, 8.0, 3.6, matStainless);
    addSwingingDoor('swing_cold_door', 'z', 4.0, 0, 1.9, matFrostSteel, 'Cold Storage Freezer', {
      locked: true,
      requiredItem: 'item_cold_key',
      doubleLeaf: true,
      hasViewport: true,
    });
    addRoomPlaque(3.88, 2.85, 0, -Math.PI / 2, 'COLD STORAGE', 'FREEZER');

    // Frost vinyl strip curtain mounted east of the double-door swing arc
    for (let s = -4; s <= 4; s++) {
      const strip = new THREE.Mesh(track(new THREE.BoxGeometry(0.02, 2.35, 0.16)), matServiceGlass);
      strip.position.set(5.08, 1.38, s * 0.18);
      root.add(strip);
    }

    // Refrigerated Cadaver Drawer Banks along North Wall + Pulled-Out Shrouded Tray
    addMortuaryFreezerBank(-5.8, -7.28, 4);
    addMortuaryFreezerBank(0.2, -7.28, 3);
    const openTray = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.05, 1.45)), matStainless);
    openTray.position.set(-5.22, 0.54, -6.12);
    const shroud = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.24, 1.25, 10)), matPaper);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(-5.22, 0.74, -6.15);
    root.add(openTray, shroud);
    colliders.push({ minX: -5.68, maxX: -4.76, minZ: -6.86, maxZ: -5.36, active: true });

    // Three Hydraulic Prep Tables, Specimen Rack, Gurney & Registrar Desk
    addStainlessTable(-5.8, -1.8, 0);
    addStainlessTable(-1.0, 2.0, 0);
    addStainlessTable(1.6, -2.2, 0);
    addMayoInstrumentTray(-4.7, -1.8, 0.25);
    addSpecimenShelf(-11.4, 4.5, Math.PI / 2);
    addTippedGurney(-8.2, -4.6, 0.42);
    addDesk(-7.8, 5.2, Math.PI, true);
    addChair(-7.8, 6.0, 0);
    addDebrisScatter(-3.2, 1.0, 4.2, 9);
    addStainDecal(-5.2, 0.012, -5.8, 1.6, 1.3, 0.2, 'blood');
    addStainDecal(-1.0, 0.012, 2.0, 1.8, 1.4, -0.3, 'rust');

    addNoteProp('note_mortuary', 'Mortuary Register (LOG-09)', -8.1, 0.83, 5.15, Math.PI);
    addKeyItemProp(
      'item_cold_key',
      'Cold Storage Key',
      'Unlocks Cold Storage Freezer Chamber',
      -7.45,
      0.83,
      5.2,
      'brass_key'
    );
    addBatteryProp('bat_mortuary', -1.0, 0.89, 2.0);

    // Cold Storage Evaporator Coils, Shelving, Desk & Exit Key (x: +4..+12)
    for (const ez of [-7.65, 7.65]) {
      const evap = new THREE.Mesh(track(new THREE.BoxGeometry(1.85, 0.62, 0.45)), matFrostSteel);
      evap.position.set(8.0, 2.88, ez);
      root.add(evap);
    }
    addCeilingConduit(8.0, -7.5, 8.0, 7.5, 3.38);
    addCeilingConduit(4.4, 0, 11.6, 0, 3.38);
    addFloorToCeilingShelves(11.3, -3.5, 4.8, Math.PI / 2, 2.9);
    addFloorToCeilingShelves(11.3, 3.5, 4.8, Math.PI / 2, 2.9);
    addDesk(7.8, -4.5, 0, true);
    addOverturnedChair(7.8, -3.2, 0.4);
    addStainDecal(7.4, 0.012, 1.2, 1.7, 1.4, 0.5, 'blood');
    addDebrisScatter(7.8, 0.5, 2.5, 6);
    addIrWallMessage(11.86, 1.85, 0, -Math.PI / 2, [
      'THERMOSTAT LOCKED AT -18C',
      'DO NOT COUNT THE DRAWERS',
    ]);

    addNoteProp('note_cold_storage', 'Final Clearance (LOG-10)', 7.45, 0.83, -4.5, 0);
    addKeyItemProp(
      'item_exit_key',
      'Main Entrance Exit Key',
      'Return to Floor 1X South Entrance Doors to Finish',
      8.15,
      0.83,
      -4.5,
      'brass_key'
    );

    const swMortuaryOn = addWallLightSwitch(
      'sw_mortuary_lights',
      'circuit_mortuary',
      -11.88,
      1.35,
      -2.4,
      Math.PI / 2,
      'Mortuary & Cold Storage Lighting',
      'service_breaker',
      isSetActive('circuit_mortuary'),
      true
    );
    addFlickerLight(-6.0, 3.35, -2.5, 3.0, 14, 1.9, true, {
      circuitId: 'circuit_mortuary',
      initialOn: swMortuaryOn,
      color: 0xdff2ff,
      unstableFlicker: true,
      roomBounds: [{ minX: -12.0, maxX: 4.0, minZ: -8.0, maxZ: 8.0 }],
    });
    addFlickerLight(-1.0, 3.35, 3.0, 2.8, 13, 1.9, true, {
      circuitId: 'circuit_mortuary',
      initialOn: false,
      permanentlyDead: true,
      roomBounds: [{ minX: -12.0, maxX: 4.0, minZ: -8.0, maxZ: 8.0 }],
    });
    addFlickerLight(1.2, 3.35, -3.0, 2.8, 13, 2.1, true, {
      circuitId: 'circuit_mortuary',
      initialOn: swMortuaryOn,
      color: 0xdff2ff,
      unstableFlicker: true,
      roomBounds: [{ minX: -12.0, maxX: 4.0, minZ: -8.0, maxZ: 8.0 }],
    });
    addFlickerLight(8.0, 3.35, -2.5, 3.2, 13, 2.2, true, {
      circuitId: 'circuit_mortuary',
      initialOn: swMortuaryOn,
      color: 0xbde6ff,
      unstableFlicker: true,
      roomBounds: [{ minX: 4.0, maxX: 12.0, minZ: -8.0, maxZ: 8.0 }],
    });
    addFlickerLight(8.0, 3.35, 3.5, 2.8, 13, 1.8, true, {
      circuitId: 'circuit_mortuary',
      initialOn: false,
      permanentlyDead: true,
      roomBounds: [{ minX: 4.0, maxX: 12.0, minZ: -8.0, maxZ: 8.0 }],
    });
  }

  // Subtle ambient indoor dust motes or frost mist
  const particles = addAtmosphericParticles(
    180,
    zoneId === 'first_floor' ? 110 : zoneId === 'basement' ? 40 : 30,
    zoneId === 'first_floor' ? 68 : zoneId === 'basement' ? 30 : 18,
    0.3,
    3.4,
    zoneId === 'mortuary' ? 0.032 : 0.025,
    zoneId === 'mortuary' ? 0.2 : 0.14,
    zoneId === 'mortuary' ? 0xaad8e6 : 0xcac4b5,
    0,
    zoneId === 'first_floor' ? -15 : 0
  );
  const particleDriftY = -0.014;

  return {
    zoneId,
    root,
    spawnPos,
    spawnYaw,
    defaultSurface,
    surfaceZones,
    colliders,
    interactables,
    swingingDoors,
    slidingDoors,
    flickerLights,
    lightSwitches,
    displaceableProps,
    particles,
    particleDriftY,
    fogDensity,
    ambientIntensity,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
