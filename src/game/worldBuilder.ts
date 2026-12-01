import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  createAnatomicalChartTexture,
  createChalkboardTexture,
  createClockBacklitTexture,
  createNightVisionWallMark,
  createRoomPlaqueTexture,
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

export interface HidingLocker {
  id: string;
  doorPivot: THREE.Group;
  doorCurrentAngle: number;
  doorTargetAngle: number;
  insidePos: THREE.Vector3;
  outsidePos: THREE.Vector3;
  lookYaw: number;
  collider: AabbCollider;
  interactable: WorldInteractable;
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
  baseIntensity: number;
  speed: number;
  phase: number;
  active: boolean;
  circuitId?: string;
  steady?: boolean;
  roomBounds?: RoomLightBounds[];
}

export interface LightSwitch {
  id: string;
  circuitId: string;
  leverPivot: THREE.Group;
  indicatorMat: THREE.MeshBasicMaterial;
  isOn: boolean;
  requiresBreakerId?: string;
  interactable: WorldInteractable;
  worldPos: THREE.Vector3;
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
  lockers: HidingLocker[];
  nvMarks: THREE.Mesh[];
  flickerLights: FlickerLight[];
  lightSwitches: LightSwitch[];
  displaceableProps: THREE.Object3D[];
  particles?: THREE.Points;
  particleDriftY?: number;
  waterMesh?: THREE.Mesh;
  extraWaterMeshes?: THREE.Mesh[];
  waterUniforms?: { uTime: { value: number } };
  windUniforms?: { uTime: { value: number } };
  moonLight?: THREE.DirectionalLight;
  crtScreens: THREE.Mesh[];
  crtScreenMat?: THREE.MeshBasicMaterial;
  projectionScreenMat?: THREE.MeshBasicMaterial;
  projectorSpot?: THREE.SpotLight;
  projectorBounceLight?: THREE.PointLight;
  projectorBeamMesh?: THREE.Mesh;
  vaultAnteDoor?: SwingingDoor;
  soundButtonBeaconLight?: THREE.PointLight;
  soundButtonCapMat?: THREE.MeshBasicMaterial;
  secretSewerDoor?: SwingingDoor;
  sewerEmergencyLight?: THREE.PointLight;
  boilerValves?: Array<{ id: string; mesh: THREE.Object3D; currentRotX: number; targetRotX: number }>;
  obsHandSilhouette?: THREE.Group;
  secretLabBookshelf?: THREE.Group;
  secretLabBookshelfTargetZ?: number;
  secretLabBookshelfCollider?: AabbCollider;
  secretLabBookshelfOpen?: boolean;
  elevatorGateMesh?: THREE.Object3D;
  elevatorGateClosedPos?: THREE.Vector3;
  elevatorGateOpenPos?: THREE.Vector3;
  elevatorGateClosedScaleX?: number;
  elevatorGateOpenScaleX?: number;
  elevatorGateCollider?: AabbCollider;
  elevatorBulbLight?: THREE.PointLight;
  elevatorIndicatorMat?: THREE.MeshBasicMaterial;
  elevatorIndicatorCanvas?: HTMLCanvasElement;
  elevatorIndicatorCtx?: CanvasRenderingContext2D;
  elevatorIndicatorTex?: THREE.CanvasTexture;
  placedAtticLadder?: THREE.Object3D;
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
  valveProgress: number;
  escapeActive: boolean;
  cctvActivated?: boolean;
  soundOverloadDone?: boolean;
  directorsPass?: boolean;
}

export function buildStalkerEntity(): THREE.Group {
  const group = new THREE.Group();
  const darkCoat = new THREE.MeshStandardMaterial({
    color: 0x161616,
    roughness: 0.9,
    metalness: 0.05,
  });
  const paleSkin = new THREE.MeshStandardMaterial({
    color: 0x9b9b9b,
    roughness: 0.75,
    metalness: 0.02,
  });
  const voidBlack = new THREE.MeshBasicMaterial({ color: 0x020202 });

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.29, 0.36, 8), darkCoat);
  pelvis.position.y = 1.02;
  group.add(pelvis);

  const createCoatLeg = (side: -1 | 1): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.12, 1.04, 0);
    const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 1.02, 7), darkCoat);
    legMesh.position.y = -0.51;
    const footMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.24), darkCoat);
    footMesh.position.set(0, -0.99, 0.05);
    legPivot.add(legMesh, footMesh);
    return legPivot;
  };
  const leftLeg = createCoatLeg(-1);
  const rightLeg = createCoatLeg(1);
  group.add(leftLeg, rightLeg);

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 1.12, 0);
  group.add(torsoGroup);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.85, 8), darkCoat);
  torso.position.y = 0.36;
  torsoGroup.add(torso);

  const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.24), darkCoat);
  shoulders.position.y = 0.76;
  torsoGroup.add(shoulders);

  const createArm = (side: -1 | 1): THREE.Group => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.36, 0.74, 0.03);
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.65, 6), darkCoat);
    upperArm.position.set(0, -0.32, 0);
    upperArm.rotation.z = side * 0.06;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.028, 0.62, 6), paleSkin);
    forearm.position.set(side * 0.05, -0.88, 0.09);
    forearm.rotation.x = -0.22;
    armPivot.add(upperArm, forearm);
    return armPivot;
  };
  const leftArm = createArm(-1);
  const rightArm = createArm(1);
  torsoGroup.add(leftArm, rightArm);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.9, 0.04);
  headGroup.rotation.z = 0.19;

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.22, 6), paleSkin);
  neck.position.y = 0.06;
  headGroup.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), paleSkin);
  skull.scale.set(0.86, 1.24, 0.96);
  skull.position.y = 0.24;
  headGroup.add(skull);

  for (const side of [-1, 1]) {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 6), voidBlack);
    socket.position.set(side * 0.055, 0.26, 0.125);
    headGroup.add(socket);

    const glint = new THREE.Mesh(
      new THREE.SphereGeometry(0.009, 4, 4),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    glint.position.set(side * 0.055, 0.26, 0.155);
    headGroup.add(glint);
  }

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.08), voidBlack);
  jaw.position.set(0, 0.14, 0.11);
  headGroup.add(jaw);

  torsoGroup.add(headGroup);
  group.userData.torsoGroup = torsoGroup;
  group.userData.leftArm = leftArm;
  group.userData.rightArm = rightArm;
  group.userData.leftLeg = leftLeg;
  group.userData.rightLeg = rightLeg;
  group.userData.headGroup = headGroup;
  return group;
}

