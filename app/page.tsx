'use client';

import React, { useState, useCallback, useRef, useSyncExternalStore, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { CarControls, CarTelemetry, GameMode, GameSettings } from '@/lib/game/types';
import { GameHUD } from '@/components/game/GameHUD';
import { MiniMap } from '@/components/game/MiniMap';
import { CustomizerModal } from '@/components/game/CustomizerModal';
import { LapLeaderboardModal } from '@/components/game/LapLeaderboardModal';
import { SpeedTrapsModal } from '@/components/game/SpeedTrapsModal';
import { CAR_COLORS } from '@/components/game/SupercarModel';
import { carAudio } from '@/lib/game/CarAudio';
import {
  subscribeLeaderboard,
  getLeaderboardSnapshot,
  getLeaderboardServerSnapshot,
  saveLapRecord,
  clearLeaderboard,
  LapRecord,
  formatLapTime,
} from '@/lib/game/leaderboard';
import {
  HelpCircle,
  Volume2,
  VolumeX,
  X,
  Keyboard,
  Zap,
  Trophy,
  Flame,
  Gauge,
} from 'lucide-react';
import {
  subscribeDriftHistory,
  getDriftHistorySnapshot,
  getDriftHistoryServerSnapshot,
  recordDriftSequence,
  clearDriftHistory,
} from '@/lib/game/driftHistory';
import { DriftSequence } from '@/lib/game/types';
import { loadGameSettings, saveGameSettings } from '@/lib/game/settings';

// Dynamic import for Three.js GameCanvas to ensure client-side rendering
const GameCanvas = dynamic(
  () => import('@/components/game/GameCanvas').then((mod) => mod.GameCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950 text-slate-300">
        <div className="w-12 h-12 border-4 border-amber-400 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="font-display tracking-widest text-sm text-amber-400 uppercase">
          INITIALIZING APEX SUPERCAR SIMULATOR...
        </p>
      </div>
    ),
  }
);

// Dynamic import for Recharts Drift Analytics side panel
const DriftAnalyticsPanel = dynamic(
  () => import('@/components/game/DriftAnalyticsPanel').then((mod) => mod.DriftAnalyticsPanel),
  { ssr: false }
);

// 8 Scattered Speed Trap Zones Arranged Along the 10KM Super-Highway
const METROPOLIS_SPEED_TRAPS = [
  { id: 'trap-500m', name: '500m Launch Radar', x: 0, z: 500, targetMph: 110 },
  { id: 'trap-1km', name: '1KM Acceleration Radar', x: 0, z: 1000, targetMph: 160 },
  { id: 'trap-2km', name: '2KM High-Speed Trap', x: 0, z: 2000, targetMph: 200 },
  { id: 'trap-3km', name: '3KM Supersonic Gate', x: 0, z: 3000, targetMph: 230 },
  { id: 'trap-4km', name: '4KM Hyperdrive Radar', x: 0, z: 4000, targetMph: 255 },
  { id: 'trap-4.8km', name: 'Apex Terminal Velocity Gate', x: 0, z: 4800, targetMph: 280 },
  { id: 'trap-north-1km', name: 'Northbound 1KM Radar', x: 0, z: -1000, targetMph: 170 },
  { id: 'trap-north-3km', name: 'Northbound 3KM Mach Gate', x: 0, z: -3000, targetMph: 240 },
];

