'use client';

import React from 'react';
import { LapRecord, formatLapTime } from '@/lib/game/leaderboard';
import { Trophy, Timer, Trash2, X, Flag, Zap } from 'lucide-react';

interface LapLeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  leaderboard: LapRecord[];
  onClearLeaderboard: () => void;
}

export const LapLeaderboardModal: React.FC<LapLeaderboardModalProps> = ({
  isOpen,
  onClose,
  leaderboard,
  onClearLeaderboard,
}) => {
  if (!isOpen) return null;

  const bestTime = leaderboard.length > 0 ? leaderboard[0].time : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-white/15 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-base font-display font-semibold text-white tracking-wide">
                CIRCUIT LAP TIMES LEADERBOARD
              </h2>
              <p className="text-[11px] text-slate-400">
                Top 5 fastest official laps around Apex Grand Prix Ring
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close leaderboard"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto">
          {leaderboard.length === 0 ? (
            /* Empty State */
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-4">
                <Flag className="w-7 h-7 text-amber-400" />
              </div>
              <h3 className="text-sm font-display font-semibold text-white mb-1">
                NO OFFICIAL LAPS RECORDED YET
              </h3>
              <p className="text-xs text-slate-400 max-w-xs leading-relaxed mb-4">
                Hit the track and pass through all 4 timing checkpoints on the circuit loop to establish your benchmark time.
              </p>
              <div className="text-[11px] font-mono text-amber-400/90 flex items-center gap-1.5">
                <Timer className="w-3.5 h-3.5" />
                <span>Sector 1 → Sector 2 → Sector 3 → Start/Finish</span>
              </div>
            </div>
          ) : (
            /* Top 5 Leaderboard List */
            <div className="space-y-2.5">
              {leaderboard.map((entry, index) => {
                const rankNum = index + 1;
                const isP1 = rankNum === 1;
                const isP2 = rankNum === 2;
                const isP3 = rankNum === 3;

                const deltaToP1 = bestTime && index > 0 ? entry.time - bestTime : 0;

                const rankColor = isP1
                  ? 'text-amber-400 border-amber-500/40 bg-amber-500/15'
                  : isP2
                  ? 'text-slate-300 border-slate-400/30 bg-slate-800/40'
                  : isP3
                  ? 'text-amber-600 border-amber-700/30 bg-amber-950/20'
                  : 'text-slate-400 border-white/5 bg-slate-800/20';

                return (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                      isP1
                        ? 'border-amber-500/40 bg-slate-800/80 shadow-lg shadow-amber-500/5'
                        : 'border-white/10 bg-slate-800/40 hover:border-white/20'
                    }`}
                  >
                    {/* Left: Position Rank & Time */}
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`w-9 h-9 rounded-lg border font-display font-bold text-sm flex items-center justify-center shrink-0 ${rankColor}`}
                      >
                        P{rankNum}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-display font-bold text-white tabular-nums tracking-wide">
                            {formatLapTime(entry.time)}
                          </span>
                          {isP1 && (
                            <span className="text-[10px] font-mono text-amber-400 flex items-center gap-0.5">
                              <Trophy className="w-3 h-3 text-amber-400" />
                              RECORD
                            </span>
                          )}
                        </div>

                        {/* Unboxed metadata with dot separators */}
                        <div className="flex items-center gap-2 text-xs text-slate-400 font-mono mt-0.5">
                          <span className="flex items-center gap-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-white/20 shrink-0"
                              style={{ backgroundColor: entry.carColorHex }}
                            />
                            <span className="text-slate-300 truncate max-w-[110px]">
                              {entry.carColorName}
                            </span>
                          </span>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span className="text-slate-400 flex items-center gap-0.5">
                            <Zap className="w-3 h-3 text-cyan-400" />
                            {entry.topSpeedMph} MPH
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Gap to Leader & Date */}
                    <div className="text-right">
                      <div className="text-xs font-mono tabular-nums text-slate-300">
                        {isP1 ? (
                          <span className="text-emerald-400 font-semibold">LEADER</span>
                        ) : (
                          <span className="text-slate-400">+{deltaToP1.toFixed(2)}s</span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                        {entry.formattedDate}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-white/10 bg-slate-950/80 flex items-center justify-between">
          {leaderboard.length > 0 ? (
            <button
              onClick={onClearLeaderboard}
              className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Records</span>
            </button>
          ) : (
            <span className="text-xs text-slate-500">Persisted locally in browser</span>
          )}

          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-display font-semibold tracking-wider text-black bg-amber-400 hover:bg-amber-300 rounded-lg shadow-md transition-colors uppercase cursor-pointer"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};
