'use client';

import React from 'react';
import { CarControls, CarTelemetry, GameSettings } from '@/lib/game/types';
import {
  Flame,
  Gauge,
  Sparkles,
  Zap,
  RotateCcw,
  Volume2,
  VolumeX,
  Eye,
  Palette,
  Trophy,
  Thermometer,
  AlertTriangle,
} from 'lucide-react';

interface GameHUDProps {
  telemetry: CarTelemetry;
  settings: GameSettings;
  onUpdateSettings: (newSettings: Partial<GameSettings>) => void;
  onResetCar: () => void;
  onOpenCustomizer: () => void;
  onOpenLeaderboard: () => void;
  onOpenSpeedTraps?: () => void;
  onToggleDriftAnalytics?: () => void;
  onToggleSound: () => void;
  onCycleCamera: () => void;
  touchControls: {
    setThrottle: (val: boolean) => void;
    setBrake: (val: boolean) => void;
    setSteerLeft: (val: boolean) => void;
    setSteerRight: (val: boolean) => void;
    setHandbrake: (val: boolean) => void;
    setNitro: (val: boolean) => void;
    setGearDown?: (val: boolean) => void;
    setGearUp?: (val: boolean) => void;
  };
  activeControls: CarControls;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  telemetry,
  settings,
  onUpdateSettings,
  onResetCar,
  onOpenCustomizer,
  onOpenLeaderboard,
  onOpenSpeedTraps,
  onToggleDriftAnalytics,
  onToggleSound,
  onCycleCamera,
  touchControls,
  activeControls,
}) => {
  const isKmh = settings.speedUnit === 'kmh';
  const displaySpeed = isKmh ? telemetry.speedKmh : telemetry.speedMph;
  const speedUnitLabel = isKmh ? 'KM/H' : 'MPH';

  // Format lap time in mm:ss.ms
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  // Tachometer LED percentage (900 to 8600 RPM)
  const rpmPercent = Math.min(100, Math.max(0, ((telemetry.rpm - 900) / 7700) * 100));
  const isRedline = telemetry.rpm >= 8000;

  // Engine Temperature calculations (nominal 90°C, warning >100°C, overheat/derate >=108°C, max 130°C)
  const engineTemp = telemetry.engineTemp ?? 90;
  const tempPercent = Math.min(100, Math.max(0, ((engineTemp - 70) / 60) * 100));
  const isOverheating = telemetry.isOverheating || engineTemp >= 108;
  const isWarm = engineTemp > 100;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 md:p-6 select-none">
      {/* 1. TOP STATUS BAR: Times, Ultra-Compact Telemetry Pill, Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        {/* Lap Times Card */}
        <div className="pointer-events-auto bg-black/70 backdrop-blur-md rounded-xl border border-white/10 px-3.5 py-1.5 shadow-xl flex items-center gap-4">
          <div>
            <div className="text-[9px] font-medium text-slate-400 uppercase tracking-wider">CURRENT LAP</div>
            <div className="text-base font-display font-semibold text-white tabular-nums tracking-wide">
              {formatTime(telemetry.currentLapTime)}
            </div>
          </div>
          <div className="h-6 w-[1px] bg-white/10" />
          <button
            onClick={onOpenLeaderboard}
            className="text-left group/best hover:opacity-90 transition-opacity cursor-pointer focus:outline-none"
            title="Open Circuit Lap Times Leaderboard"
          >
            <div className="flex items-center gap-1 text-[9px] font-medium text-slate-400 uppercase tracking-wider group-hover/best:text-amber-400 transition-colors">
              <span>BEST LAP</span>
              <Trophy className="w-2.5 h-2.5 text-amber-400" />
            </div>
            <div suppressHydrationWarning className="text-xs font-display font-medium text-amber-400 tabular-nums">
              {telemetry.bestLapTime ? formatTime(telemetry.bestLapTime) : '--:--.--'}
            </div>
          </button>
          <div className="h-6 w-[1px] bg-white/10" />
          <div>
            <div className="text-[9px] font-medium text-slate-400 uppercase tracking-wider">COINS</div>
            <div className="text-xs font-display font-medium text-emerald-400 tabular-nums flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span>{telemetry.collectedCoins}/{telemetry.totalCoins}</span>
            </div>
          </div>
        </div>

        {/* Top Center: Minimal Ultra-Compact Telemetry Cluster (Minimum Size Taking) */}
        <div className="pointer-events-auto bg-black/80 backdrop-blur-md rounded-xl border border-white/15 px-3.5 py-1.5 shadow-2xl flex items-center gap-3.5">
          {/* Gear & Paddle Shifter Controls */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                if (touchControls.setGearDown) {
                  touchControls.setGearDown(true);
                  setTimeout(() => touchControls.setGearDown?.(false), 80);
                }
              }}
              title="Downshift Paddle (Trigger Animated Exhaust Flames at High RPM)"
              className="w-5 h-5 rounded bg-white/10 hover:bg-amber-500/40 text-amber-300 font-mono text-[10px] font-bold border border-white/10 flex items-center justify-center active:scale-90 transition-all cursor-pointer"
            >
              -
            </button>
            <div className="flex items-center gap-0.5">
              <span className="text-[9px] font-mono text-slate-400 uppercase">G</span>
              <span
                className={`text-lg md:text-xl font-display font-bold leading-none ${
                  telemetry.gear === 'R' ? 'text-rose-400 animate-pulse drop-shadow-[0_0_8px_rgba(244,63,94,0.8)]' : 'text-amber-400'
                }`}
              >
                {telemetry.gear}
              </span>
            </div>
            <button
              onClick={() => {
                if (touchControls.setGearUp) {
                  touchControls.setGearUp(true);
                  setTimeout(() => touchControls.setGearUp?.(false), 80);
                }
              }}
              title="Upshift Paddle"
              className="w-5 h-5 rounded bg-white/10 hover:bg-amber-500/40 text-amber-300 font-mono text-[10px] font-bold border border-white/10 flex items-center justify-center active:scale-90 transition-all cursor-pointer"
            >
              +
            </button>
          </div>

          <div className="h-5 w-[1px] bg-white/10" />

          {/* Speedometer */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => onUpdateSettings({ speedUnit: isKmh ? 'mph' : 'kmh' })}
              className="flex items-baseline gap-1 cursor-pointer hover:opacity-90 transition-opacity focus:outline-none"
              title="Click to toggle MPH / KM/H"
            >
              <span className="text-2xl md:text-3xl font-display font-extrabold text-white tabular-nums tracking-tight leading-none">
                {displaySpeed}
              </span>
              <span className="text-[10px] font-mono font-bold text-amber-400">{speedUnitLabel}</span>
            </button>

            {/* Compact Mobile Engine Temp Tag */}
            <div
              className="flex sm:hidden items-center gap-0.5 text-[9px] font-mono pl-1.5 border-l border-white/10"
              title={`Engine Temp: ${Math.round(engineTemp)}°C`}
            >
              <Thermometer
                className={`w-2.5 h-2.5 ${
                  isOverheating ? 'text-rose-400 animate-pulse' : isWarm ? 'text-amber-400' : 'text-slate-400'
                }`}
              />
              <span
                className={`tabular-nums ${
                  isOverheating
                    ? 'text-rose-400 font-bold animate-pulse'
                    : isWarm
                    ? 'text-amber-400 font-semibold'
                    : 'text-emerald-400'
                }`}
              >
                {Math.round(engineTemp)}°
              </span>
            </div>
          </div>

          <div className="h-5 w-[1px] bg-white/10 hidden sm:block" />

          {/* RPM Mini Bar */}
          <div className="hidden sm:flex flex-col gap-0.5 w-18 md:w-20">
            <div className="flex items-center justify-between text-[8px] font-mono text-slate-400 leading-none">
              <span>RPM</span>
              <span className={isRedline ? 'text-rose-400 font-bold' : 'text-slate-300'}>{telemetry.rpm}</span>
            </div>
            <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden border border-white/10">
              <div
                className={`h-full rounded-full transition-all duration-75 ${
                  isRedline ? 'bg-rose-500 animate-pulse' : 'bg-gradient-to-r from-emerald-500 via-amber-400 to-orange-500'
                }`}
                style={{ width: `${rpmPercent}%` }}
              />
            </div>
          </div>

          <div className="h-5 w-[1px] bg-white/10 hidden sm:block" />

          {/* Nitro NOS Mini Bar */}
          <div className="hidden sm:flex flex-col gap-0.5 w-16 md:w-18">
            <div className="flex items-center justify-between text-[8px] font-mono text-cyan-400 leading-none">
              <span className="flex items-center gap-0.5">
                <Zap className="w-2.5 h-2.5" />
                NOS
              </span>
              <span>{telemetry.nitroFuel}%</span>
            </div>
            <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden border border-cyan-900/40">
              <div
                className="h-full bg-cyan-400 transition-all duration-100"
                style={{ width: `${telemetry.nitroFuel}%` }}
              />
            </div>
          </div>

          <div className="h-5 w-[1px] bg-white/10 hidden sm:block" />

          {/* Engine Temperature Bar */}
          <div
            className="hidden sm:flex flex-col gap-0.5 w-20 md:w-24"
            title="Engine Temperature: Sustained driving at max RPM increases heat. Temperatures above 108°C activate thermal derate, reducing acceleration and top speed."
          >
            <div className="flex items-center justify-between text-[8px] font-mono leading-none">
              <span
                className={`flex items-center gap-0.5 ${
                  isOverheating
                    ? 'text-rose-400 font-bold animate-pulse'
                    : isWarm
                    ? 'text-amber-400 font-semibold'
                    : 'text-slate-400'
                }`}
              >
                <Thermometer
                  className={`w-2.5 h-2.5 ${
                    isOverheating
                      ? 'text-rose-400 animate-pulse'
                      : isWarm
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                />
                TEMP
              </span>
              <span
                className={`tabular-nums ${
                  isOverheating
                    ? 'text-rose-400 font-bold animate-pulse'
                    : isWarm
                    ? 'text-amber-300 font-semibold'
                    : 'text-emerald-300'
                }`}
              >
                {Math.round(engineTemp)}°C
              </span>
            </div>
            <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden border border-white/10 relative">
              <div
                className={`h-full rounded-full transition-all duration-150 ${
                  isOverheating
                    ? 'bg-gradient-to-r from-amber-500 via-rose-500 to-red-600 animate-pulse shadow-[0_0_8px_rgba(244,63,94,0.9)]'
                    : isWarm
                    ? 'bg-gradient-to-r from-emerald-500 via-yellow-400 to-amber-500'
                    : 'bg-gradient-to-r from-cyan-500 to-emerald-400'
                }`}
                style={{ width: `${tempPercent}%` }}
              />
            </div>
          </div>
          {telemetry.driftScore > 0 && (
            <>
              <div className="h-5 w-[1px] bg-white/10 hidden md:block" />
              <button
                onClick={onToggleDriftAnalytics}
                className="hidden md:flex items-center gap-1.5 text-xs font-mono cursor-pointer hover:opacity-80 transition-opacity"
                title="View Drift Score Line Chart"
              >
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-slate-400 text-[10px]">DRIFT:</span>
                <span className="text-amber-300 font-bold tabular-nums">{telemetry.driftScore}</span>
              </button>
            </>
          )}
        </div>

        {/* Speed Trap Flash Toast Notification */}
        {telemetry.speedTrapFlash && telemetry.speedTrapNewRecord && (
          <div className="animate-bounce bg-gradient-to-r from-amber-500 via-orange-500 to-red-600 text-white font-display text-xs px-4 py-2 rounded-xl shadow-2xl flex items-center gap-2.5 border border-amber-300/60 ring-2 ring-amber-400/30">
            <Trophy className="w-4 h-4 text-yellow-200 animate-pulse" />
            <div>
              <div className="flex items-center gap-1.5 font-bold tracking-wider text-[11px] text-yellow-100">
                <span>NEW SPEED RECORD!</span>
                {telemetry.lastSpeedTrapName && (
                  <span className="text-[10px] text-amber-200 font-mono">({telemetry.lastSpeedTrapName})</span>
                )}
              </div>
              <div className="text-sm font-mono font-black text-white tabular-nums">
                {isKmh ? Math.round((telemetry.lastSpeedTrapMph || 0) * 1.60934) : telemetry.lastSpeedTrapMph} {speedUnitLabel}
              </div>
            </div>
          </div>
        )}

        {telemetry.speedTrapFlash && !telemetry.speedTrapNewRecord && (
          <div className="animate-pulse bg-slate-900/90 text-white font-display text-xs px-3.5 py-1.5 rounded-lg shadow-xl flex items-center gap-2 border border-sky-400/40 backdrop-blur-md">
            <Zap className="w-3.5 h-3.5 text-cyan-400" />
            <div>
              <span className="text-[10px] text-slate-300 font-mono">RADAR CAPTURE: </span>
              <span className="font-bold text-amber-400 tabular-nums">
                {isKmh ? Math.round((telemetry.lastSpeedTrapMph || 0) * 1.60934) : telemetry.lastSpeedTrapMph} {speedUnitLabel}
              </span>
              {telemetry.lastSpeedTrapName && (
                <span className="text-[9px] text-slate-400 ml-1">({telemetry.lastSpeedTrapName})</span>
              )}
            </div>
          </div>
        )}

        {/* Quick Actions (Sound, Leaderboard, Speed Traps, Customizer, Camera, Reset) */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            onClick={onToggleSound}
            aria-label="Toggle sound"
            className="p-2 rounded-lg bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer"
          >
            {settings.soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-rose-400" />}
          </button>

          {onOpenSpeedTraps && (
            <button
              onClick={onOpenSpeedTraps}
              aria-label="View Speed Traps Records"
              title="Speed Trap Radar Records along the 10km Super-Highway"
              className="p-2 rounded-lg bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/10 text-slate-200 hover:text-amber-400 transition-colors flex items-center gap-1 text-xs font-display cursor-pointer"
            >
              <Zap className="w-4 h-4 text-amber-400" />
              <span className="hidden xl:inline uppercase">RADARS</span>
            </button>
          )}

          <button
            onClick={onOpenLeaderboard}
            aria-label="View Leaderboard"
            title="Lap Times Leaderboard"
            className="p-2 rounded-lg bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/10 text-slate-200 hover:text-amber-400 transition-colors flex items-center gap-1 text-xs font-display cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-amber-400" />
            <span className="hidden xl:inline uppercase">LAPS</span>
          </button>

          <button
            onClick={onToggleDriftAnalytics}
            aria-label="View Drift Analytics"
            title="Drift Scores Chart"
            className="p-2 rounded-lg bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/10 text-slate-200 hover:text-amber-400 transition-colors flex items-center gap-1 text-xs font-display cursor-pointer"
          >
            <Flame className="w-4 h-4 text-amber-400" />
            <span className="hidden xl:inline uppercase">DRIFT</span>
          </button>

          <button
            onClick={onCycleCamera}
            aria-label="Switch camera"
            className="p-2 rounded-lg bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/10 text-slate-200 hover:text-white transition-colors flex items-center gap-1 text-xs font-display cursor-pointer"
          >
            <Eye className="w-4 h-4 text-cyan-400" />
            <span className="hidden xl:inline uppercase">{settings.cameraMode}</span>
          </button>

          <button
            onClick={onOpenCustomizer}
            aria-label="Customize car"
            className="p-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 backdrop-blur-md border border-amber-500/40 text-amber-300 transition-colors flex items-center gap-1 text-xs font-medium cursor-pointer"
          >
            <Palette className="w-4 h-4" />
            <span className="hidden xl:inline">Paint</span>
          </button>

          <button
            onClick={onResetCar}
            aria-label="Reset car position"
            title="Reset Car (Key: R)"
            className="p-2 rounded-lg bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. TOP NOTIFICATIONS (Drift Slip, Jump Air Time, Engine Overheat Alert) */}
      <div className="flex flex-col items-center justify-center gap-2 pointer-events-none mt-2">
        {/* Engine Overheat Warning Banner */}
        {isOverheating && (
          <div className="animate-pulse bg-gradient-to-r from-red-600/95 via-rose-600/95 to-amber-600/95 backdrop-blur-md text-white px-4 py-1.5 rounded-xl shadow-2xl border border-red-300/60 ring-2 ring-red-500/40 flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-yellow-200 animate-bounce" />
            <div>
              <div className="font-display font-black text-xs tracking-wider flex items-center gap-2 text-yellow-100">
                <span>ENGINE OVERHEATING</span>
                <span className="text-[10px] bg-black/40 px-1.5 py-0.5 rounded font-mono text-red-200">
                  {Math.round(engineTemp)}°C · THERMAL DERATE
                </span>
              </div>
              <div className="text-[10px] font-mono text-red-100">
                TOP SPEED DERATE ACTIVE · UPSHIFT OR COAST TO COOL RADIATOR
              </div>
            </div>
          </div>
        )}

        {/* Drift Status Banner */}
        {telemetry.isDrifting && (
          <div className="animate-pulse bg-gradient-to-r from-amber-500/90 via-orange-600/90 to-red-600/90 backdrop-blur-md text-white px-4 py-1.5 rounded-xl shadow-xl border border-amber-300/40 flex items-center gap-2.5">
            <Flame className="w-4 h-4 text-yellow-200 animate-bounce" />
            <div>
              <div className="font-display font-bold text-xs tracking-wider flex items-center gap-2">
                <span>DRIFT SLIP</span>
                <span className="text-yellow-200">{telemetry.driftAngle}°</span>
              </div>
              <div className="text-[11px] font-mono font-medium text-amber-100">
                +{telemetry.driftScore} PTS × {telemetry.driftMultiplier.toFixed(1)}
              </div>
            </div>
          </div>
        )}

        {/* Jump Air Time */}
        {telemetry.isAirborne && (
          <div className="bg-sky-950/80 backdrop-blur-md text-sky-200 px-3.5 py-1 rounded-lg border border-sky-400/30 text-xs font-display tracking-widest flex items-center gap-2">
            <Gauge className="w-3.5 h-3.5 text-cyan-400" />
            <span>AIR TIME: {telemetry.inAirTime.toFixed(2)}s</span>
          </div>
        )}
      </div>

      {/* 3. BOTTOM AREA: Completely unobstructed center so the car is 100% visible */}
      <div className="flex items-end justify-between w-full pointer-events-none">
        {/* Left Side: Mobile Steering Touch Controls */}
        <div className="pointer-events-auto flex items-center gap-3 md:hidden">
          <button
            onTouchStart={() => touchControls.setSteerLeft(true)}
            onTouchEnd={() => touchControls.setSteerLeft(false)}
            onTouchCancel={() => touchControls.setSteerLeft(false)}
            onMouseLeave={() => touchControls.setSteerLeft(false)}
            onMouseDown={() => touchControls.setSteerLeft(true)}
            onMouseUp={() => touchControls.setSteerLeft(false)}
            className={`w-14 h-14 rounded-2xl border border-white/20 flex items-center justify-center font-display text-xl text-white backdrop-blur-md active:scale-95 transition-transform touch-none ${
              activeControls.steerLeft ? 'bg-amber-500/60' : 'bg-black/50'
            }`}
          >
            ◀
          </button>
          <button
            onTouchStart={() => touchControls.setSteerRight(true)}
            onTouchEnd={() => touchControls.setSteerRight(false)}
            onTouchCancel={() => touchControls.setSteerRight(false)}
            onMouseLeave={() => touchControls.setSteerRight(false)}
            onMouseDown={() => touchControls.setSteerRight(true)}
            onMouseUp={() => touchControls.setSteerRight(false)}
            className={`w-14 h-14 rounded-2xl border border-white/20 flex items-center justify-center font-display text-xl text-white backdrop-blur-md active:scale-95 transition-transform touch-none ${
              activeControls.steerRight ? 'bg-amber-500/60' : 'bg-black/50'
            }`}
          >
            ▶
          </button>
        </div>

        {/* Center: Zero obstruction so car is completely visible to user */}
        <div className="flex-1" />

        {/* Right Side: Mobile Gas / Brake / Drift / Shift Touch Controls */}
        <div className="pointer-events-auto flex items-center gap-2 md:hidden">
          <button
            onTouchStart={() => touchControls.setGearDown?.(true)}
            onTouchEnd={() => touchControls.setGearDown?.(false)}
            onTouchCancel={() => touchControls.setGearDown?.(false)}
            onMouseLeave={() => touchControls.setGearDown?.(false)}
            onMouseDown={() => touchControls.setGearDown?.(true)}
            onMouseUp={() => touchControls.setGearDown?.(false)}
            className="w-12 h-12 rounded-xl border border-orange-500/40 text-orange-300 font-display text-[10px] font-bold backdrop-blur-md active:scale-95 transition-transform touch-none flex flex-col items-center justify-center bg-black/50"
            title="Downshift at high RPM for exhaust flames"
          >
            <span>- SHIFT</span>
            <span className="text-[8px] text-amber-400">FLAMES</span>
          </button>

          <button
            onTouchStart={() => touchControls.setHandbrake(true)}
            onTouchEnd={() => touchControls.setHandbrake(false)}
            onTouchCancel={() => touchControls.setHandbrake(false)}
            onMouseLeave={() => touchControls.setHandbrake(false)}
            onMouseDown={() => touchControls.setHandbrake(true)}
            onMouseUp={() => touchControls.setHandbrake(false)}
            className={`w-12 h-12 rounded-xl border border-amber-500/40 text-amber-300 font-display text-xs font-bold backdrop-blur-md active:scale-95 transition-transform touch-none ${
              activeControls.handbrake ? 'bg-amber-600/70' : 'bg-black/50'
            }`}
          >
            DRIFT
          </button>

          <button
            onTouchStart={() => touchControls.setNitro(true)}
            onTouchEnd={() => touchControls.setNitro(false)}
            onTouchCancel={() => touchControls.setNitro(false)}
            onMouseLeave={() => touchControls.setNitro(false)}
            onMouseDown={() => touchControls.setNitro(true)}
            onMouseUp={() => touchControls.setNitro(false)}
            className={`w-12 h-12 rounded-xl border border-cyan-500/40 text-cyan-300 font-display text-xs font-bold backdrop-blur-md active:scale-95 transition-transform touch-none ${
              activeControls.nitro ? 'bg-cyan-600/70' : 'bg-black/50'
            }`}
          >
            NOS
          </button>

          <button
            onTouchStart={() => touchControls.setBrake(true)}
            onTouchEnd={() => touchControls.setBrake(false)}
            onTouchCancel={() => touchControls.setBrake(false)}
            onMouseLeave={() => touchControls.setBrake(false)}
            onMouseDown={() => touchControls.setBrake(true)}
            onMouseUp={() => touchControls.setBrake(false)}
            className={`w-14 h-16 rounded-2xl border border-rose-500/40 font-display text-xs font-bold text-rose-300 backdrop-blur-md active:scale-95 transition-transform touch-none flex flex-col items-center justify-center ${
              activeControls.brake ? 'bg-rose-600/70 text-white' : 'bg-black/50'
            }`}
          >
            <span>BRAKE</span>
            <span className="text-[9px] text-rose-400">REV</span>
          </button>

          <button
            onTouchStart={() => touchControls.setThrottle(true)}
            onTouchEnd={() => touchControls.setThrottle(false)}
            onTouchCancel={() => touchControls.setThrottle(false)}
            onMouseLeave={() => touchControls.setThrottle(false)}
            onMouseDown={() => touchControls.setThrottle(true)}
            onMouseUp={() => touchControls.setThrottle(false)}
            className={`w-14 h-20 rounded-2xl border border-emerald-500/40 font-display text-sm font-bold text-emerald-300 backdrop-blur-md active:scale-95 transition-transform touch-none flex items-center justify-center ${
              activeControls.throttle ? 'bg-emerald-600/70 text-white' : 'bg-black/50'
            }`}
          >
            GAS
          </button>
        </div>
      </div>

      {/* Desktop Keyboard Controls Legend Bar (Clean unboxed subtle footer) */}
      <div className="hidden md:flex flex-wrap items-center justify-center gap-3.5 text-[11px] text-slate-400 font-mono pt-2">
        <span className="flex items-center gap-1.5">
          <kbd className="px-1.5 py-0.5 bg-white/10 rounded border border-white/20 text-white">W / ↑</kbd> Gas
        </span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span className="flex items-center gap-1.5">
          <kbd className="px-1.5 py-0.5 bg-white/10 rounded border border-white/20 text-white">S / ↓</kbd> Brake/Reverse
        </span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span className="flex items-center gap-1.5">
          <kbd className="px-1.5 py-0.5 bg-white/10 rounded border border-white/20 text-white">A / D</kbd> Steer
        </span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span className="flex items-center gap-1.5 text-amber-300">
          <kbd className="px-1.5 py-0.5 bg-amber-500/20 rounded border border-amber-400/40 text-amber-300">Q / E</kbd> Downshift Flames / Upshift
        </span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span className="flex items-center gap-1.5">
          <kbd className="px-1.5 py-0.5 bg-white/10 rounded border border-white/20 text-white">Space</kbd> Drift
        </span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span className="flex items-center gap-1.5">
          <kbd className="px-1.5 py-0.5 bg-white/10 rounded border border-white/20 text-white">Shift / N</kbd> Nitro
        </span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span className="flex items-center gap-1.5">
          <kbd className="px-1.5 py-0.5 bg-white/10 rounded border border-white/20 text-white">C</kbd> Camera
        </span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span className="flex items-center gap-1.5">
          <kbd className="px-1.5 py-0.5 bg-white/10 rounded border border-white/20 text-white">R</kbd> Reset
        </span>
      </div>
    </div>
  );
};
