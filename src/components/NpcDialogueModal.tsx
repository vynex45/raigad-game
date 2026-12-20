import { Volume2, X } from 'lucide-react';
import { getStrings } from '../game/localization';
import type { NpcDef } from '../game/npcs';
import type { Language } from '../game/types';

interface NpcDialogueModalProps {
  npc: NpcDef;
  language: Language;
  onPlaySound: (cue: NpcDef['soundCue']) => void;
  onClose: () => void;
}

export function NpcDialogueModal({
  npc,
  language,
  onPlaySound,
  onClose,
}: NpcDialogueModalProps) {
  const s = getStrings(language);
  const soundLabel =
    npc.soundCue === 'bell'
      ? s.ringBellLabel
      : npc.soundCue === 'nagara'
        ? s.playNagaraLabel
        : npc.soundCue === 'tutari'
          ? s.blowTutariLabel
          : null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-4 sm:p-6 pointer-events-auto"
      style={{ backgroundColor: 'rgba(10, 11, 14, 0.72)' }}
      role="dialog"
      aria-modal="true"
      aria-label={npc.name[language]}
    >
      <div
        className="w-full max-w-xl border border-[#c99d4a]/45 shadow-2xl overflow-hidden"
        style={{ backgroundColor: '#15171c' }}
      >
        <div className="h-[2px] w-full bg-[#c99d4a]" />
        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-4 border-b border-[#f2ede4]/12 pb-3">
            <div>
              <p className="text-[11px] font-medium tracking-[0.16em] uppercase text-[#c99d4a]">
                {npc.title[language]}
              </p>
              <h2 className="font-display-auto text-2xl font-semibold text-[#f2ede4] mt-0.5">
                {npc.name[language]}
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

          <p className="text-base leading-relaxed text-[#f2ede4]">
            “{npc.greeting[language]}”
          </p>

          <p className="text-sm leading-relaxed text-[#d4c4a8] border-l-2 border-[#d96b27] pl-3.5">
            {npc.lore[language]}
          </p>

          <div className="pt-3 border-t border-[#f2ede4]/12 flex items-center justify-between gap-3 flex-wrap">
            {soundLabel ? (
              <button
                type="button"
                onClick={() => onPlaySound(npc.soundCue)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-[#d96b27] text-[#f2ede4] bg-[#d96b27]/20 hover:bg-[#d96b27] transition-colors cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                {soundLabel}
              </button>
            ) : (
              <span />
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 text-sm font-semibold bg-[#c99d4a] text-[#0d0e11] hover:bg-[#d8af5d] transition-colors cursor-pointer"
            >
              {s.close}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
