'use client';

import React from 'react';
import { GameSettings, TimeOfDay, CameraMode } from '@/lib/game/types';
import { CAR_COLORS, CALIPER_COLORS } from './SupercarModel';
import { X, Check, Sun, Moon, Sunset, Volume2, Camera, Car } from 'lucide-react';

interface CustomizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GameSettings;
  onUpdateSettings: (newSettings: Partial<GameSettings>) => void;
  onApplyCarPaint: (colorIndex: number) => void;
  onApplyCaliperPaint: (caliperIndex: number) => void;
}

export const CustomizerModal: React.FC<CustomizerModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onApplyCarPaint,
  onApplyCaliperPaint,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-white/15 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-slate-950/60">
          <div className="flex items-center gap-2">
            <Car className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-display font-semibold text-white tracking-wide">
              SUPERCAR CONFIGURATOR
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm">
          {/* 1. Paint Finishes */}
          <div>
            <div className="text-xs font-mono uppercase text-slate-400 tracking-wider mb-2.5">
              EXTERIOR BODY FINISH (ITALIAN EXOTIC SPEC)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {CAR_COLORS.map((c, idx) => (
                <button
                  key={c.name}
                  onClick={() => {
                    onUpdateSettings({ carColorIndex: idx });
                    onApplyCarPaint(idx);
                  }}
                  className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all ${
                    settings.carColorIndex === idx
                      ? 'border-amber-400 bg-amber-500/15 text-white'
                      : 'border-white/10 bg-slate-800/60 text-slate-300 hover:border-white/30'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full border border-white/30 shrink-0 shadow-inner flex items-center justify-center"
                    style={{ backgroundColor: c.hex }}
                  >
                    {settings.carColorIndex === idx && (
                      <Check className="w-3 h-3 text-white drop-shadow-md stroke-[3]" />
                    )}
                  </span>
                  <span className="truncate text-xs font-medium">{c.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Brake Caliper Colors */}
          <div>
            <div className="text-xs font-mono uppercase text-slate-400 tracking-wider mb-2.5">
              BREMBO BRAKE CALIPER FINISH
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {CALIPER_COLORS.map((cal, idx) => (
                <button
                  key={cal.name}
                  onClick={() => {
                    onUpdateSettings({ caliperColorIndex: idx });
                    onApplyCaliperPaint(idx);
                  }}
                  className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border text-center transition-all ${
                    settings.caliperColorIndex === idx
                      ? 'border-amber-400 bg-amber-500/15 text-white'
                      : 'border-white/10 bg-slate-800/60 text-slate-300 hover:border-white/30'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full border border-white/30 shadow-inner"
                    style={{ backgroundColor: cal.hex }}
                  />
                  <span className="text-[11px] font-medium">{cal.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 3. Environment & Time of Day */}
          <div>
            <div className="text-xs font-mono uppercase text-slate-400 tracking-wider mb-2.5">
              ATMOSPHERE & TIME OF DAY
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { id: 'sunset', label: 'Sunset Horizon', icon: Sunset, hex: '#f97316' },
                { id: 'night', label: 'Cyberpunk Night', icon: Moon, hex: '#38bdf8' },
                { id: 'noon', label: 'Midday Sun', icon: Sun, hex: '#facc15' },
              ].map((t) => {
                const Icon = t.icon;
                const active = settings.timeOfDay === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => onUpdateSettings({ timeOfDay: t.id as TimeOfDay })}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-medium transition-all ${
                      active
                        ? 'border-amber-400 bg-amber-500/15 text-white'
                        : 'border-white/10 bg-slate-800/60 text-slate-300 hover:border-white/30'
                    }`}
                  >
                    <Icon className="w-4 h-4" style={{ color: t.hex }} />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Camera Mode Selector */}
          <div>
            <div className="text-xs font-mono uppercase text-slate-400 tracking-wider mb-2.5">
              CAMERA PERSPECTIVE
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[
                { id: 'chase', label: 'Chase Cam' },
                { id: 'hood', label: 'Hood Bumper' },
                { id: 'cockpit', label: 'Cockpit View' },
                { id: 'isometric', label: 'Drone Orbit' },
                { id: 'orbit', label: '360 Turntable' },
              ].map((cam) => (
                <button
                  key={cam.id}
                  onClick={() => onUpdateSettings({ cameraMode: cam.id as CameraMode })}
                  className={`py-2 px-2.5 rounded-xl border text-xs font-medium text-center transition-all ${
                    settings.cameraMode === cam.id
                      ? 'border-amber-400 bg-amber-500/15 text-white'
                      : 'border-white/10 bg-slate-800/60 text-slate-300 hover:border-white/30'
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>
          </div>

          {/* 5. Sound & Transmission Settings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
            {/* Sound Level */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                <span className="flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                  V12 ENGINE AUDIO
                </span>
                <span>{Math.round(settings.soundVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.soundVolume}
                onChange={(e) => onUpdateSettings({ soundVolume: parseFloat(e.target.value) })}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>

            {/* Speed Unit */}
            <div className="space-y-1.5">
              <div className="text-xs text-slate-400 font-mono">SPEEDOMETER UNIT</div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onUpdateSettings({ speedUnit: 'mph' })}
                  className={`flex-1 py-1.5 rounded-lg border text-xs font-medium ${
                    settings.speedUnit === 'mph'
                      ? 'border-amber-400 bg-amber-500/20 text-white'
                      : 'border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  MPH (Miles/hr)
                </button>
                <button
                  onClick={() => onUpdateSettings({ speedUnit: 'kmh' })}
                  className={`flex-1 py-1.5 rounded-lg border text-xs font-medium ${
                    settings.speedUnit === 'kmh'
                      ? 'border-amber-400 bg-amber-500/20 text-white'
                      : 'border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  KM/H (Kilometers/hr)
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-white/10 bg-slate-950/80 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-display font-semibold tracking-wider text-black bg-amber-400 hover:bg-amber-300 rounded-lg shadow-lg transition-colors uppercase"
          >
            RETURN TO TRACK
          </button>
        </div>
      </div>
    </div>
  );
};