export default function SupercarSimulatorPage() {
  // Settings
  const [settings, setSettings] = useState<GameSettings>(() => loadGameSettings());
  const [gameMode, setGameMode] = useState<GameMode>('free-drive');
  const [isStarted, setIsStarted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    saveGameSettings(settings);
  }, [settings]);

  // Telemetry updated from 3D physics loop
  const [telemetry, setTelemetry] = useState<CarTelemetry>({
    speedMph: 0,
    speedKmh: 0,
    rpm: 900,
    gear: 1,
    steeringAngle: 0,
    nitroFuel: 100,
    engineTemp: 90,
    isOverheating: false,
    isDrifting: false,
    driftAngle: 0,
    driftScore: 0,
    driftMultiplier: 1.0,
    isAirborne: false,
    inAirTime: 0,
    currentLapTime: 0,
    bestLapTime: null,
    lapCount: 0,
    collectedCoins: 0,
    totalCoins: 32,
    lastSpeedTrapMph: null,
    speedTrapFlash: false,
    carX: 0,
    carZ: 20,
    carRotY: 0,
  });

  // External touch controls state for mobile buttons
  const [touchControls, setTouchControls] = useState<CarControls>({
    throttle: false,
    brake: false,
    steerLeft: false,
    steerRight: false,
    handbrake: false,
    nitro: false,
    gearDown: false,
    gearUp: false,
  });

  // Modals state
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const [isControlsModalOpen, setIsControlsModalOpen] = useState(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [isSpeedTrapsOpen, setIsSpeedTrapsOpen] = useState(false);
  const [isDriftPanelOpen, setIsDriftPanelOpen] = useState(false);

  // Drift history and Leaderboard subscribed via useSyncExternalStore for hydration safety
  const leaderboard = useSyncExternalStore(
    subscribeLeaderboard,
    getLeaderboardSnapshot,
    getLeaderboardServerSnapshot
  );

  const driftHistory = useSyncExternalStore(
    subscribeDriftHistory,
    getDriftHistorySnapshot,
    getDriftHistoryServerSnapshot
  );

  const bestLapTime = leaderboard.length > 0 ? leaderboard[0].time : null;
  const [recordToast, setRecordToast] = useState<{ rank: number; time: number } | null>(null);

  // Reset car hook
  const resetCarFnRef = useRef<((x?: number, z?: number, rotY?: number) => void) | null>(null);

  const handleUpdateSettings = useCallback((newSettings: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  }, []);

  const handleTelemetryUpdate = useCallback((newTelemetry: CarTelemetry) => {
    setTelemetry(newTelemetry);
  }, []);

  const handleResetCar = useCallback(() => {
    if (resetCarFnRef.current) {
      resetCarFnRef.current(0, 0, 0);
    }
  }, []);

  // Save lap record when completing a circuit
  const handleLapCompleted = useCallback(
    (lapTime: number, topSpeedMph: number) => {
      const color = CAR_COLORS[settings.carColorIndex] || CAR_COLORS[0];
      const cleanColorName = color.name.split(' (')[0];

      const result = saveLapRecord({
        time: lapTime,
        carColorName: cleanColorName,
        carColorHex: color.hex,
        topSpeedMph,
      });

      if (result.rank !== null) {
        setRecordToast({ rank: result.rank, time: lapTime });
        setTimeout(() => {
          setRecordToast(null);
        }, 5000);
      }
    },
    [settings.carColorIndex]
  );

  const handleClearLeaderboard = useCallback(() => {
    clearLeaderboard();
  }, []);

  const handleDriftCompleted = useCallback(
    (score: number, maxAngle: number, maxMultiplier: number) => {
      recordDriftSequence(score, maxAngle, maxMultiplier);
    },
    []
  );

  const handleClearDriftHistory = useCallback(() => {
    clearDriftHistory();
  }, []);

  const handleToggleSound = useCallback(() => {
    setSettings((prev) => {
      const nextSound = !prev.soundEnabled;
      carAudio.setMuted(!nextSound);
      return { ...prev, soundEnabled: nextSound };
    });
  }, []);

  useEffect(() => {
    const releaseTouchControls = () => {
      setTouchControls({
        throttle: false,
        brake: false,
        steerLeft: false,
        steerRight: false,
        handbrake: false,
        nitro: false,
        gearDown: false,
        gearUp: false,
      });
    };
    window.addEventListener('blur', releaseTouchControls);
    document.addEventListener('visibilitychange', releaseTouchControls);
    return () => {
      window.removeEventListener('blur', releaseTouchControls);
      document.removeEventListener('visibilitychange', releaseTouchControls);
    };
  }, []);

  const handleCycleCamera = useCallback(() => {
    const modes = ['chase', 'hood', 'cockpit', 'isometric', 'orbit'] as const;
    setSettings((prev) => {
      const idx = modes.indexOf(prev.cameraMode as (typeof modes)[number]);
      const nextMode = modes[(idx + 1) % modes.length];
      return { ...prev, cameraMode: nextMode };
    });
  }, []);

  // Quick navigation teleport along the single 10km long super-highway
  const handleTeleport = (area: 'runway' | 'start' | '1km' | '2.5km' | '4km') => {
    if (resetCarFnRef.current) {
      if (area === 'runway') {
        // North terminal runway: provides a full 9,800m straight road to max out top speed (320 MPH)
        resetCarFnRef.current(0, -4900, 0);
      } else if (area === 'start') {
        resetCarFnRef.current(0, 0, 0);
      } else if (area === '1km') {
        resetCarFnRef.current(0, 1000, 0);
      } else if (area === '2.5km') {
        resetCarFnRef.current(0, 2500, 0);
      } else if (area === '4km') {
        resetCarFnRef.current(0, 4000, 0);
      }
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden flex flex-col bg-slate-950 text-slate-100 font-sans">
      {/* 1. MANDATORY TOP BAR CONTRACT: Brand Wordmark - 4-6 Nav Links - 1-2 Primary Actions */}
      <header className="z-20 h-14 shrink-0 flex items-center justify-between px-6 bg-slate-950/85 backdrop-blur-md border-b border-white/10">
        {/* Zone 1: Single Wordmark Brand */}
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold tracking-wider text-white font-display flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
            APEX HYPERCAR
          </span>
          <span className="hidden lg:inline text-xs text-slate-400 font-mono">· 10KM TOP SPEED HIGHWAY</span>
        </div>

        {/* Zone 2: Clean text navigation links along the single long road */}
        <nav className="hidden md:flex items-center gap-4 text-sm font-medium text-slate-300">
          <button
            onClick={() => handleTeleport('runway')}
            className="hover:text-amber-400 transition-colors cursor-pointer text-amber-300 font-semibold flex items-center gap-1.5"
            title="Teleport to -4900m for a full 10KM uninterrupted runway to test max speed"
          >
            <Gauge className="w-3.5 h-3.5 text-amber-400" />
            <span>10KM Max Runway</span>
          </button>
          <button
            onClick={() => handleTeleport('start')}
            className="hover:text-amber-400 transition-colors cursor-pointer"
            title="Start Gate (0m)"
          >
            Start (0m)
          </button>
          <button
            onClick={() => handleTeleport('1km')}
            className="hover:text-amber-400 transition-colors cursor-pointer text-slate-300"
            title="1KM Speed Corridor"
          >
            1KM Mark
          </button>
          <button
            onClick={() => handleTeleport('2.5km')}
            className="hover:text-amber-400 transition-colors cursor-pointer text-slate-300"
            title="2.5KM Midpoint"
          >
            2.5KM Midpoint
          </button>
          <button
            onClick={() => handleTeleport('4km')}
            className="hover:text-amber-400 transition-colors cursor-pointer text-slate-300"
            title="4KM Terminal Velocity Zone"
          >
            4KM Terminal
          </button>
          <button
            onClick={() => setIsSpeedTrapsOpen(true)}
            className="hover:text-amber-400 transition-colors cursor-pointer flex items-center gap-1.5 text-amber-300 font-semibold"
            title="8 Speed Trap Radar Zones Along the 10KM Highway"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Radars</span>
          </button>
          <button
            onClick={() => setIsLeaderboardOpen(true)}
            className="hover:text-amber-400 transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>Leaderboard</span>
          </button>
          <button
            onClick={() => setIsDriftPanelOpen((p) => !p)}
            className="hover:text-amber-400 transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>Drift Graph</span>
          </button>
          <button
            onClick={() => setIsCustomizerOpen(true)}
            className="hover:text-amber-400 transition-colors cursor-pointer"
          >
            Exotic Finishes
          </button>
          <button
            onClick={() => setIsControlsModalOpen(true)}
            className="hover:text-amber-400 transition-colors cursor-pointer"
          >
            Guide
          </button>
        </nav>

        {/* Zone 3: 1-2 Primary Actions */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsSpeedTrapsOpen(true)}
            aria-label="View Speed Traps Records"
            title="Speed Trap Radar Records"
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-amber-400 transition-colors cursor-pointer"
          >
            <Zap className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsLeaderboardOpen(true)}
            aria-label="View Leaderboard"
            title="Lap Times Leaderboard"
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-amber-400 transition-colors cursor-pointer"
          >
            <Trophy className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsDriftPanelOpen((p) => !p)}
            aria-label="View Drift Scores Line Chart"
            title="Drift Scores (Last 10 Sequences)"
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-amber-400 transition-colors cursor-pointer"
          >
            <Flame className="w-4 h-4" />
          </button>

          <button
            onClick={handleToggleSound}
            aria-label="Audio switch"
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition-colors cursor-pointer"
          >
            {settings.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <VolumeX className="w-4 h-4 text-rose-400" />
            )}
          </button>

          <button
            onClick={() => setIsCustomizerOpen(true)}
            className="px-3.5 py-1.5 text-xs font-display font-semibold tracking-wider text-black bg-amber-400 hover:bg-amber-300 rounded-lg shadow-md transition-colors whitespace-nowrap cursor-pointer"
          >
            CUSTOMIZE CAR
          </button>
        </div>
      </header>

      {/* Record Toast Notification Banner */}
      {recordToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 animate-bounce">
          <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white px-5 py-2.5 rounded-xl shadow-2xl border border-amber-300 flex items-center gap-3">
            <Trophy className="w-5 h-5 text-yellow-100" />
            <div>
              <div className="text-xs uppercase font-display font-bold tracking-wider">
                NEW TOP 5 RECORD: P{recordToast.rank}!
              </div>
              <div className="text-xs font-mono text-amber-100">
                Lap Time: {formatLapTime(recordToast.time)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. MAIN 3D VIEWPORT CANVAS */}
      <main className="relative flex-1 w-full h-full overflow-hidden">
        <GameCanvas
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onTelemetryUpdate={handleTelemetryUpdate}
          onLapCompleted={handleLapCompleted}
          onDriftCompleted={handleDriftCompleted}
          externalControls={touchControls}
          onCarResetRequest={(fn) => {
            resetCarFnRef.current = fn;
          }}
          paused={!isStarted || isPaused}
          onPauseChange={(paused) => {
            if (isStarted) setIsPaused(paused);
          }}
        />

        {!isStarted && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/72 p-4 backdrop-blur-sm">
            <div className="w-full max-w-2xl rounded-3xl border border-white/15 bg-slate-950/90 p-6 shadow-2xl md:p-9">
              <div className="mb-7 flex items-start justify-between gap-6">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.35em] text-amber-300">APEX // DRIFT DIVISION</p>
                  <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-white md:text-6xl">NIGHTFALL RUN</h1>
                  <p className="mt-3 max-w-lg text-sm leading-6 text-slate-400">A sunset mountain-to-coast drift playground. Build speed, link corners, and chase your own records.</p>
                </div>
                <div className="hidden rounded-2xl border border-cyan-400/20 bg-cyan-400/5 px-4 py-3 text-right sm:block">
                  <div className="font-mono text-[10px] text-cyan-300">SYSTEMS ONLINE</div>
                  <div className="mt-1 text-xs text-slate-400">PHYSICS · RADAR · LOCAL SAVE</div>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {([
                  ['free-drive', 'FREE DRIVE', 'Explore the full highway and practice lines.'],
                  ['drift-challenge', 'DRIFT CHALLENGE', 'Link controlled slides for score multipliers.'],
                  ['time-trial', 'TIME TRIAL', 'Clear the checkpoint route and set a lap record.'],
                  ['speed-trap', 'SPEED TRAP', 'Hunt radar gates and top-speed records.'],
                ] as const).map(([mode, label, description]) => (
                  <button key={mode} onClick={() => setGameMode(mode)} className={`rounded-2xl border p-4 text-left transition-all ${gameMode === mode ? 'border-amber-300 bg-amber-400/12 shadow-[0_0_24px_rgba(251,191,36,0.12)]' : 'border-white/10 bg-white/[0.03] hover:border-white/25'}`}>
                    <div className="font-display text-sm font-bold tracking-wider text-white">{label}</div>
                    <div className="mt-1 text-xs leading-5 text-slate-400">{description}</div>
                  </button>
                ))}
              </div>
              <button onClick={() => setIsStarted(true)} className="mt-6 w-full rounded-2xl bg-amber-400 px-5 py-4 font-display text-sm font-bold tracking-[0.2em] text-slate-950 transition hover:bg-amber-300">START ENGINE</button>
              <div className="mt-4 text-center font-mono text-[10px] tracking-wider text-slate-500">WASD / ARROWS DRIVE · SPACE DRIFT · SHIFT NITRO · ESC PAUSE</div>
            </div>
          </div>
        )}

        {isStarted && isPaused && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/62 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-slate-950/95 p-7 text-center shadow-2xl">
              <p className="font-mono text-[10px] tracking-[0.3em] text-cyan-300">RUN SUSPENDED</p>
              <h2 className="mt-2 font-display text-3xl font-bold text-white">PAUSED</h2>
              <p className="mt-2 text-sm text-slate-400">Your line, fuel, and local records are safe.</p>
              <div className="mt-6 grid gap-3">
                <button onClick={() => setIsPaused(false)} className="rounded-xl bg-amber-400 px-4 py-3 font-display text-sm font-bold tracking-wider text-slate-950 hover:bg-amber-300">RESUME</button>
                <button onClick={handleResetCar} className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 font-display text-sm font-bold tracking-wider text-white hover:bg-white/10">RESTART RUN</button>
              </div>
              <div className="mt-5 font-mono text-[10px] text-slate-500">PRESS ESC TO RESUME</div>
            </div>
          </div>
        )}

        {/* 3. MINIMAP OVERLAY (Top-Right) */}
        {settings.showMiniMap && (
          <div className="absolute top-4 right-4 z-10 hidden sm:block">
            <MiniMap
              carX={telemetry.carX}
              carZ={telemetry.carZ}
              carRotY={telemetry.carRotY}
              collectibles={[]}
              speedTraps={METROPOLIS_SPEED_TRAPS}
            />
          </div>
        )}

        {/* 4. HEADS UP DISPLAY (Tachometer, Speedometer, Gear, Lap, Mobile Touch) */}
        <GameHUD
          telemetry={{ ...telemetry, bestLapTime }}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onResetCar={handleResetCar}
          onOpenCustomizer={() => setIsCustomizerOpen(true)}
          onOpenLeaderboard={() => setIsLeaderboardOpen(true)}
          onOpenSpeedTraps={() => setIsSpeedTrapsOpen(true)}
          onToggleDriftAnalytics={() => setIsDriftPanelOpen((prev) => !prev)}
          onToggleSound={handleToggleSound}
          onCycleCamera={handleCycleCamera}
          touchControls={{
            setThrottle: (val) => setTouchControls((prev) => ({ ...prev, throttle: val })),
            setBrake: (val) => setTouchControls((prev) => ({ ...prev, brake: val })),
            setSteerLeft: (val) => setTouchControls((prev) => ({ ...prev, steerLeft: val })),
            setSteerRight: (val) => setTouchControls((prev) => ({ ...prev, steerRight: val })),
            setHandbrake: (val) => setTouchControls((prev) => ({ ...prev, handbrake: val })),
            setNitro: (val) => setTouchControls((prev) => ({ ...prev, nitro: val })),
            setGearDown: (val) => setTouchControls((prev) => ({ ...prev, gearDown: val })),
            setGearUp: (val) => setTouchControls((prev) => ({ ...prev, gearUp: val })),
          }}
          activeControls={touchControls}
        />
      </main>

      {/* 5. COLLAPSIBLE DRIFT PERFORMANCE ANALYTICS SIDE PANEL (Recharts Line Chart) */}
      <DriftAnalyticsPanel
        isOpen={isDriftPanelOpen}
        onToggle={() => setIsDriftPanelOpen((prev) => !prev)}
        driftData={driftHistory}
        onClear={handleClearDriftHistory}
      />

      {/* 6. SPEED TRAPS MODAL */}
      <SpeedTrapsModal
        isOpen={isSpeedTrapsOpen}
        onClose={() => setIsSpeedTrapsOpen(false)}
        speedTraps={METROPOLIS_SPEED_TRAPS}
        speedUnit={settings.speedUnit}
        onTeleportToTrap={(x, z) => {
          if (resetCarFnRef.current) {
            // Position 90 meters before radar gate pointed down the straight highway
            resetCarFnRef.current(0, z - 90, 0);
          }
        }}
      />

      {/* 7. LAP TIMES LEADERBOARD MODAL */}
      <LapLeaderboardModal
        isOpen={isLeaderboardOpen}
        onClose={() => setIsLeaderboardOpen(false)}
        leaderboard={leaderboard}
        onClearLeaderboard={handleClearLeaderboard}
      />

      {/* 5. SUPERCAR CUSTOMIZER MODAL */}
      <CustomizerModal
        isOpen={isCustomizerOpen}
        onClose={() => setIsCustomizerOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onApplyCarPaint={(colorIndex) => setSettings((s) => ({ ...s, carColorIndex: colorIndex }))}
        onApplyCaliperPaint={(caliperIndex) =>
          setSettings((s) => ({ ...s, caliperColorIndex: caliperIndex }))
        }
      />

      {/* 6. CONTROLS & GAMEPLAY GUIDE MODAL */}
      {isControlsModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/15 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-slate-950/60">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-amber-400" />
                <h2 className="text-base font-display font-semibold text-white tracking-wide">
                  PILOT DRIVING GUIDE
                </h2>
              </div>
              <button
                onClick={() => setIsControlsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-sm">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono uppercase text-amber-400 tracking-wider mb-2">
                  <Keyboard className="w-4 h-4" />
                  <span>KEYBOARD TELEMETRY CONTROLS</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 bg-slate-800/60 rounded-xl border border-white/5 flex justify-between items-center">
                    <span className="text-slate-400">Throttle (Gas)</span>
                    <kbd className="px-2 py-0.5 bg-white/10 rounded font-mono text-white">W / ↑</kbd>
                  </div>
                  <div className="p-2.5 bg-slate-800/60 rounded-xl border border-white/5 flex justify-between items-center">
                    <span className="text-slate-400">Brembo Brakes / Rev</span>
                    <kbd className="px-2 py-0.5 bg-white/10 rounded font-mono text-white">S / ↓</kbd>
                  </div>
                  <div className="p-2.5 bg-slate-800/60 rounded-xl border border-white/5 flex justify-between items-center">
                    <span className="text-slate-400">Precision Steer</span>
                    <kbd className="px-2 py-0.5 bg-white/10 rounded font-mono text-white">A / D</kbd>
                  </div>
                  <div className="p-2.5 bg-slate-800/60 rounded-xl border border-white/5 flex justify-between items-center">
                    <span className="text-slate-400">Handbrake Drift</span>
                    <kbd className="px-2 py-0.5 bg-white/10 rounded font-mono text-amber-300">Space</kbd>
                  </div>
                  <div className="p-2.5 bg-slate-800/60 rounded-xl border border-white/5 flex justify-between items-center">
                    <span className="text-slate-400">Nitro Boost (NOS)</span>
                    <kbd className="px-2 py-0.5 bg-white/10 rounded font-mono text-cyan-300">Shift / N</kbd>
                  </div>
                  <div className="p-2.5 bg-slate-800/60 rounded-xl border border-white/5 flex justify-between items-center">
                    <span className="text-slate-400">Paddle Downshift</span>
                    <kbd className="px-2 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded font-mono">Q (Flame Pop)</kbd>
                  </div>
                  <div className="p-2.5 bg-slate-800/60 rounded-xl border border-white/5 flex justify-between items-center">
                    <span className="text-slate-400">Paddle Upshift</span>
                    <kbd className="px-2 py-0.5 bg-white/10 rounded font-mono text-white">E</kbd>
                  </div>
                  <div className="p-2.5 bg-slate-800/60 rounded-xl border border-white/5 flex justify-between items-center">
                    <span className="text-slate-400">Camera Perspective</span>
                    <kbd className="px-2 py-0.5 bg-white/10 rounded font-mono text-white">C</kbd>
                  </div>
                  <div className="p-2.5 bg-slate-800/60 rounded-xl border border-white/5 flex justify-between items-center">
                    <span className="text-slate-400">LED Headlights</span>
                    <kbd className="px-2 py-0.5 bg-white/10 rounded font-mono text-white">L</kbd>
                  </div>
                  <div className="p-2.5 bg-slate-800/60 rounded-xl border border-white/5 flex justify-between items-center">
                    <span className="text-slate-400">Reset to Track</span>
                    <kbd className="px-2 py-0.5 bg-white/10 rounded font-mono text-white">R</kbd>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 text-xs font-mono uppercase text-amber-400 tracking-wider mb-2">
                  <Zap className="w-4 h-4" />
                  <span>SUPERCAR FLAME EXHAUST & 1KM EXPANDED WORLD</span>
                </div>
                <ul className="text-xs text-slate-300 space-y-1.5 list-disc pl-4">
                  <li>
                    <strong className="text-amber-300">Engine Temperature & Thermal Management:</strong> The GameHUD features a dynamic Engine Temperature bar (nominal 90°C). Prolonged driving at redline RPM (&gt;7400 RPM) or holding Nitro generates progressive heat. Overheating (&gt;108°C) activates ECU thermal derating, reducing acceleration and top speed until you upshift or coast to let ram-air cooling drop temperatures.
                  </li>
                  <li>
                    <strong className="text-amber-300">High-RPM Downshift Exhaust Flames:</strong> Downshifting (Key <kbd className="px-1 py-0.2 bg-white/10 rounded text-amber-300 font-mono">Q</kbd>) or releasing throttle at high RPM (&gt;4500 RPM) ignites animated supersonic blue & orange flame bursts from the titanium quad exhaust tips with crackling backfire audio!
                  </li>
                  <li>
                    <strong className="text-white">10KM Uninterrupted Straight Runway:</strong> A 10,000-meter straight 6-lane super-highway designed for unrestricted top-speed testing up to 320 MPH.
                  </li>
                  <li>
                    <strong className="text-white">8 Radar Speed Trap Zones:</strong> High-speed camera gantries that record your personal velocity records and trigger celebrations.
                  </li>
                </ul>
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-white/10 bg-slate-950/80 flex items-center justify-end">
              <button
                onClick={() => setIsControlsModalOpen(false)}
                className="px-5 py-2 text-xs font-display font-semibold tracking-wider text-black bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors uppercase"
              >
                GOT IT, LET&#39;S DRIVE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
