import { useEffect } from 'react';
import { Footprints, Mountain, X } from 'lucide-react';
import {
  ASCENT_ROUTES,
  STEPS_ROUTE_WAYPOINTS,
  TREK_ROUTE_WAYPOINTS,
  computeAscentProgress,
  type RouteWaypoint,
} from '../game/ascent';
import { getStrings } from '../game/localization';
import type { AscentRouteId, Language } from '../game/types';

interface RouteAnalysisModalProps {
  language: Language;
  activeRoute: AscentRouteId;
  playerX: number;
  playerZ: number;
  onSelectRoute: (routeId: AscentRouteId) => void;
  onStartRoute: (routeId: AscentRouteId) => void;
  onClose: () => void;
}

function buildProfilePath(pts: RouteWaypoint[], maxDist: number): string {
  const minElev = 340;
  const maxElev = 765;
  return pts
    .map((p, i) => {
      const x = 36 + (p.distM / maxDist) * 568;
      const y = 122 - ((p.elevM - minElev) / (maxElev - minElev)) * 96;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export function RouteAnalysisModal({
  language,
  activeRoute,
  playerX,
  playerZ,
  onSelectRoute,
  onStartRoute,
  onClose,
}: RouteAnalysisModalProps) {
  const s = getStrings(language);
  const route = ASCENT_ROUTES[activeRoute];
  const altRoute = ASCENT_ROUTES[activeRoute === 'steps' ? 'trek' : 'steps'];
  const progress = computeAscentProgress(playerX, playerZ, activeRoute);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const maxDist = Math.max(
    STEPS_ROUTE_WAYPOINTS[STEPS_ROUTE_WAYPOINTS.length - 1].distM,
    TREK_ROUTE_WAYPOINTS[TREK_ROUTE_WAYPOINTS.length - 1].distM,
  );
  const stepsPath = buildProfilePath(STEPS_ROUTE_WAYPOINTS, maxDist);
  const trekPath = buildProfilePath(TREK_ROUTE_WAYPOINTS, maxDist);

  const playerPlotX = 36 + (progress.distanceM / maxDist) * 568;
  const playerPlotY = 122 - ((progress.elevationM - 340) / (765 - 340)) * 96;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 pointer-events-auto"
      style={{ backgroundColor: 'rgba(10, 11, 14, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-label={s.routeAnalysis}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] flex flex-col border border-[#c99d4a]/45 shadow-2xl overflow-hidden"
        style={{ backgroundColor: '#15171c' }}
      >
        <div className="h-[2px] w-full bg-[#c99d4a]" />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-3.5 border-b border-[#f2ede4]/12 shrink-0">
          <div className="space-y-0.5">
            <h2 className="font-display-auto text-xl sm:text-2xl font-semibold text-[#f2ede4] tracking-wide">
              {s.routeAnalysis}
            </h2>
            <p className="text-xs text-[#d4c4a8]">
              {route.startPoint[language]} → {route.endPoint[language]}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={s.close}
            className="w-9 h-9 flex items-center justify-center border border-[#f2ede4]/20 text-[#f2ede4] hover:border-[#c99d4a] hover:text-[#eb8238] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto raigad-scroll px-6 py-4 space-y-4">
          {/* Two-route selector cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(['steps', 'trek'] as AscentRouteId[]).map((id) => {
              const r = ASCENT_ROUTES[id];
              const selected = activeRoute === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectRoute(id)}
                  className={`text-left px-4 py-3 border transition-colors cursor-pointer space-y-1.5 ${
                    selected
                      ? 'border-[#c99d4a] bg-[#c99d4a]/12'
                      : 'border-[#f2ede4]/16 hover:border-[#c99d4a]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[#f2ede4] font-semibold text-sm">
                      {id === 'steps' ? (
                        <Footprints className="w-4 h-4 text-[#ffd275]" />
                      ) : (
                        <Mountain className="w-4 h-4 text-[#eb8238]" />
                      )}
                      <span>{r.name[language]}</span>
                    </div>
                    <span className="text-[11px] tabular-nums text-[#d4c4a8]">
                      {id === 'steps'
                        ? `${r.totalSteps.toLocaleString()} ${language === 'mr' ? 'पायऱ्या' : 'steps'}`
                        : `${r.totalDistanceM.toLocaleString()}${s.metersShort}`}
                    </span>
                  </div>
                  <p className="text-xs text-[#d4c4a8]/90 leading-snug">
                    {r.subtitle[language]}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Key metrics strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-y border-[#f2ede4]/12 py-3">
            <div>
              <div className="text-[11px] text-[#d4c4a8]/75">{s.distanceLabel}</div>
              <div className="text-base sm:text-lg font-semibold text-[#f2ede4] tabular-nums">
                {route.totalDistanceM.toLocaleString()}{s.metersShort}
                <span className="text-[11px] font-normal text-[#d4c4a8]/65 ml-1.5">
                  ({altRoute.totalDistanceM.toLocaleString()}{s.metersShort})
                </span>
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#d4c4a8]/75">{s.elevGainLabel}</div>
              <div className="text-base sm:text-lg font-semibold text-[#f2ede4] tabular-nums">
                +{route.elevationGainM}{s.metersShort}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#d4c4a8]/75">{s.avgGradeLabel}</div>
              <div className="text-base sm:text-lg font-semibold text-[#f2ede4] tabular-nums">
                {route.avgGradePct}% <span className="text-[11px] font-normal text-[#d4c4a8]/65">/ max {route.maxGradePct}%</span>
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#d4c4a8]/75">{s.estTimeLabel}</div>
              <div className="text-base sm:text-lg font-semibold text-[#f2ede4] tabular-nums">
                {route.estMinutesMin}–{route.estMinutesMax} {s.minutesShort}
              </div>
            </div>
          </div>

          {/* Elevation Profile Chart comparing both routes */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#c99d4a] font-semibold tracking-wider">
                {s.elevationProfileHeading}
              </span>
              <div className="flex items-center gap-4 text-[11px] text-[#d4c4a8]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-4 h-[2px] bg-[#ffd275]" />
                  {s.stepsRouteLabel}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-4 h-[2px] border-b-2 border-dashed border-[#eb8238]" />
                  {s.trekRouteLabel}
                </span>
              </div>
            </div>

            <div className="border border-[#f2ede4]/14 bg-[#101216] px-3 py-2">
              <svg viewBox="0 0 640 144" className="w-full max-h-[138px] block" role="img" aria-label={s.elevationProfileHeading}>
                {/* Grid hairlines */}
                {[350, 450, 600, 750].map((elev) => {
                  const y = 122 - ((elev - 340) / (765 - 340)) * 96;
                  return (
                    <g key={elev}>
                      <line x1="36" x2="604" y1={y} y2={y} stroke="rgba(242,237,228,0.08)" strokeDasharray="3 4" />
                      <text x="4" y={y + 3} fill="rgba(212,196,168,0.65)" fontSize="9">
                        {elev}m
                      </text>
                    </g>
                  );
                })}

                {/* Distance labels */}
                {[0, 350, 700, 1050, 1380].map((d) => {
                  const x = 36 + (d / maxDist) * 568;
                  return (
                    <text key={d} x={x} y="138" textAnchor="middle" fill="rgba(212,196,168,0.65)" fontSize="9">
                      {d.toLocaleString()}m
                    </text>
                  );
                })}

                {/* Trekking Trail profile */}
                <path
                  d={trekPath}
                  fill="none"
                  stroke="#eb8238"
                  strokeWidth={activeRoute === 'trek' ? 3 : 1.6}
                  strokeDasharray="6 4"
                  opacity={activeRoute === 'trek' ? 1 : 0.55}
                />

                {/* Stone Steps profile */}
                <path
                  d={stepsPath}
                  fill="none"
                  stroke="#ffd275"
                  strokeWidth={activeRoute === 'steps' ? 3 : 1.6}
                  opacity={activeRoute === 'steps' ? 1 : 0.55}
                />

                {/* Current player marker */}
                {playerZ >= 64 && (
                  <g>
                    <circle cx={playerPlotX} cy={playerPlotY} r="5" fill="#f2ede4" stroke="#0d0e11" strokeWidth="1.5" />
                  </g>
                )}
              </svg>
            </div>
          </div>

          <p className="text-xs sm:text-[13px] text-[#d4c4a8] leading-relaxed">{route.summary[language]}</p>

          {/* Stage-by-stage breakdown */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold tracking-wider text-[#c99d4a]">
              {s.stagesHeading}
            </h3>
            <div className="divide-y divide-[#f2ede4]/10 border border-[#f2ede4]/14">
              {route.stages.map((st, idx) => {
                const isCurrent = playerZ >= 68 && progress.stageIndex === idx;
                const diffLabel =
                  st.difficulty === 'easy'
                    ? s.easyLabel
                    : st.difficulty === 'moderate'
                      ? s.moderateLabel
                      : s.steepLabel;
                const diffColor =
                  st.difficulty === 'easy'
                    ? 'text-[#8bbf72]'
                    : st.difficulty === 'moderate'
                      ? 'text-[#ffd275]'
                      : 'text-[#eb8238]';

                return (
                  <div
                    key={st.id}
                    className={`px-4 py-2.5 space-y-0.5 ${isCurrent ? 'bg-[#c99d4a]/10' : ''}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-medium text-[#f2ede4]">
                        {String(idx + 1).padStart(2, '0')} · {st.title[language]}
                      </div>
                      <div className="flex items-center gap-3 text-xs tabular-nums">
                        <span className="text-[#d4c4a8]">
                          {activeRoute === 'steps'
                            ? `${s.stepLabel} ${st.startStep.toLocaleString()}–${st.endStep.toLocaleString()}`
                            : `${st.startDistM.toLocaleString()}–${st.endDistM.toLocaleString()}${s.metersShort}`}
                        </span>
                        <span className="text-[#d4c4a8]/75">
                          {st.startElevM}→{st.endElevM}{s.metersShort}
                        </span>
                        <span className={diffColor}>
                          {st.gradePct}% · {diffLabel}
                        </span>
                      </div>
                    </div>
                    <div className="text-xs text-[#d4c4a8]/80">
                      <span className="text-[#c99d4a]/90">{s.surfaceLabel}:</span> {st.surface[language]}
                    </div>
                    <p className="text-xs text-[#d4c4a8]/70 leading-snug">{st.notes[language]}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-3 border-t border-[#f2ede4]/12 flex flex-wrap items-center justify-between gap-3 shrink-0 bg-[#121419]">
          <div className="text-xs text-[#d4c4a8] tabular-nums">
            {route.difficultyLabel[language]}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium border border-[#f2ede4]/20 text-[#d4c4a8] hover:text-[#f2ede4] hover:border-[#c99d4a] transition-colors cursor-pointer"
            >
              {s.close}
            </button>
            <button
              type="button"
              onClick={() => onStartRoute(activeRoute)}
              className="px-5 py-2 text-xs font-semibold bg-[#d96b27] text-[#f2ede4] hover:bg-[#eb8238] transition-colors cursor-pointer"
            >
              {s.startAtRoadTouch} · {route.shortName[language]}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
