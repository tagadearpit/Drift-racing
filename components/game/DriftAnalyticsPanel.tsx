'use client';

import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { DriftSequence } from '@/lib/game/types';
import {
  Flame,
  ChevronRight,
  TrendingUp,
  RotateCcw,
  Zap,
  Activity,
  Layers,
} from 'lucide-react';

interface DriftAnalyticsPanelProps {
  isOpen: boolean;
  onToggle: () => void;
  driftData: DriftSequence[];
  onClear: () => void;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value?: number;
    payload?: DriftSequence;
  }>;
  label?: string;
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (active && payload && payload.length > 0 && payload[0]?.payload) {
    const data = payload[0].payload;
    return (
      <div className="bg-slate-950/95 border border-amber-500/30 rounded-xl p-3 shadow-2xl backdrop-blur-md text-xs font-mono">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-1.5 mb-1.5">
          <span className="font-display font-bold text-amber-400">DRIFT {label}</span>
          <span className="text-slate-400 text-[10px]">COMPLETED</span>
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-400">Score:</span>
            <span className="text-white font-bold tabular-nums text-sm">{data.score.toLocaleString()} PTS</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-400">Max Slip Angle:</span>
            <span className="text-yellow-300 font-semibold tabular-nums">{data.maxAngle}°</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-400">Peak Multiplier:</span>
            <span className="text-cyan-300 font-semibold tabular-nums">×{data.maxMultiplier.toFixed(1)}</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

const emptySubscribe = () => () => {};

export const DriftAnalyticsPanel: React.FC<DriftAnalyticsPanelProps> = ({
  isOpen,
  onToggle,
  driftData,
  onClear,
}) => {
  const isClient = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  // Compute stats
  const scores = driftData.map((d) => d.score);
  const maxScore = scores.length > 0 ? Math.max(...scores) : 0;
  const avgScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  const lastScore = scores.length > 0 ? scores[scores.length - 1] : 0;
  const trendPercent =
    avgScore > 0 && scores.length > 1
      ? Math.round(((lastScore - avgScore) / avgScore) * 100)
      : 0;

  return (
    <>
      {/* Floating Toggle Tab pinned to the right edge */}
      <button
        onClick={onToggle}
        aria-label="Toggle drift analytics side panel"
        className={`fixed right-0 top-1/2 -translate-y-1/2 z-30 pointer-events-auto py-3 px-2 rounded-l-xl bg-slate-900/90 hover:bg-slate-800/95 backdrop-blur-md border-l border-y border-amber-500/30 text-amber-400 shadow-2xl flex flex-col items-center gap-1.5 transition-all duration-300 cursor-pointer ${
          isOpen ? 'translate-x-full opacity-0 pointer-events-none' : 'translate-x-0 opacity-100'
        }`}
        title="Open Drift Performance Panel"
      >
        <Flame className="w-5 h-5 text-amber-400 animate-pulse" />
        <span className="text-[10px] font-mono font-bold uppercase [writing-mode:vertical-lr] tracking-widest text-slate-300">
          DRIFT GRAPH
        </span>
        <span suppressHydrationWarning className="text-[9px] font-mono text-amber-400 font-bold tabular-nums">
          {driftData.length}/10
        </span>
      </button>

      {/* Collapsible Side Panel Drawer */}
      <aside
        className={`fixed top-14 bottom-0 right-0 z-30 w-80 sm:w-96 bg-slate-950/92 backdrop-blur-xl border-l border-white/10 shadow-2xl flex flex-col transition-transform duration-300 ease-out pointer-events-auto select-none ${
          isOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
        }`}
      >
        {/* Panel Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-slate-900/60">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30">
              <Activity className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h2 className="text-sm font-display font-semibold text-white tracking-wide flex items-center gap-1.5">
                <span>DRIFT PERFORMANCE</span>
              </h2>
              <p className="text-[10px] text-slate-400 font-mono">LAST 10 DRIFT SEQUENCES</p>
            </div>
          </div>

          <button
            onClick={onToggle}
            aria-label="Collapse panel"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Collapse Panel"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Panel Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Summary Stat Cards */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 rounded-xl bg-slate-900/80 border border-white/10 flex flex-col">
              <span className="text-[9px] font-mono text-slate-400 uppercase">PEAK SCORE</span>
              <span className="text-base font-display font-bold text-amber-400 tabular-nums">
                {maxScore.toLocaleString()}
              </span>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-900/80 border border-white/10 flex flex-col">
              <span className="text-[9px] font-mono text-slate-400 uppercase">AVG SCORE</span>
              <span className="text-base font-display font-bold text-slate-200 tabular-nums">
                {avgScore.toLocaleString()}
              </span>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-900/80 border border-white/10 flex flex-col">
              <span className="text-[9px] font-mono text-slate-400 uppercase">TREND</span>
              <span
                className={`text-base font-display font-bold tabular-nums flex items-center gap-0.5 ${
                  trendPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                {trendPercent >= 0 ? `+${trendPercent}%` : `${trendPercent}%`}
              </span>
            </div>
          </div>

          {/* Recharts Line Chart Card */}
          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-white/10 shadow-inner">
            <div className="flex items-center justify-between mb-3 text-xs">
              <span className="font-display font-medium text-slate-300 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                <span>Drift Score Progression</span>
              </span>
              <span className="text-[10px] font-mono text-slate-500">Points / Run</span>
            </div>

            {/* Recharts Container */}
            <div className="h-52 w-full">
              {isClient && driftData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={driftData}
                    margin={{ top: 12, right: 12, left: -18, bottom: 2 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#334155"
                      opacity={0.35}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      stroke="#64748b"
                      fontSize={10}
                      tickLine={false}
                      axisLine={{ stroke: '#334155' }}
                    />
                    <YAxis
                      stroke="#64748b"
                      fontSize={10}
                      tickLine={false}
                      axisLine={{ stroke: '#334155' }}
                      tickFormatter={(val) => (val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val)}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#f59e0b"
                      strokeWidth={2.5}
                      dot={{
                        fill: '#f59e0b',
                        r: 3.5,
                        strokeWidth: 2,
                        stroke: '#0f172a',
                      }}
                      activeDot={{
                        r: 5.5,
                        fill: '#facc15',
                        stroke: '#ffffff',
                        strokeWidth: 2,
                      }}
                      animationDuration={600}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-500 font-mono">
                  Loading telemetry...
                </div>
              )}
            </div>
          </div>

          {/* Recent Sequences List */}
          <div>
            <div className="flex items-center justify-between text-xs font-mono text-slate-400 mb-2 uppercase">
              <span className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                <span>Sequence Log</span>
              </span>
              <span>{driftData.length} records</span>
            </div>

            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {[...driftData].reverse().map((seq) => (
                <div
                  key={seq.sequenceIndex}
                  className="flex items-center justify-between p-2 rounded-lg bg-slate-900/50 border border-white/5 text-xs font-mono hover:border-white/15 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-amber-400 w-7">{seq.name}</span>
                    <span className="text-white font-semibold tabular-nums">
                      {seq.score.toLocaleString()} pts
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <span>{seq.maxAngle}°</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="text-cyan-400 flex items-center gap-0.5">
                      <Zap className="w-2.5 h-2.5" />
                      ×{seq.maxMultiplier.toFixed(1)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Panel Footer */}
        <div className="p-4 border-t border-white/10 bg-slate-900/60 flex items-center justify-between">
          <button
            onClick={onClear}
            className="text-xs text-rose-400 hover:text-rose-300 font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset History</span>
          </button>

          <span className="text-[10px] text-slate-500 font-mono">Persisted in localStorage</span>
        </div>
      </aside>
    </>
  );
};