export function buildMutantEntity(): THREE.Group {
  const group = new THREE.Group();

  // Procedural 256x256 scarred skin texture: chemical necrosis blotches, lacerations & needle track clusters
  const skinCanvas = document.createElement('canvas');
  skinCanvas.width = 256;
  skinCanvas.height = 256;
  const sctx = skinCanvas.getContext('2d');
  if (sctx) {
    sctx.fillStyle = '#7c7874';
    sctx.fillRect(0, 0, 256, 256);

    // Mottled corpse-grey & sunken tissue noise
    for (let i = 0; i < 420; i++) {
      const rx = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const ry = (Math.sin(i * 78.233) * 19341.123) % 1;
      const x = Math.abs(rx) * 256;
      const y = Math.abs(ry) * 256;
      const r = 3 + (i % 11);
      sctx.fillStyle = i % 3 === 0 ? 'rgba(34, 30, 30, 0.22)' : 'rgba(176, 170, 162, 0.14)';
      sctx.beginPath();
      sctx.arc(x, y, r, 0, Math.PI * 2);
      sctx.fill();
    }

    // Irregular dark chemical necrosis lesions
    const lesions: Array<[number, number, number, number]> = [
      [48, 62, 22, 13],
      [148, 88, 28, 16],
      [196, 174, 24, 15],
      [82, 188, 26, 12],
      [118, 36, 18, 10],
    ];
    for (const [lx, ly, lrX, lrY] of lesions) {
      sctx.fillStyle = 'rgba(22, 18, 18, 0.72)';
      sctx.beginPath();
      sctx.ellipse(lx, ly, lrX, lrY, 0.4, 0, Math.PI * 2);
      sctx.fill();
      sctx.strokeStyle = 'rgba(196, 188, 180, 0.45)';
      sctx.lineWidth = 1.5;
      sctx.stroke();
    }

    // Clustered injection needle tracks & inflamed puncture bruises
    const trackClusters: Array<[number, number]> = [
      [64, 118],
      [182, 54],
      [130, 146],
      [42, 212],
      [210, 215],
    ];
    for (const [cx, cy] of trackClusters) {
      for (let n = 0; n < 7; n++) {
        const px = cx + ((n % 3) - 1) * 5 + (n % 2) * 2;
        const py = cy + Math.floor(n / 3) * 6;
        sctx.fillStyle = 'rgba(18, 16, 16, 0.85)';
        sctx.beginPath();
        sctx.arc(px, py, 2.2, 0, Math.PI * 2);
        sctx.fill();
        sctx.fillStyle = 'rgba(110, 102, 98, 0.42)';
        sctx.beginPath();
        sctx.arc(px, py, 4.2, 0, Math.PI * 2);
        sctx.fill();
      }
    }

    // Jagged surgical & claw scar lines
    sctx.strokeStyle = 'rgba(28, 24, 24, 0.78)';
    sctx.lineWidth = 2;
    for (let s = 0; s < 9; s++) {
      const sx = 20 + ((s * 53) % 210);
      const sy = 18 + ((s * 71) % 210);
      sctx.beginPath();
      sctx.moveTo(sx, sy);
      sctx.lineTo(sx + 16, sy + (s % 2 === 0 ? 14 : -12));
      sctx.stroke();
    }
  }

  const skinTex = new THREE.CanvasTexture(skinCanvas);
  skinTex.colorSpace = THREE.SRGBColorSpace;
  skinTex.wrapS = THREE.RepeatWrapping;
  skinTex.wrapT = THREE.RepeatWrapping;

  const necroticFlesh = new THREE.MeshStandardMaterial({
    color: 0x3b3838,
    map: skinTex,
    roughness: 0.28, // wet glistening necrotic lesions
    metalness: 0.06,
  });
  const paleScarSkin = new THREE.MeshStandardMaterial({
    color: 0xb2ada6,
    map: skinTex,
    roughness: 0.76, // dry stretched scar hide (>= 0.25 roughness delta vs necroticFlesh)
    metalness: 0.04,
  });
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xd8d3ca,
    roughness: 0.44,
    metalness: 0.05,
  });
  const voidBlack = new THREE.MeshBasicMaterial({ color: 0x030303 });
  const eyeGlintMat = new THREE.MeshBasicMaterial({ color: 0xf4f4f4 });

  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0, 0);
  group.add(bodyPivot);

  // Narrow wasted pelvis + uneven double-jointed splayed hind legs
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.set(0, 0.44, -0.24);
  bodyPivot.add(pelvisGroup);

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.34, 8), necroticFlesh);
  pelvis.position.set(0, -0.02, -0.04);
  pelvis.rotation.x = 0.72;
  pelvisGroup.add(pelvis);

  const createHindLeg = (side: -1 | 1, asymLen: number, asymSplay: number): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * (0.17 + asymSplay * 0.03), 0, -0.04);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.04, 0.42 * asymLen, 7), paleScarSkin);
    thigh.position.set(side * 0.03, -0.15, -0.11);
    thigh.rotation.x = -0.68;
    thigh.rotation.z = side * 0.14;
    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.048, 7, 7), necroticFlesh);
    kneeJoint.position.set(side * 0.05, -0.28, -0.23);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.024, 0.46 * asymLen, 7), necroticFlesh);
    shin.position.set(side * 0.04, -0.44, -0.1);
    shin.rotation.x = 0.56;
    const clawFoot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.045, 0.24), boneMat);
    clawFoot.position.set(side * 0.04, -0.58, 0.04);
    legPivot.add(thigh, kneeJoint, shin, clawFoot);
    return legPivot;
  };
  const leftLeg = createHindLeg(-1, 1.06, 1);
  const rightLeg = createHindLeg(1, 0.94, 0.4);
  pelvisGroup.add(leftLeg, rightLeg);

  // Elongated, sunken emaciated torso with arched dorsal spine & exposed ribcage
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.64, -0.02);
  torsoGroup.rotation.x = 0.82;
  bodyPivot.add(torsoGroup);

  const abdomen = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.44, 8), necroticFlesh);
  abdomen.position.set(0, 0.06, -0.02);
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.13, 0.52, 8), paleScarSkin);
  chest.position.set(0, 0.46, 0.03);
  chest.scale.set(1.04, 1.0, 0.72);
  torsoGroup.add(abdomen, chest);

  // Sunken sternal cavity & exposed curved bone ribs
  const sternalVoid = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.06), voidBlack);
  sternalVoid.position.set(0, 0.44, 0.15);
  torsoGroup.add(sternalVoid);

  for (let r = 0; r < 5; r++) {
    const ry = 0.28 + r * 0.085;
    for (const side of [-1, 1]) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.14 - r * 0.008, 0.015, 5, 10, Math.PI * 0.72), boneMat);
      rib.position.set(side * 0.03, ry, 0.03);
      rib.rotation.x = Math.PI / 2;
      rib.rotation.z = side === 1 ? -0.35 : Math.PI + 0.35;
      torsoGroup.add(rib);
    }
  }

  // Protruding jagged spinal vertebrae running down the arched back
  const spineSegments: THREE.Mesh[] = [];
  for (let v = 0; v < 7; v++) {
    const vert = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.11, 5), boneMat);
    vert.position.set(0, 0.02 + v * 0.115, -0.14 - Math.sin((v / 6) * Math.PI) * 0.03);
    vert.rotation.x = -Math.PI / 2 - 0.18;
    torsoGroup.add(vert);
    spineSegments.push(vert);
  }

  // Uneven elongated crawling arms (left arm hyper-elongated dragging reach; right arm shorter gnarled brace)
  const createArm = (side: -1 | 1, reachScale: number, twistOffset: number): THREE.Group => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * (side === -1 ? 0.25 : 0.22), 0.63, 0.04);

    const shoulderKnot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 7, 7), necroticFlesh);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.032, 0.62 * reachScale, 7), paleScarSkin);
    upper.position.set(side * 0.02, -0.29 * reachScale, 0.04);
    upper.rotation.z = twistOffset * 0.12;

    const elbowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), boneMat);
    elbowKnot.position.set(side * 0.04, -0.58 * reachScale, 0.07);

    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.021, 0.72 * reachScale, 7), necroticFlesh);
    fore.position.set(side * 0.03, -0.88 * reachScale, 0.22 * reachScale);
    fore.rotation.x = -0.48;

    armPivot.add(shoulderKnot, upper, elbowKnot, fore);

    // 3 splayed elongated bone talons
    for (let t = -1; t <= 1; t++) {
      const talon = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.24 * reachScale, 5), boneMat);
      talon.position.set(side * 0.03 + t * 0.032, -1.24 * reachScale, 0.38 * reachScale);
      talon.rotation.x = Math.PI * 0.72;
      talon.rotation.z = -t * 0.16;
      armPivot.add(talon);
    }

    return armPivot;
  };
  const leftArm = createArm(-1, 1.14, -1);
  const rightArm = createArm(1, 0.94, 1);
  torsoGroup.add(leftArm, rightArm);

  // Distorted gaunt skull, sunken asymmetric eye sockets & unhinged jagged jaw
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.78, 0.15);
  headGroup.rotation.x = -0.62;

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, 0.2, 7), necroticFlesh);
  neck.position.set(0, -0.02, -0.04);
  neck.rotation.x = 0.28;
  headGroup.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.155, 11, 10), paleScarSkin);
  skull.scale.set(0.84, 1.32, 1.12);
  skull.position.set(0, 0.14, 0.02);
  headGroup.add(skull);

  // Sunken asymmetrical eye sockets + pale pinpoint tapetum glints
  for (const side of [-1, 1]) {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(side === -1 ? 0.042 : 0.035, 6, 6), voidBlack);
    socket.position.set(side * 0.056, side === -1 ? 0.17 : 0.155, 0.135);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.011, 5, 5), eyeGlintMat);
    glint.position.set(side * 0.056, side === -1 ? 0.17 : 0.155, 0.168);
    headGroup.add(socket, glint);
  }

  // Hinged jaw group for raspy breathing & death shriek animation
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, 0.04, 0.06);
  const jawCavity = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.11, 0.09), voidBlack);
  jawCavity.position.set(0, -0.04, 0.05);
  const lowerMandible = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.045, 0.12), paleScarSkin);
  lowerMandible.position.set(0, -0.095, 0.06);
  jawGroup.add(jawCavity, lowerMandible);
  for (let tooth = -2; tooth <= 2; tooth++) {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.03, 4), boneMat);
    fang.position.set(tooth * 0.018, -0.068, 0.11);
    jawGroup.add(fang);
  }
  headGroup.add(jawGroup);

  torsoGroup.add(headGroup);

  group.userData.bodyPivot = bodyPivot;
  group.userData.pelvisGroup = pelvisGroup;
  group.userData.leftLeg = leftLeg;
  group.userData.rightLeg = rightLeg;
  group.userData.torsoGroup = torsoGroup;
  group.userData.headGroup = headGroup;
  group.userData.leftArm = leftArm;
  group.userData.rightArm = rightArm;
  group.userData.jawMesh = jawGroup;
  group.userData.spineSegments = spineSegments;
  // Elongated emaciated frame — low and sinuous when crawling, unsettlingly stretched when upright
  group.scale.setScalar(1.38);
  return group;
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
  const lockers: HidingLocker[] = [];
  const nvMarks: THREE.Mesh[] = [];
  const flickerLights: FlickerLight[] = [];
  const lightSwitches: LightSwitch[] = [];
  const displaceableProps: THREE.Object3D[] = [];
  const crtScreens: THREE.Mesh[] = [];
  let crtScreenMat: THREE.MeshBasicMaterial | undefined;
  let projectionScreenMat: THREE.MeshBasicMaterial | undefined;
  let projectorSpot: THREE.SpotLight | undefined;
  let projectorBounceLight: THREE.PointLight | undefined;
  let projectorBeamMesh: THREE.Mesh | undefined;
  let vaultAnteDoor: SwingingDoor | undefined;
  let soundButtonBeaconLight: THREE.PointLight | undefined;
  let soundButtonCapMat: THREE.MeshBasicMaterial | undefined;
  let secretSewerDoor: SwingingDoor | undefined;
  let sewerEmergencyLight: THREE.PointLight | undefined;
  const surfaceZones: BuiltZone['surfaceZones'] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Shared 1980s institutional color PBR materials
  const matPlaster = track(
    new THREE.MeshStandardMaterial({ map: textures.plasterWall, roughness: 0.92, metalness: 0.02 })
  );
  const matTileWall = track(
    new THREE.MeshStandardMaterial({ map: textures.hydroTile, roughness: 0.42, metalness: 0.08 })
  );
  const matLinoleum = track(
    new THREE.MeshStandardMaterial({ map: textures.linoleumFloor, roughness: 0.52, metalness: 0.05 })
  );
  const matConcrete = track(
    new THREE.MeshStandardMaterial({ map: textures.concreteFloor, roughness: 0.88, metalness: 0.04 })
  );
  const matMetal = track(
    new THREE.MeshStandardMaterial({ map: textures.rustedMetal, roughness: 0.62, metalness: 0.34 })
  );
  const matDarkMetal = track(
    new THREE.MeshStandardMaterial({ color: 0x2c3338, roughness: 0.56, metalness: 0.38 })
  );
  const matRustedIron = track(
    new THREE.MeshStandardMaterial({ color: 0x523428, roughness: 0.86, metalness: 0.55 })
  );
  const matTorchAlloy = track(
    new THREE.MeshStandardMaterial({ color: 0x6f7982, roughness: 0.34, metalness: 0.78 })
  );
  const matBrass = track(
    new THREE.MeshStandardMaterial({ color: 0xb98d44, roughness: 0.42, metalness: 0.65 })
  );
  const matWood = track(
    new THREE.MeshStandardMaterial({ map: textures.darkWood, roughness: 0.82, metalness: 0.04 })
  );
  const matGravel = track(
    new THREE.MeshStandardMaterial({ map: textures.gravelGround, roughness: 0.96, metalness: 0.0 })
  );
  const matCeilingAcoustic = track(
    new THREE.MeshStandardMaterial({
      map: textures.ceilingAcousticTile,
      color: 0xc2bfb2,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const matCeilingConcrete = track(
    new THREE.MeshStandardMaterial({
      map: textures.ceilingConcreteSlab,
      color: 0x899092,
      roughness: 0.94,
      metalness: 0.03,
    })
  );
  const matCeilingWood = track(
    new THREE.MeshStandardMaterial({
      map: textures.ceilingWoodPlank,
      color: 0x9b846b,
      roughness: 0.9,
      metalness: 0.03,
    })
  );
  const matCeiling =
    zoneId === 'reception' || zoneId === 'infirmary' || zoneId === 'second_floor'
      ? matCeilingAcoustic
      : zoneId === 'attic'
        ? matCeilingWood
        : matCeilingConcrete;
  const matDoorGlass = track(
    new THREE.MeshStandardMaterial({
      color: 0x122229,
      roughness: 0.16,
      metalness: 0.42,
    })
  );
  const matPaper = track(
    new THREE.MeshStandardMaterial({ map: textures.paperSheet, roughness: 0.85, metalness: 0.0 })
  );
  const matTapeLabel = track(
    new THREE.MeshStandardMaterial({ color: 0xdfd8c6, roughness: 0.72, metalness: 0.04 })
  );
  const matBulbOn = track(new THREE.MeshBasicMaterial({ color: 0xfff3da }));

  // World-metric UV tile span (in meters per full canvas repeat) to eliminate UV stretching
  const worldUvScale = new Map<THREE.Material, [number, number]>([
    [matPlaster, [3.4, 3.6]],
    [matTileWall, [2.2, 2.2]],
    [matLinoleum, [2.4, 2.4]],
    [matConcrete, [2.8, 2.8]],
    [matWood, [2.2, 2.2]],
    [matMetal, [2.2, 2.2]],
    [matGravel, [4.2, 4.2]],
    [matCeilingAcoustic, [2.4, 2.4]],
    [matCeilingConcrete, [2.8, 2.8]],
    [matCeilingWood, [2.4, 2.4]],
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
    mat: THREE.Material
  ) => {
    const span = worldUvScale.get(mat);
    if (!span) return;
    const [rx, ry] = getTexRepeat(mat);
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
      uv.setXY(i, uv.getX(i) * (faceW / (span[0] * rx)), uv.getY(i) * (faceH / (span[1] * ry)));
    }
    uv.needsUpdate = true;
  };

  const addWall = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    height = 3.6,
    mat: THREE.Material = matPlaster,
    addCollider = true,
    colliderId?: string
  ): THREE.Mesh => {
    const dx = Math.abs(x2 - x1);
    const dz = Math.abs(z2 - z1);
    const isEW = dx >= dz;
    // Slight deterministic axis delta prevents coplanar Z-fighting at corners and T-junctions
    const meshW = Math.max(isEW ? 0.18 : 0.176, dx);
    const meshD = Math.max(isEW ? 0.184 : 0.18, dz);
    const meshH = isEW ? height + 0.002 : height - 0.002;
    const colW = Math.max(0.18, dx);
    const colD = Math.max(0.18, dz);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const geo = track(new THREE.BoxGeometry(meshW, meshH, meshD));
    applyBoxWorldUvs(geo, meshW, meshH, meshD, mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, meshH / 2, cz);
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
    doorTop = 2.65,
    ceilY = 3.6,
    mat: THREE.Material = matPlaster
  ) => {
    const h = Math.max(0.2, ceilY - doorTop - 0.004);
    const w = Math.max(0.188, Math.abs(x2 - x1));
    const d = Math.max(0.188, Math.abs(z2 - z1));
    const geo = track(new THREE.BoxGeometry(w, h, d));
    applyBoxWorldUvs(geo, w, h, d, mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((x1 + x2) / 2, doorTop + h / 2, (z1 + z2) / 2);
    root.add(mesh);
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
      const cMat = ceilingMatOverride ?? matCeiling;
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
    speed = 3.5,
    withFixture = true,
    options?: {
      circuitId?: string;
      initialOn?: boolean;
      caged?: boolean;
      color?: number;
      steady?: boolean;
      decay?: number;
      roomBounds?: RoomLightBounds[];
    }
  ) => {
    const initialOn = options?.initialOn ?? true;
    const light = new THREE.PointLight(
      options?.color ?? 0xffffff,
      initialOn ? intensity : 0,
      distance,
      options?.decay ?? 1.8
    );
    light.position.set(x, y, z);
    root.add(light);

    let bulbMesh: THREE.Mesh | undefined;
    if (withFixture) {
      const fixture = new THREE.Group();
      fixture.position.set(x, y + 0.14, z);
      const bulbMat = track(
        new THREE.MeshBasicMaterial({ color: initialOn ? 0xf4f4f4 : 0x161616 })
      );
      if (options?.caged) {
        const stem = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6)),
          matDarkMetal
        );
        stem.position.y = 0.08;
        const hood = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.18, 0.28, 0.1, 10)),
          matDarkMetal
        );
        hood.position.y = -0.02;
        bulbMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 10, 8)), bulbMat);
        bulbMesh.position.y = -0.1;
        const cage = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.17, 0.14, 0.22, 8, 1, true)),
          track(new THREE.MeshBasicMaterial({ color: 0x3f3f3f, wireframe: true }))
        );
        cage.position.y = -0.12;
        fixture.add(stem, hood, bulbMesh, cage);
      } else {
        const housing = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.08, 0.2)), matDarkMetal);
        bulbMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.04, 0.08)), bulbMat);
        bulbMesh.position.y = -0.05;
        fixture.add(housing, bulbMesh);
      }
      root.add(fixture);
    }

    flickerLights.push({
      light,
      bulbMesh,
      baseIntensity: intensity,
      speed,
      phase: Math.random() * Math.PI * 2,
      active: initialOn,
      circuitId: options?.circuitId,
      steady: options?.steady,
      roomBounds: options?.roomBounds,
    });
  };

  const addWallLightSwitch = (
    id: string,
    circuitId: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    label: string,
    requiresBreakerId?: string
  ): boolean => {
    const breakerReady = !requiresBreakerId || state.solvedPuzzles.has(requiresBreakerId);
    const isOn = Boolean(state.activeLightSwitches?.has(circuitId)) && breakerReady;

    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    const conduit = new THREE.Mesh(track(new THREE.BoxGeometry(0.032, 2.25, 0.032)), matDarkMetal);
    conduit.position.set(0, 1.22, -0.01);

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
      new THREE.MeshBasicMaterial({ color: isOn ? 0xf2f2f2 : 0x2e2e2e })
    );
    const indicator = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.024, 0.02)), indicatorMat);
    indicator.position.set(0, 0.085, 0.048);

    g.add(conduit, plate, trim, leverPivot, indicator);
    root.add(g);

    const subLabel = !breakerReady
      ? 'No Power — Fix St. Jude Ward Breaker Box'
      : isOn
        ? 'Turn Lights OFF'
        : 'Turn Lights ON';

    const interactable = registerInteractable(
      id,
      'light_switch',
      label,
      g,
      new THREE.Vector3(x, y, z),
      [0.58, 0.72, 0.58],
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
      interactable,
      worldPos: new THREE.Vector3(x, y, z),
    });

    return isOn;
  };

  const addNvMark = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    lines: string[],
    w = 1.6,
    h = 0.8
  ) => {
    const tex = track(createNightVisionWallMark(lines));
    const mat = track(
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const mesh = new THREE.Mesh(track(new THREE.PlaneGeometry(w, h)), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    mesh.visible = false;
    root.add(mesh);
    nvMarks.push(mesh);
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

  // Reusable recessed two-panel door leaf assembly (zero coplanar Z-fighting)
  const buildDoorLeaf = (
    leafW: number,
    mat: THREE.Material,
    options?: {
      hasViewport?: boolean;
      astragal?: boolean;
      isDouble?: boolean;
    }
  ): THREE.Group => {
    const leaf = new THREE.Group();
    const isDouble = Boolean(options?.isDouble);
    const startX = 0.03;
    const endX = leafW - (isDouble ? 0.008 : 0.03);
    const actualW = Math.max(0.45, endX - startX);
    const midX = (startX + endX) / 2;
    const stileW = Math.min(0.11, actualW * 0.14);
    const innerW = Math.max(0.2, actualW - stileW * 2);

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

    // 1. Recessed inner core backing (z = 0.062)
    addPart(actualW - 0.06, 2.52, 0.062, midX, 1.30, 0, mat);

    // 2. Stile & Rail outer frame (z = 0.098, proud by 18mm per side)
    addPart(stileW, 2.58, 0.098, startX + stileW / 2, 1.30, 0, mat);
    addPart(stileW, 2.58, 0.098, endX - stileW / 2, 1.30, 0, mat);
    addPart(innerW, 0.28, 0.098, midX, 0.15, 0, mat); // Bottom rail
    addPart(innerW, 0.22, 0.098, midX, 1.15, 0, mat); // Lock/mid rail
    addPart(innerW, 0.22, 0.098, midX, 2.48, 0, mat); // Top rail

    // 3. Lower recessed beveled panel insert (z = 0.078)
    addPart(Math.max(0.14, innerW - 0.07), 0.67, 0.078, midX, 0.665, 0, mat);

    // 4. Upper recessed panel insert or framed wired observation viewport
    if (options?.hasViewport) {
      const vpW = Math.min(0.36, Math.max(0.24, innerW * 0.56));
      const vpH = 0.48;
      const vpY = 1.84;
      // Lower half of upper panel cavity below glass bezel
      addPart(Math.max(0.14, innerW - 0.07), 0.26, 0.078, midX, 1.41, 0, mat);
      // Recessed dark glass pane + slender steel wire mesh bars
      addPart(vpW - 0.05, vpH - 0.05, 0.068, midX, vpY, 0, matDoorGlass);
      addPart(0.012, vpH - 0.05, 0.074, midX, vpY, 0, matDarkMetal);
      addPart(vpW - 0.05, 0.012, 0.074, midX, vpY, 0, matDarkMetal);
      // 4-piece proud viewport bezel frame (z = 0.104)
      const rim = 0.032;
      addPart(vpW, rim, 0.104, midX, vpY + vpH / 2 - rim / 2, 0, matDarkMetal);
      addPart(vpW, rim, 0.104, midX, vpY - vpH / 2 + rim / 2, 0, matDarkMetal);
      addPart(rim, vpH - rim * 2, 0.104, midX - vpW / 2 + rim / 2, vpY, 0, matDarkMetal);
      addPart(rim, vpH - rim * 2, 0.104, midX + vpW / 2 - rim / 2, vpY, 0, matDarkMetal);
    } else {
      addPart(Math.max(0.14, innerW - 0.07), 1.03, 0.078, midX, 1.815, 0, mat);
    }

    // 5. Bottom kick plate, top edge cap, escutcheon & dual-sided lever handle
    addPart(actualW - 0.05, 0.23, 0.104, midX, 0.125, 0, matDarkMetal);
    addPart(actualW - 0.01, 0.045, 0.104, midX, 2.58, 0, matDarkMetal);
    addPart(0.05, 0.21, 0.112, endX - 0.1, 1.12, 0, matDarkMetal);
    addPart(0.13, 0.034, 0.185, endX - 0.13, 1.12, 0, matTapeLabel);

    // 6. Central astragal meeting strip for double-leaf doors
    if (options?.astragal) {
      addPart(0.044, 2.58, 0.112, endX + 0.004, 1.30, 0, matDarkMetal);
    }

    return leaf;
  };

  // Physical hinged swinging door (supports single-leaf and symmetric double-leaf wing doors)
  const addSwingingDoor = (
    id: string,
    cx: number,
    cz: number,
    width: number,
    axis: 'x' | 'z',
    label: string,
    options?: {
      locked?: boolean;
      requiredItem?: string;
      mat?: THREE.Material;
      startOpen?: boolean;
      hasViewport?: boolean;
      barred?: boolean;
      ceilY?: number;
      doubleLeaf?: boolean;
    }
  ) => {
    const locked = Boolean(options?.locked && !state.unlockedDoors.has(id));
    const startOpen = Boolean(options?.startOpen && !locked);
    const mat = options?.mat ?? matWood;
    const doubleLeaf = options?.doubleLeaf ?? (width >= 2.15 && !options?.barred);
    // Note: panel extends along +X from pivot. At angle=0, -PI/2 maps +X to +Z so it spans [cz-w/2, cz+w/2].
    const baseRotY = axis === 'x' ? 0 : -Math.PI / 2;
    const secondBaseRotY = baseRotY + Math.PI;

    if (axis === 'x') {
      addDoorLintel(cx - width / 2, cz, cx + width / 2, cz, 2.62, options?.ceilY ?? 3.6);
      for (const side of [-1, 1]) {
        const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 2.64, 0.22)), matDarkMetal);
        jamb.position.set(cx + side * (width / 2 - 0.04), 1.32, cz);
        root.add(jamb);
      }
    } else {
      addDoorLintel(cx, cz - width / 2, cx, cz + width / 2, 2.62, options?.ceilY ?? 3.6);
      for (const side of [-1, 1]) {
        const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 2.64, 0.1)), matDarkMetal);
        jamb.position.set(cx, 1.32, cz + side * (width / 2 - 0.04));
        root.add(jamb);
      }
    }

    const pivot = new THREE.Group();
    if (axis === 'x') {
      pivot.position.set(cx - width / 2, 0, cz);
    } else {
      pivot.position.set(cx, 0, cz - width / 2);
    }
    const initAngle = startOpen ? 1.48 : 0;
    pivot.rotation.y = baseRotY + initAngle;

    let secondPivot: THREE.Group | undefined;

    if (options?.barred) {
      // Open steel-barred prison cell gate (allows seeing & shining lamp light straight through)
      const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(width - 0.04, 0.1, 0.09)), matDarkMetal);
      topBar.position.set(width / 2, 2.53, 0);
      const midBar = new THREE.Mesh(track(new THREE.BoxGeometry(width - 0.04, 0.07, 0.08)), matDarkMetal);
      midBar.position.set(width / 2, 1.24, 0);
      const botBar = new THREE.Mesh(track(new THREE.BoxGeometry(width - 0.04, 0.14, 0.09)), matDarkMetal);
      botBar.position.set(width / 2, 0.09, 0);
      const hingeStile = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 2.56, 0.09)), matDarkMetal);
      hingeStile.position.set(0.05, 1.28, 0);
      const latchStile = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 2.56, 0.09)), matDarkMetal);
      latchStile.position.set(width - 0.07, 1.28, 0);
      const lockPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.28, 0.13)), matMetal);
      lockPlate.position.set(width - 0.14, 1.18, 0);
      pivot.add(topBar, midBar, botBar, hingeStile, latchStile, lockPlate);

      const barCount = Math.max(4, Math.floor((width - 0.25) / 0.22));
      for (let i = 1; i <= barCount; i++) {
        const bx = 0.08 + (i / (barCount + 1)) * (width - 0.18);
        const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 2.48, 6)), matMetal);
        bar.position.set(bx, 1.29, 0);
        pivot.add(bar);
      }
    } else if (doubleLeaf) {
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
        secondPivot.position.set(cx + width / 2, 0, cz);
      } else {
        secondPivot.position.set(cx, 0, cz + width / 2);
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

    const hitBoxSize: [number, number, number] =
      axis === 'x' ? [width * 0.9, 2.4, 0.65] : [0.65, 2.4, width * 0.9];

    const sub = locked
      ? options?.requiredItem === 'item_brass_key'
        ? state.inventoryItems.has('item_brass_key')
          ? 'Unlock with Brass Wing Key'
          : 'Locked (Requires Brass Key)'
        : options?.requiredItem === 'item_yard_key'
          ? state.inventoryItems.has('item_yard_key')
            ? 'Unlock with Detention Cage Key'
            : 'Locked (Requires Cell P-05 Key)'
          : 'Locked'
      : startOpen
        ? 'Close Door'
        : 'Open Door';

    const interactable = registerInteractable(
      id,
      'swing_door',
      locked ? `${label} [Locked]` : label,
      pivot,
      new THREE.Vector3(cx, 1.3, cz),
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
      requiredItem: options?.requiredItem,
      collider,
      interactable,
      worldPos: new THREE.Vector3(cx, 1.3, cz),
    });
  };

  // Interactive Steel Hiding Locker (composite 6-part prop)
  const addHidingLocker = (id: string, x: number, z: number, rotY: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const backPanel = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 2.18, 0.06)), matDarkMetal);
    backPanel.position.set(0, 1.09, -0.39);
    const sideL = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.18, 0.82)), matMetal);
    sideL.position.set(-0.43, 1.09, 0);
    const sideR = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.18, 0.82)), matMetal);
    sideR.position.set(0.43, 1.09, 0);
    const topCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.08, 0.84)), matDarkMetal);
    topCap.position.set(0, 2.14, 0);

    // Hinged slatted locker door
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.42, 0, 0.4);
    const doorFace = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 2.1, 0.05)), matMetal);
    doorFace.position.set(0.42, 1.05, 0);
    const louvers = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.32, 0.07)), matDarkMetal);
    louvers.position.set(0.42, 1.62, 0);
    const handle = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.16, 0.08)), matTapeLabel);
    handle.position.set(0.74, 1.12, 0.03);
    doorPivot.add(doorFace, louvers, handle);

    g.add(backPanel, sideL, sideR, topCap, doorPivot);
    root.add(g);

    const collider: AabbCollider = {
      minX: x - 0.5,
      maxX: x + 0.5,
      minZ: z - 0.5,
      maxZ: z + 0.5,
      id: `col_${id}`,
      active: true,
    };
    colliders.push(collider);

    const forward = new THREE.Vector3(Math.sin(rotY), 0, Math.cos(rotY));
    const insidePos = new THREE.Vector3(x, 1.62, z);
    const outsidePos = new THREE.Vector3(
      x + forward.x * 1.15,
      1.65,
      z + forward.z * 1.15
    );
    const lookYaw = Math.atan2(-forward.x, -forward.z);

    const interactable = registerInteractable(
      id,
      'locker',
      'Hide in Steel Locker',
      g,
      new THREE.Vector3(x + forward.x * 0.25, 1.2, z + forward.z * 0.25),
      [1.0, 2.1, 1.0],
      'Calms panic & breaks line of sight',
      id
    );

    lockers.push({
      id,
      doorPivot,
      doorCurrentAngle: 0,
      doorTargetAngle: 0,
      insidePos,
      outsidePos,
      lookYaw,
      collider,
      interactable,
    });
  };

  // Propped-open steel storage locker with shelf (non-occluding front so items inside remain cleanly inspectable)
  const addOpenStorageLocker = (x: number, z: number, rotY: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const backPanel = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 2.18, 0.06)), matDarkMetal);
    backPanel.position.set(0, 1.09, -0.39);
    const sideL = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.18, 0.82)), matMetal);
    sideL.position.set(-0.43, 1.09, 0);
    const sideR = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.18, 0.82)), matMetal);
    sideR.position.set(0.43, 1.09, 0);
    const topCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.08, 0.84)), matDarkMetal);
    topCap.position.set(0, 2.14, 0);
    const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.04, 0.74)), matDarkMetal);
    shelf.position.set(0, 0.92, -0.02);

    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.42, 0, 0.4);
    doorPivot.rotation.y = -2.05;
    const doorFace = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 2.1, 0.05)), matMetal);
    doorFace.position.set(0.42, 1.05, 0);
    const louvers = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.32, 0.07)), matDarkMetal);
    louvers.position.set(0.42, 1.62, 0);
    doorPivot.add(doorFace, louvers);

    g.add(backPanel, sideL, sideR, topCap, shelf, doorPivot);
    root.add(g);

    const halfW = Math.abs(Math.cos(rotY)) * 0.46 + Math.abs(Math.sin(rotY)) * 0.42;
    const halfD = Math.abs(Math.sin(rotY)) * 0.46 + Math.abs(Math.cos(rotY)) * 0.42;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  // Extra dense institutional props
  const addMedicalCabinet = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 1.85, 0.45)), matDarkMetal);
    body.position.y = 0.925;
    const glass = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.85, 0.04)), matPlaster);
    glass.position.set(0, 1.32, 0.22);
    const drawer = new THREE.Mesh(track(new THREE.BoxGeometry(0.94, 0.55, 0.04)), matMetal);
    drawer.position.set(0, 0.42, 0.22);
    g.add(body, glass, drawer);
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.56 + Math.abs(Math.sin(rotY)) * 0.25;
    const halfD = Math.abs(Math.sin(rotY)) * 0.56 + Math.abs(Math.cos(rotY)) * 0.25;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addIvStand = (x: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 6)), matDarkMetal);
    base.position.y = 0.03;
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 1.95, 6)), matMetal);
    pole.position.y = 1.0;
    const bag = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.22, 0.06)), matPaper);
    bag.position.set(0.12, 1.72, 0);
    g.add(base, pole, bag);
    root.add(g);
  };

  const addRadiator = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    for (let i = -3; i <= 3; i++) {
      const fin = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.68, 0.18)), matMetal);
      fin.position.set(i * 0.14, 0.38, 0);
      g.add(fin);
    }
    const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 6)), matDarkMetal);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 0.62;
    g.add(bar);
    root.add(g);
  };

  const addHangingChain = (x: number, yTop: number, z: number, len = 1.6) => {
    const g = new THREE.Group();
    g.position.set(x, yTop, z);
    const links = Math.max(4, Math.floor(len / 0.18));
    for (let i = 0; i < links; i++) {
      const link = new THREE.Mesh(track(new THREE.TorusGeometry(0.045, 0.014, 5, 8)), matDarkMetal);
      link.position.y = -i * 0.16 - 0.08;
      link.rotation.y = (i % 2) * (Math.PI / 2);
      g.add(link);
    }
    root.add(g);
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
      const pull = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.03, 0.03)), matTapeLabel);
      pull.position.set(0, 0.25 + d * 0.33, 0.335);
      g.add(drawer, pull);
    }
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.3 + Math.abs(Math.sin(rotY)) * 0.33;
    const halfD = Math.abs(Math.sin(rotY)) * 0.3 + Math.abs(Math.cos(rotY)) * 0.33;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addSupplyCrates = (x: number, z: number, rotY = 0, stacked = false) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.66, 0.78)), matWood);
    base.position.y = 0.33;
    const trim = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.08, 0.82)), matDarkMetal);
    trim.position.y = 0.62;
    g.add(base, trim);
    if (stacked) {
      const topBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.48, 0.54)), matWood);
      topBox.position.set(0.05, 0.9, -0.04);
      topBox.rotation.y = 0.24;
      g.add(topBox);
    }
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.45 + Math.abs(Math.sin(rotY)) * 0.42;
    const halfD = Math.abs(Math.sin(rotY)) * 0.45 + Math.abs(Math.cos(rotY)) * 0.42;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addGurney = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const deck = new THREE.Mesh(track(new THREE.BoxGeometry(0.78, 0.08, 1.92)), matMetal);
    deck.position.y = 0.72;
    const pad = new THREE.Mesh(track(new THREE.BoxGeometry(0.72, 0.1, 1.84)), matPlaster);
    pad.position.y = 0.8;
    const railL = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.24, 1.3)), matDarkMetal);
    railL.position.set(-0.39, 0.9, 0);
    const railR = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.24, 1.3)), matDarkMetal);
    railR.position.set(0.39, 0.9, 0);
    g.add(deck, pad, railL, railR);
    for (const sx of [-0.32, 0.32]) {
      for (const sz of [-0.82, 0.82]) {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 0.68, 6)), matDarkMetal);
        leg.position.set(sx, 0.36, sz);
        g.add(leg);
      }
    }
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.42 + Math.abs(Math.sin(rotY)) * 0.98;
    const halfD = Math.abs(Math.sin(rotY)) * 0.42 + Math.abs(Math.cos(rotY)) * 0.98;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addOverturnedChair = (x: number, z: number, rotY = 0, tipped = false) => {
    const g = new THREE.Group();
    g.position.set(x, tipped ? 0.24 : 0, z);
    g.rotation.y = rotY;
    if (tipped) {
      g.rotation.z = Math.PI / 2 - 0.14;
    }
    const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.05, 0.44)), matWood);
    seat.position.y = 0.45;
    const back = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.48, 0.05)), matWood);
    back.position.set(0, 0.72, -0.2);
    g.add(seat, back);
    for (const lx of [-0.19, 0.19]) {
      for (const lz of [-0.18, 0.18]) {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.44, 6)), matDarkMetal);
        leg.position.set(lx, 0.22, lz);
        g.add(leg);
      }
    }
    root.add(g);
    displaceableProps.push(g);
  };

  const addWallClipboardRack = (x: number, y: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const board = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 0.78, 0.04)), matWood);
    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(1.22, 0.85, 0.03)), matDarkMetal);
    frame.position.z = -0.022;
    const sheet1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.34, 0.015)), matPaper);
    sheet1.position.set(-0.28, 0.08, 0.03);
    sheet1.rotation.z = 0.08;
    const sheet2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.34, 0.015)), matPaper);
    sheet2.position.set(0.18, -0.04, 0.036);
    sheet2.rotation.z = -0.11;
    g.add(frame, board, sheet1, sheet2);
    root.add(g);
  };

  const addCeilingConduit = (x1: number, z1: number, x2: number, z2: number, y = 3.28) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.055, len, 7)), matDarkMetal);
    pipe.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    pipe.rotation.x = Math.PI / 2;
    pipe.rotation.z = -Math.atan2(dx, dz);
    root.add(pipe);
  };

  const addPrisonBarsSection = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    ceilY = 3.5
  ) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const rotY = Math.atan2(dz, dx);

    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    g.rotation.y = -rotY;

    // Low concrete sill + top transom header so bars remain open from y=0.52 to y=2.62
    const sill = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.52, 0.22)), matConcrete);
    sill.position.y = 0.26;
    const topWall = new THREE.Mesh(track(new THREE.BoxGeometry(len, Math.max(0.2, ceilY - 2.62), 0.22)), matConcrete);
    topWall.position.y = 2.62 + Math.max(0.2, ceilY - 2.62) / 2;
    const railLow = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.08, 0.12)), matDarkMetal);
    railLow.position.y = 0.56;
    const railMid = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.06, 0.1)), matDarkMetal);
    railMid.position.y = 1.56;
    const railTop = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.08, 0.12)), matDarkMetal);
    railTop.position.y = 2.58;
    g.add(sill, topWall, railLow, railMid, railTop);

    const barCount = Math.max(2, Math.floor(len / 0.25));
    for (let i = 0; i <= barCount; i++) {
      const bx = -len / 2 + (i / barCount) * len;
      const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 2.04, 6)), matMetal);
      bar.position.set(bx, 1.57, 0);
      g.add(bar);
    }
    root.add(g);

    const isMostlyX = Math.abs(dx) >= Math.abs(dz);
    colliders.push({
      minX: isMostlyX ? Math.min(x1, x2) : cx - 0.12,
      maxX: isMostlyX ? Math.max(x1, x2) : cx + 0.12,
      minZ: isMostlyX ? cz - 0.12 : Math.min(z1, z2),
      maxZ: isMostlyX ? cz + 0.12 : Math.max(z1, z2),
      active: true,
    });
  };

  const addPrisonBunk = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const lowerFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.07, 1.96)), matDarkMetal);
    lowerFrame.position.y = 0.44;
    const lowerMatt = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.11, 1.88)), matPlaster);
    lowerMatt.position.y = 0.52;
    const upperFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.07, 1.96)), matDarkMetal);
    upperFrame.position.y = 1.48;
    const upperMatt = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.1, 1.88)), matPlaster);
    upperMatt.position.y = 1.56;
    g.add(lowerFrame, lowerMatt, upperFrame, upperMatt);
    for (const sx of [-0.42, 0.42]) {
      for (const sz of [-0.94, 0.94]) {
        const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.035, 1.65, 6)), matDarkMetal);
        post.position.set(sx, 0.825, sz);
        g.add(post);
      }
    }
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.48 + Math.abs(Math.sin(rotY)) * 1.0;
    const halfD = Math.abs(Math.sin(rotY)) * 0.48 + Math.abs(Math.cos(rotY)) * 1.0;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addPrisonToiletSink = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const ped = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.42, 0.56)), matMetal);
    ped.position.set(0, 0.21, 0.08);
    const bowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.14, 0.08, 10)), matDarkMetal);
    bowl.position.set(0, 0.43, 0.14);
    const sinkBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.54, 0.3)), matMetal);
    sinkBack.position.set(0, 0.68, -0.14);
    const basin = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.06, 0.22)), matDarkMetal);
    basin.position.set(0, 0.96, -0.1);
    g.add(ped, bowl, sinkBack, basin);
    root.add(g);
    colliders.push({ minX: x - 0.34, maxX: x + 0.34, minZ: z - 0.34, maxZ: z + 0.34, active: true });
  };

  const addWallShackles = (x: number, y: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const plate = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.14, 0.04)), matDarkMetal);
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.055, 0.015, 6, 10)), matMetal);
    ring.position.z = 0.03;
    g.add(plate, ring);
    for (const sx of [-0.09, 0.09]) {
      for (let i = 0; i < 4; i++) {
        const link = new THREE.Mesh(track(new THREE.TorusGeometry(0.03, 0.01, 5, 8)), matDarkMetal);
        link.position.set(sx, -0.1 - i * 0.1, 0.04);
        link.rotation.y = (i % 2) * (Math.PI / 2);
        g.add(link);
      }
      const cuff = new THREE.Mesh(track(new THREE.TorusGeometry(0.052, 0.014, 5, 10)), matMetal);
      cuff.position.set(sx, -0.52, 0.05);
      cuff.rotation.x = Math.PI / 2;
      g.add(cuff);
    }
    root.add(g);
  };

  const addAtmosphericParticles = (
    count: number,
    spreadX: number,
    spreadZ: number,
    minY: number,
    maxY: number,
    size: number,
    opacity: number
  ): THREE.Points => {
    const geo = track(new THREE.BufferGeometry());
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * spreadX;
      pos[i * 3 + 1] = minY + Math.random() * (maxY - minY);
      pos[i * 3 + 2] = (Math.random() - 0.5) * spreadZ;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = track(
      new THREE.PointsMaterial({
        color: 0xd8d8d8,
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

  // Standard collectible builders
  const addNoteProp = (noteId: string, label: string, x: number, y: number, z: number, rotY = 0) => {
    if (state.collectedNotes.has(noteId)) return;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    const page1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.006, 0.31)), matPaper);
    page1.position.y = 0.003;
    const page2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.006, 0.29)), matPaper);
    page2.position.set(0.02, 0.011, -0.01);
    page2.rotation.y = 0.18;
    g.add(page1, page2);
    root.add(g);

    registerInteractable(
      noteId,
      'note',
      `Read ${label}`,
      g,
      new THREE.Vector3(x, y + 0.05, z),
      [0.48, 0.38, 0.48],
      'Clinical Record',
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
    const termA = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.025, 8)), matMetal);
    termA.position.set(-0.03, 0.11, 0);
    const termB = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.025, 8)), matMetal);
    termB.position.set(0.03, 0.11, 0);
    g.add(pack, cap, termA, termB);
    root.add(g);

    registerInteractable(
      id,
      'battery',
      'Collect NiCd Battery Cell',
      g,
      new THREE.Vector3(x, y + 0.08, z),
      [0.42, 0.42, 0.42],
      'Camcorder Power +1 Cell',
      id
    );
  };

  const addRevolverAmmoProp = (id: string, x: number, y: number, z: number) => {
    if (state.inventoryItems.has(id)) return;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const box = new THREE.Mesh(track(new THREE.BoxGeometry(0.15, 0.065, 0.1)), matWood);
    box.position.y = 0.0325;
    const band = new THREE.Mesh(track(new THREE.BoxGeometry(0.154, 0.024, 0.104)), matTapeLabel);
    band.position.y = 0.04;
    for (const cx of [-0.035, 0.035]) {
      for (const cz of [-0.02, 0.02]) {
        const rim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.011, 0.011, 0.014, 8)), matTapeLabel);
        rim.position.set(cx, 0.071, cz);
        g.add(rim);
      }
    }
    g.add(box, band);
    root.add(g);

    registerInteractable(
      id,
      'ammo',
      'Collect .38 Special Rounds (+2)',
      g,
      new THREE.Vector3(x, y + 0.06, z),
      [0.42, 0.4, 0.42],
      'Service Revolver Stun Ammo (+2)',
      id
    );
  };

  const addDeodorantProp = (id: string, x: number, y: number, z: number) => {
    if (state.inventoryItems.has(id)) return;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.032, 0.145, 10)), matMetal);
    body.position.y = 0.0725;
    const labelBand = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.0335, 0.0335, 0.075, 10)),
      matTapeLabel
    );
    labelBand.position.y = 0.078;
    const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.03, 0.032, 10)), matDarkMetal);
    cap.position.y = 0.16;
    const nozzle = new THREE.Mesh(track(new THREE.BoxGeometry(0.016, 0.014, 0.022)), matTapeLabel);
    nozzle.position.set(0, 0.168, 0.014);
    g.add(body, labelBand, cap, nozzle);
    root.add(g);

    registerInteractable(
      id,
      'deodorant',
      'Collect Aerosol Deodorant (+3 Sprays)',
      g,
      new THREE.Vector3(x, y + 0.09, z),
      [0.42, 0.44, 0.42],
      'Masks & Diverts Mutant Scent [C]',
      id
    );
  };

  const addDesk = (x: number, z: number, rotY = 0, addCol = true) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const top = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 0.08, 0.85)), matWood);
    top.position.y = 0.78;
    const legL = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.74, 0.78)), matDarkMetal);
    legL.position.set(-0.62, 0.37, 0);
    const legR = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.74, 0.78)), matDarkMetal);
    legR.position.set(0.62, 0.37, 0);
    const lampBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.1, 0.04, 10)), matMetal);
    lampBase.position.set(-0.55, 0.84, -0.18);
    const lampNeck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 6)), matMetal);
    lampNeck.position.set(-0.55, 1.0, -0.18);
    g.add(top, legL, legR, lampBase, lampNeck);
    root.add(g);
    if (addCol) {
      const halfW = Math.abs(Math.cos(rotY)) * 0.9 + Math.abs(Math.sin(rotY)) * 0.45;
      const halfD = Math.abs(Math.sin(rotY)) * 0.9 + Math.abs(Math.cos(rotY)) * 0.45;
      colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
    }
    return g;
  };

  const addWheelchair = (x: number, z: number, rotY = 0, displaceable = true) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.06, 0.52)), matDarkMetal);
    seat.position.y = 0.48;
    const back = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.56, 0.05)), matDarkMetal);
    back.position.set(0, 0.78, -0.24);
    for (const side of [-1, 1]) {
      const wheel = new THREE.Mesh(track(new THREE.TorusGeometry(0.32, 0.03, 8, 16)), matMetal);
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(side * 0.32, 0.34, -0.04);
      const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.04, 0.48)), matMetal);
      arm.position.set(side * 0.28, 0.68, 0);
      const frontWheel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 10)), matMetal);
      frontWheel.rotation.z = Math.PI / 2;
      frontWheel.position.set(side * 0.26, 0.08, 0.24);
      g.add(wheel, arm, frontWheel);
    }
    g.add(seat, back);
    root.add(g);
    if (displaceable) displaceableProps.push(g);
    return g;
  };

  const addCot = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.08, 2.0)), matMetal);
    frame.position.y = 0.42;
    const mattress = new THREE.Mesh(track(new THREE.BoxGeometry(0.88, 0.14, 1.9)), matPlaster);
    mattress.position.y = 0.52;
    const headRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.55, 0.06)), matMetal);
    headRail.position.set(0, 0.65, -0.98);
    for (const sx of [-0.42, 0.42]) {
      for (const sz of [-0.92, 0.92]) {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6)), matDarkMetal);
        leg.position.set(sx, 0.21, sz);
        g.add(leg);
      }
    }
    g.add(frame, mattress, headRail);
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.48 + Math.abs(Math.sin(rotY)) * 1.0;
    const halfD = Math.abs(Math.sin(rotY)) * 0.48 + Math.abs(Math.cos(rotY)) * 1.0;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
    return g;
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
    locked = false
  ) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const frameL = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 2.72, 0.24)), matDarkMetal);
    frameL.position.set(-0.94, 1.36, 0);
    const frameR = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 2.72, 0.24)), matDarkMetal);
    frameR.position.set(0.94, 1.36, 0);
    const header = new THREE.Mesh(track(new THREE.BoxGeometry(2.02, 0.16, 0.24)), matDarkMetal);
    header.position.set(0, 2.68, 0);

    const leftLeaf = buildDoorLeaf(0.87, mat, {
      hasViewport: true,
      astragal: true,
      isDouble: true,
    });
    leftLeaf.position.set(-0.87, 0, 0);

    const rightLeaf = buildDoorLeaf(0.87, mat, {
      hasViewport: true,
      astragal: false,
      isDouble: true,
    });
    rightLeaf.position.set(0.87, 0, 0);
    rightLeaf.rotation.y = Math.PI;

    g.add(frameL, frameR, header, leftLeaf, rightLeaf);
    root.add(g);

    registerInteractable(
      id,
      'door',
      locked ? `${label} [Locked]` : label,
      g,
      new THREE.Vector3(x, 1.3, z),
      [2.0, 2.7, 1.8],
      subLabel,
      targetZone
    );
  };

  let spawnPos = new THREE.Vector3(0, 1.65, 10);
  let spawnYaw = 0;
  let defaultSurface: FloorSurface = 'concrete';
  let fogDensity = 0.08;
  let ambientIntensity = 0.14;
  let waterMesh: THREE.Mesh | undefined;
  const extraWaterMeshes: THREE.Mesh[] = [];
  let waterUniforms: { uTime: { value: number } } | undefined;
  let windUniforms: { uTime: { value: number } } | undefined;
  let moonLight: THREE.DirectionalLight | undefined;
  const boilerValves: Array<{ id: string; mesh: THREE.Object3D; currentRotX: number; targetRotX: number }> = [];
  let obsHandSilhouette: THREE.Group | undefined;
  let secretLabBookshelf: THREE.Group | undefined;
  let secretLabBookshelfTargetZ: number | undefined;
  let secretLabBookshelfCollider: AabbCollider | undefined;
  let secretLabBookshelfOpen = false;
  let elevatorGateMesh: THREE.Object3D | undefined;
  let elevatorGateClosedPos: THREE.Vector3 | undefined;
  let elevatorGateOpenPos: THREE.Vector3 | undefined;
  let elevatorGateClosedScaleX: number | undefined;
  let elevatorGateOpenScaleX: number | undefined;
  let elevatorGateCollider: AabbCollider | undefined;
  let elevatorBulbLight: THREE.PointLight | undefined;
  let elevatorIndicatorMat: THREE.MeshBasicMaterial | undefined;
  let elevatorIndicatorCanvas: HTMLCanvasElement | undefined;
  let elevatorIndicatorCtx: CanvasRenderingContext2D | undefined;
  let elevatorIndicatorTex: THREE.CanvasTexture | undefined;
  let placedAtticLadder: THREE.Object3D | undefined;
  let particles: THREE.Points | undefined;
  let particleDriftY = -0.35;

  const drawElevatorIndicator = (
    ctx: CanvasRenderingContext2D,
    activeFloor: 1 | 2 | 'transit',
    locked: boolean
  ) => {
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
      return;
    }
    ctx.fillStyle = activeFloor === 1 ? '#f5e7b2' : '#404040';
    ctx.fillText('1F', 64, 42);
    ctx.fillStyle = activeFloor === 'transit' ? '#f5e7b2' : '#525252';
    ctx.fillText(activeFloor === 'transit' ? '▲▼' : '·', 128, 42);
    ctx.fillStyle = activeFloor === 2 ? '#f5e7b2' : '#404040';
    ctx.fillText('2F', 192, 42);
  };

  // Builds a 1950s hospital cage service elevator cab oriented so its open doorway faces +Z locally.
  const buildServiceElevatorCab = (opts: {
    id: string;
    x: number;
    z: number;
    rotY: number;
    currentFloor: 1 | 2;
    targetZone: ZoneId;
    label: string;
    subLabel: string;
    locked: boolean;
  }) => {
    const cabGroup = new THREE.Group();
    cabGroup.position.set(opts.x, 0, opts.z);
    cabGroup.rotation.y = opts.rotY;

    // Steel doorway pilasters & upper header frame
    for (const sx of [-1.02, 1.02]) {
      const stile = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 2.75, 0.24)), matDarkMetal);
      stile.position.set(sx, 1.375, 0);
      cabGroup.add(stile);
    }
    const headerBeam = new THREE.Mesh(track(new THREE.BoxGeometry(2.18, 0.26, 0.28)), matDarkMetal);
    headerBeam.position.set(0, 2.66, 0);
    cabGroup.add(headerBeam);

    // Engraved Floor Indicator Strip mounted above doorway header (visible both outside and inside)
    const indCanvas = document.createElement('canvas');
    indCanvas.width = 256;
    indCanvas.height = 80;
    const indCtx = indCanvas.getContext('2d');
    if (indCtx) {
      drawElevatorIndicator(indCtx, opts.currentFloor, opts.locked);
    }
    const indTex = track(new THREE.CanvasTexture(indCanvas));
    indTex.colorSpace = THREE.SRGBColorSpace;
    const indMat = track(
      new THREE.MeshBasicMaterial({
        map: indTex,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    const outerInd = new THREE.Mesh(track(new THREE.PlaneGeometry(0.92, 0.28)), indMat);
    outerInd.position.set(0, 2.66, 0.158);
    const innerInd = new THREE.Mesh(track(new THREE.PlaneGeometry(0.92, 0.28)), indMat);
    innerInd.position.set(0, 2.48, -2.12);
    cabGroup.add(outerInd, innerInd);

    elevatorIndicatorCanvas = indCanvas;
    elevatorIndicatorCtx = indCtx ?? undefined;
    elevatorIndicatorTex = indTex;
    elevatorIndicatorMat = indMat;

    // Cab Floor Checkered Iron Plate + Wainscoting Trim + Brass Handrails (raised clear of floor y=0)
    const floorPlate = new THREE.Mesh(track(new THREE.BoxGeometry(1.96, 0.036, 2.2)), matMetal);
    floorPlate.position.set(0, 0.03, -1.12);
    cabGroup.add(floorPlate);

    for (const side of [-1, 1] as const) {
      const wainscot = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 1.08, 2.16)), matWood);
      wainscot.position.set(side * 0.96, 0.56, -1.12);
      const rail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 1.95, 8)), matTapeLabel);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(side * 0.88, 0.96, -1.12);
      cabGroup.add(wainscot, rail);
    }
    const backWainscot = new THREE.Mesh(track(new THREE.BoxGeometry(1.94, 1.08, 0.06)), matWood);
    backWainscot.position.set(0, 0.56, -2.18);
    const backRail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 1.72, 8)), matTapeLabel);
    backRail.rotation.z = Math.PI / 2;
    backRail.position.set(0, 0.96, -2.1);
    cabGroup.add(backWainscot, backRail);

    // Interior Brass Floor Lever & Control Box (west wall inside cab)
    const ctrlBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.44, 0.28)), matMetal);
    ctrlBox.position.set(-0.92, 1.32, -0.78);
    const ctrlSlot = new THREE.Mesh(track(new THREE.BoxGeometry(0.02, 0.1, 0.06)), matDarkMetal);
    ctrlSlot.position.set(-0.87, 1.38, -0.74);
    const ctrlLever = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 6)), matTapeLabel);
    ctrlLever.rotation.z = 0.55;
    ctrlLever.position.set(-0.84, 1.24, -0.82);
    cabGroup.add(ctrlBox, ctrlSlot, ctrlLever);

    // Exterior Call-Button Plate beside doorway
    const callBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.34, 0.06)), matMetal);
    callBox.position.set(-1.24, 1.32, 0.06);
    const callBtn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 8)), matTapeLabel);
    callBtn.rotation.x = Math.PI / 2;
    callBtn.position.set(-1.24, 1.34, 0.095);
    const callLamp = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.05, 0.03, 0.02)),
      track(new THREE.MeshBasicMaterial({ color: opts.locked ? 0x6b2828 : 0xf2e6b6 }))
    );
    callLamp.position.set(-1.24, 1.43, 0.095);
    cabGroup.add(callBox, callBtn, callLamp);

    // Overhead Wire-Caged Cab Bulb
    const bulbMat = track(new THREE.MeshBasicMaterial({ color: 0xefe3c0 }));
    const bulbMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.09, 8, 8)), bulbMat);
    bulbMesh.position.set(0, 2.94, -1.12);
    const bulbCage = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 8, 1, true)),
      track(new THREE.MeshStandardMaterial({ color: 0x2c2c2c, wireframe: true }))
    );
    bulbCage.position.set(0, 2.92, -1.12);
    const cabLight = new THREE.PointLight(0xefe3c0, 2.2, 8.5, 1.4);
    cabLight.position.set(0, 2.82, -1.12);
    cabGroup.add(bulbMesh, bulbCage, cabLight);
    elevatorBulbLight = cabLight;

    // Accordion-Folding Iron Scissor Gate anchored at left inner jamb (local x = -0.95)
    // Compresses horizontally via scale.x (1.0 closed -> 0.14 open) neatly inside the doorway opening
    const gateGroup = new THREE.Group();
    const closedLocal = new THREE.Vector3(-0.95, 0, -0.05);
    const openLocal = new THREE.Vector3(-0.95, 0, -0.05);
    const closedScaleX = 1.0;
    const openScaleX = 0.14;
    gateGroup.position.copy(opts.locked ? closedLocal : openLocal);
    gateGroup.scale.x = opts.locked ? closedScaleX : openScaleX;

    const gateTopBar = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.07, 0.06)), matDarkMetal);
    gateTopBar.position.set(0.95, 2.48, 0);
    const gateBotBar = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.07, 0.06)), matDarkMetal);
    gateBotBar.position.set(0.95, 0.08, 0);
    gateGroup.add(gateTopBar, gateBotBar);

    for (let gi = 0; gi <= 8; gi++) {
      const picket = new THREE.Mesh(track(new THREE.BoxGeometry(0.032, 2.38, 0.036)), matMetal);
      picket.position.set(0.02 + gi * 0.2325, 1.28, 0);
      gateGroup.add(picket);
    }
    for (let bay = 0; bay < 4; bay++) {
      const gx = 0.2375 + bay * 0.475;
      for (const gy of [0.75, 1.8]) {
        const diagA = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.022, 0.02)), matDarkMetal);
        diagA.position.set(gx, gy, 0.012);
        diagA.rotation.z = 0.68;
        const diagB = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.022, 0.02)), matDarkMetal);
        diagB.position.set(gx, gy, -0.012);
        diagB.rotation.z = -0.68;
        gateGroup.add(diagA, diagB);
      }
    }
    cabGroup.add(gateGroup);
    root.add(cabGroup);

    elevatorGateMesh = gateGroup;
    elevatorGateClosedPos = closedLocal;
    elevatorGateOpenPos = openLocal;
    elevatorGateClosedScaleX = closedScaleX;
    elevatorGateOpenScaleX = openScaleX;

    // Gate threshold collider (only blocks when elevator is locked)
    const thresholdWorld = new THREE.Vector3(0, 1.25, 0)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), opts.rotY)
      .add(new THREE.Vector3(opts.x, 0, opts.z));
    const gateCol: AabbCollider = {
      minX: thresholdWorld.x - (Math.abs(Math.cos(opts.rotY)) > 0.5 ? 0.98 : 0.28),
      maxX: thresholdWorld.x + (Math.abs(Math.cos(opts.rotY)) > 0.5 ? 0.98 : 0.28),
      minZ: thresholdWorld.z - (Math.abs(Math.cos(opts.rotY)) > 0.5 ? 0.28 : 0.98),
      maxZ: thresholdWorld.z + (Math.abs(Math.cos(opts.rotY)) > 0.5 ? 0.28 : 0.98),
      id: opts.id,
      active: opts.locked,
    };
    colliders.push(gateCol);
    elevatorGateCollider = gateCol;

    // Spacious interaction volume covering both the lobby threshold and inside the cab
    const interCenter = new THREE.Vector3(0, 1.35, -0.75)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), opts.rotY)
      .add(new THREE.Vector3(opts.x, 0, opts.z));
    const hx = Math.abs(Math.cos(opts.rotY)) > 0.5 ? 2.1 : 2.5;
    const hz = Math.abs(Math.cos(opts.rotY)) > 0.5 ? 2.5 : 2.1;

    registerInteractable(
      opts.id,
      'door',
      opts.label,
      cabGroup,
      interCenter,
      [hx, 2.5, hz],
      opts.subLabel,
      opts.targetZone
    );
  };

  // -------------------------------------------------------------------------
  // ARCHITECTURAL ROOF HELPERS (Pitched Gable & Industrial Parapet)
  // -------------------------------------------------------------------------
  const addPitchedGableRoof = (opts: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    wallTopY: number;
    ridgeHeight: number;
    ridgeAxis: 'x' | 'z';
    overhang: number;
    roofMat: THREE.Material;
    gableMat: THREE.Material;
    trimMat: THREE.Material;
  }) => {
    const {
      minX,
      maxX,
      minZ,
      maxZ,
      wallTopY,
      ridgeHeight,
      ridgeAxis,
      overhang,
      roofMat,
      gableMat,
      trimMat,
    } = opts;
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const halfSpan = (ridgeAxis === 'x' ? d : w) / 2;
    const ridgeLen = (ridgeAxis === 'x' ? w : d) + overhang * 2;
    const theta = Math.atan2(ridgeHeight, halfSpan);
    const eaveDrop = overhang * (ridgeHeight / halfSpan);
    const slopeRun = halfSpan + overhang;
    const slopeLen = Math.hypot(slopeRun, ridgeHeight + eaveDrop);
    const yRidge = wallTopY + ridgeHeight;
    const yEave = wallTopY - eaveDrop;
    const yMid = (yRidge + yEave) / 2 + 0.04;

    // Solid extruded triangular gable end walls
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-halfSpan, 0);
    gableShape.lineTo(halfSpan, 0);
    gableShape.lineTo(0, ridgeHeight);
    gableShape.closePath();
    const gableGeo = track(
      new THREE.ExtrudeGeometry(gableShape, { depth: 0.22, bevelEnabled: false })
    );
    gableGeo.translate(0, 0, -0.11);

    if (ridgeAxis === 'x') {
      for (const gx of [minX + 0.09, maxX - 0.09]) {
        const gMesh = new THREE.Mesh(gableGeo, gableMat);
        gMesh.rotation.y = Math.PI / 2;
        gMesh.position.set(gx, wallTopY, cz);
        gMesh.castShadow = !isSoftwareGl;
        gMesh.receiveShadow = !isSoftwareGl;
        root.add(gMesh);
      }
      const slopeGeo = track(new THREE.BoxGeometry(ridgeLen, 0.12, slopeLen));
      const slopeN = new THREE.Mesh(slopeGeo, roofMat);
      slopeN.position.set(cx, yMid, cz - slopeRun / 2);
      slopeN.rotation.x = -theta;
      slopeN.castShadow = !isSoftwareGl;
      slopeN.receiveShadow = !isSoftwareGl;

      const slopeS = new THREE.Mesh(slopeGeo, roofMat);
      slopeS.position.set(cx, yMid, cz + slopeRun / 2);
      slopeS.rotation.x = theta;
      slopeS.castShadow = !isSoftwareGl;
      slopeS.receiveShadow = !isSoftwareGl;

      const ridgeCap = new THREE.Mesh(track(new THREE.BoxGeometry(ridgeLen + 0.08, 0.16, 0.26)), trimMat);
      ridgeCap.position.set(cx, yRidge + 0.04, cz);
      root.add(slopeN, slopeS, ridgeCap);

      for (const ez of [cz - slopeRun, cz + slopeRun]) {
        const fascia = new THREE.Mesh(track(new THREE.BoxGeometry(ridgeLen + 0.04, 0.14, 0.08)), trimMat);
        fascia.position.set(cx, yEave - 0.02, ez);
        root.add(fascia);
      }
    } else {
      for (const gz of [minZ + 0.09, maxZ - 0.09]) {
        const gMesh = new THREE.Mesh(gableGeo, gableMat);
        gMesh.position.set(cx, wallTopY, gz);
        gMesh.castShadow = !isSoftwareGl;
        gMesh.receiveShadow = !isSoftwareGl;
        root.add(gMesh);
      }
      const slopeGeo = track(new THREE.BoxGeometry(slopeLen, 0.12, ridgeLen));
      const slopeW = new THREE.Mesh(slopeGeo, roofMat);
      slopeW.position.set(cx - slopeRun / 2, yMid, cz);
      slopeW.rotation.z = theta;
      slopeW.castShadow = !isSoftwareGl;
      slopeW.receiveShadow = !isSoftwareGl;

      const slopeE = new THREE.Mesh(slopeGeo, roofMat);
      slopeE.position.set(cx + slopeRun / 2, yMid, cz);
      slopeE.rotation.z = -theta;
      slopeE.castShadow = !isSoftwareGl;
      slopeE.receiveShadow = !isSoftwareGl;

      const ridgeCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.16, ridgeLen + 0.08)), trimMat);
      ridgeCap.position.set(cx, yRidge + 0.04, cz);
      root.add(slopeW, slopeE, ridgeCap);

      for (const ex of [cx - slopeRun, cx + slopeRun]) {
        const fascia = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.14, ridgeLen + 0.04)), trimMat);
        fascia.position.set(ex, yEave - 0.02, cz);
        root.add(fascia);
      }
    }
  };

  const addParapetRoof = (opts: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    wallTopY: number;
    parapetHeight?: number;
    roofMat: THREE.Material;
    copingMat: THREE.Material;
    withMechanicalVents?: boolean;
  }) => {
    const {
      minX,
      maxX,
      minZ,
      maxZ,
      wallTopY,
      parapetHeight = 0.56,
      roofMat,
      copingMat,
      withMechanicalVents = false,
    } = opts;
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;

    // Exterior waterproof concrete roof deck above ceilingY
    const roofDeck = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.24, 0.16, d + 0.24)), roofMat);
    roofDeck.position.set(cx, wallTopY + 0.08, cz);
    roofDeck.receiveShadow = !isSoftwareGl;
    roofDeck.castShadow = !isSoftwareGl;
    root.add(roofDeck);

    // Raised perimeter parapet walls + dark steel coping caps
    const pThick = 0.24;
    const pY = wallTopY + 0.16 + parapetHeight / 2;
    const cY = wallTopY + 0.16 + parapetHeight + 0.04;
    const pNorth = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.24, parapetHeight, pThick)), roofMat);
    pNorth.position.set(cx, pY, minZ);
    const pSouth = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.24, parapetHeight, pThick)), roofMat);
    pSouth.position.set(cx, pY, maxZ);
    const pWest = new THREE.Mesh(track(new THREE.BoxGeometry(pThick, parapetHeight, d - 0.12)), roofMat);
    pWest.position.set(minX, pY, cz);
    const pEast = new THREE.Mesh(track(new THREE.BoxGeometry(pThick, parapetHeight, d - 0.12)), roofMat);
    pEast.position.set(maxX, pY, cz);

    const cNorth = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.32, 0.08, pThick + 0.08)), copingMat);
    cNorth.position.set(cx, cY, minZ);
    const cSouth = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.32, 0.08, pThick + 0.08)), copingMat);
    cSouth.position.set(cx, cY, maxZ);
    const cWest = new THREE.Mesh(track(new THREE.BoxGeometry(pThick + 0.08, 0.08, d + 0.32)), copingMat);
    cWest.position.set(minX, cY, cz);
    const cEast = new THREE.Mesh(track(new THREE.BoxGeometry(pThick + 0.08, 0.08, d + 0.32)), copingMat);
    cEast.position.set(maxX, cY, cz);
    root.add(pNorth, pSouth, pWest, pEast, cNorth, cSouth, cWest, cEast);

    if (withMechanicalVents) {
      const ventPositions: Array<[number, number]> = [
        [cx - w * 0.24, cz - d * 0.18],
        [cx + w * 0.22, cz + d * 0.16],
      ];
      for (const [vx, vz] of ventPositions) {
        const ventBox = new THREE.Mesh(track(new THREE.BoxGeometry(1.35, 0.72, 1.15)), copingMat);
        ventBox.position.set(vx, wallTopY + 0.52, vz);
        const ventCap = new THREE.Mesh(track(new THREE.BoxGeometry(1.48, 0.1, 1.28)), matMetal);
        ventCap.position.set(vx, wallTopY + 0.92, vz);
        root.add(ventBox, ventCap);
      }
      const hatch = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.28, 1.4)), copingMat);
      hatch.position.set(cx, wallTopY + 0.3, cz - d * 0.22);
      root.add(hatch);
    }
  };

  // -------------------------------------------------------------------------
  // REALISTIC INSTANCED WOODLAND TREES (EVERGREENS + GNARLED DEAD TREES)
  // -------------------------------------------------------------------------
  interface TreePlacementSpec {
    x: number;
    z: number;
    scale: number;
    kind: 'evergreen' | 'dead';
  }

  const addRealisticWoodlandTrees = (
    placements: TreePlacementSpec[],
    options?: { withColliders?: boolean }
  ) => {
    if (placements.length === 0) return;
    if (!windUniforms) {
      windUniforms = { uTime: { value: 0 } };
    }
    const localWind = windUniforms;

    const attachWindShader = (mat: THREE.MeshStandardMaterial, swayScale: number) => {
      mat.customProgramCacheKey = () => `woodland_wind_${swayScale.toFixed(2)}`;
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uWindTime = localWind.uTime;
        shader.vertexShader = 'uniform float uWindTime;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          vec3 wOrigin = vec3(0.0);
          #ifdef USE_INSTANCING
            wOrigin = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
          #endif
          float wH = clamp((wOrigin.y + transformed.y - 1.05) / 5.2, 0.0, 1.0);
          float wWeight = wH * wH;
          float wPhase = wOrigin.x * 0.37 + wOrigin.z * 0.43;
          float wSway = sin(uWindTime * 1.15 + wPhase) * ${(0.095 * swayScale).toFixed(4)}
                      + cos(uWindTime * 2.25 + wPhase * 1.7 + position.x * 0.5) * ${(0.024 * swayScale).toFixed(4)};
          transformed.x += wSway * wWeight;
          transformed.z += cos(uWindTime * 0.95 + wPhase * 1.3) * ${(0.055 * swayScale).toFixed(4)} * wWeight;
          `
        );
      };
    };

    const matTreeBark = track(
      new THREE.MeshStandardMaterial({
        map: textures.treeBark,
        color: 0x8f877d,
        roughness: 0.94,
        metalness: 0.02,
      })
    );
    attachWindShader(matTreeBark, 0.72);

    const matPineFrond = track(
      new THREE.MeshStandardMaterial({
        map: textures.pineNeedles,
        color: 0x9aa896,
        roughness: 0.86,
        metalness: 0.0,
        alphaTest: 0.38,
        side: THREE.DoubleSide,
      })
    );
    attachWindShader(matPineFrond, 1.2);

    const matPineCore = track(
      new THREE.MeshStandardMaterial({
        color: 0x172017,
        roughness: 0.92,
        metalness: 0.0,
      })
    );
    attachWindShader(matPineCore, 1.0);

    const displaceOrganicTrunk = (
      geo: THREE.BufferGeometry,
      totalHeight: number,
      seedOffset: number,
      bendAmp: number,
      flareAmp: number
    ) => {
      geo.translate(0, totalHeight / 2, 0);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let vx = pos.getX(i);
        const vy = pos.getY(i);
        let vz = pos.getZ(i);
        const ang = Math.atan2(vz, vx);
        const hNorm = Math.max(0, Math.min(1, vy / totalHeight));
        const barkRipple = 1 + Math.sin(ang * 5 + vy * 2.4 + seedOffset) * 0.11;
        const rootFlare =
          vy < 0.95 ? Math.pow(1 - vy / 0.95, 2) * flareAmp * (0.62 + 0.38 * Math.cos(ang * 4 + seedOffset)) : 0;
        vx = vx * (barkRipple + rootFlare) + Math.sin(hNorm * Math.PI * 1.35 + seedOffset) * bendAmp;
        vz = vz * (barkRipple + rootFlare) + Math.cos(hNorm * Math.PI * 1.1 + seedOffset * 1.4) * bendAmp * 0.85;
        pos.setXYZ(i, vx, vy, vz);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    };

    // Base geometries
    const evTrunkGeo = track(new THREE.CylinderGeometry(0.09, 0.31, 6.4, 9, 8));
    displaceOrganicTrunk(evTrunkGeo, 6.4, 0.7, 0.1, 0.42);

    const deadTrunkGeo = track(new THREE.CylinderGeometry(0.07, 0.29, 5.1, 8, 9));
    displaceOrganicTrunk(deadTrunkGeo, 5.1, 2.3, 0.28, 0.48);

    const rootGeo = track(new THREE.CylinderGeometry(0.055, 0.135, 1.05, 6));
    rootGeo.translate(0, 0.525, 0);

    const limbGeo = track(new THREE.CylinderGeometry(0.028, 0.082, 1.55, 6, 3));
    limbGeo.translate(0, 0.775, 0);
    const lPos = limbGeo.attributes.position;
    for (let i = 0; i < lPos.count; i++) {
      const ly = lPos.getY(i);
      const t = ly / 1.55;
      lPos.setX(i, lPos.getX(i) + Math.sin(t * Math.PI) * 0.08);
    }
    lPos.needsUpdate = true;
    limbGeo.computeVertexNormals();

    const forkGeo = track(new THREE.CylinderGeometry(0.015, 0.044, 0.95, 5));
    forkGeo.translate(0, 0.475, 0);

    const coreGeo = track(new THREE.IcosahedronGeometry(0.88, 1));
    const cPos = coreGeo.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      const cx = cPos.getX(i);
      const cy = cPos.getY(i);
      const cz = cPos.getZ(i);
      const jitter = 0.82 + 0.32 * Math.sin(cx * 3.7 + cy * 5.1 + cz * 4.3);
      cPos.setXYZ(i, cx * jitter, cy * (0.72 + 0.25 * jitter), cz * jitter);
    }
    cPos.needsUpdate = true;
    coreGeo.computeVertexNormals();

    // 3D V-droop Pine Frond Geometry (stem at origin, needles extending along +Z)
    const p1 = new THREE.PlaneGeometry(1.75, 2.05, 2, 3);
    p1.translate(0, 1.025, 0);
    p1.rotateX(Math.PI / 2);
    p1.rotateZ(0.38);
    const p2 = new THREE.PlaneGeometry(1.75, 2.05, 2, 3);
    p2.translate(0, 1.025, 0);
    p2.rotateX(Math.PI / 2);
    p2.rotateZ(-0.38);
    for (const p of [p1, p2]) {
      const pp = p.attributes.position;
      for (let i = 0; i < pp.count; i++) {
        const pz = pp.getZ(i);
        pp.setY(i, pp.getY(i) - 0.08 * pz * pz);
      }
      pp.needsUpdate = true;
      p.computeVertexNormals();
    }
    const frondGeo = track(mergeGeometries([p1, p2], false) ?? p1);
    p1.dispose();
    p2.dispose();

    const evergreens = placements.filter((p) => p.kind === 'evergreen');
    const deadTrees = placements.filter((p) => p.kind === 'dead');

    const upVec = new THREE.Vector3(0, 1, 0);
    const fwdVec = new THREE.Vector3(0, 0, 1);
    const dirVec = new THREE.Vector3();
    const forkDir = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const dummy = new THREE.Object3D();
    const instColor = new THREE.Color();

    // --- EVERGREENS ---
    if (evergreens.length > 0) {
      const evCount = evergreens.length;
      const rootsPerTree = 4;
      const snagsPerTree = 4;
      const limbsPerTree = 10;
      const forksPerTree = 8;
      const frondsPerTree = 15;
      const coresPerTree = 2;

      const trunkInst = new THREE.InstancedMesh(evTrunkGeo, matTreeBark, evCount);
      const rootInst = new THREE.InstancedMesh(rootGeo, matTreeBark, evCount * rootsPerTree);
      const limbInst = new THREE.InstancedMesh(limbGeo, matTreeBark, evCount * (snagsPerTree + limbsPerTree));
      const forkInst = new THREE.InstancedMesh(forkGeo, matTreeBark, evCount * forksPerTree);
      const coreInst = new THREE.InstancedMesh(coreGeo, matPineCore, evCount * coresPerTree);
      const frondInst = new THREE.InstancedMesh(frondGeo, matPineFrond, evCount * frondsPerTree);
      trunkInst.castShadow = !isSoftwareGl;
      coreInst.castShadow = !isSoftwareGl;
      frondInst.castShadow = !isSoftwareGl;

      let limbIdx = 0;
      let forkIdx = 0;
      let rootIdx = 0;
      let coreIdx = 0;
      let frondIdx = 0;

      evergreens.forEach((t, idx) => {
        const sc = t.scale;
        const seed = Math.abs(Math.sin(t.x * 12.9898 + t.z * 78.233)) * 10;
        const yaw = seed * Math.PI;
        const leanX = Math.sin(seed * 2.1) * 0.045;
        const leanZ = Math.cos(seed * 1.7) * 0.045;

        dummy.position.set(t.x, 0, t.z);
        dummy.rotation.set(leanX, yaw, leanZ);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        trunkInst.setMatrixAt(idx, dummy.matrix);
        const barkTone = 0.82 + (idx % 5) * 0.07;
        trunkInst.setColorAt(idx, instColor.setRGB(barkTone, barkTone * 0.96, barkTone * 0.9));

        // 4 radiating surface root buttresses
        for (let r = 0; r < rootsPerTree; r++) {
          const rAng = yaw + r * (Math.PI / 2) + Math.sin(seed + r) * 0.25;
          dirVec.set(Math.cos(rAng) * 0.88, -0.35, Math.sin(rAng) * 0.88).normalize();
          quat.setFromUnitVectors(upVec, dirVec);
          dummy.position.set(t.x + Math.cos(rAng) * 0.14 * sc, 0.34 * sc, t.z + Math.sin(rAng) * 0.14 * sc);
          dummy.quaternion.copy(quat);
          dummy.scale.set(sc * 0.85, sc * 0.85, sc * 0.85);
          dummy.updateMatrix();
          rootInst.setMatrixAt(rootIdx, dummy.matrix);
          rootInst.setColorAt(rootIdx, instColor);
          rootIdx++;
        }

        // 4 bare crooked lower snags (y = 1.45..2.35m)
        for (let s = 0; s < snagsPerTree; s++) {
          const sAng = yaw + s * 1.62 + seed * 0.5;
          const sY = (1.45 + s * 0.28) * sc;
          dirVec.set(Math.cos(sAng) * 0.92, -0.18 + (s % 2) * 0.25, Math.sin(sAng) * 0.92).normalize();
          quat.setFromUnitVectors(upVec, dirVec);
          dummy.position.set(t.x, sY, t.z);
          dummy.quaternion.copy(quat);
          dummy.scale.set(sc * 0.65, sc * 0.58, sc * 0.65);
          dummy.updateMatrix();
          limbInst.setMatrixAt(limbIdx, dummy.matrix);
          limbInst.setColorAt(limbIdx, instColor);
          limbIdx++;
        }

        // 3 canopy tiers of primary boughs + forked sub-branches + 3D V-fronds
        const tiers: Array<{ y: number; count: number; boughScale: number; frondScale: number; pitchY: number }> = [
          { y: 2.85, count: 4, boughScale: 1.08, frondScale: 1.12, pitchY: -0.22 },
          { y: 4.15, count: 4, boughScale: 0.88, frondScale: 0.96, pitchY: -0.12 },
          { y: 5.25, count: 2, boughScale: 0.68, frondScale: 0.78, pitchY: 0.15 },
        ];
        let forkBudget = 0;
        for (let ti = 0; ti < tiers.length; ti++) {
          const tier = tiers[ti];
          for (let b = 0; b < tier.count; b++) {
            const bAng = yaw + ti * 0.85 + (b / tier.count) * Math.PI * 2 + Math.sin(seed + b) * 0.18;
            const bY = (tier.y + (b % 2) * 0.22) * sc;
            dirVec.set(Math.cos(bAng), tier.pitchY, Math.sin(bAng)).normalize();
            quat.setFromUnitVectors(upVec, dirVec);
            dummy.position.set(t.x, bY, t.z);
            dummy.quaternion.copy(quat);
            dummy.scale.set(sc * tier.boughScale, sc * tier.boughScale, sc * tier.boughScale);
            dummy.updateMatrix();
            limbInst.setMatrixAt(limbIdx, dummy.matrix);
            limbInst.setColorAt(limbIdx, instColor);
            limbIdx++;

            // Secondary forked sub-branch off outer half of limb
            if (forkBudget < forksPerTree) {
              const side = forkBudget % 2 === 0 ? 0.58 : -0.58;
              const fAng = bAng + side;
              forkDir.set(Math.cos(fAng), tier.pitchY + 0.16, Math.sin(fAng)).normalize();
              quat.setFromUnitVectors(upVec, forkDir);
              const distOut = 0.78 * sc * tier.boughScale;
              dummy.position.set(
                t.x + dirVec.x * distOut,
                bY + dirVec.y * distOut,
                t.z + dirVec.z * distOut
              );
              dummy.quaternion.copy(quat);
              dummy.scale.set(sc * tier.boughScale, sc * tier.boughScale, sc * tier.boughScale);
              dummy.updateMatrix();
              forkInst.setMatrixAt(forkIdx, dummy.matrix);
              forkInst.setColorAt(forkIdx, instColor);
              forkIdx++;
              forkBudget++;
            }

            // Frond radiating outward along the bough (+Z maps to dirVec)
            quat.setFromUnitVectors(fwdVec, dirVec);
            dummy.position.set(t.x + dirVec.x * 0.12 * sc, bY + 0.08 * sc, t.z + dirVec.z * 0.12 * sc);
            dummy.quaternion.copy(quat);
            dummy.scale.set(sc * tier.frondScale, sc * tier.frondScale, sc * tier.frondScale);
            dummy.updateMatrix();
            frondInst.setMatrixAt(frondIdx, dummy.matrix);
            const fTone = 0.78 + ((idx + frondIdx) % 5) * 0.08;
            frondInst.setColorAt(frondIdx, instColor.setRGB(fTone * 0.92, fTone, fTone * 0.9));
            frondIdx++;
          }
        }

        // 5 upright apex crown fronds forming an organic broken conifer spire
        for (let a = 0; a < 5; a++) {
          const aAng = yaw + a * ((Math.PI * 2) / 5);
          const isTip = a === 4;
          dirVec.set(
            isTip ? 0.08 : Math.cos(aAng) * 0.58,
            isTip ? 0.99 : 0.78,
            isTip ? 0.06 : Math.sin(aAng) * 0.58
          ).normalize();
          quat.setFromUnitVectors(fwdVec, dirVec);
          dummy.position.set(t.x, (isTip ? 6.05 : 5.55) * sc, t.z);
          dummy.quaternion.copy(quat);
          dummy.scale.set(sc * (isTip ? 0.62 : 0.74), sc * (isTip ? 0.68 : 0.74), sc * (isTip ? 0.68 : 0.74));
          dummy.updateMatrix();
          frondInst.setMatrixAt(frondIdx, dummy.matrix);
          const fTone = 0.84 + ((idx + a) % 4) * 0.06;
          frondInst.setColorAt(frondIdx, instColor.setRGB(fTone * 0.92, fTone, fTone * 0.9));
          frondIdx++;
        }

        // 2 irregular dark inner-foliage core clusters for dense upward shadow silhouette
        for (let c = 0; c < coresPerTree; c++) {
          dummy.position.set(t.x, (3.9 + c * 1.45) * sc, t.z);
          dummy.rotation.set(leanX, yaw + c * 1.1, leanZ);
          dummy.scale.set(sc * (1.05 - c * 0.32), sc * (1.15 - c * 0.2), sc * (1.05 - c * 0.32));
          dummy.updateMatrix();
          coreInst.setMatrixAt(coreIdx, dummy.matrix);
          coreIdx++;
        }

        if (options?.withColliders) {
          colliders.push({
            minX: t.x - 0.36 * sc,
            maxX: t.x + 0.36 * sc,
            minZ: t.z - 0.36 * sc,
            maxZ: t.z + 0.36 * sc,
            active: true,
          });
        }
      });

      for (const im of [trunkInst, rootInst, limbInst, forkInst, coreInst, frondInst]) {
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.computeBoundingSphere();
        root.add(im);
      }
    }

    // --- GNARLED DEADWOOD TREES ---
    if (deadTrees.length > 0) {
      const dCount = deadTrees.length;
      const dRoots = 4;
      const dLimbs = 6;
      const dForks = 10;

      const dTrunkInst = new THREE.InstancedMesh(deadTrunkGeo, matTreeBark, dCount);
      const dRootInst = new THREE.InstancedMesh(rootGeo, matTreeBark, dCount * dRoots);
      const dLimbInst = new THREE.InstancedMesh(limbGeo, matTreeBark, dCount * dLimbs);
      const dForkInst = new THREE.InstancedMesh(forkGeo, matTreeBark, dCount * dForks);
      dTrunkInst.castShadow = !isSoftwareGl;
      dLimbInst.castShadow = !isSoftwareGl;

      let dRootIdx = 0;
      let dLimbIdx = 0;
      let dForkIdx = 0;

      deadTrees.forEach((t, idx) => {
        const sc = t.scale;
        const seed = Math.abs(Math.sin(t.x * 19.31 + t.z * 43.17)) * 10;
        const yaw = seed * Math.PI;
        const leanX = Math.sin(seed) * 0.09;
        const leanZ = Math.cos(seed * 1.4) * 0.09;

        dummy.position.set(t.x, 0, t.z);
        dummy.rotation.set(leanX, yaw, leanZ);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        dTrunkInst.setMatrixAt(idx, dummy.matrix);
        const deadTone = 0.72 + (idx % 4) * 0.08;
        dTrunkInst.setColorAt(idx, instColor.setRGB(deadTone, deadTone * 0.98, deadTone * 0.95));

        for (let r = 0; r < dRoots; r++) {
          const rAng = yaw + r * (Math.PI / 2) + Math.cos(seed + r) * 0.3;
          dirVec.set(Math.cos(rAng) * 0.9, -0.34, Math.sin(rAng) * 0.9).normalize();
          quat.setFromUnitVectors(upVec, dirVec);
          dummy.position.set(t.x + Math.cos(rAng) * 0.14 * sc, 0.36 * sc, t.z + Math.sin(rAng) * 0.14 * sc);
          dummy.quaternion.copy(quat);
          dummy.scale.set(sc * 0.85, sc * 0.9, sc * 0.85);
          dummy.updateMatrix();
          dRootInst.setMatrixAt(dRootIdx, dummy.matrix);
          dRootInst.setColorAt(dRootIdx, instColor);
          dRootIdx++;
        }

        let fUsed = 0;
        for (let l = 0; l < dLimbs; l++) {
          const lAng = yaw + l * 1.12 + Math.sin(seed + l * 1.9) * 0.35;
          const lY = (2.15 + (l / dLimbs) * 2.55) * sc;
          const upPitch = 0.28 + (l % 3) * 0.24;
          dirVec.set(Math.cos(lAng), upPitch, Math.sin(lAng)).normalize();
          quat.setFromUnitVectors(upVec, dirVec);
          const lScale = (1.05 - l * 0.07) * sc;
          dummy.position.set(t.x, lY, t.z);
          dummy.quaternion.copy(quat);
          dummy.scale.set(lScale, lScale, lScale);
          dummy.updateMatrix();
          dLimbInst.setMatrixAt(dLimbIdx, dummy.matrix);
          dLimbInst.setColorAt(dLimbIdx, instColor);
          dLimbIdx++;

          // Secondary & tertiary crooked twigs off each dead limb
          const twigsForLimb = l < 4 ? 2 : 1;
          for (let tw = 0; tw < twigsForLimb && fUsed < dForks; tw++) {
            const fAng = lAng + (tw === 0 ? 0.65 : -0.68);
            forkDir.set(Math.cos(fAng), upPitch + 0.35 - tw * 0.22, Math.sin(fAng)).normalize();
            quat.setFromUnitVectors(upVec, forkDir);
            const dist = (0.55 + tw * 0.42) * lScale;
            dummy.position.set(t.x + dirVec.x * dist, lY + dirVec.y * dist, t.z + dirVec.z * dist);
            dummy.quaternion.copy(quat);
            dummy.scale.set(sc * (0.9 - tw * 0.18), sc * (0.9 - tw * 0.18), sc * (0.9 - tw * 0.18));
            dummy.updateMatrix();
            dForkInst.setMatrixAt(dForkIdx, dummy.matrix);
            dForkInst.setColorAt(dForkIdx, instColor);
            dForkIdx++;
            fUsed++;
          }
        }

        if (options?.withColliders) {
          colliders.push({
            minX: t.x - 0.34 * sc,
            maxX: t.x + 0.34 * sc,
            minZ: t.z - 0.34 * sc,
            maxZ: t.z + 0.34 * sc,
            active: true,
          });
        }
      });

      for (const im of [dTrunkInst, dRootInst, dLimbInst, dForkInst]) {
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.computeBoundingSphere();
        root.add(im);
      }
    }
  };

  // =========================================================================
  // ZONE 2: MAIN RECEPTION & ISOLATION WARD
  // =========================================================================
  if (zoneId === 'reception') {
    defaultSurface = 'tile';
    fogDensity = 0.105;
    ambientIntensity = 0;
    spawnPos = new THREE.Vector3(0, 1.65, 11.4);
    spawnYaw = 0;

    addFloorCeiling(-14, 14, -13, 13.5, matLinoleum, true, 3.6);
    addWall(-14, -13, 14, -13, 3.6, matPlaster);
    // Solid South Front Exterior Wall (with flanking dark barred foyer windows matching exterior portico)
    addWall(-14, 13.5, 14, 13.5, 3.6, matPlaster);
    for (const lx of [-2.4, 2.4]) {
      const winFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 2.0, 0.1)), matDarkMetal);
      winFrame.position.set(lx, 1.85, 13.36);
      const winGlass = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.88, 1.76)),
        track(
          new THREE.MeshBasicMaterial({
            color: 0x0a1016,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          })
        )
      );
      winGlass.rotation.y = Math.PI;
      winGlass.position.set(lx, 1.85, 13.29);
      root.add(winFrame, winGlass);
    }
    addWall(-14, -13, -14, 13.5, 3.6, matPlaster);
    addWall(14, -13, 14, 13.5, 3.6, matPlaster);

    addDesk(0, 5.5, 0, true);
    addNoteProp('note_02', 'Main Lobby Investigation Note', -0.45, 0.82, 5.55, 0.12);
    addDeodorantProp('deod_reception', 0.42, 0.82, 5.45);
    addFlickerLight(0, 3.3, 8.0, 20.0, 14, 2.8, true, {
      steady: true,
      decay: 0.65,
      color: 0xffdea8,
      roomBounds: [{ minX: -5.5, maxX: 5.5, minZ: 2.0, maxZ: 13.5 }],
    });

    addWheelchair(3.2, 8.2, -0.8, true);
    addMedicalCabinet(-4.4, 12.6, 0);
    addFilingCabinet(-4.9, 5.5, Math.PI / 2);
    addOverturnedChair(-3.2, 9.8, 0.45, false);
    addOverturnedChair(-2.2, 9.8, -0.25, true);
    addOverturnedChair(4.3, 10.6, -0.7, false);
    addSupplyCrates(4.75, 12.5, 0.1, true);
    addWallClipboardRack(-1.8, 1.55, 2.16, 0);
    addRadiator(-2.9, 13.2, 0);
    addCeilingConduit(-13.5, 0.8, 13.5, 0.8, 3.35);
    addCeilingConduit(-13.5, -0.8, 13.5, -0.8, 3.35);
    addHidingLocker('locker_reception_lobby', 4.9, 5.9, -Math.PI / 2);

    // West Archive Room with Swinging Door
    addWall(-5.5, 2.0, -5.5, 6.9, 3.6, matPlaster);
    addWall(-5.5, 9.1, -5.5, 13.5, 3.6, matPlaster);
    addSwingingDoor('swing_archive', -5.5, 8.0, 2.2, 'z', 'Archive Door', {
      mat: matWood,
      hasViewport: true,
    });
    addDesk(-10.5, 7.5, Math.PI / 2, true);
    addMedicalCabinet(-13.2, 4.4, Math.PI / 2);
    addFilingCabinet(-13.3, 11.2, Math.PI / 2);
    addFilingCabinet(-13.3, 12.1, Math.PI / 2);
    addSupplyCrates(-7.2, 12.4, 0.14, true);
    addGurney(-9.4, 11.4, Math.PI / 2);
    addOverturnedChair(-9.2, 7.6, -0.6, true);
    addWallClipboardRack(-13.86, 1.55, 7.5, Math.PI / 2);
    addOpenStorageLocker(-13.25, 2.85, Math.PI / 2);
    addBatteryProp('bat_reception_west', -10.5, 0.82, 7.6);
    const recArchiveOn = addWallLightSwitch(
      'sw_rec_archive',
      'circuit_rec_archive',
      -5.61,
      1.35,
      6.2,
      -Math.PI / 2,
      'Archive Room Light Switch'
    );
    addFlickerLight(-9.5, 3.3, 7.5, 23.0, 14, 4.0, true, {
      circuitId: 'circuit_rec_archive',
      initialOn: recArchiveOn,
      steady: true,
      decay: 0.65,
      color: 0xd4f1e2,
      roomBounds: [{ minX: -14.0, maxX: -5.5, minZ: 2.0, maxZ: 13.5 }],
    });

    // Nurses' Station with Locked Swinging Door
    addWall(5.5, 2.0, 5.5, 6.9, 3.6, matPlaster);
    addWall(5.5, 9.1, 5.5, 13.5, 3.6, matPlaster);
    addSwingingDoor('door_nurses_station', 5.5, 8.0, 2.2, 'z', 'Nurses’ Station Door', {
      mat: matWood,
      locked: true,
      requiredItem: 'item_brass_key',
      hasViewport: true,
    });

    addDesk(10.5, 8.0, -Math.PI / 2, true);
    addMedicalCabinet(13.2, 4.5, -Math.PI / 2);
    addFilingCabinet(13.3, 11.4, -Math.PI / 2);
    addSupplyCrates(6.9, 12.4, -0.1, true);
    addOverturnedChair(9.1, 8.2, 0.4, false);
    addWallClipboardRack(13.86, 1.55, 8.0, -Math.PI / 2);
    addIvStand(8.2, 11.2);
    addNoteProp('note_04', 'Nurses’ Station Power Note', 10.4, 0.82, 7.5, 0.15);
    addBatteryProp('bat_nurses', 10.5, 0.82, 8.4);
    addRevolverAmmoProp('ammo_nurses', 10.4, 0.82, 8.68);
    if (!state.inventoryItems.has('item_hydro_card')) {
      const card = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.012, 0.09)), matTapeLabel);
      card.position.set(10.6, 0.83, 8.0);
      root.add(card);
      registerInteractable(
        'item_hydro_card',
        'item',
        'Take Hydrotherapy Keycard',
        card,
        new THREE.Vector3(10.6, 0.85, 8.0),
        [0.48, 0.38, 0.48],
        'East Wing Access',
        'item_hydro_card'
      );
    }
    addFlickerLight(9.5, 3.3, 8.0, 20.0, 14, 4.5, true, {
      steady: true,
      decay: 0.65,
      color: 0xd4f1e2,
      roomBounds: [{ minX: 5.5, maxX: 14.0, minZ: 2.0, maxZ: 13.5 }],
    });

    // Wall separating Lobby & North Isolation Corridor with Physical Ward Corridor Door
    addWall(-14, 2.0, -1.1, 2.0, 3.6, matPlaster);
    addWall(1.1, 2.0, 14, 2.0, 3.6, matPlaster);
    addSwingingDoor('swing_ward_corridor', 0, 2.0, 2.2, 'x', 'Isolation Ward Door', {
      mat: matWood,
      hasViewport: true,
    });

    // Isolation Corridor Locker (shifted south against partition so West door to The Cells stays unobstructed)
    addHidingLocker('locker_isolation_hall', -6.2, 1.42, Math.PI);
    addRadiator(-9.8, 1.72, 0);
    addRadiator(7.5, 1.72, 0);

    // Isolation Cells (101..104) + East Linen Closet with physical swinging doors!
    addWall(-7, -13, -7, -2, 3.6, matPlaster);
    addWall(-1, -13, -1, -2, 3.6, matPlaster);
    addWall(5, -13, 5, -2, 3.6, matPlaster);
    addWall(11.0, -13, 11.0, -2, 3.6, matPlaster);

    addWall(-14, -2, -11.2, -2, 3.6, matPlaster);
    addWall(-9.2, -2, -5.2, -2, 3.6, matPlaster);
    addWall(-3.2, -2, 1.2, -2, 3.6, matPlaster);
    addWall(3.2, -2, 7.2, -2, 3.6, matPlaster);
    addWall(9.2, -2, 11.6, -2, 3.6, matPlaster);
    addWall(13.4, -2, 14.0, -2, 3.6, matPlaster);

    addSwingingDoor('swing_cell_101', -10.2, -2, 2.0, 'x', 'Isolation Cell 101', { mat: matMetal, hasViewport: true });
    addSwingingDoor('swing_cell_102', -4.2, -2, 2.0, 'x', 'Isolation Cell 102', { mat: matMetal, hasViewport: true, startOpen: true });
    addSwingingDoor('swing_cell_103', 2.2, -2, 2.0, 'x', 'Isolation Cell 103', { mat: matMetal, hasViewport: true });
    addSwingingDoor('swing_cell_104', 8.2, -2, 2.0, 'x', 'Isolation Cell 104', { mat: matMetal, hasViewport: true });
    addSwingingDoor('swing_linen_closet', 12.5, -2, 1.8, 'x', 'Linen & Restraint Closet', { mat: matWood, hasViewport: true });

    // Inside East Linen Closet (dark until switched on)
    addMedicalCabinet(12.5, -11.8, 0);
    addSupplyCrates(12.5, -5.5, 0.15, true);
    addNoteProp('note_12', 'Mirrored Corridor Warning', 12.5, 0.04, -7.2, 0.2);
    addBatteryProp('bat_linen_closet', 12.5, 0.02, -9.2);
    const recClosetOn = addWallLightSwitch(
      'sw_rec_closet',
      'circuit_rec_closet',
      11.11,
      1.35,
      -3.5,
      Math.PI / 2,
      'Linen Closet Light Switch'
    );
    addFlickerLight(12.5, 3.3, -7.5, 20.0, 12, 4.0, true, {
      circuitId: 'circuit_rec_closet',
      initialOn: recClosetOn,
      steady: true,
      decay: 0.65,
      color: 0xffd89c,
      roomBounds: [{ minX: 11.0, maxX: 14.0, minZ: -13.0, maxZ: -2.0 }],
    });

    // Isolation Corridor Switch & Overhead Fixtures (dark by default)
    const recIsoOn = addWallLightSwitch(
      'sw_rec_iso',
      'circuit_rec_iso',
      -1.65,
      1.35,
      1.89,
      Math.PI,
      'Isolation Corridor Light Switch'
    );
    const isoBounds: RoomLightBounds[] = [{ minX: -14.0, maxX: 11.0, minZ: -13.0, maxZ: 2.0 }];
    addFlickerLight(-5.0, 3.3, 0, 26.0, 18, 4.2, true, {
      circuitId: 'circuit_rec_iso',
      initialOn: recIsoOn,
      steady: true,
      decay: 0.64,
      color: 0xcfeede,
      roomBounds: isoBounds,
    });
    addFlickerLight(4.5, 3.3, 0, 26.0, 18, 4.4, true, {
      circuitId: 'circuit_rec_iso',
      initialOn: recIsoOn,
      steady: true,
      decay: 0.64,
      color: 0xcfeede,
      roomBounds: isoBounds,
    });

    addCot(-10.5, -8.5, 0);
    addIvStand(-8.5, -10.5);
    addSupplyCrates(-12.6, -11.6, 0.2, false);
    addOverturnedChair(-8.2, -5.5, 0.7, true);

    addCot(-4.0, -8.5, 0);
    addWheelchair(-2.3, -6.0, 2.2, true);
    addFilingCabinet(-6.3, -11.6, Math.PI / 2);
    addNoteProp('note_03', 'Mark’s Isolation Corridor Scratchpad', -4.0, 0.62, -8.3, 0.3);

    addCot(2.0, -8.5, 0);
    addMedicalCabinet(0.2, -12.2, 0);
    addWallShackles(2.0, 1.65, -12.82, 0);
    if (!state.inventoryItems.has('item_brass_key')) {
      const keyG = new THREE.Group();
      keyG.position.set(2.0, 0.61, -8.4);
      const bow = new THREE.Mesh(track(new THREE.TorusGeometry(0.035, 0.01, 6, 12)), matTapeLabel);
      bow.rotation.x = Math.PI / 2;
      const shaft = new THREE.Mesh(track(new THREE.BoxGeometry(0.02, 0.01, 0.11)), matTapeLabel);
      shaft.position.z = 0.07;
      keyG.add(bow, shaft);
      root.add(keyG);
      registerInteractable(
        'item_brass_key',
        'item',
        'Take Brass Wing Key',
        keyG,
        new THREE.Vector3(2.0, 0.65, -8.4),
        [0.48, 0.38, 0.48],
        'Opens Nurses’ Station',
        'item_brass_key'
      );
    }
    addNvMark(2.0, 1.7, -12.85, 0, ['IT WAITS WHEN', 'YOU LOOK AWAY'], 2.2, 0.9);

    addCot(8.2, -8.5, 0);
    addSupplyCrates(9.6, -11.6, -0.25, true);
    addWallShackles(8.2, 1.65, -12.82, 0);
    addNvMark(8.2, 1.7, -12.85, 0, ['LIFT OVERRIDE:', '0408'], 2.0, 0.9);

    addDoorPortal(
      'door_reception_to_cells',
      -13.8,
      0,
      Math.PI / 2,
      'Patient Detention Block ("The Cells")',
      'Enter Barred Cell Block',
      'cells',
      matDarkMetal,
      false
    );

    addDoorPortal(
      'door_reception_front_sealed',
      0,
      13.3,
      0,
      'Main Exterior Doors [Barricaded]',
      'Chained & deadbolted from outside — investigate sanatorium wings',
      'reception',
      matMetal,
      true
    );

    // Realistic Interior Service Elevator Core (North-East Main Reception Lobby Alcove: x = 3.2..5.4, z = 2.0..4.45)
    addWall(3.2, 2.0, 3.2, 4.45, 3.6, matPlaster);
    addWall(5.4, 2.0, 5.4, 4.45, 3.6, matPlaster);
    addDoorLintel(3.2, 4.45, 5.4, 4.45, 2.75, 3.6, matPlaster);
    const elevLobbyPlaque = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.1, 0.34)),
      track(
        new THREE.MeshBasicMaterial({
          map: track(createRoomPlaqueTexture('SERVICE ELEVATOR', '1F · 2F')),
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    elevLobbyPlaque.position.set(4.3, 3.12, 4.57);
    root.add(elevLobbyPlaque);

    const f2ElevatorUnlocked =
      state.unlockedDoors.has('elevator_second_floor') ||
      state.unlockedDoors.has('door_infirmary_to_second_floor');
    const hasElevatorCard =
      state.inventoryItems.has('item_second_floor_hydro_card') ||
      state.inventoryItems.has('item_elevator_card');
    buildServiceElevatorCab({
      id: 'elevator_reception_to_second_floor',
      x: 4.3,
      z: 4.45,
      rotY: 0,
      currentFloor: 1,
      targetZone: 'second_floor',
      label: f2ElevatorUnlocked
        ? 'Service Elevator (Floor 1)'
        : 'Service Elevator (Floor 1) [Locked]',
      subLabel: f2ElevatorUnlocked
        ? 'Ride Up to Second Floor (Offices, Wards & Lab)'
        : hasElevatorCard
          ? 'Swipe Second Floor Elevator Keycard & Ascend'
          : 'Requires Elevator Keycard (Check Hydrotherapy Wing)',
      locked: !f2ElevatorUnlocked,
    });

    const infirmaryUnlocked = state.unlockedDoors.has('door_infirmary');
    addDoorPortal(
      'door_reception_to_infirmary',
      13.8,
      0,
      Math.PI / 2,
      'St. Jude Large Infirmary Door',
      infirmaryUnlocked
        ? 'Enter St. Jude Large Infirmary'
        : state.inventoryItems.has('item_hydro_card')
          ? 'Swipe East Wing Keycard'
          : 'Requires Keycard (Nurses’ Station)',
      'infirmary',
      matMetal,
      !infirmaryUnlocked
    );

    particles = addAtmosphericParticles(120, 26, 25, 0.4, 3.2, 0.035, 0.28);
    particleDriftY = -0.06;
  }

  // =========================================================================
  // ZONE 2B: PATIENT DETENTION BLOCK ("THE CELLS") — PRISON-STYLE WARDS
  // =========================================================================
  else if (zoneId === 'cells') {
    defaultSurface = 'concrete';
    fogDensity = 0.115;
    ambientIntensity = 0;
    spawnPos = new THREE.Vector3(-14.2, 1.65, 0);
    spawnYaw = -Math.PI / 2;

    addFloorCeiling(-16, 16, -14, 14, matConcrete, true, 3.5);
    addWall(-16, -14, 16, -14, 3.5, matConcrete);
    addWall(-16, 14, 16, 14, 3.5, matConcrete);
    addWall(-16, -14, -16, 14, 3.5, matConcrete);
    addWall(16, -14, 16, 14, 3.5, matConcrete);

    addDoorPortal(
      'door_cells_to_reception',
      -15.8,
      0,
      Math.PI / 2,
      'Return to Main Reception',
      'Isolation Corridor',
      'reception',
      matDarkMetal,
      false
    );

    // Overhead cellblock conduit & steam pipes running down central guard aisle
    addCeilingConduit(-15.5, 1.2, 15.5, 1.2, 3.28);
    addCeilingConduit(-15.5, -1.2, 15.5, -1.2, 3.28);
    addCeilingConduit(-15.5, 0, 15.5, 0, 3.36);

    // West Guard Check-In Desk, Filing Cabinets, Hiding Locker & Intake Sheet
    addDesk(-12.6, -5.6, 0, true);
    addFilingCabinet(-15.3, -9.2, Math.PI / 2);
    addFilingCabinet(-15.3, -8.3, Math.PI / 2);
    addSupplyCrates(-14.8, -12.6, 0.16, true);
    addOverturnedChair(-12.6, -4.4, 0.4, false);
    addWallClipboardRack(-15.86, 1.55, -5.6, Math.PI / 2);
    addHidingLocker('locker_cells_west', -15.1, 5.4, Math.PI / 2);
    addNoteProp('note_20', 'Detention Block Intake Sheet', -12.8, 0.82, -5.5, 0.14);
    addBatteryProp('bat_cells_1', -12.1, 0.82, -5.7);
    addRevolverAmmoProp('ammo_cells', -13.1, 0.82, -5.65);
    addDeodorantProp('deod_cells', -12.45, 0.82, -5.45);

    // East Detention Inspection Bay (x = 11..16)
    addDesk(13.4, 6.2, -Math.PI / 2, true);
    addNoteProp('note_21', 'Detention Supply Cage Memo', 13.3, 0.82, 6.0, -0.18);
    addFilingCabinet(15.3, 9.6, -Math.PI / 2);
    addSupplyCrates(14.8, 12.6, -0.2, true);
    addGurney(13.4, -5.0, 0);
    addHidingLocker('locker_cells_east', 15.1, -3.8, -Math.PI / 2);
    addWallClipboardRack(15.86, 1.55, 6.2, -Math.PI / 2);

    // North-East Detention Supply Cage (x = 11..16, z = -14..-8.2, holds Heavy Torch & Relay Fuse)
    addWall(11.0, -8.2, 12.6, -8.2, 3.5, matConcrete);
    addPrisonBarsSection(14.6, -8.2, 16.0, -8.2, 3.5);
    addSwingingDoor('swing_cells_armory', 13.6, -8.2, 2.0, 'x', 'Detention Supply Cage Gate', {
      barred: true,
      locked: true,
      requiredItem: 'item_yard_key',
      ceilY: 3.5,
    });
    addDesk(13.5, -12.6, 0, true);
    if (!state.inventoryItems.has('item_heavy_torch')) {
      const torchG = new THREE.Group();
      torchG.position.set(13.05, 0.85, -12.6);
      torchG.rotation.y = 0.45;
      const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.045, 0.32, 10)), matMetal);
      body.rotation.z = Math.PI / 2;
      const head = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.05, 0.1, 12)), matDarkMetal);
      head.rotation.z = Math.PI / 2;
      head.position.x = 0.19;
      const lens = new THREE.Mesh(track(new THREE.CylinderGeometry(0.064, 0.064, 0.02, 12)), matBulbOn);
      lens.rotation.z = Math.PI / 2;
      lens.position.x = 0.245;
      const handle = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.04, 0.03)), matDarkMetal);
      handle.position.set(-0.02, 0.065, 0);
      torchG.add(body, head, lens, handle);
      root.add(torchG);
      registerInteractable(
        'item_heavy_torch',
        'item',
        'Take Heavy Searchlight Torch [Q]',
        torchG,
        new THREE.Vector3(13.05, 0.9, -12.6),
        [0.58, 0.48, 0.58],
        'High-Output Independent Flood Beam',
        'item_heavy_torch'
      );
    }
    if (!state.inventoryItems.has('item_relay_fuse')) {
      const fuseG = new THREE.Group();
      fuseG.position.set(14.0, 0.87, -12.6);
      const cartridge = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 12)), matTapeLabel);
      cartridge.rotation.z = Math.PI / 2;
      const capL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.062, 0.062, 0.05, 12)), matMetal);
      capL.rotation.z = Math.PI / 2;
      capL.position.x = -0.11;
      const capR = new THREE.Mesh(track(new THREE.CylinderGeometry(0.062, 0.062, 0.05, 12)), matMetal);
      capR.rotation.z = Math.PI / 2;
      capR.position.x = 0.11;
      fuseG.add(cartridge, capL, capR);
      root.add(fuseG);
      registerInteractable(
        'item_relay_fuse',
        'item',
        'Take High-Voltage Relay Fuse',
        fuseG,
        new THREE.Vector3(14.0, 0.9, -12.6),
        [0.64, 0.54, 0.64],
        'Required for Hydrotherapy Lift Breaker',
        'item_relay_fuse'
      );
    }

    // Sealed East Detention Bulkhead (structural masonry end-wall)
    const eastSealedBulkhead = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 2.6, 2.2)), matDarkMetal);
    eastSealedBulkhead.position.set(15.86, 1.3, 0);
    root.add(eastSealedBulkhead);

    // Partitions dividing 3 North Cells (P-01..P-03) and 3 South Cells (P-04..P-06)
    for (const px of [-10, -3, 4, 11]) {
      addWall(px, -14, px, -3, 3.5, matConcrete);
      addWall(px, 3, px, 14, 3.5, matConcrete);
    }

    // North Row Barred Cell Fronts (z = -3.0) + Hinged Barred Cell Doors
    addPrisonBarsSection(-10.0, -3.0, -7.4, -3.0, 3.5);
    addPrisonBarsSection(-5.6, -3.0, -3.0, -3.0, 3.5);
    addSwingingDoor('swing_cell_p01', -6.5, -3.0, 1.8, 'x', 'Cell P-01 Gate', {
      barred: true,
      ceilY: 3.5,
    });

    addPrisonBarsSection(-3.0, -3.0, -0.4, -3.0, 3.5);
    addPrisonBarsSection(1.4, -3.0, 4.0, -3.0, 3.5);
    addSwingingDoor('swing_cell_p02', 0.5, -3.0, 1.8, 'x', 'Cell P-02 Gate', {
      barred: true,
      startOpen: true,
      ceilY: 3.5,
    });

    addPrisonBarsSection(4.0, -3.0, 6.6, -3.0, 3.5);
    addPrisonBarsSection(8.4, -3.0, 11.0, -3.0, 3.5);
    addSwingingDoor('swing_cell_p03', 7.5, -3.0, 1.8, 'x', 'Cell P-03 Gate', {
      barred: true,
      ceilY: 3.5,
    });

    // South Row Barred Cell Fronts (z = +3.0) + Hinged Barred Cell Doors
    addPrisonBarsSection(-10.0, 3.0, -7.4, 3.0, 3.5);
    addPrisonBarsSection(-5.6, 3.0, -3.0, 3.0, 3.5);
    addSwingingDoor('swing_cell_p04', -6.5, 3.0, 1.8, 'x', 'Cell P-04 Gate', {
      barred: true,
      ceilY: 3.5,
    });

    addPrisonBarsSection(-3.0, 3.0, -0.4, 3.0, 3.5);
    addPrisonBarsSection(1.4, 3.0, 4.0, 3.0, 3.5);
    addSwingingDoor('swing_cell_p05', 0.5, 3.0, 1.8, 'x', 'Cell P-05 Gate', {
      barred: true,
      ceilY: 3.5,
    });

    addPrisonBarsSection(4.0, 3.0, 6.6, 3.0, 3.5);
    addPrisonBarsSection(8.4, 3.0, 11.0, 3.0, 3.5);
    addSwingingDoor('swing_cell_p06', 7.5, 3.0, 1.8, 'x', 'Cell P-06 Gate', {
      barred: true,
      ceilY: 3.5,
    });

    // Cell P-01 Props
    addPrisonBunk(-8.8, -10.5, 0);
    addPrisonToiletSink(-4.1, -13.1, 0);
    addWallShackles(-6.5, 1.65, -13.86, 0);
    addOverturnedChair(-5.6, -7.4, 0.65, true);
    addNvMark(-6.5, 1.7, -13.84, 0, ['PATIENT 408', 'NEVER SLEPT'], 2.2, 0.9);

    // Cell P-02 Props (ajar door, wheelchair & hidden spare battery)
    addPrisonBunk(-1.8, -10.5, 0);
    addPrisonToiletSink(2.9, -13.1, 0);
    addWheelchair(1.4, -7.8, 2.5, true);
    addWallShackles(0.5, 1.65, -13.86, 0);
    addBatteryProp('bat_cells_2', -1.8, 0.6, -10.2);

    // Cell P-03 Props (supply crates with hidden TAPE 10 on crate top)
    addPrisonBunk(5.2, -10.5, 0);
    addPrisonToiletSink(9.9, -13.1, 0);
    addHangingChain(7.5, 3.45, -9.2, 1.5);
    addSupplyCrates(9.4, -7.2, 0.3, false);
    addNvMark(7.5, 1.7, -13.84, 0, ['SCRATCHES', 'INSIDE THE STONE'], 2.2, 0.9);

    // Cell P-04 Props
    addPrisonBunk(-8.8, 10.5, Math.PI);
    addPrisonToiletSink(-4.1, 13.1, Math.PI);
    addWallShackles(-6.5, 1.65, 13.86, Math.PI);
    addOverturnedChair(-5.4, 7.6, -0.5, false);
    addNvMark(-6.5, 1.7, 13.84, Math.PI, ['HOLD BREATH', 'IN LOCKERS'], 2.2, 0.9);

    // Cell P-05 Props (holds Rear Yard Service Key on supply crate)
    addPrisonBunk(-1.8, 10.5, Math.PI);
    addPrisonToiletSink(2.9, 13.1, Math.PI);
    addMedicalCabinet(3.1, 7.4, -Math.PI / 2);
    addSupplyCrates(-1.6, 6.2, 0.22, false);
    if (!state.inventoryItems.has('item_yard_key')) {
      const yKeyG = new THREE.Group();
      yKeyG.position.set(-1.6, 0.67, 6.2);
      const yBow = new THREE.Mesh(track(new THREE.TorusGeometry(0.036, 0.011, 6, 12)), matTapeLabel);
      yBow.rotation.x = Math.PI / 2;
      const yShaft = new THREE.Mesh(track(new THREE.BoxGeometry(0.022, 0.011, 0.12)), matTapeLabel);
      yShaft.position.z = 0.072;
      yKeyG.add(yBow, yShaft);
      root.add(yKeyG);
      registerInteractable(
        'item_yard_key',
        'item',
        'Take Detention Supply Cage Key',
        yKeyG,
        new THREE.Vector3(-1.6, 0.72, 6.2),
        [0.52, 0.42, 0.52],
        'Unlocks NE Supply Cage in The Cells',
        'item_yard_key'
      );
    }

    // Cell P-06 Props
    addPrisonBunk(5.2, 10.5, Math.PI);
    addPrisonToiletSink(9.9, 13.1, Math.PI);
    addWallShackles(7.5, 1.65, 13.86, Math.PI);
    addOverturnedChair(8.6, 8.2, 1.1, true);
    addBatteryProp('bat_cells_3', 5.2, 0.6, 10.2);

    // Detention Block Light Switches (flush on walls, both OFF by default -> pitch black until flipped!)
    const cellsCorridorOn = addWallLightSwitch(
      'sw_cells_corridor',
      'circuit_cells_corridor',
      -15.89,
      1.35,
      -2.15,
      Math.PI / 2,
      'Detention Corridor Light Switch'
    );
    const cellsCorridorBounds: RoomLightBounds[] = [
      { minX: -16.0, maxX: 16.0, minZ: -3.2, maxZ: 3.2 },
      { minX: -16.0, maxX: -10.0, minZ: -14.0, maxZ: 14.0 },
      { minX: 11.0, maxX: 16.0, minZ: -14.0, maxZ: 14.0 },
    ];
    for (const [lx, spd] of [
      [-12.5, 3.6],
      [-5.0, 3.8],
      [2.5, 4.2],
      [12.5, 3.4],
    ] as const) {
      addFlickerLight(lx, 3.24, 0, 25.0, 15, spd, true, {
        circuitId: 'circuit_cells_corridor',
        initialOn: cellsCorridorOn,
        caged: true,
        steady: true,
        decay: 0.64,
        color: 0xffd599,
        roomBounds: cellsCorridorBounds,
      });
    }

    const cellsBlockOn = addWallLightSwitch(
      'sw_cells_block',
      'circuit_cells_block',
      11.11,
      1.35,
      3.75,
      Math.PI / 2,
      'Cell Row Overhead Light Switch'
    );
    const cellsBlockBounds: RoomLightBounds[] = [
      { minX: -10.0, maxX: 11.0, minZ: -14.0, maxZ: -3.0 },
      { minX: -10.0, maxX: 11.0, minZ: 3.0, maxZ: 14.0 },
    ];
    for (const [cx, cz, spd] of [
      [-6.5, -8.5, 4.2],
      [0.5, -8.5, 4.4],
      [7.5, -8.5, 4.0],
      [-6.5, 8.5, 4.1],
      [0.5, 8.5, 4.5],
      [7.5, 8.5, 4.3],
    ] as const) {
      addFlickerLight(cx, 3.24, cz, 24.0, 13, spd, true, {
        circuitId: 'circuit_cells_block',
        initialOn: cellsBlockOn,
        caged: true,
        steady: true,
        decay: 0.65,
        color: 0xffd599,
        roomBounds: cellsBlockBounds,
      });
    }

    particles = addAtmosphericParticles(130, 28, 24, 0.3, 3.2, 0.038, 0.28);
    particleDriftY = -0.05;
  }

  // =========================================================================
  // ZONE 3: ST. JUDE LARGE INFIRMARY WARD (COMPLETE ELECTRICAL BLACKOUT)
  // =========================================================================
  else if (zoneId === 'infirmary') {
    defaultSurface = 'tile';
    fogDensity = 0.12;
    ambientIntensity = 0;
    spawnPos = new THREE.Vector3(-13.8, 1.65, 0);
    spawnYaw = -Math.PI / 2;

    addFloorCeiling(-16, 16, -16, 16, matLinoleum, true, 3.7);
    addWall(-16, -16, 16, -16, 3.7, matPlaster);
    addWall(-16, 16, 16, 16, 3.7, matPlaster);
    addWall(-16, -16, -16, 16, 3.7, matPlaster);
    addWall(16, -16, 16, 16, 3.7, matPlaster);
    addCeilingConduit(-15.5, -1.6, 15.5, -1.6, 3.42);
    addCeilingConduit(-15.5, 1.6, 15.5, 1.6, 3.42);

    addDoorPortal(
      'door_infirmary_to_reception',
      -15.8,
      0,
      Math.PI / 2,
      'Return to Main Reception',
      'Isolation Ward',
      'reception',
      matWood,
      false
    );

    // North-West Isolation & Curtain Ward (x = -16..-5.5, z = -16..-5.5) — complete blackout
    addWall(-16, -5.5, -5.5, -5.5, 3.7, matPlaster);
    addWall(-5.5, -16, -5.5, -11.6, 3.7, matPlaster);
    addWall(-5.5, -9.4, -5.5, -5.5, 3.7, matPlaster);
    addSwingingDoor('swing_infirmary_north', -5.5, -10.5, 2.2, 'z', 'Isolation Annex Door', {
      mat: matWood,
      hasViewport: true,
      ceilY: 3.7,
    });
    addCot(-12.5, -11.5, 0);
    addCot(-12.5, -8.2, 0);
    addFilingCabinet(-15.2, -14.8, Math.PI / 2);
    addSupplyCrates(-14.9, -6.5, 0.14, true);
    addOverturnedChair(-9.2, -11.4, 0.55, true);
    addHidingLocker('locker_infirmary_north', -6.6, -14.9, 0);
    addNoteProp('note_18', 'Curtain Wing Audio Log', -12.3, 0.62, -11.4, 0.2);
    addBatteryProp('bat_infirmary_2', -12.4, 0.62, -8.1);
    addNvMark(-15.85, 1.75, -10.5, Math.PI / 2, ['IT CRAWLS LOW', 'BENEATH BEDS 05-12', 'KILL YOUR LAMP'], 2.2, 0.95);

    // Small bedside table holding the Silver Ward Crucifix inside Isolation Annex
    const isoTable = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 0.78, 0.75)), matWood);
    isoTable.position.set(-14.6, 0.39, -13.6);
    root.add(isoTable);
    colliders.push({ minX: -15.02, maxX: -14.18, minZ: -14.02, maxZ: -13.18, active: true });
    if (!state.inventoryItems.has('item_crucifix')) {
      const matCrucifixSilver = track(
        new THREE.MeshStandardMaterial({ color: 0xd6d8dc, roughness: 0.28, metalness: 0.78 })
      );
      const cruxG = new THREE.Group();
      cruxG.position.set(-14.6, 0.78, -13.6);
      const plinth = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.14, 0.06, 10)), matDarkMetal);
      plinth.position.y = 0.03;
      const stem = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.52, 0.045)), matCrucifixSilver);
      stem.position.y = 0.31;
      const crossbar = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.045, 0.34)), matCrucifixSilver);
      crossbar.position.y = 0.41;
      const boss = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.042, 0)), matCrucifixSilver);
      boss.position.y = 0.41;
      cruxG.add(plinth, stem, crossbar, boss);
      root.add(cruxG);
      registerInteractable(
        'item_crucifix',
        'item',
        'Take Ward Crucifix',
        cruxG,
        new THREE.Vector3(-14.6, 1.02, -13.6),
        [0.58, 0.72, 0.58],
        'Repels Stalker Ambushes & Slows Sanity Drain',
        'item_crucifix'
      );
    }

    // South-West Surgical Scrub & Key Bay (x = -16..-5.5, z = 5.5..16) — complete blackout
    addWall(-16, 5.5, -5.5, 5.5, 3.7, matTileWall);
    addWall(-5.5, 5.5, -5.5, 9.4, 3.7, matTileWall);
    addWall(-5.5, 11.6, -5.5, 16, 3.7, matTileWall);
    addSwingingDoor('swing_infirmary_scrub', -5.5, 10.5, 2.2, 'z', 'Surgical Scrub & Prep Door', {
      mat: matMetal,
      hasViewport: true,
      ceilY: 3.7,
    });
    addDesk(-11.5, 12.2, 0, true);
    addMedicalCabinet(-15.1, 9.0, Math.PI / 2);
    addGurney(-14.6, 13.8, Math.PI / 2);
    addFilingCabinet(-9.0, 15.2, Math.PI);
    addWallClipboardRack(-15.86, 1.6, 12.2, Math.PI / 2);
    addHidingLocker('locker_infirmary_scrub', -6.6, 14.9, Math.PI);
    addNoteProp('note_17', 'Blackout Ward Airlock Log', -11.9, 0.82, 12.2, -0.15);
    addBatteryProp('bat_infirmary_1', -11.1, 0.82, 12.4);
    addRevolverAmmoProp('ammo_infirmary', -10.8, 0.82, 12.15);
    addDeodorantProp('deod_infirmary', -12.18, 0.82, 12.28);

    if (!state.inventoryItems.has('item_infirmary_key')) {
      const airlockKeyG = new THREE.Group();
      airlockKeyG.position.set(-11.4, 0.83, 11.95);
      const kBow = new THREE.Mesh(track(new THREE.TorusGeometry(0.04, 0.011, 6, 12)), matTapeLabel);
      kBow.rotation.x = Math.PI / 2;
      const kShaft = new THREE.Mesh(track(new THREE.BoxGeometry(0.022, 0.012, 0.12)), matTapeLabel);
      kShaft.position.z = 0.075;
      airlockKeyG.add(kBow, kShaft);
      root.add(airlockKeyG);
      registerInteractable(
        'item_infirmary_key',
        'item',
        'Take Hydrotherapy Airlock Key',
        airlockKeyG,
        new THREE.Vector3(-11.4, 0.86, 11.95),
        [0.52, 0.42, 0.52],
        'Unlocks East Hydrotherapy Airlock',
        'item_infirmary_key'
      );
    }

    // Main Central Infirmary Ward: 12 Additional Cots (14 total!) + Privacy Curtains & IV Stands
    const matCurtain = track(
      new THREE.MeshStandardMaterial({
        color: 0xc8c8c8,
        roughness: 0.94,
        metalness: 0.0,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      })
    );
    const wardBedCoords: Array<[number, number, number]> = [
      // North Ward Row (6 beds)
      [-2.2, -13.2, 0],
      [1.2, -13.2, 0],
      [4.6, -13.2, 0],
      [8.0, -13.2, 0],
      [-2.2, -6.4, Math.PI],
      [4.6, -6.4, Math.PI],
      // South Ward Row (6 beds)
      [-2.2, 13.2, Math.PI],
      [1.2, 13.2, Math.PI],
      [4.6, 13.2, Math.PI],
      [8.0, 13.2, Math.PI],
      [-2.2, 6.4, 0],
      [4.6, 6.4, 0],
    ];
    wardBedCoords.forEach(([bx, bz, rotY], idx) => {
      addCot(bx, bz, rotY);
      if (idx % 2 === 0) {
        addIvStand(bx + 1.05, bz);
      }
      // Privacy curtain panel suspended between adjacent cots
      if (idx < 3 || (idx >= 6 && idx < 9)) {
        const curtain = new THREE.Mesh(track(new THREE.PlaneGeometry(1.75, 2.1)), matCurtain);
        curtain.rotation.y = Math.PI / 2;
        curtain.position.set(bx + 1.7, 1.35, bz);
        root.add(curtain);
      }
    });

    // Bed #09 secret wheelchair + East Nurses' Island + extra ward clutter
    addWheelchair(1.2, -6.4, 0.45, true);
    addGurney(12.2, -12.6, 0);
    addMedicalCabinet(15.2, -9.2, -Math.PI / 2);
    addSupplyCrates(14.5, 11.4, -0.2, true);
    addFilingCabinet(15.2, 13.6, -Math.PI / 2);
    addOverturnedChair(8.4, 6.5, 0.8, true);
    addRadiator(14.6, -3.6, -Math.PI / 2);
    addDesk(10.8, -5.5, -Math.PI / 2, true);
    addNoteProp('note_19', 'Cemetery Pier Gate Escape Note', 10.7, 0.82, -5.3, 0.2);
    addHidingLocker('locker_infirmary_east', 14.9, 6.8, -Math.PI / 2);

    // St. Jude Ward Breaker Box on the east wall of Surgical Scrub (faces +X into Main Ward)
    const wardBreakerSolved = state.solvedPuzzles.has('ward_breaker');
    const wardBreakerG = new THREE.Group();
    wardBreakerG.position.set(-5.32, 1.45, 7.4);
    wardBreakerG.rotation.y = Math.PI / 2;
    const wbCab = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 1.22, 0.26)), matMetal);
    const wbDoor = new THREE.Mesh(track(new THREE.BoxGeometry(0.8, 1.08, 0.06)), matDarkMetal);
    wbDoor.position.z = 0.13;
    const wbIndicator = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.14, 0.06, 0.04)),
      track(new THREE.MeshBasicMaterial({ color: wardBreakerSolved ? 0xf2f2f2 : 0x383838 }))
    );
    wbIndicator.position.set(0, 0.44, 0.16);
    wardBreakerG.add(wbCab, wbDoor, wbIndicator);
    root.add(wardBreakerG);

    // Maintenance tag mounted right above Ward Breaker Box
    const wbTagCanvas = document.createElement('canvas');
    wbTagCanvas.width = 256;
    wbTagCanvas.height = 96;
    const wbCtx = wbTagCanvas.getContext('2d');
    if (wbCtx) {
      wbCtx.fillStyle = '#141414';
      wbCtx.fillRect(0, 0, 256, 96);
      wbCtx.strokeStyle = '#d4d4d4';
      wbCtx.lineWidth = 4;
      wbCtx.strokeRect(4, 4, 248, 88);
      wbCtx.fillStyle = '#f2f2f2';
      wbCtx.font = 'bold 20px monospace';
      wbCtx.textAlign = 'center';
      wbCtx.fillText('WARD RELAY BUS', 128, 34);
      wbCtx.font = '18px monospace';
      wbCtx.fillText('I UP · II UP · III DN', 128, 66);
    }
    const wbTagTex = track(new THREE.CanvasTexture(wbTagCanvas));
    wbTagTex.colorSpace = THREE.SRGBColorSpace;
    const wbTag = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.86, 0.32)),
      track(new THREE.MeshBasicMaterial({ map: wbTagTex }))
    );
    wbTag.position.set(-5.36, 2.3, 7.4);
    wbTag.rotation.y = Math.PI / 2;
    root.add(wbTag);

    registerInteractable(
      'puzzle_ward_breaker',
      'breaker',
      'St. Jude Ward Breaker Box',
      wardBreakerG,
      new THREE.Vector3(-5.24, 1.45, 7.4),
      [0.9, 1.6, 1.2],
      wardBreakerSolved ? 'Ward Lights Energized' : 'Restore Power to Ward Light Switches',
      'ward_breaker'
    );

    // Ward Light Switches (flush on walls, all OFF by default, require Ward Breaker Box)
    const wardMainOn = addWallLightSwitch(
      'sw_ward_main',
      'circuit_ward_main',
      -5.39,
      1.35,
      6.1,
      Math.PI / 2,
      'Main Ward Light Switch',
      'ward_breaker'
    );
    const wardMainBounds: RoomLightBounds[] = [
      { minX: -5.5, maxX: 16.0, minZ: -16.0, maxZ: 16.0 },
      { minX: -16.0, maxX: -5.5, minZ: -5.5, maxZ: 5.5 },
    ];
    for (const [lx, lz, spd] of [
      [1.2, -10.2, 3.4],
      [9.5, -10.2, 4.2],
      [1.2, 10.2, 3.8],
      [9.5, 10.2, 4.6],
      [-3.5, 0.0, 3.9],
      [9.5, 0.0, 4.1],
    ] as const) {
      addFlickerLight(lx, 3.5, lz, 28.0, 15, spd, true, {
        circuitId: 'circuit_ward_main',
        initialOn: wardMainOn,
        steady: true,
        decay: 0.62,
        color: 0xc8efe0,
        roomBounds: wardMainBounds,
      });
    }

    const wardNorthOn = addWallLightSwitch(
      'sw_ward_north',
      'circuit_ward_north',
      -5.61,
      1.35,
      -8.5,
      -Math.PI / 2,
      'Isolation Annex Light Switch',
      'ward_breaker'
    );
    addFlickerLight(-10.5, 3.5, -10.5, 24.0, 12.5, 4.4, true, {
      circuitId: 'circuit_ward_north',
      initialOn: wardNorthOn,
      steady: true,
      decay: 0.65,
      color: 0xc8efe0,
      roomBounds: [{ minX: -16.0, maxX: -5.5, minZ: -16.0, maxZ: -5.5 }],
    });

    const wardScrubOn = addWallLightSwitch(
      'sw_ward_scrub',
      'circuit_ward_scrub',
      -5.61,
      1.35,
      12.4,
      -Math.PI / 2,
      'Surgical Scrub Light Switch',
      'ward_breaker'
    );
    addFlickerLight(-10.8, 3.5, 10.8, 24.0, 12.5, 4.1, true, {
      circuitId: 'circuit_ward_scrub',
      initialOn: wardScrubOn,
      steady: true,
      decay: 0.65,
      color: 0xc8efe0,
      roomBounds: [{ minX: -16.0, maxX: -5.5, minZ: 5.5, maxZ: 16.0 }],
    });

    const hydroAirlockOpen =
      state.unlockedDoors.has('door_infirmary_to_hydro') ||
      state.unlockedDoors.has('door_infirmary_to_second_floor');
    addDoorPortal(
      'door_infirmary_to_hydro',
      15.8,
      0,
      Math.PI / 2,
      'Hydrotherapy Wing Airlock',
      hydroAirlockOpen
        ? 'Enter Hydrotherapy & Observation Wing'
        : state.inventoryItems.has('item_infirmary_key')
          ? 'Unlock with Hydrotherapy Airlock Key'
          : 'Locked (Search SW Scrub Room for Key)',
      'hydrotherapy',
      matMetal,
      !hydroAirlockOpen
    );

    particles = addAtmosphericParticles(150, 30, 30, 0.35, 3.3, 0.038, 0.3);
    particleDriftY = -0.05;
  }

  // =========================================================================
  // ZONE 3B: SECOND FLOOR — OFFICES, LARGE WARDS, STAFF, STORAGE & HIDDEN LAB
  // =========================================================================
  else if (zoneId === 'second_floor') {
    defaultSurface = 'tile';
    fogDensity = 0.095;
    ambientIntensity = 0;
    spawnPos = new THREE.Vector3(4.3, 1.65, 3.62);
    spawnYaw = 0;

    const ceilY = 3.7;
    addFloorCeiling(-20, 20, -18, 18, matLinoleum, true, ceilY);
    addWall(-20, -18, 20, -18, ceilY, matPlaster);
    addWall(-20, 18, 20, 18, ceilY, matPlaster);
    addWall(-20, -18, -20, 18, ceilY, matPlaster);
    addWall(20, -18, 20, 18, ceilY, matPlaster);

    addCeilingConduit(-19.5, -1.5, 19.5, -1.5, 3.45);
    addCeilingConduit(-19.5, 1.5, 19.5, 1.5, 3.45);

    // Architectural Spine Soffit Beams + Dark Timber Baseboards & Chair Rails
    const matTrim = track(
      new THREE.MeshStandardMaterial({ color: 0x292522, roughness: 0.78, metalness: 0.08 })
    );
    for (const bx of [-16.5, -10.5, -4.5, 1.5, 7.5, 13.5]) {
      const soffit = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.24, 5.0)), matTrim);
      soffit.position.set(bx, ceilY - 0.12, 0);
      root.add(soffit);
    }
    const addWallTrimStrip = (x1: number, z1: number, x2: number, z2: number) => {
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.2) return;
      const cx = (x1 + x2) / 2;
      const cz = (z1 + z2) / 2;
      const horiz = Math.abs(x2 - x1) >= Math.abs(z2 - z1);
      const base = new THREE.Mesh(
        track(new THREE.BoxGeometry(horiz ? len : 0.04, 0.14, horiz ? 0.04 : len)),
        matTrim
      );
      base.position.set(cx, 0.07, cz);
      const rail = new THREE.Mesh(
        track(new THREE.BoxGeometry(horiz ? len : 0.04, 0.08, horiz ? 0.04 : len)),
        matTrim
      );
      rail.position.set(cx, 1.06, cz);
      root.add(base, rail);
    };
    addWallTrimStrip(-19.8, -2.38, -16.3, -2.38);
    addWallTrimStrip(-13.7, -2.38, -6.3, -2.38);
    addWallTrimStrip(-3.7, -2.38, 3.7, -2.38);
    addWallTrimStrip(6.3, -2.38, 19.8, -2.38);
    addWallTrimStrip(-19.8, 2.38, -16.3, 2.38);
    addWallTrimStrip(-13.7, 2.38, -4.3, 2.38);
    addWallTrimStrip(-1.7, 2.38, 3.1, 2.38);
    addWallTrimStrip(5.5, 2.38, 6.7, 2.38);
    addWallTrimStrip(9.3, 2.38, 14.7, 2.38);
    addWallTrimStrip(17.3, 2.38, 19.8, 2.38);

    // Helper: Painted Institutional Doorway Plaque (offset cleanly from wall)
    const addRoomPlaque = (x: number, y: number, z: number, rotY: number, title: string, code?: string) => {
      const plaqueGroup = new THREE.Group();
      plaqueGroup.position.set(x, y, z);
      plaqueGroup.rotation.y = rotY;
      const backing = new THREE.Mesh(track(new THREE.BoxGeometry(1.14, 0.38, 0.03)), matDarkMetal);
      const faceMat = track(
        new THREE.MeshBasicMaterial({
          map: track(createRoomPlaqueTexture(title, code)),
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      const face = new THREE.Mesh(track(new THREE.PlaneGeometry(1.08, 0.32)), faceMat);
      face.position.z = 0.022;
      plaqueGroup.add(backing, face);
      root.add(plaqueGroup);
    };

    // Helper: Moonlit Frosted Barred Exterior Window
    const matFrostMoon = track(
      new THREE.MeshBasicMaterial({
        color: 0x3b4d5e,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const addExteriorBarredWindow = (wx: number, wz: number, rotY: number) => {
      const wg = new THREE.Group();
      wg.position.set(wx, 1.85, wz);
      wg.rotation.y = rotY;
      const frame = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 1.58, 0.08)), matTrim);
      const sill = new THREE.Mesh(track(new THREE.BoxGeometry(2.26, 0.08, 0.16)), matTrim);
      sill.position.set(0, -0.79, 0.04);
      const glass = new THREE.Mesh(track(new THREE.PlaneGeometry(1.88, 1.38)), matFrostMoon);
      glass.position.z = 0.046;
      const mullionH = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.05, 0.05)), matDarkMetal);
      mullionH.position.z = 0.06;
      wg.add(frame, sill, glass, mullionH);
      for (const bx of [-0.62, -0.21, 0.21, 0.62]) {
        const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 1.38, 6)), matDarkMetal);
        bar.position.set(bx, 0, 0.075);
        wg.add(bar);
      }
      root.add(wg);
    };
    for (const wx of [-14.8, -5.0, 4.8, 14.8]) {
      addExteriorBarredWindow(wx, -17.87, 0);
    }
    for (const wx of [-15.0, -5.2, 5.2, 15.8]) {
      addExteriorBarredWindow(wx, 17.87, Math.PI);
    }

    // Blocked West Fire-Escape Stairwell (replaces old exterior-wall elevator)
    const fireFrame = new THREE.Group();
    fireFrame.position.set(-19.86, 0, 0);
    fireFrame.rotation.y = Math.PI / 2;
    const fLeft = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 2.7, 0.16)), matDarkMetal);
    fLeft.position.set(-1.02, 1.35, 0);
    const fRight = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 2.7, 0.16)), matDarkMetal);
    fRight.position.set(1.02, 1.35, 0);
    const fTop = new THREE.Mesh(track(new THREE.BoxGeometry(2.18, 0.18, 0.16)), matDarkMetal);
    fTop.position.set(0, 2.66, 0);
    const fDoorL = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 2.52, 0.08)), matMetal);
    fDoorL.position.set(-0.48, 1.26, 0);
    const fDoorR = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 2.52, 0.08)), matMetal);
    fDoorR.position.set(0.48, 1.26, 0);
    const fChainBar = new THREE.Mesh(track(new THREE.BoxGeometry(1.42, 0.09, 0.14)), matDarkMetal);
    fChainBar.position.set(0, 1.15, 0.06);
    const fPadlock = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.18, 0.08)), matTapeLabel);
    fPadlock.position.set(0, 1.05, 0.12);
    fireFrame.add(fLeft, fRight, fTop, fDoorL, fDoorR, fChainBar, fPadlock);
    root.add(fireFrame);
    addRoomPlaque(-19.84, 2.88, 0, Math.PI / 2, 'FIRE ESCAPE', 'CONDEMNED');
    registerInteractable(
      'door_f2_west_fire_escape',
      'door',
      'Condemned West Fire Escape [Padlocked]',
      fireFrame,
      new THREE.Vector3(-19.65, 1.3, 0),
      [0.6, 2.5, 2.0],
      'Chained shut — inspect stairwell',
      'Heavy steel chains and a rusted fire marshal padlock seal the west stairwell. Use the central Service Elevator in the Spine Corridor.'
    );

    // East Corridor End Sealed Maintenance Bulkhead + Supply Cart
    const eastBulkhead = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 2.6, 2.1)), matDarkMetal);
    eastBulkhead.position.set(19.86, 1.3, 0);
    root.add(eastBulkhead);
    addSupplyCrates(19.1, -1.4, 0.12, true);
    addRadiator(19.6, 1.5, -Math.PI / 2);

    // Subtle dim stairwell/end-hall indicator bulbs (outside roomBounds so dark halls remain dangerous)
    addFlickerLight(-18.4, 3.35, 0, 1.85, 9.5, 3.8, true);
    addFlickerLight(18.6, 3.35, 0, 1.25, 8.5, 4.8, true);

    // Central Spine Corridor Swinging Landing Door & Spine Light Circuit
    addWall(-16.5, -2.5, -16.5, -1.2, ceilY, matPlaster);
    addWall(-16.5, 1.2, -16.5, 2.5, ceilY, matPlaster);
    addSwingingDoor('swing_f2_west_hall', -16.5, 0, 2.4, 'z', 'Second Floor Corridor Doors', {
      mat: matWood,
      hasViewport: true,
      ceilY,
      startOpen: true,
    });

    const f2CorridorOn = addWallLightSwitch(
      'sw_f2_corridor',
      'circuit_f2_corridor',
      -15.8,
      1.35,
      -2.38,
      0,
      'Spine Corridor Light Switch'
    );
    const f2CorridorBounds: RoomLightBounds[] = [
      { minX: -16.5, maxX: 19.6, minZ: -2.5, maxZ: 2.5 },
    ];
    for (const [lx, spd] of [
      [-11.0, 3.9],
      [-1.0, 4.4],
      [9.0, 3.5],
      [15.5, 4.7],
    ] as const) {
      addFlickerLight(lx, 3.48, 0, 16.0, 13.5, spd, true, {
        circuitId: 'circuit_f2_corridor',
        initialOn: f2CorridorOn,
        steady: true,
        decay: 0.68,
        color: 0xd5eee2,
        roomBounds: f2CorridorBounds,
      });
    }

    // North Spine Partition (z = -2.5): Doorways at x = -15.0 (Staff), x = -5.0 (Admin), x = +5.0 (Director), SOLID from +6.2..+20.0 (conceals Hidden Lab!)
    addWall(-20, -2.5, -16.2, -2.5, ceilY, matPlaster);
    addWall(-13.8, -2.5, -6.2, -2.5, ceilY, matPlaster);
    addWall(-3.8, -2.5, 3.8, -2.5, ceilY, matPlaster);
    addWall(6.2, -2.5, 20.0, -2.5, ceilY, matPlaster);

    addSwingingDoor('swing_f2_staff', -15.0, -2.5, 2.4, 'x', 'Staff Break Lounge Door', {
      mat: matWood,
      hasViewport: true,
      ceilY,
    });
    addSwingingDoor('swing_f2_admin', -5.0, -2.5, 2.4, 'x', 'Main Administration Door', {
      mat: matWood,
      hasViewport: true,
      ceilY,
    });
    addSwingingDoor('swing_f2_director', 5.0, -2.5, 2.4, 'x', 'Medical Director Office Door', {
      mat: matWood,
      hasViewport: true,
      ceilY,
    });
    addRoomPlaque(-15.0, 2.88, -2.36, 0, 'STAFF LOUNGE', 'RM 201');
    addRoomPlaque(-5.0, 2.88, -2.36, 0, 'ADMINISTRATION', 'RM 202');
    addRoomPlaque(5.0, 2.88, -2.36, 0, 'MEDICAL DIRECTOR', 'DR. MERCER');

    // North Interior Dividers: Staff <-> Admin (x = -10, connecting door at z = -10.4), Admin <-> Director (x = 0, solid)
    addWall(-10, -18, -10, -11.6, ceilY, matPlaster);
    addWall(-10, -9.2, -10, -2.5, ceilY, matPlaster);
    addSwingingDoor('swing_f2_staff_admin', -10, -10.4, 2.4, 'z', 'Records Connecting Door', {
      mat: matWood,
      hasViewport: true,
      ceilY,
    });
    addWall(0, -18, 0, -2.5, ceilY, matPlaster);

    // Director's Office <-> Hidden Secret Laboratory Partition (x = +10, hidden bookshelf opening z = -14.2..-11.8)
    addWall(10, -18, 10, -14.2, ceilY, matPlaster);
    addDoorLintel(10, -14.2, 10, -11.8, 2.65, ceilY, matPlaster);
    addWall(10, -11.8, 10, -2.5, ceilY, matPlaster);

    // Helper: Tall Industrial Metal Shelf Rack
    const addIndustrialRack = (rx: number, rz: number, rotY = 0) => {
      const rg = new THREE.Group();
      rg.position.set(rx, 0, rz);
      rg.rotation.y = rotY;
      for (const sx of [-1.05, 1.05]) {
        for (const sz of [-0.32, 0.32]) {
          const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.15, 0.06)), matDarkMetal);
          post.position.set(sx, 1.075, sz);
          rg.add(post);
        }
      }
      for (const sy of [0.22, 0.85, 1.48, 2.08]) {
        const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(2.16, 0.05, 0.68)), matMetal);
        shelf.position.set(0, sy, 0);
        rg.add(shelf);
      }
      for (const [bx, by, bz] of [
        [-0.6, 0.42, 0],
        [0.45, 0.42, 0.04],
        [-0.3, 1.06, -0.02],
        [0.55, 1.06, 0.02],
        [-0.4, 1.66, 0],
      ] as const) {
        const crate = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.34, 0.44)), matWood);
        crate.position.set(bx, by, bz);
        rg.add(crate);
      }
      root.add(rg);
      const halfW = Math.abs(Math.cos(rotY)) * 1.1 + Math.abs(Math.sin(rotY)) * 0.36;
      const halfD = Math.abs(Math.sin(rotY)) * 1.1 + Math.abs(Math.cos(rotY)) * 0.36;
      colliders.push({ minX: rx - halfW, maxX: rx + halfW, minZ: rz - halfD, maxZ: rz + halfD, active: true });
    };

    // Helper: Mahogany Office Bookcase (used along Director's Office walls + sliding door)
    const buildMahoganyBookcase = (width: number, height: number, depth: number): THREE.Group => {
      const bg = new THREE.Group();
      const frameBack = new THREE.Mesh(track(new THREE.BoxGeometry(depth * 0.25, height, width)), matWood);
      frameBack.position.set(-depth * 0.36, height / 2, 0);
      const sideA = new THREE.Mesh(track(new THREE.BoxGeometry(depth, height, 0.08)), matWood);
      sideA.position.set(0, height / 2, -width / 2 + 0.04);
      const sideB = new THREE.Mesh(track(new THREE.BoxGeometry(depth, height, 0.08)), matWood);
      sideB.position.set(0, height / 2, width / 2 - 0.04);
      const crown = new THREE.Mesh(track(new THREE.BoxGeometry(depth + 0.06, 0.12, width + 0.08)), matDarkMetal);
      crown.position.set(0, height - 0.06, 0);
      bg.add(frameBack, sideA, sideB, crown);
      for (let sy = 0.24; sy <= height - 0.35; sy += 0.56) {
        const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(depth * 0.9, 0.05, width - 0.12)), matWood);
        shelf.position.set(0, sy, 0);
        bg.add(shelf);
        for (let b = 0; b < 7; b++) {
          const bz = -width * 0.39 + (b / 6) * (width * 0.78);
          const bh = 0.28 + ((b * 7) % 3) * 0.05;
          const book = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.22, bh, 0.12)),
            b % 2 === 0 ? matDarkMetal : matTapeLabel
          );
          book.position.set(-0.02, sy + bh / 2 + 0.025, bz);
          bg.add(book);
        }
      }
      return bg;
    };

    // -----------------------------------------------------------------------
    // ROOM 1 (NW): STAFF BREAK ROOM & NURSE DUTY LOUNGE (x = -20..-10, z = -18..-2.5)
    // -----------------------------------------------------------------------
    const staffTableG = new THREE.Group();
    staffTableG.position.set(-15.8, 0, -10.8);
    const stTop = new THREE.Mesh(track(new THREE.CylinderGeometry(0.95, 0.95, 0.07, 14)), matWood);
    stTop.position.y = 0.76;
    const stCol = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.32, 0.74, 10)), matDarkMetal);
    stCol.position.y = 0.37;
    const mug = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.04, 0.095, 8)), matTapeLabel);
    mug.position.set(0.32, 0.84, 0.22);
    staffTableG.add(stTop, stCol, mug);
    root.add(staffTableG);
    colliders.push({ minX: -16.8, maxX: -14.8, minZ: -11.8, maxZ: -9.8, active: true });
    addOverturnedChair(-17.1, -10.6, 0.3, false);
    addOverturnedChair(-14.6, -11.9, -0.5, true);

    // Night Duty Chalkboard on West Wall (hints at Orderly Ladder & East Wall anomaly)
    const chalkGroup = new THREE.Group();
    chalkGroup.position.set(-19.86, 1.72, -8.8);
    chalkGroup.rotation.y = Math.PI / 2;
    const chalkFrame = new THREE.Mesh(track(new THREE.BoxGeometry(2.15, 1.28, 0.05)), matWood);
    const chalkFace = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.96, 1.12)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createChalkboardTexture()),
          roughness: 0.9,
          metalness: 0.02,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    chalkFace.position.z = 0.032;
    const chalkLedge = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.05, 0.12)), matWood);
    chalkLedge.position.set(0, -0.64, 0.06);
    chalkGroup.add(chalkFrame, chalkFace, chalkLedge);
    root.add(chalkGroup);

    // Kitchenette Counter & Rusted Break Refrigerator
    const counterG = new THREE.Group();
    counterG.position.set(-17.6, 0, -17.3);
    const cBase = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.9, 0.78)), matMetal);
    cBase.position.y = 0.45;
    const cTop = new THREE.Mesh(track(new THREE.BoxGeometry(2.68, 0.06, 0.84)), matTapeLabel);
    cTop.position.y = 0.92;
    const urn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.16, 0.36, 10)), matDarkMetal);
    urn.position.set(0.65, 1.12, 0);
    counterG.add(cBase, cTop, urn);
    root.add(counterG);
    colliders.push({ minX: -19.0, maxX: -16.2, minZ: -17.8, maxZ: -16.8, active: true });

    const fridgeG = new THREE.Group();
    fridgeG.position.set(-19.3, 0, -16.6);
    const fBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.82, 1.92, 0.82)), matPlaster);
    fBody.position.y = 0.96;
    const fSeam = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.04, 0.84)), matDarkMetal);
    fSeam.position.y = 1.32;
    const fHandle = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.34, 0.08)), matDarkMetal);
    fHandle.position.set(0.42, 1.05, 0.25);
    fridgeG.add(fBody, fSeam, fHandle);
    root.add(fridgeG);
    colliders.push({ minX: -19.75, maxX: -18.85, minZ: -17.1, maxZ: -16.1, active: true });

    addWallClipboardRack(-19.86, 1.6, -12.0, Math.PI / 2);
    addOpenStorageLocker(-12.6, -17.3, 0);
    addHidingLocker('locker_f2_staff', -11.2, -17.3, 0);
    addRadiator(-19.6, -6.5, Math.PI / 2);
    addNoteProp('note_24', 'Second Floor Staff Duty Memo', -15.7, 0.8, -10.8, 0.24);
    addBatteryProp('bat_f2_staff', -17.6, 0.96, -17.2);
    addDeodorantProp('deod_f2_staff', -12.6, 0.95, -17.28);

    const f2StaffOn = addWallLightSwitch(
      'sw_f2_staff',
      'circuit_f2_staff',
      -13.6,
      1.35,
      -2.62,
      Math.PI,
      'Staff Break Lounge Light Switch'
    );
    addFlickerLight(-15.0, 3.48, -10.2, 22.0, 14.5, 3.8, true, {
      circuitId: 'circuit_f2_staff',
      initialOn: f2StaffOn,
      steady: true,
      decay: 0.64,
      color: 0xffdda4,
      roomBounds: [{ minX: -20.0, maxX: -10.0, minZ: -18.0, maxZ: -2.5 }],
    });

    // -----------------------------------------------------------------------
    // ROOM 2 (NORTH-CENTER WEST): MAIN ADMINISTRATION & RECORDS OFFICES (x = -10..0, z = -18..-2.5)
    // -----------------------------------------------------------------------
    addDesk(-7.2, -7.2, 0, true);
    addDesk(-2.8, -7.2, 0, true);
    addDesk(-5.0, -14.2, 0, true);
    // Clerical typewriter & stacked folders on central records desk
    const twBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.16, 0.36)), matDarkMetal);
    twBody.position.set(-7.3, 0.9, -7.1);
    const twPaper = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.18, 0.02)), matPaper);
    twPaper.position.set(-7.3, 1.04, -7.22);
    twPaper.rotation.x = -0.22;
    const shadeMat = track(new THREE.MeshStandardMaterial({ color: 0x3f4f42, roughness: 0.45, metalness: 0.2 }));
    for (const [lx, lz] of [
      [-7.75, -7.38],
      [-3.35, -7.38],
      [-5.55, -14.38],
    ] as const) {
      const shade = new THREE.Mesh(track(new THREE.ConeGeometry(0.14, 0.12, 10)), shadeMat);
      shade.position.set(lx, 1.15, lz);
      root.add(shade);
    }
    root.add(twBody, twPaper);

    addOverturnedChair(-7.2, -8.3, 0.35, false);
    addOverturnedChair(-2.9, -8.4, -0.45, true);
    addOverturnedChair(-4.9, -15.3, 0.18, false);
    addFilingCabinet(-9.4, -15.4, Math.PI / 2);
    addFilingCabinet(-9.4, -14.5, Math.PI / 2);
    addFilingCabinet(-9.4, -13.6, Math.PI / 2);
    addFilingCabinet(-0.6, -15.4, -Math.PI / 2);
    addFilingCabinet(-0.6, -14.5, -Math.PI / 2);
    addHidingLocker('locker_f2_admin', -1.2, -17.3, 0);
    addWallClipboardRack(-5.0, 1.65, -17.86, 0);

    addNoteProp('note_25', 'Director Suite Security Ledger', -2.75, 0.83, -7.15, -0.2);
    addRevolverAmmoProp('ammo_f2_admin', -7.0, 0.83, -7.25);

    const f2OfficesOn = addWallLightSwitch(
      'sw_f2_offices',
      'circuit_f2_offices',
      -3.6,
      1.35,
      -2.62,
      Math.PI,
      'Main Administration Light Switch'
    );
    addFlickerLight(-5.0, 3.48, -10.5, 22.0, 14.5, 4.1, true, {
      circuitId: 'circuit_f2_offices',
      initialOn: f2OfficesOn,
      steady: true,
      decay: 0.64,
      color: 0xd5eee2,
      roomBounds: [{ minX: -10.0, maxX: 0.0, minZ: -18.0, maxZ: -2.5 }],
    });

    // -----------------------------------------------------------------------
    // ROOM 3 (NORTH-CENTER): DR. MERCER'S MEDICAL DIRECTOR OFFICE (x = 0..+10, z = -18..-2.5)
    // -----------------------------------------------------------------------
    // Director's woven floor rug (thick bevel & polygonOffset eliminate floor Z-fighting)
    const rugMat = track(
      new THREE.MeshStandardMaterial({
        map: track(createWovenRugTexture()),
        roughness: 0.94,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const rug = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 0.024, 6.2)), rugMat);
    rug.position.set(4.8, 0.015, -11.5);
    root.add(rug);

    // Executive Mahogany Desk + Leather Armchair
    const execDesk = addDesk(4.6, -12.6, 0, true);
    execDesk.scale.set(1.35, 1.04, 1.2);
    const execChair = new THREE.Group();
    execChair.position.set(4.6, 0, -14.1);
    const ecSeat = new THREE.Mesh(track(new THREE.BoxGeometry(0.64, 0.12, 0.62)), matDarkMetal);
    ecSeat.position.y = 0.52;
    const ecBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.64, 0.78, 0.12)), matDarkMetal);
    ecBack.position.set(0, 0.92, -0.26);
    const ecPed = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.28, 0.46, 8)), matMetal);
    ecPed.position.y = 0.23;
    execChair.add(ecSeat, ecBack, ecPed);
    root.add(execChair);
    colliders.push({ minX: 4.2, maxX: 5.0, minZ: -14.5, maxZ: -13.7, active: true });

    // Framed Medical Anatomical Chart on West Wall of Director's Office (away from North windows)
    const chartGroup = new THREE.Group();
    chartGroup.position.set(0.14, 1.85, -10.5);
    chartGroup.rotation.y = Math.PI / 2;
    const chartFrame = new THREE.Mesh(track(new THREE.BoxGeometry(2.05, 1.32, 0.05)), matWood);
    const chartCanvas = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.86, 1.14)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createAnatomicalChartTexture()),
          roughness: 0.75,
          metalness: 0.02,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    chartCanvas.position.z = 0.032;
    chartGroup.add(chartFrame, chartCanvas);
    root.add(chartGroup);

    addFilingCabinet(0.6, -15.6, Math.PI / 2);
    addFilingCabinet(0.6, -14.7, Math.PI / 2);
    addHidingLocker('locker_f2_director', 1.2, -17.3, 0);
    addBatteryProp('bat_f2_director', 5.2, 0.85, -12.5);

    // Static decorative bookcase along north-east corner of Director's Office
    const sideBookcase = buildMahoganyBookcase(2.2, 2.55, 0.48);
    sideBookcase.position.set(8.2, 0, -17.65);
    sideBookcase.rotation.y = -Math.PI / 2;
    root.add(sideBookcase);
    colliders.push({ minX: 7.0, maxX: 9.4, minZ: -17.95, maxZ: -17.35, active: true });

    // Sliding Mahogany Bookshelf concealing the Secret Laboratory doorway (x = +9.62, doorway at z = -14.2..-11.8)
    secretLabBookshelfOpen = state.unlockedDoors.has('hidden_lab_bookshelf');
    const slidingBookcase = buildMahoganyBookcase(2.55, 2.62, 0.46);
    const shelfClosedZ = -13.0;
    const shelfOpenZ = -10.35;
    slidingBookcase.position.set(9.62, 0, secretLabBookshelfOpen ? shelfOpenZ : shelfClosedZ);
    root.add(slidingBookcase);

    // Oiled steel floor guide track visible beneath the sliding bookcase
    const railTrack = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.024, 5.4)), matMetal);
    railTrack.position.set(9.62, 0.015, -11.7);
    root.add(railTrack);

    const bookshelfCol: AabbCollider = {
      minX: 9.35,
      maxX: 10.05,
      minZ: -14.3,
      maxZ: -11.7,
      id: 'col_hidden_lab_bookshelf',
      active: !secretLabBookshelfOpen,
    };
    colliders.push(bookshelfCol);
    secretLabBookshelf = slidingBookcase;
    secretLabBookshelfTargetZ = secretLabBookshelfOpen ? shelfOpenZ : shelfClosedZ;
    secretLabBookshelfCollider = bookshelfCol;

    // Concealed Tilted Book Switch beside the bookcase (x = +9.68, z = -15.15)
    const switchPed = new THREE.Group();
    switchPed.position.set(9.68, 0, -15.15);
    const pedStand = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 1.28, 0.62)), matWood);
    pedStand.position.y = 0.64;
    const tiltedBook = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.34, 0.09)), matTapeLabel);
    tiltedBook.position.set(-0.08, 1.44, 0);
    tiltedBook.rotation.z = secretLabBookshelfOpen ? 0.48 : -0.22;
    const latchPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.16, 0.18)), matMetal);
    latchPlate.position.set(-0.22, 1.24, 0);
    switchPed.add(pedStand, tiltedBook, latchPlate);
    root.add(switchPed);
    colliders.push({ minX: 9.38, maxX: 9.96, minZ: -15.5, maxZ: -14.8, active: true });

    registerInteractable(
      'switch_hidden_lab_bookshelf',
      'secret_switch',
      secretLabBookshelfOpen
        ? 'Sliding Bookcase Open'
        : 'Pull Tilted Anatomy Book',
      tiltedBook,
      new THREE.Vector3(9.55, 1.4, -15.15),
      [0.75, 0.9, 0.75],
      secretLabBookshelfOpen
        ? 'Hidden Secret Laboratory exposed'
        : 'Engages concealed bookcase rail motor',
      'hidden_lab_bookshelf'
    );

    addNvMark(9.86, 1.85, -15.15, -Math.PI / 2, ['SECRET PASSAGE', 'PULL BOOK LEVER', 'LAB #408 ->'], 1.75, 0.85);

    const f2DirectorOn = addWallLightSwitch(
      'sw_f2_director',
      'circuit_f2_director',
      6.4,
      1.35,
      -2.62,
      Math.PI,
      'Director Office Light Switch'
    );
    addFlickerLight(5.0, 3.48, -10.5, 22.0, 14.5, 3.6, true, {
      circuitId: 'circuit_f2_director',
      initialOn: f2DirectorOn,
      steady: true,
      decay: 0.64,
      color: 0xffcf8f,
      roomBounds: [{ minX: 0.0, maxX: 10.0, minZ: -18.0, maxZ: -2.5 }],
    });

    // -----------------------------------------------------------------------
    // ROOM 4 (NE CONCEALED): HIDDEN SECRET LABORATORY — SUBJECT #408 CREATION CHAMBER
    // (x = +10..+20, z = -18..-2.5, walled off from Spine, entered ONLY via Sliding Bookshelf)
    // -----------------------------------------------------------------------
    const labFloorTex = track(textures.hydroTile.clone());
    labFloorTex.repeat.set(5, 8);
    labFloorTex.needsUpdate = true;
    const labTileMat = track(
      new THREE.MeshStandardMaterial({
        map: labFloorTex,
        roughness: 0.44,
        metalness: 0.08,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const labTileAccent = new THREE.Mesh(track(new THREE.BoxGeometry(9.75, 0.028, 15.2)), labTileMat);
    labTileAccent.position.set(15.0, 0.016, -10.25);
    const labThreshold = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.032, 2.42)), matMetal);
    labThreshold.position.set(10.0, 0.017, -13.0);
    root.add(labTileAccent, labThreshold);

    // Centerpiece: 1981 Compound 408 Injection Restraint Chair (x = +15.0, z = -10.5)
    const chairBase = new THREE.Group();
    chairBase.position.set(15.0, 0, -10.5);
    chairBase.rotation.y = -Math.PI / 4;
    const pedFoot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.45, 0.56, 0.16, 12)), matDarkMetal);
    pedFoot.position.y = 0.08;
    const pedColumn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.18, 0.48, 10)), matMetal);
    pedColumn.position.y = 0.36;
    const seatPan = new THREE.Mesh(track(new THREE.BoxGeometry(0.74, 0.12, 0.72)), matDarkMetal);
    seatPan.position.set(0, 0.62, 0);
    const backRest = new THREE.Mesh(track(new THREE.BoxGeometry(0.72, 1.02, 0.12)), matDarkMetal);
    backRest.position.set(0, 1.08, -0.34);
    backRest.rotation.x = -0.24;
    const headRest = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.28, 0.14)), matPlaster);
    headRest.position.set(0, 1.62, -0.49);
    headRest.rotation.x = -0.24;
    for (const side of [-1, 1]) {
      const armRest = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.08, 0.66)), matMetal);
      armRest.position.set(side * 0.42, 0.84, 0.04);
      const cuff = new THREE.Mesh(track(new THREE.TorusGeometry(0.065, 0.016, 6, 10)), matDarkMetal);
      cuff.position.set(side * 0.42, 0.9, 0.24);
      cuff.rotation.x = Math.PI / 2;
      chairBase.add(armRest, cuff);
    }
    const legRest = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.1, 0.52)), matDarkMetal);
    legRest.position.set(0, 0.42, 0.52);
    legRest.rotation.x = 0.68;
    chairBase.add(pedFoot, pedColumn, seatPan, backRest, headRest, legRest);
    root.add(chairBase);
    colliders.push({ minX: 14.35, maxX: 15.65, minZ: -11.2, maxZ: -9.8, active: true });
    addIvStand(16.1, -11.0);

    // Overhead Articulated Surgical Lamp Rig + Copper Serum Manifold Pipes from Vats
    const surgMount = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 10)), matDarkMetal);
    surgMount.position.set(15.0, ceilY - 0.11, -10.5);
    const surgArm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.045, 1.15, 8)), matMetal);
    surgArm.position.set(15.0, ceilY - 0.72, -10.5);
    const surgDish = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 0.22, 0.18, 16)), matMetal);
    surgDish.position.set(15.0, ceilY - 1.32, -10.5);
    root.add(surgMount, surgArm, surgDish);

    const matCopperPipe = track(
      new THREE.MeshStandardMaterial({ color: 0x6f5a48, roughness: 0.42, metalness: 0.58 })
    );
    const vatHeaderPipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.055, 4.6, 8)), matCopperPipe);
    vatHeaderPipe.rotation.z = Math.PI / 2;
    vatHeaderPipe.position.set(16.2, 2.82, -16.8);
    const serumFeedPipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.045, 6.4, 8)), matCopperPipe);
    serumFeedPipe.rotation.x = Math.PI / 2;
    serumFeedPipe.position.set(15.0, 2.95, -13.6);
    root.add(vatHeaderPipe, serumFeedPipe);

    // Backlit Wall X-Ray Lightbox (East Wall of Hidden Lab)
    const xrayGroup = new THREE.Group();
    xrayGroup.position.set(19.86, 1.75, -14.5);
    xrayGroup.rotation.y = -Math.PI / 2;
    const xrayBox = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 1.32, 0.12)), matDarkMetal);
    const xrayFilm = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.94, 1.16)),
      track(
        new THREE.MeshBasicMaterial({
          map: track(createXrayLightboxTexture()),
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    xrayFilm.position.z = 0.068;
    xrayGroup.add(xrayBox, xrayFilm);
    root.add(xrayGroup);
    const xrayGlow = new THREE.PointLight(0xa8c6db, 1.25, 4.5, 1.6);
    xrayGlow.position.set(19.4, 1.75, -14.5);
    root.add(xrayGlow);

    // Three Pressurized Glass Specimen Cylinders along North Lab Wall (middle vat cracked with glass shards)
    const vatGlassMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xaab4b0,
        roughness: 0.25,
        metalness: 0.12,
        transparent: true,
        opacity: 0.36,
      })
    );
    for (const [vx, vz, cracked] of [
      [14.2, -16.8, false],
      [16.2, -16.8, true],
      [18.2, -16.8, false],
    ] as const) {
      const vg = new THREE.Group();
      vg.position.set(vx, 0, vz);
      const basePed = new THREE.Mesh(track(new THREE.CylinderGeometry(0.46, 0.52, 0.36, 14)), matDarkMetal);
      basePed.position.y = 0.18;
      const topCap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.46, 0.46, 0.26, 14)), matDarkMetal);
      topCap.position.y = 2.45;
      const vatStrut = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 6)), matCopperPipe);
      vatStrut.position.set(0, 2.95, 0);
      const glassCyl = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.4, 0.4, 1.98, 14)),
        vatGlassMat
      );
      glassCyl.position.y = 1.35;
      const innerCore = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.16, 0.12, cracked ? 0.55 : 1.38, 10)),
        matDarkMetal
      );
      innerCore.position.y = cracked ? 0.65 : 1.25;
      vg.add(basePed, topCap, vatStrut, glassCyl, innerCore);
      if (cracked) {
        const crackLine = new THREE.Mesh(track(new THREE.BoxGeometry(0.02, 0.95, 0.02)), matDarkMetal);
        crackLine.position.set(0.14, 1.35, 0.39);
        crackLine.rotation.z = 0.38;
        vg.add(crackLine);
        for (const [sx, sz, sRot] of [
          [-0.28, 0.72, 0.4],
          [0.12, 0.85, 1.1],
          [0.34, 0.68, -0.7],
          [-0.08, 0.62, 0.8],
        ] as const) {
          const shard = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.015, 0.09)), vatGlassMat);
          shard.position.set(sx, 0.036, sz);
          shard.rotation.y = sRot;
          vg.add(shard);
        }
      }
      root.add(vg);
      colliders.push({ minX: vx - 0.52, maxX: vx + 0.52, minZ: vz - 0.52, maxZ: vz + 0.52, active: true });
    }

    // Stainless Steel Lab Bench & Centrifuge / Serum Vials (East Lab Wall)
    const labBench = new THREE.Group();
    labBench.position.set(18.7, 0, -9.8);
    const lbTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.08, 4.4)), matMetal);
    lbTop.position.y = 0.9;
    const lbCab = new THREE.Mesh(track(new THREE.BoxGeometry(0.98, 0.86, 4.2)), matDarkMetal);
    lbCab.position.y = 0.43;
    const centrifuge = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.28, 0.34, 12)), matTapeLabel);
    centrifuge.position.set(0, 1.11, -1.25);
    const microscope = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.38, 0.22)), matDarkMetal);
    microscope.position.set(-0.1, 1.13, 1.25);
    for (let v = 0; v < 5; v++) {
      const vial = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 8)), matTapeLabel);
      vial.position.set(-0.22 + (v % 2) * 0.08, 1.01, -0.45 + v * 0.09);
      labBench.add(vial);
    }
    labBench.add(lbTop, lbCab, centrifuge, microscope);
    root.add(labBench);
    colliders.push({ minX: 18.05, maxX: 19.35, minZ: -12.1, maxZ: -7.5, active: true });

    // South Lab Supply Rack & Hiding Locker
    addDesk(12.8, -5.2, 0, true);
    addMedicalCabinet(11.0, -16.8, 0);
    addHidingLocker('locker_f2_lab', 11.4, -3.5, 0);

    // Collectibles inside the Hidden Secret Laboratory
    addNoteProp('note_26', 'Compound 408 Physiological Log', 18.5, 0.94, -8.8, -0.2);
    addRevolverAmmoProp('ammo_f2_lab', 12.9, 0.83, -5.15);
    addDeodorantProp('deod_f2_lab', 12.25, 0.83, -5.2);

    addRevolverAmmoProp('ammo_f2_lab_bench', 18.42, 0.94, -11.35);
    addBatteryProp('bat_f2_lab', 18.45, 0.94, -10.85);

    addNvMark(12.2, 1.85, -17.85, 0, ['SUBJECT #408 ORIGIN', 'COMPOUND 408: 400CC', 'OPTIC LOSS -> CRAWL'], 2.4, 1.0);

    const f2LabOn = addWallLightSwitch(
      'sw_f2_lab',
      'circuit_f2_lab',
      10.22,
      1.35,
      -15.1,
      Math.PI / 2,
      'Surgical Chamber Light Switch'
    );
    addFlickerLight(15.0, ceilY - 1.48, -10.5, 24.0, 15.0, 4.9, false, {
      circuitId: 'circuit_f2_lab',
      initialOn: f2LabOn,
      steady: true,
      decay: 0.6,
      color: 0xbdebe3,
      roomBounds: [{ minX: 10.0, maxX: 20.0, minZ: -18.0, maxZ: -2.5 }],
    });

    // -----------------------------------------------------------------------
    // SOUTH SPINE PARTITION (z = +2.5):
    // Doorways at x = -15.0 (Storage), x = -3.0 (Ward West), SERVICE ELEVATOR CORE at x = +4.3, x = +8.0 (Ward East), x = +16.0 (Orderly Room)
    // -----------------------------------------------------------------------
    addWall(-20, 2.5, -16.2, 2.5, ceilY, matPlaster);
    addWall(-13.8, 2.5, -4.2, 2.5, ceilY, matPlaster);
    addWall(-1.8, 2.5, 3.25, 2.5, ceilY, matPlaster);
    addDoorLintel(3.25, 2.5, 5.35, 2.5, 2.75, ceilY, matPlaster);
    addWall(5.35, 2.5, 6.8, 2.5, ceilY, matPlaster);
    addWall(9.2, 2.5, 14.8, 2.5, ceilY, matPlaster);
    addWall(17.2, 2.5, 20.0, 2.5, ceilY, matPlaster);

    // Enclosed Floor 2 Service Elevator Shaft (x = 3.2..5.4, z = 2.5..4.95, directly aligned above Floor 1 Reception Shaft!)
    addFloorCeiling(3.2, 5.4, 2.5, 4.95, matDarkMetal, true, 3.15, 0.015, matCeilingConcrete);
    addWall(3.2, 2.5, 3.2, 4.95, ceilY, matPlaster);
    addWall(5.4, 2.5, 5.4, 4.95, ceilY, matPlaster);
    addWall(3.2, 4.95, 5.4, 4.95, ceilY, matPlaster);
    buildServiceElevatorCab({
      id: 'elevator_second_floor_to_reception',
      x: 4.3,
      z: 2.5,
      rotY: Math.PI,
      currentFloor: 2,
      targetZone: 'reception',
      label: 'Service Elevator (Floor 2)',
      subLabel: 'Ride Down to Main Reception Lobby',
      locked: false,
    });
    addRoomPlaque(4.3, 3.04, 2.36, Math.PI, 'SERVICE ELEVATOR', '1F · 2F');

    addSwingingDoor('swing_f2_storage', -15.0, 2.5, 2.4, 'x', 'Supply & File Storage Door', {
      mat: matMetal,
      hasViewport: true,
      ceilY,
    });
    addSwingingDoor('swing_f2_ward_w', -3.0, 2.5, 2.4, 'x', 'Upper Ward West Door', {
      mat: matWood,
      hasViewport: true,
      ceilY,
    });
    addSwingingDoor('swing_f2_ward_e', 8.0, 2.5, 2.4, 'x', 'Upper Ward East Door', {
      mat: matWood,
      hasViewport: true,
      ceilY,
    });
    addSwingingDoor('swing_f2_orderly', 16.0, 2.5, 2.4, 'x', 'Orderly Equipment Room Door', {
      mat: matMetal,
      hasViewport: true,
      ceilY,
    });
    addRoomPlaque(-15.0, 2.88, 2.36, Math.PI, 'ARCHIVE STORAGE', 'RM 204');
    addRoomPlaque(-3.0, 2.88, 2.36, Math.PI, 'UPPER WARD W', 'WARD B-1');
    addRoomPlaque(8.0, 2.88, 2.36, Math.PI, 'UPPER WARD E', 'WARD B-2');
    addRoomPlaque(16.0, 2.88, 2.36, Math.PI, 'ORDERLY SUPPLY', 'RM 206');

    // South Interior Dividers (x = -10 and x = +12 with connecting doorways for stealth loops)
    addWall(-10, 2.5, -10, 9.3, ceilY, matPlaster);
    addWall(-10, 11.7, -10, 18.0, ceilY, matPlaster);
    addSwingingDoor('swing_f2_storage_ward', -10, 10.5, 2.4, 'z', 'Storage-to-Ward Door', {
      mat: matMetal,
      hasViewport: true,
      ceilY,
    });

    addWall(12, 2.5, 12, 9.3, ceilY, matPlaster);
    addWall(12, 11.7, 12, 18.0, ceilY, matPlaster);
    addSwingingDoor('swing_f2_ward_orderly', 12, 10.5, 2.4, 'z', 'Ward-to-Orderly Door', {
      mat: matMetal,
      hasViewport: true,
      ceilY,
    });

    // -----------------------------------------------------------------------
    // ROOM 5 (SW): SUPPLY & ARCHIVE STORAGE ROOMS (x = -20..-10, z = +2.5..+18)
    // Includes Concealed Ceiling Attic Hatch in North Bay (-14.2, 3.68, 6.2)
    // -----------------------------------------------------------------------
    addWall(-20, 10.0, -13.5, 10.0, ceilY, matPlaster);
    addIndustrialRack(-17.8, 5.2, 0);
    addIndustrialRack(-17.8, 7.8, 0);
    addIndustrialRack(-17.8, 12.6, 0);
    addIndustrialRack(-17.8, 15.6, 0);
    addSupplyCrates(-12.2, 4.2, 0.25, true);
    addSupplyCrates(-12.2, 16.6, -0.18, true);
    addFilingCabinet(-11.2, 17.3, Math.PI);
    addFilingCabinet(-12.0, 17.3, Math.PI);
    addHidingLocker('locker_f2_storage', -19.2, 17.2, Math.PI / 2);

    // Concealed Ceiling Attic Hatch + Pull Cord + Deployable Wooden Extension Ladder
    const atticHatchUnlocked = state.unlockedDoors.has('second_floor_attic_hatch');
    const hasAtticLadder = state.inventoryItems.has('item_attic_ladder');
    const hatchGroup = new THREE.Group();
    hatchGroup.position.set(-14.2, ceilY - 0.04, 6.2);
    const hTrimF = new THREE.Mesh(track(new THREE.BoxGeometry(1.54, 0.12, 0.14)), matWood);
    hTrimF.position.set(0, 0, 0.72);
    const hTrimB = new THREE.Mesh(track(new THREE.BoxGeometry(1.54, 0.12, 0.14)), matWood);
    hTrimB.position.set(0, 0, -0.72);
    const hTrimL = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.12, 1.32)), matWood);
    hTrimL.position.set(-0.72, 0, 0);
    const hTrimR = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.12, 1.32)), matWood);
    hTrimR.position.set(0.72, 0, 0);
    const hatchDoorMat = track(
      new THREE.MeshStandardMaterial({ color: atticHatchUnlocked ? 0x161412 : 0x3f3831, roughness: 0.85, metalness: 0.05 })
    );
    const hatchDoorPanel = new THREE.Mesh(track(new THREE.BoxGeometry(1.32, 0.05, 1.32)), hatchDoorMat);
    hatchDoorPanel.position.y = atticHatchUnlocked ? 0.04 : -0.02;
    const pullCord = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 1.45, 6)), matTapeLabel);
    pullCord.position.set(0.28, -0.76, 0.42);
    const cordKnob = new THREE.Mesh(track(new THREE.SphereGeometry(0.036, 8, 8)), matWood);
    cordKnob.position.set(0.28, -1.48, 0.42);
    hatchGroup.add(hTrimF, hTrimB, hTrimL, hTrimR, hatchDoorPanel, pullCord, cordKnob);
    root.add(hatchGroup);

    // Deployed Extension Ladder (visible once placed or with Director's Pass)
    const ladderGrp = new THREE.Group();
    ladderGrp.position.set(-14.2, 0, 7.62);
    ladderGrp.rotation.x = 0.36;
    for (const sx of [-0.28, 0.28]) {
      const rail = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 4.05, 0.09)), matWood);
      rail.position.set(sx, 2.02, 0);
      ladderGrp.add(rail);
    }
    for (let r = 0; r < 11; r++) {
      const rung = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 6)), matWood);
      rung.rotation.z = Math.PI / 2;
      rung.position.set(0, 0.32 + r * 0.34, 0);
      ladderGrp.add(rung);
    }
    ladderGrp.visible = Boolean(state.directorsPass || atticHatchUnlocked);
    root.add(ladderGrp);
    placedAtticLadder = ladderGrp;

    registerInteractable(
      'door_second_floor_to_attic',
      'door',
      atticHatchUnlocked || state.directorsPass
        ? 'Climb Into Concealed Attic'
        : 'Concealed Ceiling Attic Hatch [Needs Ladder]',
      hatchGroup,
      new THREE.Vector3(-14.2, 1.75, 6.2),
      [1.8, 3.4, 1.8],
      atticHatchUnlocked || state.directorsPass
        ? 'Ascend to Concealed Rafters & Clock Loft Attic'
        : hasAtticLadder
          ? 'Place Wooden Extension Ladder & Climb Up'
          : 'Too high to reach — find Extension Ladder in Orderly Room (SE)',
      'attic'
    );
    addNvMark(
      -10.14,
      1.85,
      6.2,
      -Math.PI / 2,
      ['CEILING ATTIC HATCH', 'FIND EXTENSION LADDER', 'ORDERLY RM (SE) ->'],
      1.95,
      0.92
    );

    // Chemical Drums in South Storage Bay
    for (const [dx, dz] of [
      [-14.6, 15.4],
      [-13.8, 15.9],
    ] as const) {
      const drum = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.32, 0.92, 12)), matDarkMetal);
      drum.position.set(dx, 0.46, dz);
      root.add(drum);
      colliders.push({ minX: dx - 0.36, maxX: dx + 0.36, minZ: dz - 0.36, maxZ: dz + 0.36, active: true });
    }

    addBatteryProp('bat_f2_storage', -12.1, 1.15, 4.2);
    addRevolverAmmoProp('ammo_f2_storage', -17.8, 0.88, 12.6);
    addDeodorantProp('deod_f2_storage', -17.5, 0.88, 5.2);

    const f2StorageOn = addWallLightSwitch(
      'sw_f2_storage',
      'circuit_f2_storage',
      -13.6,
      1.35,
      2.62,
      0,
      'Storage Wing Light Switch'
    );
    addFlickerLight(-15.0, 3.48, 10.2, 22.0, 14.5, 4.5, true, {
      circuitId: 'circuit_f2_storage',
      initialOn: f2StorageOn,
      steady: true,
      decay: 0.64,
      color: 0xd5eee2,
      roomBounds: [{ minX: -20.0, maxX: -10.0, minZ: 2.5, maxZ: 18.0 }],
    });

    // -----------------------------------------------------------------------
    // ROOM 6 (SOUTH-CENTER): LARGE UPPER PATIENT WARDS (x = -10..+12, z = +2.5..+18)
    // -----------------------------------------------------------------------
    const matUpperCurtain = track(
      new THREE.MeshStandardMaterial({
        color: 0xc8c8c8,
        roughness: 0.94,
        metalness: 0.0,
        transparent: true,
        opacity: 0.76,
        side: THREE.DoubleSide,
      })
    );
    const upperWardBeds: Array<[number, number, number]> = [
      // North Bay Cots (cot at x=1.8, z=7.2 sits clear south-west of the x=3.2..5.4, z=2.5..4.95 elevator shaft)
      [-7.8, 5.5, 0],
      [-4.2, 5.5, 0],
      [1.8, 7.2, 0],
      [9.5, 5.5, 0],
      // South Bay Cots
      [-7.8, 15.2, Math.PI],
      [-4.2, 15.2, Math.PI],
      [0.2, 15.2, Math.PI],
      [3.8, 15.2, Math.PI],
      [9.5, 15.2, Math.PI],
    ];
    upperWardBeds.forEach(([bx, bz, rotY], idx) => {
      addCot(bx, bz, rotY);
      if (idx % 2 === 0) {
        addIvStand(bx + 0.95, bz);
      }
      if (idx === 1 || idx === 5) {
        // Bedside wooden nightstand
        const stand = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.58, 0.44)), matWood);
        stand.position.set(bx - 0.85, 0.29, bz);
        root.add(stand);
        colliders.push({ minX: bx - 1.1, maxX: bx - 0.6, minZ: bz - 0.24, maxZ: bz + 0.24, active: true });
      }
      if (idx === 0 || idx === 4 || idx === 6) {
        const curtain = new THREE.Mesh(track(new THREE.PlaneGeometry(1.75, 2.05)), matUpperCurtain);
        curtain.rotation.y = Math.PI / 2;
        curtain.position.set(bx + 1.8, 1.32, bz);
        const trackBar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 2.0, 6)), matMetal);
        trackBar.rotation.x = Math.PI / 2;
        trackBar.position.set(bx + 1.8, 2.42, bz);
        const hangerL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 1.28, 6)), matDarkMetal);
        hangerL.position.set(bx + 1.8, 3.06, bz - 0.85);
        const hangerR = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 1.28, 6)), matDarkMetal);
        hangerR.position.set(bx + 1.8, 3.06, bz + 0.85);
        root.add(curtain, trackBar, hangerL, hangerR);
      }
    });

    // Central Ward Nursing Duty Counter + Gurney + Wheelchair + 2 Lockers
    addDesk(1.2, 11.4, Math.PI / 2, true);
    addGurney(6.8, 10.2, 0);
    addWheelchair(-6.0, 10.4, 0.7, true);
    addOverturnedChair(2.4, 11.5, -0.45, true);
    addHidingLocker('locker_f2_ward_w', -9.2, 4.2, Math.PI / 2);
    addHidingLocker('locker_f2_ward_e', 11.2, 16.5, -Math.PI / 2);

    const f2WardsOn = addWallLightSwitch(
      'sw_f2_wards',
      'circuit_f2_wards',
      -1.6,
      1.35,
      2.62,
      0,
      'Large Patient Wards Light Switch'
    );
    const f2WardBounds: RoomLightBounds[] = [
      { minX: -10.0, maxX: 12.0, minZ: 2.5, maxZ: 18.0 },
    ];
    for (const [lx, lz, spd] of [
      [-5.2, 7.2, 3.8],
      [5.5, 7.2, 4.3],
      [-5.2, 13.5, 4.1],
      [5.5, 13.5, 3.6],
    ] as const) {
      addFlickerLight(lx, 3.48, lz, 24.0, 15.0, spd, true, {
        circuitId: 'circuit_f2_wards',
        initialOn: f2WardsOn,
        steady: true,
        decay: 0.62,
        color: 0xd5eee2,
        roomBounds: f2WardBounds,
      });
    }

    // -----------------------------------------------------------------------
    // ROOM 7 (SE): ORDERLY STAFF EQUIPMENT & SUPPLY ROOM (x = +12..+20, z = +2.5..+18)
    // -----------------------------------------------------------------------
    addDesk(16.2, 14.5, Math.PI, true);
    addMedicalCabinet(19.2, 12.0, -Math.PI / 2);
    addSupplyCrates(18.6, 4.6, 0.14, true);
    addRadiator(19.6, 9.6, -Math.PI / 2);
    addHidingLocker('locker_f2_orderly', 13.2, 17.2, Math.PI);
    addBatteryProp('bat_f2_orderly', 16.2, 0.82, 14.5);

    // Medical Oxygen Cylinder Rack along East Wall
    const oxyRack = new THREE.Group();
    oxyRack.position.set(13.0, 0, 4.2);
    const rackBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.08, 0.56)), matDarkMetal);
    rackBase.position.y = 0.04;
    const rackRail = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.08, 0.56)), matMetal);
    rackRail.position.y = 0.92;
    oxyRack.add(rackBase, rackRail);
    for (let c = 0; c < 4; c++) {
      const tank = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.11, 1.28, 10)), matMetal);
      tank.position.set(-0.52 + c * 0.34, 0.68, 0);
      const valve = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.04, 0.14, 8)), matTapeLabel);
      valve.position.set(-0.52 + c * 0.34, 1.38, 0);
      oxyRack.add(tank, valve);
    }
    root.add(oxyRack);
    colliders.push({ minX: 12.2, maxX: 13.8, minZ: 3.88, maxZ: 4.52, active: true });

    // Collectible Foldable Wooden Extension Ladder leaning against East Orderly Wall
    if (!state.inventoryItems.has('item_attic_ladder')) {
      const ladderPickup = new THREE.Group();
      ladderPickup.position.set(19.48, 0, 7.2);
      ladderPickup.rotation.z = 0.24;
      for (const sz of [-0.26, 0.26]) {
        const rail = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.35, 0.08)), matWood);
        rail.position.set(0, 1.18, sz);
        ladderPickup.add(rail);
      }
      for (let r = 0; r < 6; r++) {
        const rung = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.52, 6)), matTapeLabel);
        rung.rotation.x = Math.PI / 2;
        rung.position.set(0, 0.3 + r * 0.36, 0);
        ladderPickup.add(rung);
      }
      root.add(ladderPickup);
      registerInteractable(
        'item_attic_ladder',
        'item',
        'Wooden Extension Ladder',
        ladderPickup,
        new THREE.Vector3(19.15, 1.15, 7.2),
        [0.95, 2.2, 0.95],
        'Use at SW Storage Ceiling Attic Hatch',
        'item_attic_ladder'
      );
    }

    const f2OrderlyOn = addWallLightSwitch(
      'sw_f2_orderly',
      'circuit_f2_orderly',
      17.4,
      1.35,
      2.62,
      0,
      'Orderly Staff Room Light Switch'
    );
    addFlickerLight(16.0, 3.48, 10.2, 22.0, 14.5, 4.2, true, {
      circuitId: 'circuit_f2_orderly',
      initialOn: f2OrderlyOn,
      steady: true,
      decay: 0.64,
      color: 0xd5eee2,
      roomBounds: [{ minX: 12.0, maxX: 20.0, minZ: 2.5, maxZ: 18.0 }],
    });

    particles = addAtmosphericParticles(170, 38, 34, 0.35, 3.3, 0.038, 0.3);
    particleDriftY = -0.05;
  }

  // =========================================================================
  // ZONE 3C: CONCEALED RAFTERS & CLOCK LOFT ATTIC (ABOVE SECOND FLOOR)
  // =========================================================================
  else if (zoneId === 'attic') {
    defaultSurface = 'wood';
    fogDensity = 0.092;
    ambientIntensity = 0.05;
    spawnPos = new THREE.Vector3(-9.5, 1.65, 2.0);
    spawnYaw = -Math.PI / 2;

    // Rough attic plank flooring
    addFloorCeiling(-13, 13, -7, 7, matWood, false, 4.7, 0);

    // Gable End Masonry & Plaster Walls (x = +-13)
    addWall(-13, -7, -13, 7, 4.85, matPlaster);
    addWall(13, -7, 13, 7, 4.85, matPlaster);

    // Sloped Gable Roof Decks meeting at ridge y = 4.65 (eaves y = 0.75 at z = +-7.2)
    const matRoofInside = track(
      new THREE.MeshStandardMaterial({
        map: textures.ceilingWoodPlank,
        color: 0x8e7f70,
        roughness: 0.92,
        metalness: 0.03,
        side: THREE.DoubleSide,
      })
    );
    worldUvScale.set(matRoofInside, [2.4, 2.4]);
    const slopeRun = 7.2;
    const slopeRise = 3.9;
    const slopeLen = Math.hypot(slopeRun, slopeRise);
    const slopeAngle = Math.atan2(slopeRise, slopeRun);
    const roofDeckNGeo = track(new THREE.PlaneGeometry(26.4, slopeLen));
    applyPlaneWorldUvs(roofDeckNGeo, 26.4, slopeLen, matRoofInside);
    const roofDeckN = new THREE.Mesh(roofDeckNGeo, matRoofInside);
    roofDeckN.position.set(0, 0.75 + slopeRise / 2, -slopeRun / 2);
    roofDeckN.rotation.x = Math.PI / 2 - slopeAngle;
    const roofDeckSGeo = track(new THREE.PlaneGeometry(26.4, slopeLen));
    applyPlaneWorldUvs(roofDeckSGeo, 26.4, slopeLen, matRoofInside);
    const roofDeckS = new THREE.Mesh(roofDeckSGeo, matRoofInside);
    roofDeckS.position.set(0, 0.75 + slopeRise / 2, slopeRun / 2);
    roofDeckS.rotation.x = Math.PI / 2 + slopeAngle;
    const ridgeBeam = new THREE.Mesh(track(new THREE.BoxGeometry(26.2, 0.24, 0.22)), matWood);
    ridgeBeam.position.set(0, 4.58, 0);
    root.add(roofDeckN, roofDeckS, ridgeBeam);

    // Knee-wall safety colliders keeping standing player inside comfortable headroom (|z| <= 5.15)
    colliders.push({ minX: -13.2, maxX: 13.2, minZ: -7.2, maxZ: -5.15, active: true });
    colliders.push({ minX: -13.2, maxX: 13.2, minZ: 5.15, maxZ: 7.2, active: true });

    // Low Knee Walls + 9 Collared A-Frame Timber Trusses
    const kneeN = new THREE.Mesh(track(new THREE.BoxGeometry(26.0, 1.38, 0.14)), matWood);
    kneeN.position.set(0, 0.69, -5.28);
    const kneeSLeft = new THREE.Mesh(track(new THREE.BoxGeometry(11.1, 1.38, 0.14)), matWood);
    kneeSLeft.position.set(-7.45, 0.69, 5.28);
    const kneeSRight = new THREE.Mesh(track(new THREE.BoxGeometry(11.1, 1.38, 0.14)), matWood);
    kneeSRight.position.set(7.45, 0.69, 5.28);
    root.add(kneeN, kneeSLeft, kneeSRight);

    for (let tx = -11; tx <= 11; tx += 2.75) {
      const rafterN = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.2, slopeLen)), matWood);
      rafterN.position.set(tx, 0.75 + slopeRise / 2 - 0.08, -slopeRun / 2);
      rafterN.rotation.x = -slopeAngle;
      const rafterS = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.2, slopeLen)), matWood);
      rafterS.position.set(tx, 0.75 + slopeRise / 2 - 0.08, slopeRun / 2);
      rafterS.rotation.x = slopeAngle;
      const collarTie = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.18, 5.6)), matWood);
      collarTie.position.set(tx, 3.12, 0);
      root.add(rafterN, rafterS, collarTie);
    }

    // Two Aged Brick Chimney Stacks rising through the attic (x = +-7.6, z = -1.8)
    const matAtticBrick = track(
      new THREE.MeshStandardMaterial({ map: textures.agedBrick, roughness: 0.9, metalness: 0.04 })
    );
    for (const cx of [-7.6, 7.6]) {
      const stack = new THREE.Mesh(track(new THREE.BoxGeometry(1.45, 4.75, 1.35)), matAtticBrick);
      stack.position.set(cx, 2.38, -1.8);
      const collar = new THREE.Mesh(track(new THREE.BoxGeometry(1.62, 0.16, 1.52)), matConcrete);
      collar.position.set(cx, 0.08, -1.8);
      root.add(stack, collar);
      colliders.push({ minX: cx - 0.82, maxX: cx + 0.82, minZ: -2.56, maxZ: -1.04, active: true });
    }

    // South Dormer 1954 Clock Tower Interior Housing & Moonlit Backlit Dial (x = 0, z = 6.2)
    const clockGroup = new THREE.Group();
    clockGroup.position.set(0, 0, 5.85);
    const dormerFrameL = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 3.8, 1.4)), matWood);
    dormerFrameL.position.set(-1.95, 1.9, 0);
    const dormerFrameR = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 3.8, 1.4)), matWood);
    dormerFrameR.position.set(1.95, 1.9, 0);
    const clockDialMat = track(
      new THREE.MeshBasicMaterial({
        map: track(createClockBacklitTexture()),
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const clockDialBack = new THREE.Mesh(track(new THREE.CylinderGeometry(1.48, 1.48, 0.14, 24)), matDarkMetal);
    clockDialBack.rotation.x = Math.PI / 2;
    clockDialBack.position.set(0, 2.35, 0.65);
    const clockDialFace = new THREE.Mesh(track(new THREE.CircleGeometry(1.42, 24)), clockDialMat);
    clockDialFace.rotation.y = Math.PI;
    clockDialFace.position.set(0, 2.35, 0.56);
    // Cast-iron clockwork gear & counterweight housing inside dormer
    const gearWheel = new THREE.Mesh(track(new THREE.TorusGeometry(0.54, 0.08, 8, 16)), matDarkMetal);
    gearWheel.position.set(-0.62, 1.55, 0.12);
    const smallGear = new THREE.Mesh(track(new THREE.TorusGeometry(0.32, 0.06, 8, 12)), matMetal);
    smallGear.position.set(0.25, 1.45, 0.16);
    const clockDriveAxle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 8)), matMetal);
    clockDriveAxle.rotation.x = Math.PI / 2;
    clockDriveAxle.position.set(0, 2.35, 0.14);
    const weightCable = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 2.1, 6)), matDarkMetal);
    weightCable.position.set(0.95, 1.25, 0.14);
    const weightDrum = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 10)), matDarkMetal);
    weightDrum.position.set(0.95, 0.35, 0.14);
    clockGroup.add(
      dormerFrameL,
      dormerFrameR,
      clockDialBack,
      clockDialFace,
      gearWheel,
      smallGear,
      clockDriveAxle,
      weightCable,
      weightDrum
    );
    root.add(clockGroup);
    const clockMoonLight = new THREE.PointLight(0x88a4be, 4.2, 12.0, 1.3);
    clockMoonLight.position.set(0, 2.35, 4.9);
    root.add(clockMoonLight);

    // Rooftop Service Elevator Hoist Drum & Wire Machine Cage (x = 4.3, z = 3.8 — directly above 1F/2F Elevator Core!)
    const hoistCage = new THREE.Group();
    hoistCage.position.set(4.3, 0, 3.8);
    const hBase = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.18, 1.85)), matDarkMetal);
    hBase.position.y = 0.09;
    const hDrum = new THREE.Mesh(track(new THREE.CylinderGeometry(0.46, 0.46, 1.1, 14)), matMetal);
    hDrum.rotation.z = Math.PI / 2;
    hDrum.position.set(0, 0.88, 0);
    const hMotor = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.62, 0.65)), matDarkMetal);
    hMotor.position.set(-0.62, 0.56, 0.25);
    const hCageMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.14, 1.95, 1.88)),
      track(new THREE.MeshBasicMaterial({ color: 0x3b3b3b, wireframe: true }))
    );
    hCageMesh.position.y = 1.05;
    for (const [cx, cz] of [
      [-0.25, -0.15],
      [0.1, -0.15],
      [0.42, -0.15],
    ] as const) {
      const cable = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 6)), matDarkMetal);
      cable.position.set(cx, 0.45, cz);
      hoistCage.add(cable);
    }
    hoistCage.add(hBase, hDrum, hMotor, hCageMesh);
    root.add(hoistCage);
    colliders.push({ minX: 3.15, maxX: 5.45, minZ: 2.75, maxZ: 4.85, active: true });

    // Open Attic Floor Hatch & Ladder Top (x = -9.5, z = 3.2) -> Return to Second Floor SW Storage
    const openFloorHatch = new THREE.Group();
    openFloorHatch.position.set(-9.5, 0, 3.2);
    const fhPit = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.36, 0.04, 1.36)),
      track(new THREE.MeshBasicMaterial({ color: 0x050505 }))
    );
    fhPit.position.y = 0.022;
    const fhTrim = new THREE.Mesh(track(new THREE.BoxGeometry(1.56, 0.12, 1.56)), matWood);
    fhTrim.position.y = 0.03;
    const fhOpenLid = new THREE.Mesh(track(new THREE.BoxGeometry(1.38, 0.07, 1.38)), matWood);
    fhOpenLid.position.set(0, 0.68, 0.72);
    fhOpenLid.rotation.x = -1.35;
    for (const sx of [-0.28, 0.28]) {
      const topRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.95, 0.08)), matWood);
      topRail.position.set(sx, 0.46, 0.12);
      topRail.rotation.x = 0.22;
      openFloorHatch.add(topRail);
    }
    const topRung = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 6)), matTapeLabel);
    topRung.rotation.z = Math.PI / 2;
    topRung.position.set(0, 0.65, 0.16);
    openFloorHatch.add(fhTrim, fhPit, fhOpenLid, topRung);
    root.add(openFloorHatch);
    registerInteractable(
      'door_attic_to_second_floor',
      'door',
      'Descend Attic Hatch Ladder',
      openFloorHatch,
      new THREE.Vector3(-9.5, 0.85, 3.2),
      [1.75, 1.8, 1.75],
      'Return to Second Floor Archive Storage',
      'second_floor'
    );

    // Dust-sheeted Psychiatric Storage, Archive Trunks & Evidence Desk
    const matDustSheet = track(
      new THREE.MeshStandardMaterial({ color: 0xa6a39a, roughness: 0.95, metalness: 0.0 })
    );
    for (const [gx, gz, rY] of [
      [-4.2, -3.4, 0.18],
      [9.4, -3.5, -0.25],
    ] as const) {
      const sheetObj = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.92, 1.05)), matDustSheet);
      sheetObj.position.set(gx, 0.46, gz);
      sheetObj.rotation.y = rY;
      root.add(sheetObj);
      colliders.push({ minX: gx - 1.0, maxX: gx + 1.0, minZ: gz - 0.6, maxZ: gz + 0.6, active: true });
    }
    addDesk(0.4, 2.8, 0.12, true);
    addSupplyCrates(-4.8, -3.2, 0.12, true);
    addSupplyCrates(10.6, -1.8, -0.22, true);
    addSupplyCrates(-7.2, 3.4, 0.35, true);
    addHidingLocker('locker_attic', -12.2, -2.2, Math.PI / 2);

    // Attic Collectibles & Hidden 1981 Evidence
    addNoteProp('note_27', 'Blacklake 1981 Cover-Up Ledger', 0.45, 0.83, 2.82, -0.18);
    addNoteProp('note_28', 'Attic Isolation Intake Tag — #408', 10.6, 0.8, -1.8, 0.25);
    addBatteryProp('bat_attic', -4.8, 0.8, -3.2);
    addRevolverAmmoProp('ammo_attic', 10.85, 0.8, -2.0);
    addDeodorantProp('deod_attic', -7.2, 0.8, 3.4);

    addNvMark(6.2, 1.65, 3.8, -Math.PI / 2, ['1981 COVER-UP LEDGER', 'CLOCK DORMER -> 04:08'], 1.9, 0.85);

    const atticOn = addWallLightSwitch(
      'sw_attic',
      'circuit_attic',
      -10.8,
      1.35,
      2.2,
      Math.PI / 2,
      'Attic Ridge Work Lights Switch'
    );
    const atticBounds: RoomLightBounds[] = [{ minX: -13.0, maxX: 13.0, minZ: -5.2, maxZ: 5.2 }];
    for (const [lx, spd] of [
      [-6.2, 4.1],
      [1.2, 3.7],
      [8.5, 4.4],
    ] as const) {
      addFlickerLight(lx, 4.18, 0, 20.0, 14.5, spd, true, {
        circuitId: 'circuit_attic',
        initialOn: atticOn,
        caged: true,
        steady: true,
        decay: 0.65,
        color: 0xeedfc4,
        roomBounds: atticBounds,
      });
    }

    particles = addAtmosphericParticles(180, 24, 12, 0.35, 3.8, 0.045, 0.38);
    particleDriftY = -0.025;
  }

  // =========================================================================
  // ZONE 4: HYDROTHERAPY & OBSERVATION WING
  // =========================================================================
  else if (zoneId === 'hydrotherapy') {
    defaultSurface = 'tile';
    fogDensity = 0.11;
    ambientIntensity = 0;
    spawnPos = new THREE.Vector3(-11.8, 1.65, 0);
    spawnYaw = -Math.PI / 2;

    addFloorCeiling(-14, 14, -14, 14, matLinoleum, true, 3.8);
    addWall(-14, -14, 14, -14, 3.8, matTileWall);
    addWall(-14, 14, 14, 14, 3.8, matTileWall);
    addWall(-14, -14, -14, 14, 3.8, matTileWall);
    addWall(14, -14, 14, 14, 3.8, matTileWall);
    addCeilingConduit(-13.5, -2.0, 13.5, -2.0, 3.52);
    addCeilingConduit(-13.5, 2.0, 13.5, 2.0, 3.52);

    addDoorPortal(
      'door_hydro_to_infirmary',
      -13.8,
      0,
      Math.PI / 2,
      'Return to St. Jude Infirmary',
      'First Floor Main Ward',
      'infirmary',
      matMetal,
      false
    );

    // Observation Booth with Swinging Door & Cracked Observation Glass Window
    addWall(-14, -9.5, -7.5, -9.5, 3.8, matTileWall);
    addWall(-5.3, -9.5, -3.8, -9.5, 3.8, matTileWall);
    addWall(-0.2, -9.5, 4.0, -9.5, 3.8, matTileWall);
    // Low sill + upper lintel around observation window (x = -3.8..-0.2)
    addWall(-3.8, -9.5, -0.2, -9.5, 1.05, matTileWall);
    const obsHeader = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 1.35, 0.22)), matTileWall);
    obsHeader.position.set(-2.0, 3.125, -9.5);
    root.add(obsHeader);
    const obsGlassMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x9fb2b4,
        roughness: 0.25,
        metalness: 0.15,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
      })
    );
    const obsGlass = new THREE.Mesh(track(new THREE.PlaneGeometry(3.56, 1.4)), obsGlassMat);
    obsGlass.position.set(-2.0, 1.75, -9.5);
    root.add(obsGlass);
    // Subtle diagonal crack lines etched across the observation glass
    for (const [cx, cy, rot, len] of [
      [-1.4, 1.85, 0.62, 0.95],
      [-1.18, 1.55, -0.45, 0.72],
      [-1.62, 1.98, 1.15, 0.48],
    ] as const) {
      const crack = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.014, 0.02)), matDarkMetal);
      crack.position.set(cx, cy, -9.49);
      crack.rotation.z = rot;
      root.add(crack);
    }
    // Pale pressed hand silhouette on inner observation glass (used in Tape 04 playback)
    const handSilG = new THREE.Group();
    handSilG.position.set(-2.1, 1.62, -9.54);
    const palmMat = track(new THREE.MeshBasicMaterial({ color: 0xcfd5d0, transparent: true, opacity: 0.78 }));
    const palm = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.14, 0.01)), palmMat);
    handSilG.add(palm);
    for (let fi = -2; fi <= 2; fi++) {
      const fLen = fi === -2 ? 0.075 : 0.115 - Math.abs(fi) * 0.012;
      const finger = new THREE.Mesh(track(new THREE.BoxGeometry(0.018, fLen, 0.01)), palmMat);
      finger.position.set(fi * 0.024, 0.09 + fLen * 0.4, 0);
      finger.rotation.z = -fi * 0.08;
      handSilG.add(finger);
    }
    handSilG.visible = false;
    root.add(handSilG);
    obsHandSilhouette = handSilG;
    colliders.push({ minX: -3.9, maxX: -0.1, minZ: -9.66, maxZ: -9.34, active: true });

    addSwingingDoor('swing_obs_booth', -6.4, -9.5, 2.2, 'x', 'Observation Booth Door', {
      mat: matMetal,
      hasViewport: true,
      ceilY: 3.8,
    });
    addDesk(-1.5, -11.5, 0, true);
    addMedicalCabinet(-12.5, -13.2, 0);
    addFilingCabinet(-10.5, -13.2, 0);
    addSupplyCrates(-13.1, -10.8, 0.2, true);
    addOverturnedChair(-1.4, -12.6, 0.35, false);
    addWallClipboardRack(-8.5, 1.6, -13.86, 0);
    addNoteProp('note_06', 'Four-Investigator Field Roster', -1.05, 0.82, -11.35, 0.2);
    addNoteProp('note_16', 'Luke’s Sub-Basement Escape Sketch', -2.05, 0.82, -11.35, -0.22);
    addNoteProp('note_23', 'Vault Transfer & Relic Log', -1.55, 0.82, -11.72, 0.14);
    addRevolverAmmoProp('ammo_hydro', -0.78, 0.82, -11.62);
    addDeodorantProp('deod_hydro', -2.18, 0.82, -11.68);
    if (!state.inventoryItems.has('item_vault_card')) {
      const vCard = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.014, 0.09)), matTapeLabel);
      vCard.position.set(-1.55, 0.83, -11.35);
      vCard.rotation.y = 0.24;
      root.add(vCard);
      registerInteractable(
        'item_vault_card',
        'item',
        'Take Vault Security Keycard',
        vCard,
        new THREE.Vector3(-1.55, 0.86, -11.35),
        [0.52, 0.44, 0.52],
        'Unlocks Sub-Basement CCTV Hatch',
        'item_vault_card'
      );
    }
    if (!state.inventoryItems.has('item_second_floor_hydro_card')) {
      const eCardG = new THREE.Group();
      eCardG.position.set(-1.9, 0.83, -11.72);
      eCardG.rotation.y = -0.22;
      const eCardBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.15, 0.015, 0.095)), matTapeLabel);
      const eCardStripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.152, 0.016, 0.024)), matDarkMetal);
      eCardStripe.position.z = 0.025;
      eCardG.add(eCardBody, eCardStripe);
      root.add(eCardG);
      registerInteractable(
        'item_second_floor_hydro_card',
        'item',
        'Take Second Floor Elevator Keycard',
        eCardG,
        new THREE.Vector3(-1.9, 0.86, -11.72),
        [0.52, 0.44, 0.52],
        'Unlocks Main Reception Service Elevator',
        'item_second_floor_hydro_card'
      );
    }
    addNvMark(0.2, 1.85, -13.85, 0, ['BREAKERS:', 'I UP · II DN · III UP', 'LIFT: 0408'], 2.4, 1.0);
    addFlickerLight(-2.0, 3.4, -11.5, 18.0, 13, 4.8, true, {
      steady: true,
      decay: 0.65,
      color: 0xc5efea,
      roomBounds: [{ minX: -14.0, maxX: 4.0, minZ: -14.0, maxZ: -9.5 }],
    });

    // 3 Hydrotherapy Immersion Tubs + Rippled Dark Water + IV stands
    waterUniforms = { uTime: { value: 0 } };
    const tubWaterMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x090c0e,
        roughness: 0.76,
        metalness: 0.04,
        envMapIntensity: 0,
        transparent: true,
        opacity: 0.9,
      })
    );
    tubWaterMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = waterUniforms!.uTime;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        transformed.z += sin(position.x * 4.5 + uTime * 2.2) * 0.012
                       + cos(position.y * 5.2 - uTime * 1.9) * 0.012;
        `
      );
    };
    const tubSpots = [
      [-6.5, -3.5],
      [-1.0, -3.5],
      [-6.5, 4.5],
    ];
    for (const [tx, tz] of tubSpots) {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);
      const outer = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.82, 1.2)), matTileWall);
      outer.position.y = 0.41;
      const basin = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.08, 0.92)), matDarkMetal);
      basin.position.y = 0.8;
      const tubWater = new THREE.Mesh(track(new THREE.PlaneGeometry(1.86, 0.88, 12, 8)), tubWaterMat);
      tubWater.rotation.x = -Math.PI / 2;
      tubWater.position.y = 0.845;
      extraWaterMeshes.push(tubWater);
      const faucet = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.04, 0.35, 8)), matMetal);
      faucet.position.set(-0.95, 0.96, 0);
      tg.add(outer, basin, tubWater, faucet);
      root.add(tg);
      colliders.push({ minX: tx - 1.15, maxX: tx + 1.15, minZ: tz - 0.65, maxZ: tz + 0.65, active: true });
      addIvStand(tx + 1.35, tz);
    }

    addHidingLocker('locker_hydro_chamber', 3.1, -7.8, -Math.PI / 2);
    addGurney(2.6, -4.2, 0);
    addSupplyCrates(2.8, 12.6, -0.15, true);
    addRadiator(-8.0, 5.2, 0);
    addDesk(-1.0, 4.5, Math.PI / 2, true);
    addNoteProp('note_05', 'Breaker Relay Field Sketch', -1.0, 0.82, 4.8, -0.2);
    addBatteryProp('bat_hydro', -11.0, 0.02, 4.5);
    addWheelchair(-4.0, 4.0, 1.2, true);

    // Cold Shower & Immersion Annex (South-West Partition — dark until wall switch flipped)
    addWall(-14, 6.2, -4.5, 6.2, 3.8, matTileWall);
    addWall(-4.5, 6.2, -4.5, 8.9, 3.8, matTileWall);
    addWall(-4.5, 11.1, -4.5, 14.0, 3.8, matTileWall);
    addSwingingDoor('swing_shower_annex', -4.5, 10.0, 2.2, 'z', 'Cold Shower Annex Door', {
      mat: matMetal,
      hasViewport: true,
      ceilY: 3.8,
    });
    addWall(-10.5, 6.2, -10.5, 10.5, 2.6, matTileWall);
    addHidingLocker('locker_hydro_south', -6.0, 13.1, Math.PI);
    addOpenStorageLocker(-13.25, 7.1, Math.PI / 2);
    addSupplyCrates(-12.9, 13.0, 0.1, false);
    addOverturnedChair(-7.4, 7.5, -0.8, true);
    addNoteProp('note_13', 'Drainage Pipe Echoes', -12.2, 0.04, 11.5, 0.35);
    addHangingChain(-8.5, 3.7, 10.5, 1.6);
    const hydroShowerOn = addWallLightSwitch(
      'sw_hydro_shower',
      'circuit_hydro_shower',
      -4.61,
      1.35,
      12.0,
      -Math.PI / 2,
      'Cold Shower Annex Light Switch'
    );
    addFlickerLight(-9.5, 3.4, 10.5, 24.0, 12.5, 4.5, true, {
      circuitId: 'circuit_hydro_shower',
      initialOn: hydroShowerOn,
      steady: true,
      decay: 0.65,
      color: 0xc5efea,
      roomBounds: [{ minX: -14.0, maxX: -4.5, minZ: 6.2, maxZ: 14.0 }],
    });

    const hydroMainBounds: RoomLightBounds[] = [
      { minX: -14.0, maxX: 4.0, minZ: -9.5, maxZ: 6.2 },
      { minX: -4.5, maxX: 4.0, minZ: 6.2, maxZ: 14.0 },
    ];
    addFlickerLight(-4.5, 3.5, 0.5, 20.0, 16, 3.2, true, {
      steady: true,
      decay: 0.65,
      color: 0xc5efea,
      roomBounds: hydroMainBounds,
    });
    addFlickerLight(2.0, 3.5, 3.0, 18.0, 14, 5.0, true, {
      steady: true,
      decay: 0.65,
      color: 0xc5efea,
      roomBounds: hydroMainBounds,
    });

    // East Service Lift Lobby with heavy swinging door
    addWall(4.0, -14, 4.0, -1.2, 3.8, matTileWall);
    addWall(4.0, 1.2, 4.0, 14, 3.8, matTileWall);
    addSwingingDoor('swing_lift_lobby', 4.0, 0, 2.4, 'z', 'Service Lift Lobby Door', {
      mat: matMetal,
      hasViewport: true,
      ceilY: 3.8,
      startOpen: true,
    });
    addFilingCabinet(5.2, -13.2, 0);
    addFilingCabinet(6.0, -13.2, 0);
    addSupplyCrates(12.6, 12.6, 0.2, true);
    addGurney(12.2, -8.5, 0);
    addFlickerLight(9.0, 3.5, 0, 1.2, 11, 5.1, true);

    const breakerGroup = new THREE.Group();
    breakerGroup.position.set(9.0, 1.45, -13.7);
    const bCab = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 1.25, 0.28)), matMetal);
    const bDoor = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 1.12, 0.06)), matDarkMetal);
    bDoor.position.z = 0.14;
    breakerGroup.add(bCab, bDoor);
    root.add(breakerGroup);

    const breakerSolved = state.solvedPuzzles.has('hydro_breaker');
    const hasRelayFuse = state.inventoryItems.has('item_relay_fuse');
    registerInteractable(
      'puzzle_hydro_breaker',
      'breaker',
      'Hydrotherapy Breaker Cabinet',
      breakerGroup,
      new THREE.Vector3(9.0, 1.45, -13.5),
      [1.2, 1.6, 0.9],
      breakerSolved
        ? 'Lift Relay Energized'
        : hasRelayFuse
          ? 'Install Fuse & Configure 3 Power Relays'
          : 'Missing High-Voltage Fuse (Search Cells Supply Cage)',
      'hydro_breaker'
    );

    const liftUnlocked = state.unlockedDoors.has('door_basement_lift');
    addDoorPortal(
      'door_hydro_to_basement',
      13.8,
      0,
      Math.PI / 2,
      'Sub-Basement Service Lift',
      !breakerSolved
        ? 'No Power (Check Breaker Cabinet)'
        : liftUnlocked
          ? 'Descend to Flooded Sub-Basement'
          : 'Requires Override Code (0408)',
      'basement',
      matMetal,
      !liftUnlocked || !breakerSolved
    );

    const liftKp = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.34, 0.24)), matMetal);
    liftKp.position.set(13.65, 1.35, 1.9);
    root.add(liftKp);
    registerInteractable(
      'keypad_basement_lift',
      'keypad',
      'Service Lift Override Keypad',
      liftKp,
      new THREE.Vector3(13.6, 1.35, 1.9),
      [0.7, 0.8, 0.7],
      !breakerSolved
        ? 'Relay Offline (Restore Breaker Power First)'
        : liftUnlocked
          ? 'Unlocked (0408)'
          : 'Enter 4-Digit Override Code',
      'door_basement_lift'
    );

    particles = addAtmosphericParticles(130, 26, 26, 0.3, 3.4, 0.04, 0.3);
    particleDriftY = 0.12;
  }

  // =========================================================================
  // ZONE 4: FLOODED SUB-BASEMENT & BOILER TUNNELS (COMPLETE BLACKOUT)
  // =========================================================================
  else if (zoneId === 'basement') {
    defaultSurface = 'water';
    fogDensity = 0.132;
    ambientIntensity = 0;
    spawnPos = new THREE.Vector3(-13.5, 1.65, 0);
    spawnYaw = -Math.PI / 2;

    addFloorCeiling(-16, 16, -16, 16, matConcrete, true, 3.5);
    addWall(-16, -16, 16, -16, 3.5, matConcrete);
    addWall(-16, 16, -12.8, 16, 3.5, matConcrete);
    addWall(-6.2, 16, 16, 16, 3.5, matConcrete);
    addWall(-16, -16, -16, 16, 3.5, matConcrete);
    addWall(16, -16, 16, 16, 3.5, matConcrete);

    // Secret Sewer Tunnel Room off the South-West Sub-Basement (x = -12.8..-6.2, z = 16.0..25.0)
    const sewerOpen = Boolean(state.soundOverloadDone);
    addFloorCeiling(-12.8, -6.2, 16.0, 25.0, matConcrete, true, 3.1);
    surfaceZones.push({ minX: -12.8, maxX: -6.2, minZ: 16.0, maxZ: 25.0, surface: 'water' });
    addWall(-12.8, 16.0, -12.8, 25.0, 3.1, matConcrete);
    addWall(-6.2, 16.0, -6.2, 25.0, 3.1, matConcrete);
    addWall(-12.8, 25.0, -6.2, 25.0, 3.1, matMetal);
    addWall(-12.8, 16.0, -10.8, 16.0, 3.5, matConcrete);
    addWall(-8.2, 16.0, -6.2, 16.0, 3.5, matConcrete);

    // Sewer drainage floor grates & arched ribs
    for (let gz = 17.5; gz <= 23.5; gz += 2.0) {
      const grate = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 0.04, 1.1)), matDarkMetal);
      grate.position.set(-9.5, 0.135, gz);
      const archL = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 3.0, 0.24)), matDarkMetal);
      archL.position.set(-12.6, 1.5, gz);
      const archR = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 3.0, 0.24)), matDarkMetal);
      archR.position.set(-6.4, 1.5, gz);
      root.add(grate, archL, archR);
    }

    // Legacy SW Sub-Basement Sewer Door (unlocked with Director Pass)
    const sewerBulkheadOpen = Boolean(state.directorsPass || state.unlockedDoors.has('swing_secret_sewer'));
    addSwingingDoor(
      'swing_secret_sewer',
      -9.5,
      16.0,
      2.6,
      'x',
      sewerBulkheadOpen ? 'Sub-Basement Sewer Bulkhead' : 'Sub-Basement Sewer Bulkhead [Welded]',
      {
        mat: matMetal,
        locked: !sewerBulkheadOpen,
        hasViewport: true,
        ceilY: 3.5,
        startOpen: false,
      }
    );
    secretSewerDoor = swingingDoors[swingingDoors.length - 1];
    if (!sewerBulkheadOpen) {
      secretSewerDoor.interactable.subLabel = 'Rerouted via Vault Climax -> Storm Sewer Service Hatch';
    }

    const sewerBeacon = new THREE.PointLight(0xffffff, 0, 11, 1.5);
    sewerBeacon.position.set(-9.5, 2.75, 20.5);
    root.add(sewerBeacon);
    sewerEmergencyLight = sewerBeacon;

    const outfallG = new THREE.Group();
    outfallG.position.set(-9.5, 1.35, 24.75);
    const outfallFrame = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 2.5, 0.24)), matDarkMetal);
    const outfallBars = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 2.1, 0.12)), matMetal);
    outfallG.add(outfallFrame, outfallBars);
    root.add(outfallG);
    registerInteractable(
      'sewer_tunnel_exit',
      'sewer_exit',
      'Descend Storm Sewer Culvert',
      outfallG,
      new THREE.Vector3(-9.5, 1.35, 24.6),
      [2.2, 2.4, 0.9],
      'Enter Underground Partially-Flooded Tunnel',
      'sewer_tunnel_exit'
    );

    waterUniforms = { uTime: { value: 0 } };
    const wMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0c1618,
        roughness: 0.76,
        metalness: 0.04,
        envMapIntensity: 0,
        transparent: true,
        opacity: 0.9,
      })
    );
    wMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = waterUniforms!.uTime;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        transformed.z += sin(position.x * 1.6 + uTime * 2.1) * 0.015
                       + cos(position.y * 1.9 - uTime * 1.7) * 0.015;
        `
      );
    };
    const wGeo = track(new THREE.PlaneGeometry(31.8, 31.8, 36, 36));
    waterMesh = new THREE.Mesh(wGeo, wMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = 0.09;
    root.add(waterMesh);

    const sewerWaterGeo = track(new THREE.PlaneGeometry(6.5, 8.95, 10, 14));
    const sewerWater = new THREE.Mesh(sewerWaterGeo, wMat);
    sewerWater.rotation.x = -Math.PI / 2;
    sewerWater.position.set(-9.5, 0.09, 20.48);
    root.add(sewerWater);
    extraWaterMeshes.push(sewerWater);

    addDoorPortal(
      'door_basement_to_hydro',
      -15.8,
      0,
      Math.PI / 2,
      'Service Lift Up',
      'Return to Hydrotherapy Wing',
      'hydrotherapy',
      matMetal,
      false
    );

    addWall(-6, -10, -4, -3.5, 3.5, matConcrete);
    addWall(-6, 3.5, -4, 10, 3.5, matConcrete);
    addWall(4, -10, 6, -3.5, 3.5, matConcrete);
    addWall(4, 3.5, 6, 10, 3.5, matConcrete);

    // Steel Hiding Lockers along tunnels
    addHidingLocker('locker_basement_west', -14.8, -8.5, Math.PI / 2);
    addHidingLocker('locker_basement_east', 14.8, 2.5, -Math.PI / 2);

    const addBoilerUnit = (bx: number, bz: number, valveId: string, valveLabel: string, turned: boolean) => {
      const bg = new THREE.Group();
      bg.position.set(bx, 0, bz);
      const tank = new THREE.Mesh(track(new THREE.CylinderGeometry(0.9, 0.9, 2.3, 12)), matMetal);
      tank.position.y = 1.25;
      const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.12, 1.5, 8)), matDarkMetal);
      pipe.position.set(0.95, 1.2, 0);
      const wheel = new THREE.Mesh(track(new THREE.TorusGeometry(0.24, 0.035, 8, 14)), matBrass);
      wheel.rotation.y = Math.PI / 2;
      wheel.rotation.x = turned ? Math.PI * 1.5 : 0;
      wheel.position.set(1.08, 1.25, 0);
      bg.add(tank, pipe, wheel);
      root.add(bg);
      colliders.push({ minX: bx - 1.0, maxX: bx + 1.0, minZ: bz - 1.0, maxZ: bz + 1.0, active: true });
      boilerValves.push({ id: valveId, mesh: wheel, currentRotX: wheel.rotation.x, targetRotX: wheel.rotation.x });

      registerInteractable(
        valveId,
        'valve',
        turned ? `${valveLabel} [Open]` : `Turn ${valveLabel}`,
        wheel,
        new THREE.Vector3(bx + 1.08, 1.25, bz),
        [0.9, 1.0, 0.9],
        turned ? 'Pressure Bled' : 'Steam Drain Manifold',
        valveId
      );
    };

    const vp = state.valveProgress;
    addBoilerUnit(0, -12.2, 'valve_b', 'Valve B (North Boiler)', vp >= 1);
    addBoilerUnit(12.2, -9.0, 'valve_c', 'Valve C (East Sump)', vp >= 2);
    addBoilerUnit(-1.0, 12.2, 'valve_a', 'Valve A (South Trunk)', vp >= 3);

    for (let x = -12; x <= 12; x += 6) {
      const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.1, 30, 8)), matDarkMetal);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(x, 3.1, 0);
      root.add(pipe);
    }
    addHangingChain(-8, 3.5, -2.5, 1.8);
    addHangingChain(2, 3.5, 2.8, 1.5);
    addHangingChain(8, 3.5, -2.8, 1.9);

    const crate1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.75, 0.9)), matWood);
    crate1.position.set(2.2, 0.375, -13.5);
    root.add(crate1);
    colliders.push({ minX: 1.7, maxX: 2.7, minZ: -14.0, maxZ: -13.0, active: true });
    addNoteProp('note_07', 'Sub-Basement Valve Sequence', 2.2, 0.76, -13.5, 0.25);

    const crate2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.75, 0.9)), matWood);
    crate2.position.set(13.8, 0.375, -5.0);
    root.add(crate2);
    colliders.push({ minX: 13.3, maxX: 14.3, minZ: -5.5, maxZ: -4.5, active: true });
    addBatteryProp('bat_basement_1', 13.8, 0.76, -4.6);

    addOpenStorageLocker(-15.25, -3.2, Math.PI / 2);

    const crate3 = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.75, 0.9)), matWood);
    crate3.position.set(-4.0, 0.375, 13.5);
    root.add(crate3);
    colliders.push({ minX: -4.5, maxX: -3.5, minZ: 13.0, maxZ: 14.0, active: true });
    addNoteProp('note_08', 'Jane’s Torn Notebook Page', -4.0, 0.76, 13.5, 0.1);
    addBatteryProp('bat_basement_2', -3.7, 0.76, 13.5);

    addOpenStorageLocker(7.2, 15.2, Math.PI);
    addBatteryProp('bat_basement_locker', 7.2, 0.94, 15.07);
    addNoteProp('note_14', 'Charles’s Dropped Walkie Card', -9.2, 0.12, 8.2, -0.4);
    addBatteryProp('bat_basement_catwalk', -9.6, 0.12, 8.6);
    addRevolverAmmoProp('ammo_basement', -9.1, 0.12, 8.75);
    addDeodorantProp('deod_basement', -9.55, 0.12, 8.25);
    addHidingLocker('locker_basement_south', -14.8, 10.2, Math.PI / 2);

    // Sub-Basement SE Maintenance Workbench holding Crowbar & Storm Sewer Outfall Map
    addDesk(10.8, 14.6, Math.PI, true);
    addNoteProp('note_10', 'Storm Sewer Outfall Map', 11.15, 0.82, 14.55, 0.16);
    if (!state.inventoryItems.has('item_crowbar')) {
      const crowG = new THREE.Group();
      crowG.position.set(10.45, 0.84, 14.6);
      crowG.rotation.y = 0.52;
      const shaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 8)), matTorchAlloy);
      shaft.rotation.z = Math.PI / 2;
      const hook = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.025, 0.045)), matRustedIron);
      hook.position.set(0.36, 0.03, 0);
      hook.rotation.z = 0.65;
      const chisel = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.016, 0.045)), matTorchAlloy);
      chisel.position.set(-0.38, -0.01, 0);
      chisel.rotation.z = -0.25;
      crowG.add(shaft, hook, chisel);
      root.add(crowG);
      registerInteractable(
        'item_crowbar',
        'item',
        'Take Heavy Steel Crowbar',
        crowG,
        new THREE.Vector3(10.45, 0.88, 14.6),
        [0.86, 0.45, 0.56],
        'Required to Pry Open the Vault Storm Sewer Hatch',
        'item_crowbar'
      );
    }

    // Denser industrial basement clutter along walls/bays
    addSupplyCrates(-14.6, -14.2, 0.25, true);
    addSupplyCrates(14.5, -14.4, -0.3, true);
    addFilingCabinet(-15.2, 14.4, Math.PI / 2);
    addMedicalCabinet(15.2, -1.5, -Math.PI / 2);
    addOverturnedChair(2.6, 13.8, -0.6, true);
    addCeilingConduit(-15.2, -5.5, 15.2, -5.5, 3.18);
    addCeilingConduit(-15.2, 5.5, 15.2, 5.5, 3.18);

    addNvMark(0, 1.8, -15.85, 0, ['DRAIN ORDER:', 'B -> C -> A'], 2.2, 0.9);
    addNvMark(-9.5, 1.85, 15.85, 0, ['BULKHEAD WELDED', 'VAULT -> SEWER'], 2.2, 0.9);
    addNvMark(10.8, 1.8, 15.85, Math.PI, ['SEWER HATCH', 'CROWBAR + MAP'], 2.2, 0.85);
    addNvMark(15.85, 1.8, 0, Math.PI / 2, ['HIDE IN LOCKERS', 'KILL YOUR LAMP'], 2.2, 0.9);

    // Single caged overhead boiler room lamp (ON by default, casting warm amber glow onto the water)
    addFlickerLight(0, 3.24, -4.5, 5.4, 15, 2.4, true, {
      caged: true,
      initialOn: true,
      steady: true,
      decay: 1.3,
      color: 0xffca7a,
    });

    const valvesDone = state.solvedPuzzles.has('basement_valves');
    const hasVaultCard =
      state.unlockedDoors.has('door_basement_to_vault') ||
      state.inventoryItems.has('item_vault_card');
    const vaultUnlocked = valvesDone && hasVaultCard;
    addDoorPortal(
      'door_basement_to_vault',
      15.8,
      10.5,
      Math.PI / 2,
      vaultUnlocked ? 'CCTV Room Hatch' : 'CCTV Room Hatch [Locked]',
      !valvesDone
        ? 'Flooded Lockup (Drain Valves B -> C -> A)'
        : !hasVaultCard
          ? 'Requires Vault Keycard (Hydrotherapy Observation)'
          : 'Descend to CCTV Security Room',
      'vault',
      matMetal,
      !vaultUnlocked
    );

    particles = addAtmosphericParticles(160, 30, 30, 0.25, 3.2, 0.055, 0.34);
    particleDriftY = 0.22;
  }

  // =========================================================================
  // ZONE 5: CCTV SECURITY & INCIDENT SCREENING ROOM (BLACKOUT + PROJECTOR RIG)
  // =========================================================================
  else if (zoneId === 'vault') {
    defaultSurface = 'concrete';
    fogDensity = 0.095;
    ambientIntensity = 0;
    spawnPos = new THREE.Vector3(0, 1.65, 18.0);
    spawnYaw = 0;

    // Main CCTV Screening Hall + Ante-Chamber Vestibule (z = 11.5..19.8)
    addFloorCeiling(-11, 11, -4, 11.5, matConcrete, true, 3.6);
    addFloorCeiling(-3.6, 3.6, 11.5, 19.8, matConcrete, true, 3.4);

    // Ante-Chamber walls & Blast Door into CCTV Screening Hall
    addWall(-3.6, 19.8, 3.6, 19.8, 3.4, matConcrete);
    addWall(-3.6, 11.5, -3.6, 19.8, 3.4, matConcrete);
    addWall(3.6, 11.5, 3.6, 19.8, 3.4, matConcrete);
    addWall(-11, 11.5, -1.2, 11.5, 3.6, matConcrete);
    addWall(1.2, 11.5, 11, 11.5, 3.6, matConcrete);
    addSwingingDoor('swing_vault_ante', 0, 11.5, 2.4, 'x', 'CCTV Room Blast Door', {
      mat: matMetal,
      hasViewport: true,
      startOpen: true,
    });
    vaultAnteDoor = swingingDoors[swingingDoors.length - 1];
    addMedicalCabinet(-2.9, 15.6, Math.PI / 2);
    addMedicalCabinet(2.9, 15.6, -Math.PI / 2);
    addSupplyCrates(-2.8, 12.6, 0.15, false);
    addFilingCabinet(2.9, 13.0, -Math.PI / 2);
    const vaultAnteOn = addWallLightSwitch(
      'sw_vault_ante',
      'circuit_vault_ante',
      -3.49,
      1.35,
      17.4,
      Math.PI / 2,
      'Ante-Chamber Light Switch'
    );
    addFlickerLight(0, 3.18, 15.8, 22.0, 12, 4.1, true, {
      circuitId: 'circuit_vault_ante',
      initialOn: vaultAnteOn,
      caged: true,
      steady: true,
      decay: 0.64,
      color: 0xffd99c,
      roomBounds: [{ minX: -3.6, maxX: 3.6, minZ: 11.5, maxZ: 19.8 }],
    });

    addWall(-11, -4, -11, 11.5, 3.6, matConcrete);
    addWall(11, -4, 11, 11.5, 3.6, matConcrete);
    addWall(-11, -4, 11, -4, 3.6, matConcrete);

    // Main Projection Screen centered on North Wall (z = -3.72)
    const screenFrame = new THREE.Mesh(track(new THREE.BoxGeometry(6.7, 3.42, 0.16)), matDarkMetal);
    screenFrame.position.set(0, 1.92, -3.84);
    projectionScreenMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x161616,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    const projScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(6.35, 3.1)), projectionScreenMat);
    projScreen.position.set(0, 1.92, -3.72);
    root.add(screenFrame, projScreen);

    // Overhead Film Projector Housing above Central Console
    const projBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.36, 0.85)), matDarkMetal);
    projBox.position.set(0, 3.25, 2.0);
    const projLens = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.12, 0.3, 10)), matMetal);
    projLens.rotation.x = Math.PI / 2;
    projLens.position.set(0, 3.22, 1.5);
    root.add(projBox, projLens);

    // Real Overhead Projector Spotlight + Screen Bounce Light + Volumetric Beam Cone
    const projOn = Boolean(state.cctvActivated);
    projectorSpot = new THREE.SpotLight(0xfff1d8, projOn ? 17.5 : 0, 22, Math.PI / 4.2, 0.55, 1.1);
    projectorSpot.position.set(0, 3.22, 1.45);
    projectorSpot.target.position.set(0, 1.92, -3.72);
    root.add(projectorSpot, projectorSpot.target);

    projectorBounceLight = new THREE.PointLight(0xffe7c2, projOn ? 3.6 : 0, 18, 1.25);
    projectorBounceLight.position.set(0, 1.95, -2.5);
    root.add(projectorBounceLight);

    const beamGeo = track(new THREE.ConeGeometry(2.75, 5.35, 24, 1, true));
    beamGeo.rotateX(-Math.PI / 2);
    const beamMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.055,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    projectorBeamMesh = new THREE.Mesh(beamGeo, beamMat);
    projectorBeamMesh.position.set(0, 2.57, -1.145);
    projectorBeamMesh.lookAt(0, 1.92, -3.72);
    projectorBeamMesh.visible = projOn;
    root.add(projectorBeamMesh);

    // 12 Wall-Mounted CRT TVs flanking the Main Projection Screen (all turn ON simultaneously)
    crtScreenMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x090909,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    for (let row = 0; row < 2; row++) {
      for (const cx of [-8.4, -6.5, -4.6, 4.6, 6.5, 8.4]) {
        const cy = 1.15 + row * 1.05;
        const crtBody = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.82, 0.68)), matDarkMetal);
        crtBody.position.set(cx, cy, -3.55);
        const screen = new THREE.Mesh(track(new THREE.PlaneGeometry(0.92, 0.64)), crtScreenMat);
        screen.position.set(cx, cy, -3.19);
        root.add(crtBody, screen);
        crtScreens.push(screen);
      }
    }

    // CCTV Master Console & Incident Recordings Deck
    const consoleG = new THREE.Group();
    consoleG.position.set(0, 0, 2.0);
    const pedestal = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 0.95, 0.95)), matDarkMetal);
    pedestal.position.y = 0.475;
    const deck = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.24, 0.56)), matMetal);
    deck.position.set(0, 1.07, 0);
    const slot = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.06, 0.05)), matTapeLabel);
    slot.position.set(0, 1.09, 0.29);
    const consoleScreen = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.28, 0.06)), crtScreenMat);
    consoleScreen.position.set(0, 1.31, -0.1);
    consoleScreen.rotation.x = -0.25;
    consoleG.add(pedestal, deck, slot, consoleScreen);
    root.add(consoleG);
    colliders.push({ minX: -0.85, maxX: 0.85, minZ: 1.48, maxZ: 2.52, active: true });

    registerInteractable(
      'master_broadcast_deck',
      'master_deck',
      state.cctvActivated
        ? 'Retrieve Master Tape from Projector'
        : 'Play Incident 408 on Projector',
      deck,
      new THREE.Vector3(0, 1.1, 2.0),
      [1.3, 1.0, 1.15],
      state.cctvActivated ? 'Projector Active — Inspect Deck' : 'Incident 408 Screening Console',
      'master_broadcast_deck'
    );

    // East Monitoring Equipment Rack (set dressing — acoustic PA preamp burned out)
    const ampG = new THREE.Group();
    ampG.position.set(7.2, 0, 3.6);
    ampG.rotation.y = -Math.PI / 3;
    const ampRack = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 1.45, 0.65)), matDarkMetal);
    ampRack.position.y = 0.725;
    const speakerGrill = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.58, 0.06)), matMetal);
    speakerGrill.position.set(0, 0.45, 0.34);
    soundButtonCapMat = track(new THREE.MeshBasicMaterial({ color: 0x353535 }));
    const dialPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.18, 0.06)), soundButtonCapMat);
    dialPlate.position.set(0, 1.14, 0.35);
    ampG.add(ampRack, speakerGrill, dialPlate);
    root.add(ampG);
    colliders.push({ minX: 6.5, maxX: 7.9, minZ: 2.9, maxZ: 4.3, active: true });

    soundButtonBeaconLight = new THREE.PointLight(0xffffff, 0, 9.5, 1.5);
    soundButtonBeaconLight.position.set(7.0, 2.2, 3.6);
    root.add(soundButtonBeaconLight);

    addDesk(-6.5, 6.0, Math.PI / 2, true);
    addOpenStorageLocker(-10.35, 0.8, Math.PI / 2);
    addFilingCabinet(-10.3, 4.4, Math.PI / 2);
    addFilingCabinet(-10.3, 5.3, Math.PI / 2);
    addSupplyCrates(-9.6, 10.2, 0.18, true);
    addOverturnedChair(-1.4, 3.4, 0.7, false);
    addOverturnedChair(1.8, 3.8, -0.5, true);
    addSupplyCrates(9.6, 10.2, -0.22, true);
    addFilingCabinet(10.3, 2.4, -Math.PI / 2);
    addCeilingConduit(-6.0, -3.2, -6.0, 11.2, 3.36);
    addCeilingConduit(6.0, -3.2, 6.0, 11.2, 3.36);
    addNoteProp('note_09', 'Luke’s Screening Console Note', -6.4, 0.82, 6.3, -0.2);

    addDesk(6.5, 7.6, -Math.PI / 2, true);
    addBatteryProp('bat_vault', 6.4, 0.82, 7.95);
    addRevolverAmmoProp('ammo_vault', 6.5, 0.82, 7.15);
    addRevolverAmmoProp('ammo_vault_ante', -2.75, 0.79, 12.6);

    addNvMark(0, 2.2, 11.35, Math.PI, ['FILM SCREEN', 'EXIT EAST HATCH ->'], 2.6, 0.85);
    addNvMark(10.82, 3.08, -1.2, -Math.PI / 2, ['STORM SEWER', 'EXIT ->'], 2.0, 0.75);

    const vaultWorkOn = addWallLightSwitch(
      'sw_vault_work',
      'circuit_vault_work',
      -1.85,
      1.35,
      11.39,
      Math.PI,
      'Screening Hall Work Light Switch'
    );
    const vaultHallBounds: RoomLightBounds[] = [{ minX: -11.0, maxX: 11.0, minZ: -4.0, maxZ: 11.5 }];
    addFlickerLight(-5.5, 3.45, 7.0, 26.0, 16, 4.1, true, {
      circuitId: 'circuit_vault_work',
      initialOn: vaultWorkOn,
      steady: true,
      decay: 0.64,
      color: 0xcfe7eb,
      roomBounds: vaultHallBounds,
    });
    addFlickerLight(5.5, 3.45, 7.0, 26.0, 16, 4.6, true, {
      circuitId: 'circuit_vault_work',
      initialOn: vaultWorkOn,
      steady: true,
      decay: 0.64,
      color: 0xcfe7eb,
      roomBounds: vaultHallBounds,
    });
    addFlickerLight(-5.5, 3.45, 0.4, 25.0, 16, 4.3, true, {
      circuitId: 'circuit_vault_work',
      initialOn: vaultWorkOn,
      steady: true,
      decay: 0.64,
      color: 0xcfe7eb,
      roomBounds: vaultHallBounds,
    });
    addFlickerLight(5.5, 3.45, 0.4, 25.0, 16, 4.5, true, {
      circuitId: 'circuit_vault_work',
      initialOn: vaultWorkOn,
      steady: true,
      decay: 0.64,
      color: 0xcfe7eb,
      roomBounds: vaultHallBounds,
    });

    const hasCrowbarNow = Boolean(state.directorsPass) || state.inventoryItems.has('item_crowbar');
    const hasSewerMapNow = Boolean(state.directorsPass) || state.collectedNotes.has('note_10');
    const sewerHatchReady = Boolean(state.directorsPass) || (Boolean(state.soundOverloadDone) && hasCrowbarNow && hasSewerMapNow);
    addDoorPortal(
      'door_vault_to_sewer',
      10.8,
      -1.2,
      -Math.PI / 2,
      sewerHatchReady ? 'Storm Sewer Service Hatch' : 'Storm Sewer Service Hatch [Locked]',
      !state.soundOverloadDone && !state.directorsPass
        ? 'Unbolts After CCTV Recording & Boss Fight'
        : !hasCrowbarNow && !hasSewerMapNow
          ? 'Requires Crowbar & Sewer Map (SE Sub-Basement)'
          : !hasCrowbarNow
            ? 'Requires Heavy Steel Crowbar (SE Sub-Basement)'
            : !hasSewerMapNow
              ? 'Requires Storm Sewer Outfall Map (SE Sub-Basement)'
              : 'Descend into Underground Sewer Culvert',
      'sewer',
      matMetal,
      !sewerHatchReady
    );

    addDoorPortal(
      'door_vault_to_basement',
      0,
      19.6,
      0,
      'Return to Flooded Sub-Basement',
      'Boiler Tunnels',
      'basement',
      matMetal,
      false
    );

    particles = addAtmosphericParticles(120, 20, 24, 0.3, 3.3, 0.04, 0.25);
    particleDriftY = 0.08;
  }

  // =========================================================================
  // ZONE 7: FLOODED UNDERGROUND STORM SEWER CULVERT
  // =========================================================================
  else if (zoneId === 'sewer') {
    defaultSurface = 'water';
    fogDensity = 0.105;
    ambientIntensity = 0;
    spawnPos = new THREE.Vector3(0, 1.65, -20.5);
    spawnYaw = Math.PI; // Faces straight down +Z toward exit ladder shaft

    addFloorCeiling(-2.5, 2.5, -26.5, 26.5, matConcrete, true, 3.4);
    addWall(-2.5, -26.5, -2.5, 26.5, 3.4, matConcrete);
    addWall(2.5, -26.5, 2.5, 26.5, 3.4, matConcrete);
    addWall(-2.5, -26.5, 2.5, -26.5, 3.4, matMetal);
    addWall(-2.5, 26.5, 2.5, 26.5, 3.4, matConcrete);

    // Concrete tunnel ribs & overhead sewer pipes
    for (let sz = -22; sz <= 22; sz += 4.4) {
      for (const side of [-2.28, 2.28]) {
        const rib = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 3.4, 0.36)), matDarkMetal);
        rib.position.set(side, 1.7, sz);
        root.add(rib);
      }
      const beam = new THREE.Mesh(track(new THREE.BoxGeometry(4.8, 0.26, 0.36)), matDarkMetal);
      beam.position.set(0, 3.28, sz);
      root.add(beam);
    }
    for (const px of [-1.4, 1.4]) {
      const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.11, 52, 8)), matMetal);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(px, 2.95, 0);
      root.add(pipe);
    }

    // Partially-flooded runoff water plane (shin-deep dark undulating water)
    waterUniforms = { uTime: { value: 0 } };
    const swMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0b1917,
        roughness: 0.76,
        metalness: 0.04,
        envMapIntensity: 0,
        transparent: true,
        opacity: 0.9,
      })
    );
    swMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = waterUniforms!.uTime;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        transformed.z += sin(position.x * 2.1 + uTime * 2.8) * 0.018
                       + cos(position.y * 2.4 - uTime * 2.2) * 0.018;
        `
      );
    };
    const swGeo = track(new THREE.PlaneGeometry(4.8, 52.8, 12, 64));
    waterMesh = new THREE.Mesh(swGeo, swMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = 0.22;
    root.add(waterMesh);

    // Side storm-drain ledges (slightly above waterline along walls)
    for (const cx of [-2.05, 2.05]) {
      const curb = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.28, 52.0)), matConcrete);
      curb.position.set(cx, 0.14, 0);
      root.add(curb);
    }

    // Vertical Steel Exit Ladder & Overhead Manhole Shaft at South End (z = 24.4)
    const ladderG = new THREE.Group();
    ladderG.position.set(0, 0, 25.4);
    for (const rx of [-0.28, 0.28]) {
      const rail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.032, 3.4, 8)), matMetal);
      rail.position.set(rx, 1.7, 0);
      ladderG.add(rail);
    }
    for (let ry = 0.4; ry <= 3.1; ry += 0.34) {
      const rung = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 8)), matBrass);
      rung.rotation.z = Math.PI / 2;
      rung.position.set(0, ry, 0);
      ladderG.add(rung);
    }
    // Overhead manhole shaft ring & surface streetlamp glow
    const shaftRing = new THREE.Mesh(track(new THREE.CylinderGeometry(0.78, 0.78, 0.25, 16)), matDarkMetal);
    shaftRing.position.set(0, 3.32, -0.45);
    const shaftGlow = new THREE.Mesh(track(new THREE.CircleGeometry(0.66, 14)), matBulbOn);
    shaftGlow.rotation.x = Math.PI / 2;
    shaftGlow.position.set(0, 3.24, -0.45);
    ladderG.add(shaftRing, shaftGlow);
    root.add(ladderG);

    registerInteractable(
      'ladder_sewer_escape',
      'sewer_ladder',
      'Climb Vertical Escape Ladder',
      ladderG,
      new THREE.Vector3(0, 1.4, 24.85),
      [2.2, 2.8, 1.6],
      'Escape to Surface — Witness Ending',
      'open'
    );

    // Cage lights spaced along the sewer spine toward the exit shaft
    for (const lz of [-18, -8, 2, 12, 23.5]) {
      addFlickerLight(0, 3.1, lz, lz > 20 ? 2.4 : 1.05, lz > 20 ? 15 : 11, 3.5 + Math.random() * 2.5, true, {
        color: lz > 20 ? 0xffe4aa : 0x9fe0ce,
      });
    }

    // Dropped .38 Special speedloader pouch on the storm-drain curb near entrance
    addRevolverAmmoProp('ammo_sewer_entry', -2.02, 0.29, -18.4);

    particles = addAtmosphericParticles(140, 4.5, 50, 0.35, 3.1, 0.048, 0.32);
    particleDriftY = -0.18;
  }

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
    lockers,
    nvMarks,
    flickerLights,
    lightSwitches,
    displaceableProps,
    particles,
    particleDriftY,
    waterMesh,
    extraWaterMeshes,
    waterUniforms,
    windUniforms,
    moonLight,
    crtScreens,
    crtScreenMat,
    projectionScreenMat,
    projectorSpot,
    projectorBounceLight,
    projectorBeamMesh,
    vaultAnteDoor,
    soundButtonBeaconLight,
    soundButtonCapMat,
    secretSewerDoor,
    sewerEmergencyLight,
    boilerValves,
    obsHandSilhouette,
    secretLabBookshelf,
    secretLabBookshelfTargetZ,
    secretLabBookshelfCollider,
    secretLabBookshelfOpen,
    elevatorGateMesh,
    elevatorGateClosedPos,
    elevatorGateOpenPos,
    elevatorGateClosedScaleX,
    elevatorGateOpenScaleX,
    elevatorGateCollider,
    elevatorBulbLight,
    elevatorIndicatorMat,
    elevatorIndicatorCanvas,
    elevatorIndicatorCtx,
    elevatorIndicatorTex,
    placedAtticLadder,
    fogDensity,
    ambientIntensity,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
