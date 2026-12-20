import { useEffect, useState } from 'react';
import { Square, Volume2, X } from 'lucide-react';
import type { LandmarkData, Language } from '../game/types';
import { getStrings } from '../game/localization';
import { formatCoords } from '../game/terrain';
import { buildNarrationText, isSpeechSupported, narration } from '../world/narration';

interface LandmarkModalProps {
  landmark: LandmarkData;
  language: Language;
  onClose: () => void;
}

export function LandmarkModal({ landmark, language, onClose }: LandmarkModalProps) {
  const [viewLang, setViewLang] = useState<Language>(language);
  const [speaking, setSpeaking] = useState(false);
  const [speechUnavailable, setSpeechUnavailable] = useState(false);
  const s = getStrings(viewLang);

  useEffect(() => {
    setViewLang(language);
  }, [language]);

  // Stop narration when switching language, landmark, or closing modal
  useEffect(() => {
    narration.stop();
    setSpeaking(false);
    setSpeechUnavailable(false);
    return () => {
      narration.stop();
    };
  }, [viewLang, landmark.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'e' || e.key === 'E' || e.key === 'Enter') {
        e.preventDefault();
        narration.stop();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleToggleNarration = () => {
    if (speaking) {
      narration.stop();
      setSpeaking(false);
      return;
    }
    if (!isSpeechSupported()) {
      setSpeechUnavailable(true);
      return;
    }
    const text = buildNarrationText(landmark, viewLang);
    const started = narration.speak(text, viewLang, (isActive) => {
      setSpeaking(isActive);
    });
    if (!started) {
      setSpeechUnavailable(true);
    } else {
      setSpeechUnavailable(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 pointer-events-auto"
      style={{ backgroundColor: 'rgba(10, 11, 14, 0.72)' }}
      role="dialog"
      aria-modal="true"
      aria-label={landmark.name[viewLang]}
    >
      <div
        className="relative w-full max-w-2xl border border-[#c99d4a]/40 shadow-2xl overflow-hidden"
        style={{ backgroundColor: '#15171c' }}
      >
        {/* Top brass hairline */}
        <div className="h-[2px] w-full bg-[#c99d4a]" />

        <div className="p-6 sm:p-8 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs text-[#d4c4a8] tabular-nums">
                {String(landmark.order).padStart(2, '0')} · {landmark.elevationMeters}{s.metersShort} {s.elevationLabel} · {formatCoords(landmark.lat, landmark.lng)}
              </div>
              <h2 className="font-display-auto text-2xl sm:text-3xl font-semibold text-[#f2ede4] tracking-wide">
                {landmark.name[viewLang]}
              </h2>
              <p className="text-sm text-[#eb8238]">{landmark.subtitle[viewLang]}</p>
            </div>

            <button
              type="button"
              onClick={() => {
                narration.stop();
                onClose();
              }}
              aria-label={s.close}
              className="w-10 h-10 flex items-center justify-center border border-[#f2ede4]/20 text-[#f2ede4] hover:border-[#c99d4a] hover:text-[#eb8238] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="text-xs text-[#d4c4a8]/80 border-b border-[#f2ede4]/12 pb-3">
            {landmark.period[viewLang]}
          </div>

          <p className="text-[15px] leading-relaxed text-[#f2ede4]/92 max-w-[65ch]">
            {landmark.description[viewLang]}
          </p>

          <div className="pt-2 border-t border-[#f2ede4]/12 space-y-1">
            <h3 className="text-xs font-semibold tracking-wider text-[#c99d4a]">
              {s.architectureHeading}
            </h3>
            <p className="text-sm leading-relaxed text-[#d4c4a8]">
              {landmark.architectureNote[viewLang]}
            </p>
          </div>

          {speechUnavailable && (
            <p className="text-xs text-[#d4c4a8]/80 border-l-2 border-[#c99d4a]/60 pl-3">
              {s.narrationUnavailable}
            </p>
          )}

          <div className="pt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#f2ede4]/12">
            <div className="flex flex-wrap items-center gap-3">
              {/* Instant bilingual compare switch */}
              <div className="inline-flex border border-[#f2ede4]/18">
                <button
                  type="button"
                  onClick={() => setViewLang('en')}
                  className={`px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    viewLang === 'en'
                      ? 'bg-[#c99d4a] text-[#0d0e11]'
                      : 'text-[#d4c4a8] hover:text-[#f2ede4]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setViewLang('mr')}
                  className={`px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    viewLang === 'mr'
                      ? 'bg-[#c99d4a] text-[#0d0e11]'
                      : 'text-[#d4c4a8] hover:text-[#f2ede4]'
                  }`}
                >
                  मराठी
                </button>
              </div>

              {/* Audio Narration Button */}
              <button
                type="button"
                onClick={handleToggleNarration}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                  speaking
                    ? 'border-[#eb8238] bg-[#d96b27]/20 text-[#f2ede4]'
                    : 'border-[#c99d4a]/50 text-[#d4c4a8] hover:border-[#eb8238] hover:text-[#f2ede4]'
                }`}
              >
                {speaking ? <Square className="w-3.5 h-3.5 fill-current" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{speaking ? s.stopNarration : s.listenNarration}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                narration.stop();
                onClose();
              }}
              className="px-6 py-2 text-sm font-semibold bg-[#d96b27] text-[#f2ede4] hover:bg-[#eb8238] transition-colors cursor-pointer"
            >
              {s.close}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
