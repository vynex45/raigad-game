import { X } from 'lucide-react';
import { formatTimeClock, getStrings, getTimePeriodLabel } from '../game/localization';
import type { GameSettings, WeatherMode } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  onChange,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const s = getStrings(settings.language);
  const weatherOptions: { mode: WeatherMode; label: string }[] = [
    { mode: 'clear', label: s.weatherClear },
    { mode: 'mist', label: s.weatherMist },
    { mode: 'monsoon', label: s.weatherMonsoon },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 pointer-events-auto"
      style={{ backgroundColor: 'rgba(10, 11, 14, 0.8)' }}
      role="dialog"
      aria-modal="true"
      aria-label={s.settings}
    >
      <div
        className="w-full max-w-lg border border-[#c99d4a]/40 shadow-2xl overflow-hidden"
        style={{ backgroundColor: '#15171c' }}
      >
        <div className="h-[2px] w-full bg-[#c99d4a]" />

        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#f2ede4]/12 pb-3">
            <h2 className="font-display-auto text-2xl font-semibold text-[#f2ede4]">
              {s.settings}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={s.close}
              className="w-9 h-9 flex items-center justify-center border border-[#f2ede4]/20 text-[#f2ede4] hover:border-[#c99d4a] hover:text-[#eb8238] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Language */}
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm text-[#f2ede4]">{s.language}</span>
            <div className="inline-flex border border-[#f2ede4]/20">
              <button
                type="button"
                onClick={() => onChange({ ...settings, language: 'en' })}
                className={`px-4 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  settings.language === 'en'
                    ? 'bg-[#c99d4a] text-[#0d0e11]'
                    : 'text-[#d4c4a8] hover:text-[#f2ede4]'
                }`}
              >
                {s.english}
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...settings, language: 'mr' })}
                className={`px-4 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  settings.language === 'mr'
                    ? 'bg-[#c99d4a] text-[#0d0e11]'
                    : 'text-[#d4c4a8] hover:text-[#f2ede4]'
                }`}
              >
                {s.marathi}
              </button>
            </div>
          </div>

          {/* Weather */}
          <div className="space-y-2">
            <span className="text-sm text-[#f2ede4] block">{s.weather}</span>
            <div className="grid grid-cols-3 border border-[#f2ede4]/20">
              {weatherOptions.map((opt) => (
                <button
                  key={opt.mode}
                  type="button"
                  onClick={() => onChange({ ...settings, weather: opt.mode })}
                  className={`py-2 px-2 text-xs font-medium cursor-pointer transition-colors ${
                    settings.weather === opt.mode
                      ? 'bg-[#d96b27] text-[#f2ede4]'
                      : 'text-[#d4c4a8] hover:text-[#f2ede4]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Graphics Quality */}
          <div className="space-y-2">
            <span className="text-sm text-[#f2ede4] block">{s.graphicsQuality}</span>
            <div className="grid grid-cols-3 border border-[#f2ede4]/20">
              {(
                [
                  { mode: 'low', label: s.qualityLow },
                  { mode: 'medium', label: s.qualityMedium },
                  { mode: 'high', label: s.qualityHigh },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.mode}
                  type="button"
                  onClick={() => onChange({ ...settings, graphicsQuality: opt.mode })}
                  className={`py-2 px-2 text-xs font-medium cursor-pointer transition-colors ${
                    settings.graphicsQuality === opt.mode
                      ? 'bg-[#c99d4a] text-[#0d0e11]'
                      : 'text-[#d4c4a8] hover:text-[#f2ede4]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Time of Day */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="time-of-day" className="text-[#f2ede4]">
                {s.timeOfDay}
              </label>
              <span className="text-xs text-[#d4c4a8] tabular-nums">
                {formatTimeClock(settings.timeOfDay)} · {getTimePeriodLabel(settings.timeOfDay, settings.language)}
              </span>
            </div>
            <input
              id="time-of-day"
              type="range"
              min={0}
              max={23.9}
              step={0.1}
              value={settings.timeOfDay}
              onChange={(e) => onChange({ ...settings, timeOfDay: Number(e.target.value) })}
              className="raigad-slider w-full"
            />
          </div>

          {/* Dynamic Day/Night Cycle */}
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm text-[#f2ede4]">{s.dynamicCycle}</span>
            <button
              type="button"
              onClick={() => onChange({ ...settings, dynamicCycle: !settings.dynamicCycle })}
              className={`px-4 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                settings.dynamicCycle
                  ? 'bg-[#c99d4a] border-[#c99d4a] text-[#0d0e11]'
                  : 'border-[#f2ede4]/25 text-[#d4c4a8] hover:text-[#f2ede4]'
              }`}
            >
              {settings.dynamicCycle ? s.on : s.off}
            </button>
          </div>

          {/* Camera Sensitivity */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="mouse-sens" className="text-[#f2ede4]">
                {s.mouseSensitivity}
              </label>
              <span className="text-xs text-[#d4c4a8] tabular-nums">
                {settings.mouseSensitivity.toFixed(1)}×
              </span>
            </div>
            <input
              id="mouse-sens"
              type="range"
              min={0.4}
              max={2.0}
              step={0.1}
              value={settings.mouseSensitivity}
              onChange={(e) => onChange({ ...settings, mouseSensitivity: Number(e.target.value) })}
              className="raigad-slider w-full"
            />
          </div>

          {/* Audio Volume */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="audio-vol" className="text-[#f2ede4]">
                {s.audioVolume}
              </label>
              <span className="text-xs text-[#d4c4a8] tabular-nums">
                {settings.muted ? '0%' : `${Math.round(settings.volume * 100)}%`}
              </span>
            </div>
            <input
              id="audio-vol"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.volume}
              onChange={(e) =>
                onChange({ ...settings, volume: Number(e.target.value), muted: false })
              }
              className="raigad-slider w-full"
            />
          </div>

          <div className="pt-4 border-t border-[#f2ede4]/12 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onResetProgress}
              className="text-xs text-[#d4c4a8]/75 hover:text-[#eb8238] underline underline-offset-4 cursor-pointer"
            >
              {s.resetProgress}
            </button>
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
