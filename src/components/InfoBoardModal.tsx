import { X } from 'lucide-react';
import type { InfoBoardDef } from '../game/gameplay';
import { getStrings } from '../game/localization';
import type { Language } from '../game/types';

interface InfoBoardModalProps {
  board: InfoBoardDef;
  language: Language;
  onClose: () => void;
}

export function InfoBoardModal({ board, language, onClose }: InfoBoardModalProps) {
  const s = getStrings(language);
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 pointer-events-auto"
      style={{ backgroundColor: 'rgba(10, 11, 14, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-label={board.title[language]}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg border border-[#c99d4a]/60 p-6 sm:p-7 space-y-5 shadow-2xl"
        style={{ backgroundColor: '#15171c' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#f2ede4]/12 pb-4">
          <div className="space-y-1">
            <div className="text-[11px] font-semibold tracking-wider text-[#eb8238] uppercase">
              {s.infoBoardHeading} · {board.era[language]}
            </div>
            <h2 className="font-display-auto text-2xl font-semibold text-[#f2ede4]">
              {board.title[language]}
            </h2>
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

        <p className="text-sm leading-relaxed text-[#f2ede4]/92">
          {board.body[language]}
        </p>

        <div className="border-l-2 border-[#c99d4a] pl-4 py-1 text-xs leading-relaxed text-[#d4c4a8]">
          <div className="text-[10px] font-semibold tracking-wider uppercase text-[#ffd275] mb-1">
            {s.didYouKnowHeading}
          </div>
          {board.fact[language]}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold bg-[#d96b27] text-[#f2ede4] hover:bg-[#eb8238] transition-colors cursor-pointer"
          >
            {s.close}
          </button>
        </div>
      </div>
    </div>
  );
}
