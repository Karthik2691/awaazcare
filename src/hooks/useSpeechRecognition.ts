import { useCallback, useEffect, useRef, useState } from 'react';

type AlternativeLike = { transcript: string };
type ResultLike = { isFinal: boolean; 0: AlternativeLike };
type ResultEventLike = { resultIndex: number; results: ArrayLike<ResultLike> };
type ErrorEventLike = { error: string };

interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: ResultEventLike) => void) | null;
  onerror: ((event: ErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type RecognitionConstructor = new () => RecognitionLike;

type SpeechWindow = Window & {
  SpeechRecognition?: RecognitionConstructor;
  webkitSpeechRecognition?: RecognitionConstructor;
};

export type SpeechError = 'denied' | 'no-speech' | 'network' | 'unknown' | null;

interface Options {
  lang: string;
  onFinal?: (text: string) => void;
}

export function useSpeechRecognition({ lang, onFinal }: Options) {
  const speechWindow = window as SpeechWindow;
  const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
  const supported = Boolean(Recognition);

  const [isListening, setIsListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<SpeechError>(null);

  const recognitionRef = useRef<RecognitionLike | null>(null);
  const finalRef = useRef('');
  const langRef = useRef(lang);
  const onFinalRef = useRef(onFinal);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setIsListening(false);
    setInterim('');
  }, []);

  /** Discard a partial or unconfirmed result so the person can start cleanly. */
  const cancel = useCallback(() => {
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    finalRef.current = '';
    setIsListening(false);
    setInterim('');
    setError(null);
  }, []);

  const start = useCallback(() => {
    if (!Recognition) {
      setError('unknown');
      return;
    }
    if (recognitionRef.current) return;

    setError(null);
    finalRef.current = '';
    setInterim('');

    const recognition = new Recognition();
    recognition.lang = langRef.current;
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let interimText = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = result[0]?.transcript ?? '';
        if (result.isFinal) {
          finalRef.current = `${finalRef.current} ${text}`.trim();
        } else {
          interimText += text;
        }
      }
      setInterim(interimText);
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setError('denied');
      } else if (event.error === 'no-speech') {
        setError('no-speech');
      } else if (event.error === 'network') {
        setError('network');
      } else if (event.error !== 'aborted') {
        setError('unknown');
      }
      setIsListening(false);
      recognitionRef.current = null;
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterim('');
      recognitionRef.current = null;
      const text = finalRef.current.trim();
      if (text) onFinalRef.current?.(text);
      finalRef.current = '';
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
      setIsListening(true);
    } catch {
      setError('unknown');
      setIsListening(false);
    }
  }, [Recognition]);

  useEffect(() => () => recognitionRef.current?.abort(), []);

  return { supported, isListening, interim, error, start, stop, cancel };
}
