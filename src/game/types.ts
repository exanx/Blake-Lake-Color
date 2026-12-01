export type ZoneId =
  | 'reception'
  | 'cells'
  | 'infirmary'
  | 'second_floor'
  | 'attic'
  | 'hydrotherapy'
  | 'basement'
  | 'vault'
  | 'sewer';

export type FloorSurface = 'gravel' | 'wood' | 'tile' | 'water' | 'concrete';

export type EndingId = 'witness' | 'bad_death';

export type DifficultyMode = 'easy' | 'normal' | 'hard';

export type TouchControlMode = 'auto' | 'on' | 'off';

export type MutantState =
  | 'idle'
  | 'crawling_stalker'
  | 'fleeing_vent'
  | 'vent_hidden'
  | 'vault_boss'
  | 'sewer_boss'
  | 'dead'
  | 'aggressive'
  | 'disoriented'
  | 'sewer_pursuit';

export type VaultClimaxStage =
  | 'idle'
  | 'screening'
  | 'jammed'
  | 'recording'
  | 'boss_waiting_turn'
  | 'boss_fight'
  | 'cleared';

export type InteractableKind =
  | 'note'
  | 'battery'
  | 'item'
  | 'door'
  | 'swing_door'
  | 'secret_switch'
  | 'locker'
  | 'keypad'
  | 'breaker'
  | 'valve'
  | 'master_deck'
  | 'sound_overload'
  | 'sewer_exit'
  | 'sewer_ladder'
  | 'light_switch'
  | 'ammo'
  | 'deodorant';

export interface NoteRecord {
  id: string;
  code: string;
  title: string;
  author: string;
  date: string;
  zone: ZoneId;
  body: string[];
  clueHighlight?: string;
  schematicLines?: string[];
}

export interface ChapterCardData {
  number: string;
  title: string;
  subtitle: string;
}

export interface GameSettings {
  difficulty: DifficultyMode;
  touchControls: TouchControlMode;
  masterVolume: number;
  mouseSensitivity: number;
  vhsGrain: number;
  reducedFlash: boolean;
  showControlsHint: boolean;
  rawVisuals: boolean;
}

export interface SaveData {
  zone: ZoneId | string;
  playerPos: [number, number, number];
  yaw: number;
  pitch: number;
  battery: number;
  sanity: number;
  spareCells: number;
  elapsedTapeSeconds: number;
  flashlightOn: boolean;
  heavyTorchOn?: boolean;
  nightVisionOn: boolean;
  escapeTimer: number;
  collectedNotes: string[];
  inventoryItems: string[];
  unlockedDoors: string[];
  solvedPuzzles: string[];
  visitedChapters: Array<ZoneId | string>;
  breakerState: [boolean, boolean, boolean];
  wardBreakerState?: [boolean, boolean, boolean];
  activeLightSwitches?: string[];
  valveProgress: number;
  scaresEndured: number;
  escapeActive: boolean;
  cctvActivated?: boolean;
  soundOverloadDone?: boolean;
  subBasementIncidentDone?: boolean;
  completed: boolean;
  directorsPass: boolean;
  difficulty?: DifficultyMode;
  endingId?: EndingId;
  revolverAmmo?: number;
  revolverReserve?: number;
  deodorantSprays?: number;
  mutantHuntUnlocked?: boolean;
  mutantVentCooldown?: number;
  vaultStage?: VaultClimaxStage;
  screenDubProgress?: number;
  mutantDead?: boolean;
}

export interface OnboardingTipData {
  stepLabel: string;
  title: string;
  detail: string;
}

export interface HudSnapshot {
  isPlaying: boolean;
  isPaused: boolean;
  pointerLocked: boolean;
  zone: ZoneId;
  zoneTitle: string;
  battery: number;
  sanity: number;
  spareCells: number;
  flashlightOn: boolean;
  hasHeavyTorch: boolean;
  heavyTorchOn: boolean;
  hasCrucifix: boolean;
  nightVisionOn: boolean;
  lowLightWarning: boolean;
  isHiding: boolean;
  directorsPass: boolean;
  rawVisuals: boolean;
  zoomLevel: number;
  stamina: number;
  elapsedTapeSeconds: number;
  targetPrompt: string | null;
  targetSubPrompt: string | null;
  objectiveWhisper: string;
  whisperText: string | null;
  tension: number;
  escapeActive: boolean;
  escapeTimer: number;
  cctvActivated: boolean;
  soundOverloadActive: boolean;
  soundOverloadTimer: number;
  soundOverloadDone: boolean;
  vaultBreachAwaitingTurn?: boolean;
  mutantState: MutantState;
  collectedNotesCount: number;
  scaresEndured: number;
  cutBanner: string | null;
  prologueActive: boolean;
  prologueCaption: string | null;
  chapterCard: ChapterCardData | null;
  blackoutBanner: string | null;
  onboardingTip: OnboardingTipData | null;
  isReloadingBattery: boolean;
  batteryReloadProgress: number;
  difficulty: DifficultyMode;
  irUnlocked: boolean;
  revolverAmmo: number;
  revolverMax: number;
  revolverReserve: number;
  isReloadingRevolver: boolean;
  mutantStunned: boolean;
  deodorantSprays: number;
  scentMaskTimer: number;
  mutantHuntUnlocked: boolean;
  vaultStage: VaultClimaxStage;
  screenDubProgress: number;
  screenAimLocked: boolean;
  vaultBossHp: number;
  vaultBossMaxHp: number;
  sewerBossHp: number;
  sewerBossMaxHp: number;
  mutantDead: boolean;
  sewerMapCollected: boolean;
  hasCrowbar: boolean;
}

export type ActiveModal =
  | { type: 'none' }
  | { type: 'pause' }
  | { type: 'settings' }
  | { type: 'archive'; initialNoteId?: string }
  | { type: 'keypad'; puzzleId: string; label: string; expectedCode: string; hint: string }
  | {
      type: 'breaker';
      puzzleId: string;
      title?: string;
      description?: string;
      solution?: [boolean, boolean, boolean];
      energizedLabel?: string;
      offlineLabel?: string;
    }
  | { type: 'death'; reason: string; fromOverloadTimeout: boolean; fromMutantKill?: boolean }
  | {
      type: 'ending';
      endingId: EndingId;
      notesFound: number;
      tasksCompleted: number;
      timeSeconds: number;
      scaresEndured: number;
      mutantDead: boolean;
    };
