'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CollectibleItem } from '@/lib/game/types';

interface MiniMapProps {
  carX: number;
  carZ: number;
  carRotY: number;
  collectibles: CollectibleItem[];
  speedTrap?: { x: number; z: number };
  speedTraps?: { id: string; name: string; x: number; z: number }[];
}

export const MiniMap: React.FC<MiniMapProps> = ({
  carX,
  carZ,
  carRotY,
  collectibles,
  speedTrap,
  speedTraps,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mapMode, setMapMode] = useState<'map' | 'radar'>('map');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const isRadar = mapMode === 'radar';
    const worldRadius = isRadar ? 250 : 5200; // 250m close radar or 5200m full 10km highway
    const scale = size / (worldRadius * 2);

    // Transform world coords (x, z) to canvas coords
    const toMapX = (wx: number) => {
      if (isRadar) {
        return size / 2 + (wx - carX) * scale;
      }
      return size / 2 + wx * scale;
    };

    const toMapY = (wz: number) => {
      if (isRadar) {
        return size / 2 + (wz - carZ) * scale;
      }
      return size / 2 + wz * scale;
    };

    // Clear
    ctx.clearRect(0, 0, size, size);

    // Background island / ocean corridor
    ctx.fillStyle = '#060b18';
    ctx.beginPath();
    ctx.roundRect(4, 4, size - 8, size - 8, 12);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // City District Blocks Flanking the Highway on Left and Right
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    const cL_X = toMapX(-90);
    const cR_X = toMapX(30);
    const bW = 60 * scale;
    const bH = (isRadar ? 500 : 10000) * scale;
    const startY = toMapY(isRadar ? carZ - 250 : -5000);
    ctx.fillRect(cL_X, startY, bW, bH);
    ctx.fillRect(cR_X, startY, bW, bH);

    // The Single Long Long Road: Main 10KM Highway Strip
    ctx.fillStyle = '#0f172a';
    const rW = Math.max(3.5, 34 * scale);
    const rX = toMapX(0) - rW / 2;
    const rY = toMapY(-5000);
    const rH = 10000 * scale;
    ctx.fillRect(rX, rY, rW, rH);

    // Glowing Cyan Road Shoulder Borders
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1;
    ctx.strokeRect(rX, rY, rW, rH);

    // Center Yellow Highway Line
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(toMapX(0), toMapY(-5000));
    ctx.lineTo(toMapX(0), toMapY(5000));
    ctx.stroke();

    // Milestone Distance Markings on Full Map
    if (!isRadar) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '7px monospace';
      const markers = [
        { z: 0, label: '0M' },
        { z: 1000, label: '1K' },
        { z: 2000, label: '2K' },
        { z: 3000, label: '3K' },
        { z: 4000, label: '4K' },
        { z: 4800, label: '5K' },
      ];
      markers.forEach((m) => {
        const my = toMapY(m.z);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.beginPath();
        ctx.moveTo(rX - 3, my);
        ctx.lineTo(rX + rW + 3, my);
        ctx.stroke();
        ctx.fillText(m.label, rX + rW + 5, my + 2);
      });
    }

    // Scattered Speed Trap Radar Icons (Camera / Lightning markers)
    const trapsToDraw = speedTraps && speedTraps.length > 0 ? speedTraps : speedTrap ? [speedTrap] : [];
    trapsToDraw.forEach((st) => {
      const sx = toMapX(st.x);
      const sy = toMapY(st.z);

      // Radar glow halo
      ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
      ctx.beginPath();
      ctx.arc(sx, sy, 5, 0, Math.PI * 2);
      ctx.fill();

      // Red core dot
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fill();

      // Center bright pin
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(sx, sy, 1.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Collectibles (Golden dots)
    collectibles.forEach((c) => {
      if (!c.collected) {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(toMapX(c.x), toMapY(c.z), 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Player Supercar (Glowing Arrow)
    const px = toMapX(carX);
    const py = toMapY(carZ);

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(carRotY);

    // Glow halo
    ctx.fillStyle = 'rgba(234, 179, 8, 0.4)';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();

    // Directional chevron
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.moveTo(0, 6); // front
    ctx.lineTo(-4, -4);
    ctx.lineTo(0, -2);
    ctx.lineTo(4, -4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }, [carX, carZ, carRotY, collectibles, speedTrap, speedTraps, mapMode]);

  return (
    <div className="relative p-1.5 bg-black/75 backdrop-blur-md rounded-xl border border-white/10 shadow-2xl">
      <div className="flex items-center justify-between px-1.5 pb-1 text-[10px] font-medium tracking-wider text-slate-400">
        <span className="font-display uppercase text-amber-400">
          {mapMode === 'map' ? '10KM HIGHWAY' : 'LOCAL RADAR'}
        </span>
        <button
          onClick={() => setMapMode((m) => (m === 'map' ? 'radar' : 'map'))}
          className="text-[9px] font-mono text-cyan-400 hover:text-cyan-300 px-1.5 py-0.5 bg-white/10 rounded cursor-pointer transition-colors"
          title="Toggle between 10KM Highway Map and Close Radar"
        >
          {mapMode === 'map' ? 'RADAR' : 'MAP'}
        </button>
      </div>
      <canvas
        ref={canvasRef}
        width={130}
        height={130}
        className="rounded-lg block"
      />
    </div>
  );
};
