import { useState } from 'react';
import { Camera, Eye, EyeOff, X } from 'lucide-react';
import { formatTimeClock, getStrings } from '../game/localization';
import type { GameSettings, WeatherMode } from '../game/types';

interface PhotoModeOverlayProps {
  settings: GameSettings;
  fov: number;
  onChangeSettings: (next: GameSettings) => void;
  onChangeFov: (fov: number) => void;
  onCapture: () => void;
  onExit: () => void;
}

export function PhotoModeOverlay({
  settings,
  fov,
  onChangeSettings,
  onChangeFov,
  onCapture,
  onExit,
}: PhotoModeOverlayProps) {
  const [uiHidden, setUiHidden] = useState(false);
  const s = getStrings(settings.language);

  const timePresets: { label: string; hour: number; weather?: WeatherMode }[] = [
    { label: s.dawnLabel, hour: 6.75, weather: 'mist' },
    { label: s.morningLabel, hour: 9.5, weather: 'clear' },
    { label: s.duskLabel, hour: 17.75, weather: 'clear' },
    { label: s.weatherMonsoon, hour: 12.5, weather: 'monsoon' },
    { label: s.nightLabel, hour: 22.0, weather: 'clear' },
  ];

  const weathers: { id: WeatherMode; label: string }[] = [
    { id: 'clear', label: s.weatherClear },
    { id: 'mist', label: s.weatherMist },
    { id: 'monsoon', label: s.weatherMonsoon },
  ];

  if (uiHidden) {
    return (
      <div className="fixed bottom-5 right-5 z-30 pointer-events-auto">
        <button
          type="button"
          onClick={() => setUiHidden(false)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-[#c99d4a]/60 text-[#f2ede4] hover:border-[#eb8238] transition-colors cursor-pointer"
          style={{ backgroundColor: 'rgba(15, 17, 22, 0.88)' }}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>{s.showUi}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-6">
      {/* Minimal top bar */}
      <div className="flex items-center justify-between">
        <div
          className="px-3.5 py-1.5 border border-[#c99d4a]/40 text-xs font-medium text-[#f2ede4] tracking-wider tabular-nums"
          style={{ backgroundColor: 'rgba(15, 17, 22, 0.88)' }}
        >
          {s.photoMode} · {formatTimeClock(settings.timeOfDay)} · {Math.round(fov)}°
        </div>

        <button
          type="button"
          onClick={onExit}
          aria-label={s.exitPhotoMode}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium border border-[#f2ede4]/25 text-[#f2ede4] hover:border-[#c99d4a] transition-colors cursor-pointer"
          style={{ backgroundColor: 'rgba(15, 17, 22, 0.88)' }}
        >
          <X className="w-3.5 h-3.5" />
          <span>{s.exitPhotoMode}</span>
        </button>
      </div>

      {/* Bottom control dock — flat opaque surface, zero backdrop-blur */}
      <div className="flex flex-col items-center gap-2">
        <div
          className="pointer-events-auto w-full max-w-4xl border border-[#c99d4a]/40 px-4 py-3 shadow-2xl space-y-3"
          style={{ backgroundColor: 'rgba(15, 17, 22, 0.92)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Time Presets */}
            <div className="flex flex-wrap items-center gap-1">
              {timePresets.map((preset) => {
                const isActive =
                  Math.abs(settings.timeOfDay - preset.hour) < 0.6 &&
                  (!preset.weather || settings.weather === preset.weather);
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      onChangeSettings({
                        ...settings,
                        timeOfDay: preset.hour,
                        weather: preset.weather ?? settings.weather,
                        dynamicCycle: false,
                      })
                    }
                    className={`px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'border-[#c99d4a] bg-[#c99d4a] text-[#0d0e11]'
                        : 'border-[#f2ede4]/18 text-[#d4c4a8] hover:border-[#c99d4a]/60 hover:text-[#f2ede4]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Weather Quick Toggle */}
            <div className="inline-flex border border-[#f2ede4]/18">
              {weathers.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onChangeSettings({ ...settings, weather: w.id })}
                  className={`px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    settings.weather === w.id
                      ? 'bg-[#d96b27] text-[#f2ede4]'
                      : 'text-[#d4c4a8] hover:text-[#f2ede4]'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#f2ede4]/12">
            {/* Lens / FOV slider */}
            <label className="flex items-center gap-3 text-xs text-[#d4c4a8] min-w-[200px] flex-1 max-w-xs">
              <span className="whitespace-nowrap">{s.fieldOfView}</span>
              <input
                type="range"
                min={35}
                max={78}
                step={1}
                value={Math.round(fov)}
                onChange={(e) => onChangeFov(Number(e.target.value))}
                className="raigad-slider flex-1"
              />
              <span className="tabular-nums w-8 text-right text-[#f2ede4]">{Math.round(fov)}°</span>
            </label>

            {/* Capture & Hide UI */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setUiHidden(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#f2ede4]/20 text-[#d4c4a8] hover:border-[#c99d4a] hover:text-[#f2ede4] transition-colors cursor-pointer whitespace-nowrap"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>{s.hideUi}</span>
              </button>
              <button
                type="button"
                onClick={onCapture}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold bg-[#d96b27] text-[#f2ede4] hover:bg-[#eb8238] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{s.capturePhoto}</span>
              </button>
            </div>
          </div>
        </div>

        <div
          className="fixed bottom-0 inset-x-0 h-14 pointer-events-none -z-10"
          style={{ background: 'linear-gradient(to top, rgba(10,11,14,0.68), transparent)' }}
        />
        <div
          className="text-[11px] text-[#f2ede4]/92 tracking-wide"
          style={{ textShadow: '0 1px 5px rgba(0,0,0,0.95)' }}
        >
          {s.photoControlsHint}
        </div>
      </div>
    </div>
  );
}
