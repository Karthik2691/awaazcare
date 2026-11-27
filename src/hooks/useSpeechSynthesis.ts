import { useCallback, useEffect, useRef, useState } from 'react';

type VoiceStatus = 'checking' | 'ready' | 'missing';

const TTS_LANG: Record<string, string> = {
  en: 'en',
  te: 'te',
  hi: 'hi',
  ta: 'ta',
};

// Same-origin endpoint. In dev/preview Vite proxies this to Google TTS.
// A deployed backend can provide the same route instead.
const TTS_ENDPOINT = (import.meta.env.VITE_TTS_PROXY ?? '/api/tts').replace(/\/$/, '');
const TTS_TIMEOUT_MS = 12000;

function splitText(text: string, maxLength = 170): string[] {
  const sentences = text.match(/[^.!?।]+[.!?।]?/g) ?? [text];
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if ((current + sentence).trim().length <= maxLength) {
      current += sentence;
    } else {
      if (current.trim()) chunks.push(current.trim());
      if (sentence.trim().length > maxLength) {
        const words = sentence.trim().split(/\s+/);
        let wordChunk = '';
        for (const word of words) {
          if ((wordChunk + ' ' + word).trim().length > maxLength) {
            if (wordChunk) chunks.push(wordChunk);
            wordChunk = word;
          } else {
            wordChunk = `${wordChunk} ${word}`.trim();
          }
        }
        current = wordChunk;
      } else {
        current = sentence.trim();
      }
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.length > 0 ? chunks : [text];
}

function ttsUrl(lang: string, text: string): string {
  const params = new URLSearchParams({
    ie: 'UTF-8',
    client: 'tw-ob',
    tl: TTS_LANG[lang.split('-')[0]] ?? 'en',
    q: text,
  });
  return `${TTS_ENDPOINT}?${params.toString()}`;
}

export function useSpeechSynthesis(lang: string) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('checking');
  const [voiceWarning, setVoiceWarning] = useState<string | null>(null);

  const lastTextRef = useRef('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const playTokenRef = useRef(0);
  const langRef = useRef(lang);
  langRef.current = lang;

  const findVoice = useCallback(
    (targetLang: string) => {
      if (!supported) return undefined;
      const voices = window.speechSynthesis.getVoices();
      const target = targetLang.toLowerCase();
      const base = target.split('-')[0];
      return (
        voices.find((voice) => voice.lang.toLowerCase() === target) ??
        voices.find((voice) => voice.lang.toLowerCase().startsWith(`${base}-`)) ??
        voices.find((voice) => voice.lang.toLowerCase() === base)
      );
    },
    [supported],
  );

  // Voice lists load asynchronously in Chrome; re-check when they change.
  useEffect(() => {
    if (!supported) return;
    let active = true;
    const check = () => {
      if (!active) return;
      const voice = findVoice(langRef.current);
      setVoiceStatus(voice ? 'ready' : 'missing');
      if (voice) setVoiceWarning(null);
    };

    check();
    window.speechSynthesis.addEventListener('voiceschanged', check);
    const first = window.setTimeout(check, 300);
    const second = window.setTimeout(check, 1500);
    return () => {
      active = false;
      window.speechSynthesis.removeEventListener('voiceschanged', check);
      window.clearTimeout(first);
      window.clearTimeout(second);
    };
  }, [lang, findVoice, supported]);

  const releaseObjectUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  const releaseAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      audioRef.current.load();
      audioRef.current = null;
    }
    releaseObjectUrl();
  }, [releaseObjectUrl]);

  const stop = useCallback(() => {
    playTokenRef.current += 1;
    releaseAudio();
    if (supported) window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
  }, [releaseAudio, supported]);

  const speakWithBrowser = useCallback(
    (text: string) => {
      if (!supported) return;
      const voice = findVoice(langRef.current);
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = langRef.current;
      if (voice) utterance.voice = voice;
      utterance.rate = 0.92;
      utterance.pitch = 1;
      utterance.onend = () => {
        setIsSpeaking(false);
        setIsPaused(false);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        setIsPaused(false);
      };
      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
      setIsPaused(false);
    },
    [findVoice, supported],
  );

  const speak = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean) return;

      stop();
      lastTextRef.current = clean;
      const token = playTokenRef.current;
      setVoiceWarning(null);

      if (!supported || findVoice(lang)) {
        speakWithBrowser(clean);
        return;
      }

      // No local voice for this language: stream audio from the same-origin TTS proxy.
      const chunks = splitText(clean);
      let index = 0;
      setIsSpeaking(true);
      setIsPaused(false);

      const fallbackToBrowser = () => {
        if (token !== playTokenRef.current) return;
        releaseAudio();
        setVoiceWarning('tts-failed');
        speakWithBrowser(chunks.slice(index).join(' '));
      };

      const playNext = async () => {
        if (token !== playTokenRef.current) return;
        if (index >= chunks.length) {
          releaseAudio();
          setIsSpeaking(false);
          setIsPaused(false);
          return;
        }

        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), TTS_TIMEOUT_MS);
        try {
          const response = await fetch(ttsUrl(langRef.current, chunks[index]), {
            signal: controller.signal,
          });
          if (token !== playTokenRef.current) return;
          if (!response.ok) throw new Error(`TTS failed: ${response.status}`);

          const blob = await response.blob();
          if (token !== playTokenRef.current) return;
          if (!blob.size) throw new Error('TTS returned no audio');

          releaseObjectUrl();
          const url = URL.createObjectURL(blob);
          objectUrlRef.current = url;
          const audio = new Audio(url);
          audioRef.current = audio;

          await new Promise<void>((resolve, reject) => {
            audio.onended = () => resolve();
            audio.onerror = () => reject(new Error('Audio playback failed'));
            void audio.play().catch(reject);
          });

          if (token !== playTokenRef.current) return;
          releaseObjectUrl();
          audioRef.current = null;
          index += 1;
          void playNext();
        } catch {
          if (token !== playTokenRef.current) return;
          fallbackToBrowser();
        } finally {
          window.clearTimeout(timeout);
        }
      };

      void playNext();
    },
    [findVoice, lang, releaseAudio, releaseObjectUrl, speakWithBrowser, stop, supported],
  );

  const pause = useCallback(() => {
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setIsPaused(true);
      return;
    }
    if (supported && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  }, [supported]);

  const resume = useCallback(() => {
    if (audioRef.current && audioRef.current.paused) {
      void audioRef.current.play().catch(() => undefined);
      setIsPaused(false);
      return;
    }
    if (supported && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    }
  }, [supported]);

  const repeat = useCallback(() => {
    if (lastTextRef.current) speak(lastTextRef.current);
  }, [speak]);

  useEffect(
    () => () => {
      playTokenRef.current += 1;
      releaseAudio();
      if (supported) window.speechSynthesis.cancel();
    },
    [releaseAudio, supported],
  );

  return {
    supported,
    isSpeaking,
    isPaused,
    voiceStatus,
    voiceWarning,
    speak,
    stop,
    pause,
    resume,
    repeat,
  };
}
