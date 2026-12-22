import { useCallback, useEffect, useRef, useState } from 'react';
import { isSpeechSupported, sanitizeForSpeech, stopSpeaking } from './speechCue';

export type SpeechRate = 0.9 | 1 | 1.25;

export function useSpeechPlayer() {
  const [supported] = useState(() => isSpeechSupported());
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [rate, setRate] = useState<SpeechRate>(1);
  const queueRef = useRef<Array<{ id: string; text: string; lang: 'en' | 'hi' }>>([]);
  const queueIdxRef = useRef(0);
  const rateRef = useRef<SpeechRate>(rate);
  rateRef.current = rate;

  const stop = useCallback(() => {
    queueRef.current = [];
    queueIdxRef.current = 0;
    stopSpeaking();
    setIsPlaying(false);
    setActiveId(null);
  }, []);

  const speakEntry = useCallback((entry: { id: string; text: string; lang: 'en' | 'hi' }, onDone?: () => void) => {
    if (!supported) {
      onDone?.();
      return;
    }
    const cleaned = sanitizeForSpeech(entry.text);
    if (!cleaned) {
      onDone?.();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(cleaned);
      utter.rate = rateRef.current;
      utter.pitch = 1;
      utter.lang = entry.lang === 'hi' ? 'en-IN' : 'en-US';
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => v.lang === utter.lang) ||
        voices.find((v) => v.lang.startsWith('en-IN')) ||
        voices.find((v) => v.lang.startsWith('en'));
      if (preferred) utter.voice = preferred;
      utter.onend = () => onDone?.();
      utter.onerror = () => onDone?.();
      setActiveId(entry.id);
      setIsPlaying(true);
      window.speechSynthesis.speak(utter);
    } catch {
      onDone?.();
    }
  }, [supported]);

  const speakOne = useCallback(
    (id: string, text: string, lang: 'en' | 'hi' = 'en') => {
      if (isPlaying && activeId === id) {
        stop();
        return;
      }
      queueRef.current = [];
      speakEntry({ id, text, lang }, () => {
        setIsPlaying(false);
        setActiveId(null);
      });
    },
    [activeId, isPlaying, speakEntry, stop]
  );

  const playQueue = useCallback(
    (items: Array<{ id: string; text: string; lang: 'en' | 'hi' }>, startIndex = 0) => {
      if (!supported || !items.length) return;
      queueRef.current = items;
      queueIdxRef.current = Math.max(0, Math.min(items.length - 1, startIndex));

      const advance = () => {
        const q = queueRef.current;
        const idx = queueIdxRef.current;
        if (!q.length || idx >= q.length) {
          setIsPlaying(false);
          setActiveId(null);
          return;
        }
        const current = q[idx];
        speakEntry(current, () => {
          if (queueRef.current !== q) return;
          queueIdxRef.current = idx + 1;
          if (queueIdxRef.current < q.length) {
            advance();
          } else {
            queueRef.current = [];
            setIsPlaying(false);
            setActiveId(null);
          }
        });
      };

      advance();
    },
    [speakEntry, supported]
  );

  const cycleRate = useCallback(() => {
    setRate((r) => (r === 1 ? 1.25 : r === 1.25 ? 0.9 : 1));
  }, []);

  useEffect(() => () => stop(), [stop]);

  return {
    supported,
    isPlaying,
    activeId,
    rate,
    cycleRate,
    speakOne,
    playQueue,
    stop,
  };
}
