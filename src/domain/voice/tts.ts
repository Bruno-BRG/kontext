/**
 * Browser Web Speech API TTS with a small control layer.
 * Cloud TTS can later implement the same interface.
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
  isSupported: boolean;
};

export function createBrowserTts(): TtsController {
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;

  return {
    isSupported: supported,
    getVoices() {
      if (!supported) return [];
      return window.speechSynthesis.getVoices();
    },
    stop() {
      if (supported) window.speechSynthesis.cancel();
    },
    speak(options) {
      if (!supported) return Promise.reject(new Error("Speech synthesis not supported"));
      return new Promise((resolve, reject) => {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(options.text);
        utterance.lang = options.lang ?? "de-DE";
        utterance.rate = options.rate ?? 0.95;
        utterance.pitch = options.pitch ?? 1;
        if (options.voiceURI) {
          const voice = window.speechSynthesis
            .getVoices()
            .find((v) => v.voiceURI === options.voiceURI);
          if (voice) utterance.voice = voice;
        } else {
          const german = window.speechSynthesis
            .getVoices()
            .find((v) => v.lang.toLowerCase().startsWith("de"));
          if (german) utterance.voice = german;
        }
        utterance.onend = () => resolve();
        utterance.onerror = (event) => reject(event.error);
        window.speechSynthesis.speak(utterance);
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
