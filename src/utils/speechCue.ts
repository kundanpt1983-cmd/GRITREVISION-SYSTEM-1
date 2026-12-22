/**
 * Speech synthesis read-aloud helper with LaTeX/mhchem -> spoken text sanitizer.
 * Works offline via browser Web Speech API with graceful fallback.
 */

export function sanitizeForSpeech(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/\$\$/g, ' ')
    .replace(/\$/g, ' ')
    .replace(/\\ce\{([^}]+)\}/g, '$1')
    .replace(/\\pu\{([^}]+)\}/g, '$1')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1 over $2')
    .replace(/\\sqrt\{([^}]+)\}/g, 'square root of $1')
    .replace(/\\text\{([^}]+)\}/g, '$1')
    .replace(/\\Delta/g, 'delta ')
    .replace(/\\ln/g, 'natural log ')
    .replace(/\\log/g, 'log ')
    .replace(/\\circ/g, ' standard ')
    .replace(/\\implies/g, ' implies ')
    .replace(/\\times/g, ' times ')
    .replace(/\\approx/g, ' approximately ')
    .replace(/\\le/g, ' less than or equal to ')
    .replace(/\\ge/g, ' greater than or equal to ')
    .replace(/<=>/g, ' reversible arrow ')
    .replace(/->/g, ' gives ')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[_^{}]/g, ' ')
    .replace(/Δ/g, 'delta ')
    .replace(/°/g, ' standard ')
    .replace(/→/g, ' yields ')
    .replace(/⇌/g, ' equilibrium ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore sandbox restrictions
  }
}

export function speakText(
  raw: string,
  lang: 'en' | 'hi' = 'en',
  onEnd?: () => void
): boolean {
  if (!isSpeechSupported()) return false;
  const cleaned = sanitizeForSpeech(raw);
  if (!cleaned) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(cleaned);
    utter.rate = 0.96;
    utter.pitch = 1.0;
    utter.lang = lang === 'hi' ? 'en-IN' : 'en-US';
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang === utter.lang) ||
      voices.find((v) => v.lang.startsWith('en-IN')) ||
      voices.find((v) => v.lang.startsWith('en'));
    if (preferred) utter.voice = preferred;
    if (onEnd) {
      utter.onend = onEnd;
      utter.onerror = onEnd;
    }
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    onEnd?.();
    return false;
  }
}
