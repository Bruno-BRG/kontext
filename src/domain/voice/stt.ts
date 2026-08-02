/**
 * Browser SpeechRecognition wrapper + simple similarity scoring.
 * Score is an estimate, not a linguistic assessment.
 */

export type SttResult = {
  transcript: string;
  confidence: number;
};

export type PronunciationScore = {
  similarity: number;
  matchedTokens: string[];
  missedTokens: string[];
  estimateNote: string;
};

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9äöüß\s]/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function scorePronunciation(expected: string, heard: string): PronunciationScore {
  const expectedTokens = normalize(expected).split(" ").filter(Boolean);
  const heardTokens = new Set(normalize(heard).split(" ").filter(Boolean));
  const matchedTokens = expectedTokens.filter((t) => heardTokens.has(t));
  const missedTokens = expectedTokens.filter((t) => !heardTokens.has(t));
  const similarity =
    expectedTokens.length === 0 ? 0 : matchedTokens.length / expectedTokens.length;

  return {
    similarity,
    matchedTokens,
    missedTokens,
    estimateNote:
      "This score is an approximate estimate based on speech recognition, not a perfect linguistic evaluation.",
  };
}

export function isSttSupported() {
  if (typeof window === "undefined") return false;
  return Boolean(
    (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
      .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition,
  );
}

export function createBrowserStt(lang = "de-DE") {
  if (!isSttSupported()) {
    throw new Error("Speech recognition is not supported in this browser");
  }

  const SR =
    (window as unknown as { SpeechRecognition: new () => SpeechRecognition }).SpeechRecognition ||
    (window as unknown as { webkitSpeechRecognition: new () => SpeechRecognition })
      .webkitSpeechRecognition;

  const recognition = new SR();
  recognition.lang = lang;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  return {
    async listen(timeoutMs = 8000): Promise<SttResult> {
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          recognition.stop();
          reject(new Error("Listening timed out"));
        }, timeoutMs);

        recognition.onresult = (event: SpeechRecognitionEvent) => {
          clearTimeout(timer);
          const result = event.results[0]?.[0];
          resolve({
            transcript: result?.transcript ?? "",
            confidence: result?.confidence ?? 0,
          });
        };
        recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
          clearTimeout(timer);
          reject(new Error(event.error));
        };
        recognition.start();
      });
    },
    stop() {
      recognition.stop();
    },
  };
}
