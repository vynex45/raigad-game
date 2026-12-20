import type { LandmarkData, Language } from '../game/types';

export function buildNarrationText(landmark: LandmarkData, language: Language): string {
  return `${landmark.name[language]}. ${landmark.subtitle[language]}. ${landmark.description[language]}`;
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

class NarrationController {
  private active = false;

  speak(
    text: string,
    language: Language,
    onStateChange?: (speaking: boolean) => void,
  ): boolean {
    if (!isSpeechSupported()) return false;
    this.stop();

    try {
      const synth = window.speechSynthesis;
      const utt = new SpeechSynthesisUtterance(text);
      const targetLang = language === 'mr' ? 'mr-IN' : 'en-IN';
      utt.lang = targetLang;
      utt.rate = language === 'mr' ? 0.92 : 0.96;
      utt.pitch = 1.0;

      const voices = synth.getVoices();
      const match =
        voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(language === 'mr' ? 'mr' : 'en-in')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(language === 'mr' ? 'hi' : 'en'));
      if (match) {
        utt.voice = match;
      }

      utt.onstart = () => {
        this.active = true;
        onStateChange?.(true);
      };
      utt.onend = () => {
        this.active = false;
        onStateChange?.(false);
      };
      utt.onerror = () => {
        this.active = false;
        onStateChange?.(false);
      };

      synth.speak(utt);
      this.active = true;
      onStateChange?.(true);
      return true;
    } catch {
      this.active = false;
      onStateChange?.(false);
      return false;
    }
  }

  stop(): void {
    if (!isSpeechSupported()) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
    this.active = false;
  }

  isSpeaking(): boolean {
    return this.active;
  }
}

export const narration = new NarrationController();
