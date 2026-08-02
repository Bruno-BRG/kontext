/**
 * Browser Web Speech API TTS with smarter German voice selection.
 * Prefers neural / online voices and avoids robotic desktop defaults.
 */

export type TtsOptions = {
  text: string;
  lang?: string;
  rate?: number;
  pitch?: number;
  voiceURI?: string;
};

export type TtsController = {
  speak: (options: TtsOptions) => Promise<void>;
  stop: () => void;
  getVoices: () => SpeechSynthesisVoice[];
  getGermanVoices: () => SpeechSynthesisVoice[];
  pickBestGermanVoice: (preferredURI?: string | null) => SpeechSynthesisVoice | null;
  isSupported: boolean;
};

const VOICE_PREF_KEY = "kontext.tts.voiceURI";

export function getStoredVoiceURI(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(VOICE_PREF_KEY);
}

export function storeVoiceURI(voiceURI: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(VOICE_PREF_KEY, voiceURI);
}

function scoreGermanVoice(voice: SpeechSynthesisVoice): number {
  const name = `${voice.name} ${voice.voiceURI}`.toLowerCase();
  let score = 0;

  if (!voice.lang.toLowerCase().startsWith("de")) return -1000;

  // Prefer neural / online / natural sounding voices
  if (/neural|natural|online|premium|enhanced|wavenet|studio/.test(name)) score += 40;
  if (/google/.test(name)) score += 35;
  if (/microsoft.*(katja|hedda|conrad|seraphina|stefan|amira)/.test(name)) score += 30;
  if (/katja|hedda|conrad|seraphina|anna|petra|markus/.test(name)) score += 20;
  if (voice.localService === false) score += 15; // cloud/online voices often sound better
  if (/de-de|de_de|german/.test(name)) score += 8;

  // Penalize robotic / generic desktop voices
  if (/desktop|espeak|microsoft david|microsoft zira|microsoft mark|sam|whisper/.test(name)) {
    score -= 50;
  }
  if (/speech platform|temporary/.test(name)) score -= 20;

  return score;
}

export function rankGermanVoices(voices: SpeechSynthesisVoice[]) {
  return voices
    .filter((v) => v.lang.toLowerCase().startsWith("de"))
    .map((voice) => ({ voice, score: scoreGermanVoice(voice) }))
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.voice);
}

export function createBrowserTts(): TtsController {
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;

  const getVoices = () => (supported ? window.speechSynthesis.getVoices() : []);
  const getGermanVoices = () => rankGermanVoices(getVoices());

  const pickBestGermanVoice = (preferredURI?: string | null) => {
    const german = getGermanVoices();
    if (!german.length) return null;
    if (preferredURI) {
      const preferred = german.find((v) => v.voiceURI === preferredURI);
      if (preferred) return preferred;
    }
    return german[0] ?? null;
  };

  return {
    isSupported: supported,
    getVoices,
    getGermanVoices,
    pickBestGermanVoice,
    stop() {
      if (supported) window.speechSynthesis.cancel();
    },
    speak(options) {
      if (!supported) return Promise.reject(new Error("Speech synthesis not supported"));
      return new Promise((resolve, reject) => {
        // Chrome sometimes needs a tiny delay after cancel to avoid clipped audio.
        window.speechSynthesis.cancel();

        const speakNow = () => {
          const utterance = new SpeechSynthesisUtterance(options.text);
          utterance.lang = options.lang ?? "de-DE";
          // Slightly slower + softer pitch reads more naturally for learners.
          utterance.rate = options.rate ?? 0.88;
          utterance.pitch = options.pitch ?? 1.02;

          const preferred = options.voiceURI ?? getStoredVoiceURI();
          const voice = pickBestGermanVoice(preferred);
          if (voice) {
            utterance.voice = voice;
            utterance.lang = voice.lang || utterance.lang;
          }

          utterance.onend = () => resolve();
          utterance.onerror = (event) => reject(event.error ?? new Error("TTS error"));
          window.speechSynthesis.speak(utterance);
        };

        window.setTimeout(speakNow, 40);
      });
    },
  };
}

/** Extract only German segments marked as <de>...</de> or fallback to full text. */
export function extractGermanForTts(promptHtml: string, mode: "german-only" | "full") {
  if (mode === "full") {
    return promptHtml.replace(/<\/?de>/g, "");
  }
  const matches = [...promptHtml.matchAll(/<de>(.*?)<\/de>/gi)].map((m) => m[1]);
  return matches.length ? matches.join(". ") : promptHtml.replace(/<\/?de>/g, "");
}
