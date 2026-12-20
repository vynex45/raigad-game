import { useEffect, useRef } from 'react';
import { STEPS_ROUTE_WAYPOINTS, TREK_ROUTE_WAYPOINTS } from '../game/ascent';
import { LAKE_DEFS, LANDMARKS, PATH_SEGMENTS } from '../game/landmarks';
import { MINIMAP_BOUNDS, isWalkable, worldToMinimap } from '../game/terrain';
import type { LandmarkId } from '../game/types';

interface MinimapProps {
  playerX: number;
  playerZ: number;
  cameraYaw: number;
  discoveredIds: LandmarkId[];
  nextLandmarkId?: LandmarkId | null;
}

export function Minimap({
  playerX,
  playerZ,
  cameraYaw,
  discoveredIds,
  nextLandmarkId = null,
}: MinimapProps) {
  const terrainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const discoveredSet = new Set(discoveredIds);

  // Pre-render real Raigad Fort plateau silhouette, all 3 lakes & pathways once
  useEffect(() => {
    const canvas = terrainCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 148;
    ctx.clearRect(0, 0, size, size);

    ctx.fillStyle = 'rgba(13, 14, 17, 0.9)';
    ctx.fillRect(0, 0, size, size);

    const spanX = MINIMAP_BOUNDS.maxX - MINIMAP_BOUNDS.minX;
    const spanZ = MINIMAP_BOUNDS.maxZ - MINIMAP_BOUNDS.minZ;

    // Sample plateau walkability contour & lakes
    for (let py = 0; py < size; py += 2) {
      for (let px = 0; px < size; px += 2) {
        const wx = MINIMAP_BOUNDS.minX + (px / size) * spanX;
        const wz = MINIMAP_BOUNDS.minZ + (py / size) * spanZ;
        let inLake = false;
        for (let i = 0; i < LAKE_DEFS.length; i++) {
          const lake = LAKE_DEFS[i];
          const dx = (wx - lake.x) / lake.walkableBlockRx;
          const dz = (wz - lake.z) / lake.walkableBlockRz;
          const d = lake.shape === 'rect' ? Math.max(Math.abs(dx), Math.abs(dz)) : Math.hypot(dx, dz);
          if (d < 0.95) {
            inLake = true;
            break;
          }
        }
        if (inLake) {
          ctx.fillStyle = 'rgba(46, 128, 138, 0.9)';
          ctx.fillRect(px, py, 2, 2);
        } else if (isWalkable(wx, wz)) {
          ctx.fillStyle = 'rgba(72, 82, 62, 0.68)';
          ctx.fillRect(px, py, 2, 2);
        }
      }
    }

    // Draw Raigad Village Road Touch (East–West valley base road at z=158)
    const roadA = worldToMinimap(-56, 158);
    const roadB = worldToMinimap(16, 158);
    ctx.strokeStyle = 'rgba(232, 223, 208, 0.72)';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(roadA.u * size, roadA.v * size);
    ctx.lineTo(roadB.u * size, roadB.v * size);
    ctx.stroke();

    // Draw stone exploration pathways
    ctx.strokeStyle = 'rgba(212, 196, 168, 0.52)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (const seg of PATH_SEGMENTS) {
      const a = worldToMinimap(seg.ax, seg.az);
      const b = worldToMinimap(seg.bx, seg.bz);
      ctx.beginPath();
      ctx.moveTo(a.u * size, a.v * size);
      ctx.lineTo(b.u * size, b.v * size);
      ctx.stroke();
    }

    // Highlight Stone Steps route (solid gold) from Raigad Village to Maha Darwaja
    ctx.strokeStyle = 'rgba(255, 210, 117, 0.92)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    STEPS_ROUTE_WAYPOINTS.forEach((pt, idx) => {
      const uv = worldToMinimap(pt.x, pt.z);
      if (idx === 0) ctx.moveTo(uv.u * size, uv.v * size);
      else ctx.lineTo(uv.u * size, uv.v * size);
    });
    ctx.stroke();

    // Highlight Trekking Trail route (dashed terracotta-orange) from Raigad Village fork to Maha Darwaja
    ctx.save();
    ctx.strokeStyle = 'rgba(235, 130, 56, 0.95)';
    ctx.lineWidth = 1.9;
    ctx.setLineDash([3, 2.5]);
    ctx.beginPath();
    TREK_ROUTE_WAYPOINTS.forEach((pt, idx) => {
      const uv = worldToMinimap(pt.x, pt.z);
      if (idx === 0) ctx.moveTo(uv.u * size, uv.v * size);
      else ctx.lineTo(uv.u * size, uv.v * size);
    });
    ctx.stroke();
    ctx.restore();
  }, []);

  const pPos = worldToMinimap(playerX, playerZ);
  const arrowDeg = (-cameraYaw * 180) / Math.PI;

  return (
    <div
      className="relative w-[148px] h-[148px] rounded-full overflow-hidden border border-[#c99d4a]/45 shadow-lg"
      style={{ backgroundColor: 'rgba(13,14,17,0.86)' }}
      aria-label="Fort minimap"
    >
      <canvas ref={terrainCanvasRef} width={148} height={148} className="block w-full h-full" />

      {/* Landmark markers */}
      {LANDMARKS.map((lm) => {
        const uv = worldToMinimap(lm.x, lm.z);
        const done = discoveredSet.has(lm.id);
        const isNext = !done && lm.id === nextLandmarkId;
        return (
          <div
            key={lm.id}
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${
              isNext ? 'w-3 h-3 z-10' : 'w-2 h-2'
            }`}
            style={{
              left: `${uv.u * 100}%`,
              top: `${uv.v * 100}%`,
              backgroundColor: done ? '#8bbf72' : isNext ? '#ffd275' : '#d47d3b',
              boxShadow: isNext
                ? '0 0 0 1.5px #f2ede4, 0 0 6px rgba(255,210,117,0.9)'
                : '0 0 0 1px rgba(13,14,17,0.9)',
            }}
          />
        );
      })}

      {/* Player directional arrow */}
      <div
        className="absolute w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        style={{
          left: `${pPos.u * 100}%`,
          top: `${pPos.v * 100}%`,
          transform: `translate(-50%, -50%) rotate(${arrowDeg}deg)`,
        }}
      >
        <svg viewBox="0 0 16 16" fill="none" className="w-full h-full">
          <path d="M8 1.5L13 13.5L8 10.5L3 13.5L8 1.5Z" fill="#f2ede4" stroke="#0d0e11" strokeWidth="1.2" />
        </svg>
      </div>
    </div>
  );
}
