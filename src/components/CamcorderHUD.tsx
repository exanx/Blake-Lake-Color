import React, { useEffect, useState } from 'react';
import {
  Activity,
  Battery,
  ChevronDown,
  ChevronRight,
  Crosshair,
  Eye,
  FileText,
  Flashlight,
  Maximize2,
  Menu,
  Minimize2,
  Pause,
  Shield,
  Sun,
  Wind,
  Wrench,
} from 'lucide-react';
import { DIFFICULTY_CONFIG, NOTES } from '../game/storyData';
import { HudSnapshot } from '../game/types';

interface CamcorderHUDProps {
  hud: HudSnapshot;
  showTouchControls: boolean;
  isFullscreen: boolean;
  canFullscreen: boolean;
  onToggleFullscreen: () => void;
  onOpenArchive: () => void;
  onPause: () => void;
  onReloadBattery: () => void;
  onLockPointer: () => void;
  onSkipPrologue: () => void;
  onNextOnboardingTip: () => void;
  onDismissOnboardingTip: () => void;
}

function formatTapeCounter(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

export const CamcorderHUD: React.FC<CamcorderHUDProps> = ({
  hud,
  showTouchControls,
  isFullscreen,
  canFullscreen,
  onToggleFullscreen,
  onOpenArchive,
  onPause,
  onReloadBattery,
  onLockPointer,
  onSkipPrologue,
  onNextOnboardingTip,
  onDismissOnboardingTip,
}) => {
  const [sideMenuOpen, setSideMenuOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (hud.prologueActive || hud.isPaused) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'KeyH') {
        setSideMenuOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.prologueActive, hud.isPaused]);

  const segments = 5;
  const filledBattery = Math.ceil((hud.battery / 100) * segments);
  const filledSanity = Math.ceil((hud.sanity / 100) * segments);
  const sanityStateLabel =
    hud.sanity >= 70
      ? 'STEADY'
      : hud.sanity >= 45
        ? 'SHAKEN'
        : hud.sanity >= 25
          ? 'FRACTURED'
          : hud.sanity >= 12
            ? 'HALLUCINATING'
            : 'PANIC';

  const rawVisuals = hud.directorsPass && hud.rawVisuals;
  const batteryWarning = !hud.directorsPass && (hud.battery <= 25 || hud.isReloadingBattery);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex h-[100dvh] w-[100dvw] flex-col justify-between overflow-hidden p-2.5 sm:p-4 md:p-6 text-[#E8E6E1]">
      {/* Sony Betamovie Optical TTL Viewfinder Brackets & Subtle Center Frame */}
      {!rawVisuals && (
        <div className="pointer-events-none fixed inset-2 sm:inset-4 md:inset-6">
          <div className="absolute left-0 top-0 h-5 w-5 sm:h-6 sm:w-6 border-l-2 border-t-2 border-[#E8E6E1]/45" />
          <div className="absolute right-0 top-0 h-5 w-5 sm:h-6 sm:w-6 border-r-2 border-t-2 border-[#E8E6E1]/45" />
          <div className="absolute bottom-0 left-0 h-5 w-5 sm:h-6 sm:w-6 border-b-2 border-l-2 border-[#E8E6E1]/45" />
          <div className="absolute bottom-0 right-0 h-5 w-5 sm:h-6 sm:w-6 border-b-2 border-r-2 border-[#E8E6E1]/45" />
        </div>
      )}

      {/* Top HUD Stack (Sony Betamovie Optical TTL Viewfinder + Urgent Top-Edge Alerts) */}
      <div className="flex flex-col gap-1.5">
        {rawVisuals && showTouchControls && !hud.prologueActive && (
          <div
            className="pointer-events-auto flex justify-end px-1 pt-0.5"
            onTouchStart={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause and Settings"
              className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#2C3540] bg-[#090B0E]/85 px-2.5 py-1 font-mono-osd text-[11px] text-[#E8E6E1] hover:border-[#F59E0B] hover:text-white whitespace-nowrap shrink-0"
            >
              <Pause className="h-3.5 w-3.5 shrink-0" />
              <span>Menu</span>
            </button>
          </div>
        )}

        {/* Top Sony Betamovie Viewfinder Strip */}
        {!rawVisuals && (
          <div className="flex items-start justify-between gap-2 sm:gap-4 px-1 pt-0.5 sm:px-2 sm:pt-1">
            {/* Top-Left: REC LED + TTL Indicator LEDs (L / W / BATT) + Tape Counter + Menu */}
            <div className="min-w-0 flex-1 space-y-1">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:gap-x-3 font-mono-osd text-xs sm:text-sm tracking-wider text-[#E8E6E1]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    <span
                      className="inline-block h-2.5 w-2.5 bg-[#E53935] shadow-[0_0_8px_rgba(229,57,53,0.85)]"
                      aria-hidden="true"
                    />
                    REC
                  </span>
                  <span className="text-[#4B5563]">·</span>
                  <span className="tabular-nums text-[#E8E6E1]">{formatTapeCounter(hud.elapsedTapeSeconds)}</span>
                  <span className="text-[#4B5563]">·</span>
                  <span className="text-[11px] sm:text-xs text-[#F59E0B] tabular-nums whitespace-nowrap">
                    {hud.zoomLevel > 1.05 ? `${hud.zoomLevel.toFixed(1)}X` : '6X ZOOM'}
                  </span>
                  <span className="hidden sm:inline text-[#4B5563]">·</span>
                  <span className="hidden sm:inline text-[11px] tracking-widest text-[#9CA3AF]">
                    S-BETA
                  </span>

                  {/* Optical TTL Viewfinder LED Cluster */}
                  <div className="inline-flex items-center gap-1.5 border border-[#232A33] bg-[#090B0E]/80 px-1.5 py-0.5 text-[10px] tracking-widest">
                    <span
                      title="Low-Light Warning LED"
                      className={`inline-flex items-center gap-1 ${
                        hud.lowLightWarning ? 'text-[#F59E0B] font-semibold' : 'text-[#4B5563]'
                      }`}
                    >
                      <span
                        className={`inline-block h-1.5 w-1.5 ${
                          hud.lowLightWarning
                            ? 'bg-[#F59E0B] shadow-[0_0_6px_rgba(245,158,11,0.9)]'
                            : 'bg-[#2C3540]'
                        }`}
                      />
                      L
                    </span>
                    <span className="text-[#2C3540]">|</span>
                    <span
                      title="White Balance LED"
                      className={`inline-flex items-center gap-1 ${
                        hud.nightVisionOn ? 'text-[#10B981] font-semibold' : 'text-[#34D399]/80'
                      }`}
                    >
                      <span
                        className={`inline-block h-1.5 w-1.5 ${
                          hud.nightVisionOn
                            ? 'bg-[#10B981] shadow-[0_0_6px_rgba(16,185,129,0.9)]'
                            : 'bg-[#10B981]/65'
                        }`}
                      />
                      W
                    </span>
                    <span className="text-[#2C3540]">|</span>
                    <span
                      title="NiCd Battery Status LED"
                      className={`inline-flex items-center gap-1 ${
                        batteryWarning ? 'text-[#E53935] font-semibold' : 'text-[#6B7280]'
                      }`}
                    >
                      <span
                        className={`inline-block h-1.5 w-1.5 ${
                          batteryWarning
                            ? 'bg-[#E53935] shadow-[0_0_6px_rgba(229,57,53,0.9)]'
                            : 'bg-[#2C3540]'
                        }`}
                      />
                      BATT
                    </span>
                  </div>
                </div>

                <div className="font-mono-osd text-[10px] sm:text-xs leading-tight text-[#D1D5DB] break-words">
                  <span className="text-[#F59E0B]">AUG 03 1986</span> · {hud.zoneTitle} ·{' '}
                  {DIFFICULTY_CONFIG[hud.difficulty].label.toUpperCase()}
                </div>
              </div>

              {!hud.prologueActive && (
                <div
                  className="pointer-events-auto relative inline-block pt-0.5"
                  onTouchStart={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    aria-expanded={sideMenuOpen}
                    onClick={() => setSideMenuOpen((prev) => !prev)}
                    className={`inline-flex min-h-[36px] sm:min-h-[34px] items-center gap-1.5 border px-2.5 py-1 font-mono-osd text-[11px] transition-colors whitespace-nowrap shrink-0 ${
                      sideMenuOpen
                        ? 'border-[#F59E0B] bg-[#090B0E]/95 text-white'
                        : 'border-[#2C3540] bg-[#090B0E]/82 text-[#E8E6E1] hover:border-[#F59E0B] hover:text-white'
                    }`}
                  >
                    <Menu className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                    <span className="tabular-nums">
                      Menu · Notes {hud.collectedNotesCount}/{NOTES.length}
                    </span>
                    {!showTouchControls && <span className="hidden sm:inline text-[#9CA3AF]">[H]</span>}
                    {sideMenuOpen ? (
                      <ChevronDown className="h-3 w-3 shrink-0 text-[#F59E0B]" />
                    ) : (
                      <ChevronRight className="h-3 w-3 shrink-0 text-[#9CA3AF]" />
                    )}
                  </button>

                  {sideMenuOpen && (
                    <div
                      className="absolute left-0 top-full z-30 mt-1.5 w-[248px] sm:w-[278px] max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-7.5rem)] overflow-y-auto vhs-scroll border border-[#2C3540] bg-[#090B0E]/95 p-2.5 sm:p-3 space-y-2.5 shadow-lg"
                      onTouchStart={(e) => e.stopPropagation()}
                    >
                      {/* Plain-Text Objective Readout */}
                      <div className="space-y-0.5 text-left font-mono-osd">
                        <div className="text-[10px] tracking-wider text-[#F59E0B] tabular-nums">
                          Objective · Case Notes {hud.collectedNotesCount}/{NOTES.length}
                        </div>
                        <p className="text-[11px] sm:text-xs leading-snug text-[#E8E6E1]">
                          {hud.objectiveWhisper || 'Investigate the main sanatorium and reach the Screening Room.'}
                        </p>
                      </div>

                      {/* Utility Controls (Notes, Cell, Fullscreen, Pause) */}
                      <div className="flex flex-col gap-1.5 border-t border-[#1E242B] pt-2 font-mono-osd text-[11px] sm:text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setSideMenuOpen(false);
                            onOpenArchive();
                          }}
                          className="flex min-h-[38px] sm:min-h-[34px] w-full items-center justify-between gap-2 border border-[#232A33] bg-[#14181F] px-2.5 py-1 text-[#E8E6E1] transition-colors hover:border-[#F59E0B] hover:text-white whitespace-nowrap"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <FileText className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                            Case Notes &amp; Map
                          </span>
                          <span className="tabular-nums text-[#9CA3AF]">
                            {hud.collectedNotesCount}/{NOTES.length}
                            {!showTouchControls ? ' [J]' : ''}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={onReloadBattery}
                          disabled={hud.isReloadingBattery || (hud.spareCells <= 0 && !hud.directorsPass)}
                          className="flex min-h-[38px] sm:min-h-[34px] w-full items-center justify-between gap-2 border border-[#232A33] bg-[#14181F] px-2.5 py-1 text-[#E8E6E1] transition-colors hover:border-[#F59E0B] hover:text-white disabled:opacity-45 whitespace-nowrap"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Battery className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                            {hud.isReloadingBattery ? 'Swapping Cell...' : 'Reload NiCd Cell'}
                          </span>
                          <span className="tabular-nums text-[#9CA3AF]">
                            {hud.directorsPass ? 'INF' : `${hud.spareCells}`}
                            {!showTouchControls ? ' [R]' : ''}
                          </span>
                        </button>

                        {canFullscreen && (
                          <button
                            type="button"
                            onClick={onToggleFullscreen}
                            className="flex min-h-[38px] sm:min-h-[34px] w-full items-center justify-between gap-2 border border-[#232A33] bg-[#14181F] px-2.5 py-1 text-[#E8E6E1] transition-colors hover:border-[#F59E0B] hover:text-white whitespace-nowrap"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              {isFullscreen ? (
                                <Minimize2 className="h-3.5 w-3.5 shrink-0" />
                              ) : (
                                <Maximize2 className="h-3.5 w-3.5 shrink-0" />
                              )}
                              {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                            </span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setSideMenuOpen(false);
                            onPause();
                          }}
                          className="flex min-h-[38px] sm:min-h-[34px] w-full items-center justify-between gap-2 border border-[#232A33] bg-[#14181F] px-2.5 py-1 text-[#E8E6E1] transition-colors hover:border-[#E53935] hover:text-white whitespace-nowrap"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Pause className="h-3.5 w-3.5 shrink-0 text-[#E53935]" />
                            Pause
                          </span>
                          {!showTouchControls && <span className="text-[#9CA3AF]">[Esc]</span>}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Top-Right: Betamovie Rig Modes, Battery, Sanity, .38 & Deodorant */}
            <div className="flex shrink-0 flex-col items-end gap-1 sm:gap-1.5 font-mono-osd text-[10px] sm:text-xs">
              <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-3">
                {hud.directorsPass && (
                  <>
                    <span className="text-[#F59E0B] font-semibold">DIR PASS</span>
                    <span className="text-[#4B5563]">/</span>
                  </>
                )}
                <span
                  className={`inline-flex items-center gap-1 ${
                    hud.flashlightOn ? 'text-[#F59E0B] font-semibold' : 'text-[#9CA3AF]'
                  }`}
                >
                  <Flashlight className="h-3.5 w-3.5" />
                  {hud.flashlightOn ? 'LAMP ON' : 'LAMP OFF'}
                </span>
                {hud.hasHeavyTorch && (
                  <>
                    <span className="text-[#4B5563]">/</span>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        hud.heavyTorchOn ? 'text-[#F59E0B] font-semibold' : 'text-[#9CA3AF]'
                      }`}
                    >
                      <Sun className="h-3.5 w-3.5" />
                      {hud.heavyTorchOn ? 'TORCH ON' : 'TORCH OFF'}
                    </span>
                  </>
                )}
                {hud.hasCrucifix && (
                  <>
                    <span className="text-[#4B5563]">/</span>
                    <span className="inline-flex items-center gap-1 text-[#F59E0B]">
                      <Shield className="h-3.5 w-3.5" />
                      CRUCIFIX
                    </span>
                  </>
                )}
                {hud.hasCrowbar && (
                  <>
                    <span className="text-[#4B5563]">/</span>
                    <span className="inline-flex items-center gap-1 text-[#E8E6E1]">
                      <Wrench className="h-3.5 w-3.5 text-[#F59E0B]" />
                      CROWBAR
                    </span>
                  </>
                )}
                <span className="text-[#4B5563]">/</span>
                <span
                  className={`inline-flex items-center gap-1 ${
                    hud.nightVisionOn ? 'text-[#10B981] font-semibold' : 'text-[#9CA3AF]'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  {hud.nightVisionOn ? 'IR GAIN ON' : 'IR OFF'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Battery className={`h-4 w-4 ${batteryWarning ? 'text-[#E53935]' : 'text-[#9CA3AF]'}`} />
                <div className="flex items-center gap-0.5 border border-[#2C3540] bg-[#090B0E]/75 p-0.5">
                  {Array.from({ length: segments }).map((_, idx) => {
                    const segFill = hud.isReloadingBattery
                      ? Math.max(0, Math.min(1, (hud.battery / 100) * segments - idx))
                      : idx < filledBattery
                        ? 1
                        : 0;
                    const barColor =
                      hud.battery <= 25 ? 'bg-[#E53935]' : hud.battery <= 50 ? 'bg-[#F59E0B]' : 'bg-[#10B981]';
                    return (
                      <div key={idx} className="relative h-2.5 w-3 bg-[#1E242B] overflow-hidden">
                        <div
                          className={`h-full ${barColor} transition-[width] duration-75`}
                          style={{ width: `${Math.round(segFill * 100)}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
                <span className="w-9 text-right text-white tabular-nums">
                  {hud.directorsPass ? 'INF' : `${hud.battery}%`}
                </span>
                <span className="text-[#9CA3AF]">
                  {hud.directorsPass
                    ? '(pass)'
                    : hud.isReloadingBattery
                      ? '(swapping)'
                      : `(${hud.spareCells} cells)`}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Activity
                  className={`h-4 w-4 ${hud.sanity < 30 ? 'text-[#E53935]' : 'text-[#9CA3AF]'}`}
                />
                <div className="flex items-center gap-0.5 border border-[#2C3540] bg-[#090B0E]/75 p-0.5">
                  {Array.from({ length: segments }).map((_, idx) => {
                    const sanColor =
                      hud.sanity < 30 ? 'bg-[#E53935]' : hud.sanity < 60 ? 'bg-[#F59E0B]' : 'bg-[#E8E6E1]';
                    return (
                      <div
                        key={idx}
                        className={`h-2.5 w-3 ${idx < filledSanity ? sanColor : 'bg-[#1E242B]'}`}
                      />
                    );
                  })}
                </div>
                <span className="w-9 text-right text-white tabular-nums">{hud.sanity}%</span>
                <span className="text-[#9CA3AF]">
                  ({hud.directorsPass ? 'CALM' : sanityStateLabel})
                </span>
              </div>

              <div className="flex items-center gap-2 text-[#E8E6E1]">
                <Crosshair className="h-3.5 w-3.5 text-[#F59E0B]" />
                <span className="tabular-nums text-white">
                  .38 {hud.directorsPass ? 'INF' : `${hud.revolverAmmo}/${hud.revolverMax}`}
                </span>
                <span className="tabular-nums text-[#9CA3AF]">
                  {hud.directorsPass
                    ? '(pass)'
                    : hud.isReloadingRevolver
                      ? '(reloading)'
                      : `(+${hud.revolverReserve} rds)`}
                </span>
                {!showTouchControls && (
                  <span className="hidden sm:inline text-[#6B7280]">[G/X]</span>
                )}
              </div>

              <div className="flex items-center gap-2 text-[#E8E6E1]">
                <Wind className="h-3.5 w-3.5 text-[#34D399]" />
                <span className="tabular-nums text-white">
                  DEOD {hud.directorsPass ? 'INF' : hud.deodorantSprays}
                </span>
                {hud.scentMaskTimer > 0 && (
                  <span className="tabular-nums font-semibold text-[#10B981]">
                    MASK {hud.scentMaskTimer.toFixed(0)}s
                  </span>
                )}
                {!showTouchControls && (
                  <span className="hidden sm:inline text-[#6B7280]">[C]</span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Transient Climax / Escape Alerts Only (Docked Compactly at Top Edge) */}
        <div className="pointer-events-none flex flex-col items-center gap-1.5 px-1">
          {hud.vaultStage === 'boss_waiting_turn' ? (
            <div className="border-2 border-[#E53935] bg-[#090B0E]/95 px-5 py-2 text-center font-mono-osd text-white">
              <div className="text-xs sm:text-sm font-bold tracking-widest text-[#E53935]">
                BLAST DOOR BREACHED BEHIND YOU — TURN AROUND!
              </div>
              <div className="mt-0.5 text-[10px] sm:text-[11px] tracking-wider text-[#D1D5DB]">
                DRAW YOUR .38 REVOLVER [G] AND DRIVE SUBJECT #408 BACK
              </div>
            </div>
          ) : hud.vaultStage === 'boss_fight' ? (
            <div className="border-2 border-[#E53935] bg-[#090B0E]/95 px-5 py-2 text-center font-mono-osd text-white">
              <div className="text-xs sm:text-sm font-bold tracking-widest tabular-nums text-[#E53935]">
                SUBJECT #408 ATTACKING · FIRE .38 REVOLVER [G] · {hud.vaultBossHp}/{hud.vaultBossMaxHp}
              </div>
              <div className="mt-0.5 text-[10px] sm:text-[11px] tracking-wider text-[#D1D5DB]">
                SHOOT UNTIL IT SHRIEKS &amp; FLEES TOWARD THE STORM DRAIN
              </div>
            </div>
          ) : hud.vaultStage === 'jammed' || hud.vaultStage === 'recording' ? (
            <div className="w-full max-w-md border-2 border-[#F59E0B] bg-[#090B0E]/95 px-4 py-2 text-center font-mono-osd text-white">
              <div className="flex items-center justify-between gap-3 text-[11px] sm:text-xs font-bold tracking-widest tabular-nums">
                <span className={hud.screenAimLocked ? 'text-[#E53935]' : 'text-[#F59E0B]'}>
                  {hud.screenAimLocked
                    ? 'BETAMOVIE DUBBING SCREEN'
                    : 'CASSETTE JAMMED — AIM AT NORTH SCREEN'}
                </span>
                <span>{Math.round(hud.screenDubProgress * 100)}%</span>
              </div>
              <div className="mt-1.5 h-2 w-full border border-[#2C3540] bg-black p-[1px]">
                <div
                  className="h-full bg-[#E53935] transition-[width] duration-75"
                  style={{ width: `${Math.round(hud.screenDubProgress * 100)}%` }}
                />
              </div>
              <div className="mt-1 text-[10px] tracking-wider text-[#D1D5DB]">
                {hud.screenAimLocked
                  ? 'HOLD BETAMOVIE STEADY ON SCREEN (ZOOM [Z] DUBS FASTER)'
                  : 'POINT LENS DIRECTLY AT THE NORTH PROJECTION WALL TO RECORD'}
              </div>
            </div>
          ) : hud.zone === 'sewer' ? (
            <div className="border-2 border-[#E53935] bg-[#090B0E]/94 px-4 py-1.5 text-center font-mono-osd text-[11px] sm:text-xs font-semibold tracking-widest text-white tabular-nums">
              {!hud.mutantDead
                ? `STORM SEWER AMBUSH — SHOOT SUBJECT #408 [G] (${hud.sewerBossHp}/${hud.sewerBossMaxHp} REMAINING)`
                : 'SUBJECT #408 DEAD — CLIMB SOUTH EXIT LADDER TO ESCAPE BLACKLAKE'}
            </div>
          ) : hud.vaultStage === 'cleared' || hud.soundOverloadDone ? (
            <div className="border border-[#F59E0B]/85 bg-[#090B0E]/92 px-4 py-1.5 text-center font-mono-osd text-[11px] sm:text-xs font-semibold tracking-widest text-[#F59E0B]">
              {hud.hasCrowbar && hud.sewerMapCollected
                ? 'CROWBAR & MAP SECURED — PRY OPEN THE EAST STORM SEWER SERVICE HATCH IN CCTV'
                : 'SUBJECT #408 REPELLED — SEARCH SE SUB-BASEMENT WORKBENCH FOR CROWBAR & SEWER MAP'}
            </div>
          ) : hud.escapeActive ? (
            <div className="border border-[#E53935] bg-[#090B0E]/92 px-4 py-1.5 font-mono-osd text-xs sm:text-sm font-semibold tracking-widest text-[#E53935] tabular-nums">
              CIRCUIT COLLAPSE · ESCAPE NORTH · {hud.escapeTimer}S
            </div>
          ) : null}
          {hud.mutantStunned && (
            <div className="border border-[#F59E0B] bg-[#090B0E]/92 px-3.5 py-1 font-mono-osd text-[11px] font-semibold tracking-widest text-[#F59E0B]">
              TARGET STAGGERED BY .38 ROUND — KEEP FIRING OR REPOSITION!
            </div>
          )}
          {!rawVisuals && hud.blackoutBanner && (
            <div className="border border-[#E53935]/80 bg-[#090B0E]/94 px-4 py-1.5 font-mono-osd text-[11px] sm:text-xs font-semibold tracking-widest text-[#E53935]">
              {hud.blackoutBanner}
            </div>
          )}
          {!rawVisuals && hud.cutBanner && !hud.prologueActive && (
            <div className="border border-[#232A33] bg-[#090B0E]/85 px-3 py-1 font-mono-osd text-[11px] sm:text-xs tracking-widest text-[#E8E6E1]">
              {hud.cutBanner}
            </div>
          )}
        </div>
      </div>

      {/* Center Reticle / Target Prompt / Chapter Card / Prologue */}
      <div className="pointer-events-none fixed inset-0 flex flex-col items-center justify-center px-6">
        {hud.prologueActive ? (
          <div className="max-w-lg border border-[#2C3540] bg-[#090B0E]/90 px-6 py-5 text-center space-y-3">
            <p className="font-mono-osd text-sm tracking-wide text-[#E8E6E1]">
              {hud.prologueCaption}
            </p>
            <button
              type="button"
              onClick={onSkipPrologue}
              className="pointer-events-auto border border-[#2C3540] bg-[#14181F] px-3.5 py-2 font-mono-osd text-[11px] text-[#E8E6E1] hover:border-[#F59E0B] hover:text-white"
            >
              {showTouchControls ? 'Tap · Skip Intro' : 'Click or Space · Skip Intro'}
            </button>
          </div>
        ) : hud.chapterCard ? (
          <div className="max-w-md border-y border-[#F59E0B]/55 bg-[#090B0E]/90 px-10 py-6 text-center space-y-1.5">
            <div className="font-mono-osd text-xs tracking-[0.25em] text-[#F59E0B] uppercase">
              {hud.chapterCard.number}
            </div>
            <div className="font-display text-3xl font-semibold text-white md:text-4xl">
              {hud.chapterCard.title}
            </div>
            <div className="font-mono-osd text-xs text-[#D1D5DB]">
              {hud.chapterCard.subtitle}
            </div>
          </div>
        ) : (
          <>
            {!hud.isHiding && (
              <div
                className={`h-1.5 w-1.5 transition-transform duration-150 ${
                  hud.targetPrompt ? 'scale-150 bg-[#F59E0B]' : 'bg-[#E8E6E1]/65'
                }`}
              />
            )}
            {(hud.targetPrompt || hud.isHiding) && (
              <div className="mt-5 border border-[#2C3540] bg-[#090B0E]/90 px-4 py-2 text-center">
                <div className="font-mono-osd text-xs font-medium text-white">
                  {showTouchControls ? '' : 'Click / E · '}
                  {hud.isHiding ? 'Exit Steel Locker' : hud.targetPrompt}
                </div>
                {(hud.isHiding || hud.targetSubPrompt) && (
                  <div className="mt-0.5 text-[11px] text-[#D1D5DB]">
                    {hud.isHiding
                      ? hud.flashlightOn
                        ? 'Inside Locker · Turn off Lamp to recover sanity'
                        : 'Hidden · Sanity recovering'
                      : hud.targetSubPrompt}
                  </div>
                )}
              </div>
            )}
            {!showTouchControls && !hud.pointerLocked && !hud.isPaused && !hud.isHiding && (
              <div className="pointer-events-auto mt-14 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onLockPointer}
                  className="border border-[#2C3540] bg-[#090B0E]/88 px-3.5 py-1.5 font-mono-osd text-[11px] text-[#E8E6E1] hover:border-[#F59E0B] hover:text-white"
                >
                  Click Viewport to Lock Mouse (or Drag to Look)
                </button>
                {rawVisuals && (
                  <button
                    type="button"
                    onClick={onPause}
                    className="border border-[#2C3540] bg-[#090B0E]/88 px-3 py-1.5 font-mono-osd text-[11px] text-[#E8E6E1] hover:border-[#F59E0B] hover:text-white"
                  >
                    Menu / Settings [Esc]
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Onboarding Tip & Whisper */}
      <div
        className={`flex flex-col items-center gap-2 px-1 sm:px-2 ${
          showTouchControls ? 'pb-36 sm:pb-32' : 'pb-1'
        }`}
      >
        {hud.onboardingTip && !hud.prologueActive && !hud.chapterCard && (
          <div className="pointer-events-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-2.5 border border-[#2C3540] bg-[#090B0E]/92 px-3.5 py-2 text-xs">
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-2 font-mono-osd text-[11px] text-[#D1D5DB]">
                <span className="font-semibold text-[#F59E0B]">{hud.onboardingTip.stepLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="text-white">{hud.onboardingTip.title}</span>
              </div>
              <p className="text-xs leading-snug text-[#D1D5DB]">{hud.onboardingTip.detail}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onNextOnboardingTip}
                className="border border-[#F59E0B]/70 bg-[#14181F] px-2.5 py-1 font-mono-osd text-[11px] text-white hover:border-[#F59E0B] hover:bg-[#1E242B] whitespace-nowrap shrink-0"
              >
                {hud.onboardingTip.stepLabel.startsWith('GUIDE 3') ? 'Done' : 'Next Tip'}
              </button>
              <button
                type="button"
                onClick={onDismissOnboardingTip}
                className="border border-[#232A33] px-2.5 py-1 font-mono-osd text-[11px] text-[#9CA3AF] hover:border-[#E8E6E1] hover:text-white whitespace-nowrap shrink-0"
              >
                Skip
              </button>
            </div>
          </div>
        )}

        {hud.whisperText && (
          <div className="max-w-lg border border-[#2C3540] bg-[#090B0E]/90 px-4 py-2 text-center text-xs text-[#E8E6E1]">
            {hud.whisperText}
          </div>
        )}
      </div>
    </div>
  );
};
