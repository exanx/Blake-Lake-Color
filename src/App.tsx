/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArchiveModal } from './components/ArchiveModal';
import { CamcorderHUD } from './components/CamcorderHUD';
import {
  BreakerModal,
  DeathModal,
  EndingModal,
  KeypadModal,
  PauseModal,
  SettingsModal,
} from './components/PuzzleModals';
import { ContentWarningModal } from './components/ContentWarningModal';
import { TitleScreen } from './components/TitleScreen';
import { TouchControlsOverlay } from './components/TouchControlsOverlay';
import { GameEngine } from './game/GameEngine';
import { UiSoundKind } from './game/binauralAudio';
import {
  DEFAULT_SETTINGS,
  DIRECTORS_PASS_STORAGE_KEY,
  normalizeDifficulty,
  normalizeTouchControls,
  SAVE_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
} from './game/storyData';
import { ActiveModal, GameSettings, HudSnapshot } from './game/types';
import { useFullscreen } from './hooks/useFullscreen';

const INITIAL_HUD: HudSnapshot = {
  isPlaying: false,
  isPaused: false,
  pointerLocked: false,
  zone: 'reception',
  zoneTitle: 'Main Reception & Isolation Ward',
  battery: 100,
  sanity: 100,
  spareCells: 2,
  flashlightOn: true,
  hasHeavyTorch: false,
  heavyTorchOn: false,
  hasCrucifix: false,
  hasCrowbar: false,
  nightVisionOn: false,
  lowLightWarning: false,
  directorsPass: false,
  rawVisuals: false,
  isHiding: false,
  zoomLevel: 1.0,
  stamina: 100,
  elapsedTapeSeconds: 0,
  targetPrompt: null,
  targetSubPrompt: null,
  objectiveWhisper: '',
  whisperText: null,
  tension: 0.1,
  escapeActive: false,
  escapeTimer: 55,
  cctvActivated: false,
  soundOverloadActive: false,
  soundOverloadTimer: 10,
  soundOverloadDone: false,
  vaultBreachAwaitingTurn: false,
  mutantState: 'idle',
  collectedNotesCount: 0,
  scaresEndured: 0,
  cutBanner: null,
  prologueActive: false,
  prologueCaption: null,
  chapterCard: null,
  blackoutBanner: null,
  onboardingTip: null,
  isReloadingBattery: false,
  batteryReloadProgress: 0,
  difficulty: 'easy',
  irUnlocked: true,
  revolverAmmo: 3,
  revolverMax: 6,
  revolverReserve: 2,
  isReloadingRevolver: false,
  mutantStunned: false,
  deodorantSprays: 2,
  scentMaskTimer: 0,
  mutantHuntUnlocked: false,
  vaultStage: 'idle',
  screenDubProgress: 0,
  screenAimLocked: false,
  vaultBossHp: 4,
  vaultBossMaxHp: 4,
  sewerBossHp: 3,
  sewerBossMaxHp: 3,
  mutantDead: false,
  sewerMapCollected: false,
};

function loadSavedSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      difficulty: normalizeDifficulty(parsed.difficulty),
      touchControls: normalizeTouchControls(parsed.touchControls),
      rawVisuals: Boolean(parsed.rawVisuals),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadStoredDirectorsPass(): boolean {
  try {
    const val = localStorage.getItem(DIRECTORS_PASS_STORAGE_KEY);
    return val === 'true' || val === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadSavedSettings());
  const [directorsPass, setDirectorsPass] = useState<boolean>(() => loadStoredDirectorsPass());
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [modal, setModal] = useState<ActiveModal>({ type: 'none' });
  const [contextLost, setContextLost] = useState(false);
  const [warningAccepted, setWarningAccepted] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('blacklake_1986_warning_ack') === '1';
    } catch {
      return false;
    }
  });
  const [hasSave, setHasSave] = useState<boolean>(() =>
    Boolean(localStorage.getItem(SAVE_STORAGE_KEY))
  );
  const [isTouchDetected, setIsTouchDetected] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    return coarse || (navigator.maxTouchPoints ?? 0) > 0;
  });

  const handleFullscreenResize = useCallback(() => {
    engineRef.current?.handleViewportResize();
  }, []);

  const {
    isFullscreen,
    isSupported: canFullscreen,
    toggleFullscreen,
  } = useFullscreen(handleFullscreenResize);

  useEffect(() => {
    const mq = window.matchMedia?.('(pointer: coarse)');
    const onPointerChange = () => {
      if (mq?.matches || (navigator.maxTouchPoints ?? 0) > 0) {
        setIsTouchDetected(true);
      }
    };
    const onFirstTouch = () => {
      setIsTouchDetected(true);
    };
    mq?.addEventListener?.('change', onPointerChange);
    window.addEventListener('touchstart', onFirstTouch, { passive: true, once: true });
    return () => {
      mq?.removeEventListener?.('change', onPointerChange);
      window.removeEventListener('touchstart', onFirstTouch);
    };
  }, []);

  const showTouchControls =
    settings.touchControls === 'on' ||
    (settings.touchControls === 'auto' && isTouchDetected);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new GameEngine(mount, settings, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
        setDirectorsPass(snapshot.directorsPass);
      },
      onOpenModal: (nextModal) => {
        setModal(nextModal);
        setHasSave(Boolean(localStorage.getItem(SAVE_STORAGE_KEY)));
      },
      onContextLost: (lost) => {
        setContextLost(lost);
      },
      onSettingsSync: (synced) => {
        setSettings(synced);
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(synced));
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const closeModalAndResume = useCallback(() => {
    setModal({ type: 'none' });
    const engine = engineRef.current;
    if (engine && hud.isPlaying) {
      engine.setPaused(false);
      engine.requestPointerLock();
    }
  }, [hud.isPlaying]);

  const handleSettingsChange = useCallback((next: GameSettings) => {
    setSettings(next);
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    engineRef.current?.updateSettings(next);
  }, []);

  const handleStartNew = useCallback(() => {
    setModal({ type: 'none' });
    engineRef.current?.startNewGame();
    setHasSave(true);
  }, []);

  const handleResume = useCallback(() => {
    setModal({ type: 'none' });
    const ok = engineRef.current?.resumeSavedGame();
    if (!ok) {
      engineRef.current?.startNewGame();
    }
  }, []);

  const handleQuitToTitle = useCallback(() => {
    setModal({ type: 'none' });
    engineRef.current?.returnToTitle();
    setHasSave(Boolean(localStorage.getItem(SAVE_STORAGE_KEY)));
  }, []);

  const handleRedeemDirectorCode = useCallback((code: string): boolean => {
    const ok = engineRef.current?.redeemDirectorCode(code) ?? false;
    if (ok) {
      setDirectorsPass(true);
    }
    return ok;
  }, []);

  const handleDisableDirectorsPass = useCallback(() => {
    engineRef.current?.setDirectorsPass(false);
    setDirectorsPass(false);
  }, []);

  const handlePlayUiSound = useCallback((kind: UiSoundKind) => {
    engineRef.current?.audio.playUiSound(kind);
  }, []);

  const handleTouchMove = useCallback((moveRight: number, moveForward: number, sprinting: boolean) => {
    engineRef.current?.setTouchMove(moveRight, moveForward, sprinting);
  }, []);

  const handleTouchLookDelta = useCallback((dx: number, dy: number) => {
    engineRef.current?.applyTouchLookDelta(dx, dy);
  }, []);

  return (
    <div className="relative h-[100dvh] w-[100dvw] overflow-hidden bg-[#050505]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={canvasMountRef} className="fixed inset-0 h-full w-full" />

      {/* Full-Screen Physical & Psychological Content Warning Gate */}
      {!warningAccepted && (
        <ContentWarningModal
          onAccept={() => {
            try {
              sessionStorage.setItem('blacklake_1986_warning_ack', '1');
            } catch {
              // Ignore storage restrictions
            }
            setWarningAccepted(true);
          }}
        />
      )}

      {/* Title Screen */}
      {warningAccepted && !hud.isPlaying && modal.type === 'none' && (
        <TitleScreen
          hasSave={hasSave}
          difficulty={settings.difficulty}
          isFullscreen={isFullscreen}
          canFullscreen={canFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onSelectDifficulty={(difficulty) => handleSettingsChange({ ...settings, difficulty })}
          onStartNew={handleStartNew}
          onResume={handleResume}
          onOpenSettings={() => setModal({ type: 'settings' })}
        />
      )}

      {/* Active Sony Betamovie Viewfinder HUD */}
      {hud.isPlaying && (
        <CamcorderHUD
          hud={hud}
          showTouchControls={showTouchControls}
          isFullscreen={isFullscreen}
          canFullscreen={canFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onOpenArchive={() => {
            if (hud.prologueActive) return;
            engineRef.current?.setPaused(true);
            setModal({ type: 'archive' });
          }}
          onPause={() => {
            engineRef.current?.setPaused(true);
            setModal({ type: 'pause' });
          }}
          onReloadBattery={() => engineRef.current?.reloadBatteryCell()}
          onLockPointer={() => engineRef.current?.requestPointerLock()}
          onSkipPrologue={() => engineRef.current?.skipPrologue()}
          onNextOnboardingTip={() => engineRef.current?.nextOnboardingTip()}
          onDismissOnboardingTip={() => engineRef.current?.dismissOnboardingTip()}
        />
      )}

      {/* Touch Controls Overlay */}
      {hud.isPlaying &&
        !hud.isPaused &&
        !hud.prologueActive &&
        modal.type === 'none' &&
        showTouchControls && (
          <TouchControlsOverlay
            hud={hud}
            onMove={handleTouchMove}
            onLookDelta={handleTouchLookDelta}
            onInteract={() => engineRef.current?.triggerPrimaryInteract()}
            onToggleLamp={() => engineRef.current?.toggleFlashlight()}
            onToggleHeavyTorch={() => engineRef.current?.toggleHeavyTorch()}
            onToggleNightVision={() => engineRef.current?.toggleNightVision()}
            onToggleZoom={() => engineRef.current?.toggleZoom()}
            onReloadBattery={() => engineRef.current?.reloadBatteryCell()}
            onFireRevolver={() => engineRef.current?.fireRevolver()}
            onReloadRevolver={() => engineRef.current?.reloadRevolver()}
            onSprayDeodorant={() => engineRef.current?.sprayDeodorant()}
          />
        )}

      {/* Modals */}
      {modal.type === 'pause' && (
        <PauseModal
          isFullscreen={isFullscreen}
          canFullscreen={canFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onResume={closeModalAndResume}
          onOpenArchive={() => setModal({ type: 'archive' })}
          onOpenSettings={() => setModal({ type: 'settings' })}
          onQuitToTitle={handleQuitToTitle}
        />
      )}

      {modal.type === 'settings' && (
        <SettingsModal
          settings={settings}
          directorsPass={directorsPass}
          onCalibrationPing={(side) => engineRef.current?.audio.playCalibrationPing(side)}
          onRedeemDirectorCode={handleRedeemDirectorCode}
          onDisableDirectorsPass={handleDisableDirectorsPass}
          onChange={handleSettingsChange}
          onClose={() => {
            if (hud.isPlaying) {
              setModal({ type: 'pause' });
            } else {
              setModal({ type: 'none' });
            }
          }}
        />
      )}

      {modal.type === 'archive' && engineRef.current && (
        <ArchiveModal
          collectedNoteIds={engineRef.current.getCollectedNotes()}
          currentZone={hud.zone}
          initialNoteId={modal.initialNoteId}
          directorsPass={directorsPass}
          onTeleportZone={(zone) => {
            setModal({ type: 'none' });
            engineRef.current?.directorWarpToZone(zone);
          }}
          onClose={closeModalAndResume}
        />
      )}

      {modal.type === 'keypad' && (
        <KeypadModal
          label={modal.label}
          expectedCode={modal.expectedCode}
          hint={modal.hint}
          onPlaySound={handlePlayUiSound}
          onSolved={() => {
            engineRef.current?.solveKeypad(modal.puzzleId);
            closeModalAndResume();
          }}
          onClose={closeModalAndResume}
        />
      )}

      {modal.type === 'breaker' && engineRef.current && (
        <BreakerModal
          initialSwitches={engineRef.current.getBreakerState(modal.puzzleId)}
          title={modal.title}
          description={modal.description}
          solution={modal.solution}
          energizedLabel={modal.energizedLabel}
          offlineLabel={modal.offlineLabel}
          onToggleSwitches={(next) =>
            engineRef.current?.updateBreaker(modal.puzzleId, next) ?? false
          }
          onClose={closeModalAndResume}
        />
      )}

      {modal.type === 'death' && (
        <DeathModal
          reason={modal.reason}
          fromOverloadTimeout={modal.fromOverloadTimeout}
          fromMutantKill={modal.fromMutantKill}
          onRetry={() => {
            if (modal.fromMutantKill) {
              handleStartNew();
            } else {
              setModal({ type: 'none' });
              engineRef.current?.retryFromDeath();
            }
          }}
          onExitToTitle={handleQuitToTitle}
        />
      )}

      {modal.type === 'ending' && (
        <EndingModal
          endingId={modal.endingId}
          notesFound={modal.notesFound}
          tasksCompleted={modal.tasksCompleted}
          timeSeconds={modal.timeSeconds}
          scaresEndured={modal.scaresEndured}
          mutantDead={modal.mutantDead}
          onRestart={handleStartNew}
          onExitToTitle={handleQuitToTitle}
        />
      )}

      {/* WebGL Context Loss Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black p-6 text-center text-white">
          <div className="max-w-md border border-white/25 bg-[#0a0a0a] p-6 space-y-2">
            <h2 className="font-display text-2xl font-semibold">Signal Interrupted</h2>
            <p className="text-xs text-neutral-400">
              WebGL rendering context was lost. Restoring video feed...
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
