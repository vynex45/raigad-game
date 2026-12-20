import { useState } from 'react';
import { Award, Compass as CompassIcon, X } from 'lucide-react';
import { ACHIEVEMENTS, LANDMARKS } from '../game/landmarks';
import { getStrings } from '../game/localization';
import { getCompletionPercent } from '../game/progression';
import { formatCoords } from '../game/terrain';
import type { LandmarkData, LandmarkId, Language } from '../game/types';

interface ArchiveModalProps {
  language: Language;
  discoveredIds: LandmarkId[];
  unlockedAchievements: string[];
  canTravel: boolean;
  onVisitLandmark: (lm: LandmarkData) => void;
  onClose: () => void;
}

type FilterKey = 'all' | LandmarkData['category'];

export function ArchiveModal({
  language,
  discoveredIds,
  unlockedAchievements,
  canTravel,
  onVisitLandmark,
  onClose,
}: ArchiveModalProps) {
  const s = getStrings(language);
  const [tab, setTab] = useState<'landmarks' | 'achievements'>('landmarks');
  const [category, setCategory] = useState<FilterKey>('all');
  const discoveredSet = new Set(discoveredIds);
  const achSet = new Set(unlockedAchievements);
  const completion = getCompletionPercent(discoveredIds);

  const filtered =
    category === 'all' ? LANDMARKS : LANDMARKS.filter((l) => l.category === category);

  const categories: { key: FilterKey; label: string }[] = [
    { key: 'all', label: s.allCategories },
    { key: 'gate', label: s.categoryGate },
    { key: 'royal', label: s.categoryRoyal },
    { key: 'sacred', label: s.categorySacred },
    { key: 'water', label: s.categoryWater },
    { key: 'bastion', label: s.categoryBastion },
    { key: 'market', label: s.categoryMarket },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 pointer-events-auto"
      style={{ backgroundColor: 'rgba(10, 11, 14, 0.8)' }}
      role="dialog"
      aria-modal="true"
      aria-label={s.historicalArchive}
    >
      <div
        className="w-full max-w-4xl max-h-[86vh] flex flex-col border border-[#c99d4a]/40 shadow-2xl overflow-hidden"
        style={{ backgroundColor: '#15171c' }}
      >
        <div className="h-[2px] w-full bg-[#c99d4a] shrink-0" />

        {/* Header */}
        <div className="p-6 pb-4 flex items-start justify-between gap-4 border-b border-[#f2ede4]/12 shrink-0">
          <div className="space-y-1">
            <h2 className="font-display-auto text-2xl sm:text-3xl font-semibold text-[#f2ede4]">
              {s.historicalArchive}
            </h2>
            <p className="text-sm text-[#d4c4a8]">
              {s.archiveSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={s.close}
            className="w-10 h-10 flex items-center justify-center border border-[#f2ede4]/20 text-[#f2ede4] hover:border-[#c99d4a] hover:text-[#eb8238] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs & completion summary */}
        <div className="px-6 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-[#f2ede4]/10 shrink-0">
          <div className="inline-flex border border-[#f2ede4]/15">
            <button
              type="button"
              onClick={() => setTab('landmarks')}
              className={`px-4 py-1.5 text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
                tab === 'landmarks'
                  ? 'bg-[#c99d4a] text-[#0d0e11]'
                  : 'text-[#d4c4a8] hover:text-[#f2ede4]'
              }`}
            >
              {s.landmarks} ({discoveredIds.length}/{LANDMARKS.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('achievements')}
              className={`px-4 py-1.5 text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
                tab === 'achievements'
                  ? 'bg-[#c99d4a] text-[#0d0e11]'
                  : 'text-[#d4c4a8] hover:text-[#f2ede4]'
              }`}
            >
              {s.achievements} ({unlockedAchievements.length}/{ACHIEVEMENTS.length})
            </button>
          </div>

          <div className="text-xs text-[#d4c4a8] tabular-nums">
            {completion}% {s.discovered}
          </div>
        </div>

        {tab === 'landmarks' && (
          <div className="px-6 py-2.5 flex flex-wrap items-center gap-1.5 border-b border-[#f2ede4]/8 shrink-0">
            {categories.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setCategory(c.key)}
                className={`px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  category === c.key
                    ? 'bg-[#d96b27] text-[#f2ede4]'
                    : 'text-[#d4c4a8] hover:text-[#f2ede4]'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto p-6 raigad-scroll space-y-4">
          {tab === 'landmarks' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((lm) => {
                const isDone = discoveredSet.has(lm.id);
                return (
                  <article
                    key={lm.id}
                    className="p-4 border border-[#f2ede4]/12 flex flex-col justify-between gap-3"
                    style={{ backgroundColor: isDone ? '#1b1e25' : '#121419' }}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#d4c4a8]/80 tabular-nums">
                        <span>
                          {String(lm.order).padStart(2, '0')} · {lm.elevationMeters}{s.metersShort}
                        </span>
                        <span className={isDone ? 'text-[#8bbf72]' : 'text-[#d4c4a8]/60'}>
                          {isDone ? s.discovered : s.undiscovered}
                        </span>
                      </div>
                      <h3 className="font-display-auto text-lg font-semibold text-[#f2ede4]">
                        {lm.name[language]}
                      </h3>
                      <p className="text-[11px] text-[#c99d4a] tabular-nums">
                        {formatCoords(lm.lat, lm.lng)}
                      </p>
                      <p className="text-xs text-[#eb8238]">{lm.subtitle[language]}</p>
                      <p className="text-xs leading-relaxed text-[#f2ede4]/80 line-clamp-3">
                        {lm.description[language]}
                      </p>
                    </div>

                    {canTravel && (
                      <div className="pt-2 border-t border-[#f2ede4]/10 flex justify-end">
                        <button
                          type="button"
                          onClick={() => onVisitLandmark(lm)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#f2ede4] border border-[#c99d4a]/50 hover:bg-[#c99d4a] hover:text-[#0d0e11] transition-colors cursor-pointer"
                        >
                          <CompassIcon className="w-3.5 h-3.5" />
                          {s.visit}
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              {ACHIEVEMENTS.map((ach) => {
                const isOpen = achSet.has(ach.id);
                const doneCount = ach.requiredLandmarks.filter((id) => discoveredSet.has(id)).length;
                return (
                  <div
                    key={ach.id}
                    className="p-4 border border-[#f2ede4]/12 flex items-start justify-between gap-4"
                    style={{ backgroundColor: isOpen ? '#1c1f26' : '#121419' }}
                  >
                    <div className="flex items-start gap-3">
                      <Award
                        className="w-5 h-5 mt-0.5 shrink-0"
                        style={{ color: isOpen ? '#c99d4a' : '#555860' }}
                      />
                      <div className="space-y-1">
                        <h3 className="text-base font-semibold text-[#f2ede4]">
                          {ach.title[language]}
                        </h3>
                        <p className="text-xs text-[#d4c4a8]">{ach.description[language]}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 tabular-nums space-y-0.5">
                      <div className={`text-xs font-medium ${isOpen ? 'text-[#8bbf72]' : 'text-[#d4c4a8]/60'}`}>
                        {isOpen ? s.unlocked : s.locked}
                      </div>
                      <div className="text-xs text-[#d4c4a8]/70">
                        {doneCount}/{ach.requiredLandmarks.length}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
