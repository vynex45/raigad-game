import { LANDMARKS } from '../game/landmarks';
import { getStrings } from '../game/localization';
import { getBearingDeg } from '../game/terrain';
import type { LandmarkId, Language } from '../game/types';

interface CompassProps {
  headingDeg: number;
  playerX: number;
  playerZ: number;
  discoveredIds: LandmarkId[];
  nextLandmarkId?: LandmarkId | null;
  language: Language;
}

export function Compass({
  headingDeg,
  playerX,
  playerZ,
  discoveredIds,
  nextLandmarkId = null,
  language,
}: CompassProps) {
  const s = getStrings(language);
  const discovered = new Set(discoveredIds);

  const cardinals = [
    { deg: 0, label: s.compassN },
    { deg: 90, label: s.compassE },
    { deg: 180, label: s.compassS },
    { deg: 270, label: s.compassW },
  ];

  const halfFov = 70; // Visible compass arc degrees each side
  const signedDelta = (target: number) => {
    let d = ((target - headingDeg + 540) % 360) - 180;
    if (d < -180) d += 360;
    return d;
  };

  return (
    <div
      className="relative w-72 sm:w-96 h-12 overflow-hidden select-none"
      aria-label="Compass"
    >
      {/* Subtle horizontal hairline track */}
      <div className="absolute inset-x-0 top-5 h-px bg-[#f2ede4]/30" />
      <div className="absolute left-1/2 top-0.5 -translate-x-1/2 w-[2px] h-3.5 bg-[#eb8238]" />

      {/* Cardinal direction labels cleanly above track */}
      {cardinals.map((c) => {
        const delta = signedDelta(c.deg);
        if (Math.abs(delta) > halfFov) return null;
        const pct = 50 + (delta / halfFov) * 48;
        return (
          <span
            key={c.deg}
            className="absolute top-0 -translate-x-1/2 text-xs font-semibold tracking-wider text-[#f2ede4]"
            style={{
              left: `${pct}%`,
              textShadow: '0 1px 4px rgba(0,0,0,0.95)',
            }}
          >
            {c.label}
          </span>
        );
      })}

      {/* Landmark directional ticks right on track */}
      {LANDMARKS.map((lm) => {
        const bearing = getBearingDeg(playerX, playerZ, lm.x, lm.z);
        const delta = signedDelta(bearing);
        if (Math.abs(delta) > halfFov) return null;
        const dist = Math.hypot(lm.x - playerX, lm.z - playerZ);
        const isNext = lm.id === nextLandmarkId;
        if (!isNext && dist > 110) return null;
        const pct = 50 + (delta / halfFov) * 48;
        const isDone = discovered.has(lm.id);
        return (
          <div
            key={lm.id}
            className={`absolute -translate-x-1/2 flex flex-col items-center ${
              isNext ? 'top-[15px] z-10' : 'top-[17px]'
            }`}
            style={{ left: `${pct}%` }}
            title={lm.name[language]}
          >
            <div
              className={isNext ? 'w-2.5 h-2.5 rotate-45' : 'w-1.5 h-1.5 rotate-45'}
              style={{
                backgroundColor: isDone ? '#8bbf72' : isNext ? '#ffd275' : '#d47d3b',
                boxShadow: isNext
                  ? '0 0 0 1.5px #f2ede4, 0 0 8px rgba(255,210,117,0.85)'
                  : '0 0 0 1px rgba(0,0,0,0.75)',
              }}
            />
          </div>
        );
      })}

      {/* Clean heading degree readout below track */}
      <div
        className="absolute bottom-0.5 left-1/2 -translate-x-1/2 text-[10px] tabular-nums text-[#d4c4a8]"
        style={{ textShadow: '0 1px 4px rgba(0,0,0,0.95)' }}
      >
        {String(Math.round(headingDeg)).padStart(3, '0')}°
      </div>
    </div>
  );
}
