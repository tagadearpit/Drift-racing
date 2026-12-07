'use client';

import React from 'react';
import { X, Zap, Trophy, Gauge, MapPin } from 'lucide-react';
import { getSpeedTrapData, SpeedTrapData } from '@/lib/game/speedTraps';

interface SpeedTrapsModalProps {
  isOpen: boolean;
  onClose: () => void;
  speedTraps: {
    id: string;
    name: string;
    x: number;
    z: number;
    targetMph: number;
  }[];
  onTeleportToTrap?: (x: number, z: number) => void;
  speedUnit?: 'mph' | 'kmh';
}

export const SpeedTrapsModal: React.FC<SpeedTrapsModalProps> = ({
  isOpen,
  onClose,
  speedTraps,
  onTeleportToTrap,
  speedUnit = 'mph',
}) => {
  if (!isOpen) return null;

  const data: SpeedTrapData = getSpeedTrapData();

  const isKmh = speedUnit === 'kmh';
  const unitLabel = isKmh ? 'KM/H' : 'MPH';
  const convertSpeed = (mph: number) => (isKmh ? Math.round(mph * 1.60934) : mph);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-white/15 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-slate-950/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-display font-bold text-white tracking-wide">
                SPEED TRAP RADAR RECORDS
              </h2>
              <p className="text-xs text-slate-400 font-sans">
                8 High-Speed Radar Zones along the 10KM Super-Highway
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm">
          {/* All-Time Peak Banner */}
          <div className="bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-red-500/20 border border-amber-500/40 rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/30 text-amber-300">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase text-amber-400 font-bold tracking-wider">
                  ALL-TIME TOP SPEED RECORD
                </div>
                <div className="text-lg font-display font-bold text-white">
                  {data.allTimeBestTrapName || 'No Passes Yet'}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl sm:text-3xl font-display font-black text-amber-400 tabular-nums">
                {data.allTimeBestMph > 0 ? convertSpeed(data.allTimeBestMph) : '--'}
              </div>
              <div className="text-[10px] font-mono text-slate-400">{unitLabel}</div>
            </div>
          </div>

          {/* Grid of all 8 speed traps */}
          <div className="space-y-2">
            <div className="text-xs font-mono uppercase text-slate-400 tracking-wider flex items-center justify-between">
              <span>RADAR LOCATIONS & PERSONAL BESTS</span>
              <span className="text-[11px] text-slate-500">
                {Object.keys(data.records).length} / {speedTraps.length} Visited
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {speedTraps.map((trap) => {
                const recordMph = data.records[trap.id] || 0;
                const hasRecord = recordMph > 0;
                const isAllTimePeak = hasRecord && recordMph === data.allTimeBestMph;

                return (
                  <div
                    key={trap.id}
                    className={`p-3.5 rounded-xl border transition-all ${
                      isAllTimePeak
                        ? 'bg-amber-500/10 border-amber-500/50'
                        : hasRecord
                        ? 'bg-slate-800/60 border-white/10'
                        : 'bg-slate-900/40 border-white/5 opacity-70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div>
                        <div className="font-display font-semibold text-xs text-white flex items-center gap-1.5">
                          <span>{trap.name}</span>
                          {isAllTimePeak && (
                            <span className="bg-amber-400 text-black text-[9px] font-mono font-bold px-1.5 py-0.2 rounded">
                              TOP
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-2.5 h-2.5 text-cyan-400" />
                          <span>
                            X: {trap.x}, Z: {trap.z}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <div
                          className={`font-display font-bold text-base tabular-nums ${
                            hasRecord ? 'text-amber-300' : 'text-slate-500'
                          }`}
                        >
                          {hasRecord ? convertSpeed(recordMph) : '---'}
                        </div>
                        <div className="text-[9px] font-mono text-slate-400">
                          {hasRecord ? unitLabel : `TARGET: ${convertSpeed(trap.targetMph)}`}
                        </div>
                      </div>
                    </div>

                    {onTeleportToTrap && (
                      <button
                        onClick={() => {
                          onTeleportToTrap(trap.x, trap.z);
                          onClose();
                        }}
                        className="w-full mt-2 py-1 px-2.5 rounded-lg bg-white/5 hover:bg-amber-500/20 text-slate-300 hover:text-amber-300 text-[10px] font-mono flex items-center justify-center gap-1.5 border border-white/10 transition-colors cursor-pointer"
                      >
                        <Gauge className="w-3 h-3 text-amber-400" />
                        <span>DRIVE TO THIS TRAP</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Radar Captures */}
          {data.recentPasses && data.recentPasses.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="text-xs font-mono uppercase text-slate-400 tracking-wider">
                RECENT SPEED CAPTURES
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {data.recentPasses.slice(0, 5).map((p, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-xs py-1.5 px-3 rounded-lg bg-black/40 border border-white/5"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-300">{p.trapName}</span>
                      {p.isNewRecord && (
                        <span className="text-[9px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded font-bold">
                          NEW RECORD
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 font-mono">
                      <span className="font-bold text-amber-400">
                        {convertSpeed(p.speedMph)} {unitLabel}
                      </span>
                      <span className="text-slate-500 text-[10px]">{p.formattedDate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
