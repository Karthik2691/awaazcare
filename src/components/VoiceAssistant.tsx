import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  MapPin,
  Mic,
  MicOff,
  Pause,
  Phone,
  Play,
  Repeat2,
  Send,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PHRASES, QUICK_PROMPTS, UI } from '../data/content';
import { DEMO_HOSPITALS } from '../data/hospitals';
import { useSpeechRecognition, type SpeechError } from '../hooks/useSpeechRecognition';
import { askAi } from '../services/ai';
import {
  initialAssistantState,
  respondToUser,
  stripWakeWord,
  type AssistantState,
} from '../services/assistant';
import type { AssistantMessage } from '../types';
import { DataNotice } from './DataNotice';
import { JourneyProgress } from './JourneyProgress';
import { LanguageSelector } from './LanguageSelector';

const STOP_WORDS = ['stop listening', 'stop', 'cancel', 'ఆగు', 'రోకు', 'बंद', 'रोकें', 'நிறுத்து'];

function errorMessage(error: SpeechError, t: (typeof UI)['en']): string | null {
  switch (error) {
    case 'denied':
      return t.micDenied;
    case 'no-speech':
      return t.micError;
    case 'network':
      return t.speechNetwork;
    case 'unknown':
      return t.speechUnsupported;
    default:
      return null;
  }
}

export function VoiceAssistant() {
  const {
    t,
    language,
    setLanguage,
    speechLang,
    messages,
    addMessage,
    clearMessages,
    journey,
    updateJourney,
    resetJourney,
    speak,
    stopVoice,
    pauseVoice,
    resumeVoice,
    isSpeaking,
    isPaused,
    synthesisSupported,
    voiceStatus,
    voiceWarning,
    voiceStartSignal,
    navigate,
  } = useApp();

  const [assistantState, setAssistantState] = useState<AssistantState>(initialAssistantState);
  const [typed, setTyped] = useState('');
  const [handsFree, setHandsFree] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const stateRef = useRef(assistantState);
  const handsFreeRef = useRef(handsFree);
  const awaitingReplyRef = useRef(false);
  const wasSpeakingRef = useRef(false);
  const restartTimerRef = useRef<number | undefined>(undefined);
  const handleRecognizedRef = useRef<(text: string) => void>(() => undefined);
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const turnRef = useRef(0);
  const bootedRef = useRef(false);
  const speakRef = useRef(speak);
  const pendingSpeechRef = useRef<string | null>(null);
  speakRef.current = speak;
  stateRef.current = assistantState;
  handsFreeRef.current = handsFree;

  const handleText = async (input: string) => {
    const { text: command, heard } = stripWakeWord(input);
    const clean = (heard ? command : input).trim();
    if (!clean) return;

    const turn = ++turnRef.current;
    window.clearTimeout(timerRef.current);
    setProcessing(true);

    // Rules always run first so emergencies, navigation and known flows stay
    // instant and deterministic.
    const ruleReply = respondToUser(clean, language, stateRef.current);
    setAssistantState(ruleReply.nextState);
    if (ruleReply.navigate) navigate(ruleReply.navigate);

    const patch = { ...ruleReply.journeyPatch };
    if (!journey.need?.trim()) patch.need = clean.slice(0, 120);
    if (Object.keys(patch).length > 0) updateJourney(patch);

    let reply = ruleReply;
    if (ruleReply.fallback) {
      const aiText = await askAi(clean, language, messages);
      if (turn !== turnRef.current) return;
      if (aiText) reply = { ...ruleReply, text: aiText, kind: 'info', fallback: false };
    }

    // A short processing beat makes recognition/understanding visible instead
    // of silently changing the conversation.
    timerRef.current = window.setTimeout(() => {
      if (turn !== turnRef.current) return;
      const now = Date.now();
      addMessage({ id: `u-${now}`, role: 'user', text: clean, timestamp: now });
      addMessage({
        id: `a-${now + 1}`,
        role: 'assistant',
        text: reply.text,
        timestamp: now + 1,
        hospitalIds: reply.hospitalIds,
        kind: reply.kind,
      });
      setProcessing(false);
      awaitingReplyRef.current = true;
      if (reply.language && reply.language !== language) {
        // Speak the confirmation after the new language is active so the
        // correct voice is used.
        pendingSpeechRef.current = reply.text;
        setLanguage(reply.language);
      } else {
        speak(reply.text);
      }
    }, 220);
  };

  // One tap starts a loop: listen, answer, listen again. No second tap needed.
  const recognition = useSpeechRecognition({
    lang: speechLang,
    onFinal: (text) => handleRecognizedRef.current(text),
  });

  const startListening = useCallback(() => {
    window.clearTimeout(restartTimerRef.current);
    setHandsFree(true);
    recognition.start();
  }, [recognition.start]);

  const stopListening = useCallback(() => {
    window.clearTimeout(restartTimerRef.current);
    turnRef.current += 1;
    setHandsFree(false);
    awaitingReplyRef.current = false;
    wasSpeakingRef.current = false;
    recognition.cancel();
    stopVoice();
  }, [recognition.cancel, stopVoice]);

  const handleRecognized = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    if (STOP_WORDS.some((word) => clean.toLowerCase().includes(word))) {
      stopListening();
      return;
    }

    // The assistant name is the wake word: strip it and treat the rest as the command.
    const { text: command, heard } = stripWakeWord(clean);
    if (heard && !command) {
      const now = Date.now();
      const ack = PHRASES[language].wakeAck;
      addMessage({ id: `u-${now}`, role: 'user', text: clean, timestamp: now });
      addMessage({ id: `a-${now + 1}`, role: 'assistant', text: ack, timestamp: now + 1 });
      awaitingReplyRef.current = true;
      speak(ack);
      return;
    }
    handleText(heard ? command : clean);
  };
  handleRecognizedRef.current = handleRecognized;

  const lastAssistant = useMemo(
    () => [...messages].reverse().find((message) => message.role === 'assistant'),
    [messages],
  );

  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, recognition.isListening, isSpeaking]);

  useEffect(() => {
    if (voiceStartSignal > 0) startListening();
    // Only react to a new request signal, not to recognition object changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceStartSignal]);

  // Jarvis-style boot: greet once, then keep the mic open for the wake word.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (bootedRef.current) return;
      bootedRef.current = true;
      const greeting = PHRASES[language].openingGreeting;
      const now = Date.now();
      addMessage({ id: `a-boot-${now}`, role: 'assistant', text: greeting, timestamp: now });
      speak(greeting);
      if (recognition.supported) startListening();
    }, 700);
    return () => window.clearTimeout(timer);
    // Run once per page load, not on every language or recognition change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A language change needs a fresh speak function for the new voice.
  useEffect(() => {
    if (!pendingSpeechRef.current) return;
    const text = pendingSpeechRef.current;
    pendingSpeechRef.current = null;
    const timer = window.setTimeout(() => speakRef.current(text), 120);
    return () => window.clearTimeout(timer);
  }, [language, speak]);

  // Restart only after the spoken answer has finished, so the mic cannot hear itself.
  useEffect(() => {
    if (!handsFree) return;
    if (isSpeaking) {
      wasSpeakingRef.current = true;
      return;
    }
    if (awaitingReplyRef.current || wasSpeakingRef.current) {
      awaitingReplyRef.current = false;
      wasSpeakingRef.current = false;
      restartTimerRef.current = window.setTimeout(() => {
        if (handsFreeRef.current) recognition.start();
      }, 350);
    }
  }, [isSpeaking, handsFree, recognition.start]);

  // A silent moment is normal; keep waiting. Real permission/network errors stop the loop.
  useEffect(() => {
    if (!handsFree || !recognition.error) return;
    if (recognition.error === 'no-speech') {
      restartTimerRef.current = window.setTimeout(() => {
        if (handsFreeRef.current) recognition.start();
      }, 700);
    } else {
      stopListening();
    }
  }, [recognition.error, handsFree, recognition.start, stopListening]);

  useEffect(
    () => () => {
      window.clearTimeout(timerRef.current);
      window.clearTimeout(restartTimerRef.current);
    },
    [],
  );

  const toggleListening = () => {
    if (handsFree) stopListening();
    else startListening();
  };

  const submitTyped = (event: FormEvent) => {
    event.preventDefault();
    const value = typed.trim();
    if (!value) return;
    if (recognition.isListening) recognition.stop();
    setTyped('');
    handleText(value);
  };

  const resetConversation = () => {
    window.clearTimeout(timerRef.current);
    stopListening();
    setProcessing(false);
    setConfirmReset(false);
    setAssistantState(initialAssistantState);
    clearMessages();
    resetJourney();
  };

  const actionFor = (message: AssistantMessage | undefined) => {
    if (!message) return null;
    switch (message.kind) {
      case 'hospitals':
        return { label: t.findHospitals, view: 'hospitals' as const, icon: Building2 };
      case 'steps':
        return { label: t.registrationGuide, view: 'guide' as const, icon: ClipboardList };
      case 'appointment':
        return { label: t.appointments, view: 'appointments' as const, icon: ClipboardList };
      case 'reminder':
        return { label: t.reminders, view: 'reminders' as const, icon: ClipboardList };
      default:
        return null;
    }
  };
  const action = actionFor(lastAssistant);
  const shownHospitals = lastAssistant?.hospitalIds
    ?.map((id) => DEMO_HOSPITALS.find((hospital) => hospital.id === id))
    .filter((hospital): hospital is (typeof DEMO_HOSPITALS)[number] => Boolean(hospital));

  type StatusKind = 'listening' | 'processing' | 'speaking' | 'success' | 'error';
  const statusKind: StatusKind | null = recognition.error
    ? 'error'
    : recognition.isListening
      ? 'listening'
      : processing
        ? 'processing'
        : isSpeaking
          ? 'speaking'
          : lastAssistant
            ? 'success'
            : null;
  const statusInfo = statusKind
    ? {
        listening: { label: t.statusListening, icon: Mic, className: 'bg-brand-50 text-brand-800' },
        processing: { label: t.statusProcessing, icon: Sparkles, className: 'bg-sky-50 text-sky-900' },
        speaking: { label: t.statusSpeaking, icon: Volume2, className: 'bg-sky-50 text-sky-900' },
        success: { label: t.statusSuccess, icon: CheckCircle2, className: 'bg-emerald-50 text-emerald-800' },
        error: { label: t.statusError, icon: AlertCircle, className: 'bg-red-50 text-red-800' },
      }[statusKind]
    : null;
  const StatusIcon = (statusInfo?.icon ?? Mic) as typeof Mic;

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            stopVoice();
            recognition.cancel();
            navigate('dashboard');
          }}
          className="btn-secondary min-h-[44px] px-4"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          {t.back}
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-extrabold text-brand-900">{t.talk}</h1>
          <p className="text-sm text-slate-600">{t.voiceIntro}</p>
        </div>
        <LanguageSelector compact />
      </div>

      <JourneyProgress />

      <section className="card overflow-hidden p-0" aria-labelledby="conversation-title">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-100 bg-brand-50 px-5 py-3">
          <span id="conversation-title" className="flex items-center gap-2 text-sm font-bold text-brand-800">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {t.assistantName}
          </span>
          <button
            type="button"
            onClick={() => setConfirmReset((value) => !value)}
            aria-expanded={confirmReset}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-white"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {t.resetConversation}
          </button>
        </div>

        {confirmReset && (
          <div role="alert" className="border-b border-amber-200 bg-amber-50 px-5 py-4">
            <p className="font-bold text-amber-900">{t.confirmResetTitle}</p>
            <p className="mt-1 text-sm text-amber-800">{t.confirmResetBody}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={resetConversation} className="btn-primary min-h-[44px] bg-amber-700 px-4 py-2 text-sm hover:bg-amber-800">
                {t.yesClear}
              </button>
              <button type="button" onClick={() => setConfirmReset(false)} className="btn-secondary min-h-[44px] px-4 py-2 text-sm">
                {t.cancel}
              </button>
            </div>
          </div>
        )}

        <div ref={scrollRef} className="message-scroll h-[46vh] min-h-[320px] space-y-4 overflow-y-auto p-5">
          {statusInfo && (
            <div role="status" aria-live="polite" className={`flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-bold ${statusInfo.className}`}>
              <StatusIcon className="h-4 w-4" aria-hidden="true" />
              {statusInfo.label}
            </div>
          )}

          {messages.length === 0 && (
            <div className="mx-auto max-w-md rounded-3xl bg-teal-50 p-6 text-center">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-white text-brand-600 shadow-sm">
                <Mic className="h-8 w-8" aria-hidden="true" />
              </div>
              <p className="mt-4 text-base font-semibold text-brand-900">{t.startTalking}</p>
              <p className="mt-1 text-sm text-slate-600">{t.voiceIntro}</p>
              <p className="mt-3 text-sm font-semibold text-brand-700">{t.quickPrompts}</p>
              <ul className="mt-2 flex flex-wrap justify-center gap-2">
                {QUICK_PROMPTS[language].slice(0, 3).map((prompt) => (
                  <li key={prompt}>
                    <button
                      type="button"
                      onClick={() => handleText(prompt)}
                      className="chip min-h-[44px] border border-teal-100 bg-white text-brand-800 hover:bg-brand-50"
                    >
                      {prompt}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-3xl px-4 py-3 text-base leading-relaxed shadow-sm animate-fade-up sm:max-w-[75%] ${
                  message.role === 'user'
                    ? 'rounded-br-md bg-brand-600 text-white'
                    : 'rounded-bl-md bg-white text-slate-800 ring-1 ring-teal-100'
                }`}
              >
                <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide opacity-70">
                  {message.role === 'user' ? t.voice : t.assistantName}
                </span>
                {message.text}
                {message.hospitalIds && message.hospitalIds.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {shownHospitals?.slice(0, 3).map((hospital) => (
                      <div key={hospital.id} className="rounded-2xl bg-teal-50 p-3 text-sm text-slate-800">
                        <p className="font-bold text-brand-900">{hospital.name}</p>
                        <p className="mt-0.5 flex items-start gap-1 text-slate-600">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {hospital.address}
                        </p>
                        <DataNotice hospital={hospital} className="mt-2" />
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${hospital.latitude},${hospital.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex min-h-[44px] items-center gap-1 font-semibold text-brand-700 underline"
                        >
                          {t.directions}
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {recognition.isListening && (
            <div className="flex items-center gap-2 rounded-2xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-800">
              <span className="flex gap-1" aria-hidden="true">
                <span className="h-2 w-2 animate-pulse rounded-full bg-brand-500" />
                <span className="h-2 w-2 animate-pulse rounded-full bg-brand-500 [animation-delay:200ms]" />
                <span className="h-2 w-2 animate-pulse rounded-full bg-brand-500 [animation-delay:400ms]" />
              </span>
              {t.listening}
              {recognition.interim && <span className="font-normal text-slate-600">“{recognition.interim}”</span>}
            </div>
          )}

          {processing && (
            <div className="flex items-center gap-2 rounded-2xl bg-sky-50 px-4 py-3 text-sm font-semibold text-sky-900">
              <Sparkles className="h-4 w-4 animate-pulse" aria-hidden="true" />
              {t.statusProcessing}
            </div>
          )}
        </div>

        <div className="space-y-4 border-t border-teal-100 bg-slate-50/60 p-5">
          {errorMessage(recognition.error, t) && (
            <div role="alert" className="rounded-2xl bg-amber-50 p-3 text-sm font-semibold text-amber-800">
              <p>{errorMessage(recognition.error, t)}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" onClick={startListening} className="btn-secondary min-h-[44px] px-4 py-2 text-sm">
                  {t.tryAgain}
                </button>
              </div>
            </div>
          )}
          {!recognition.supported && (
            <p role="status" className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-800">
              {t.speechUnsupported}
            </p>
          )}
          {voiceStatus === 'missing' && (
            <p role="status" className="rounded-2xl bg-sky-50 p-3 text-sm text-sky-900">
              {t.voiceMissing}
            </p>
          )}
          {voiceWarning && (
            <p role="alert" className="rounded-2xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">
              {voiceWarning === 'tts-failed' ? t.ttsFailed : voiceWarning}
            </p>
          )}
          {isSpeaking && !synthesisSupported && (
            <p className="text-sm text-amber-700">{t.synthesisUnsupported}</p>
          )}
          <p className="text-xs text-slate-500">{t.noDiagnosisNote}</p>

          {action && (
            <button
              type="button"
              onClick={() => {
                stopVoice();
                navigate(action.view);
              }}
              className="btn-secondary w-full sm:w-auto"
            >
              <action.icon className="h-5 w-5" aria-hidden="true" />
              {action.label}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              {recognition.isListening && <span className="mic-ring absolute inset-0 rounded-full bg-brand-400" aria-hidden="true" />}
              <button
                type="button"
                onClick={toggleListening}
                aria-label={handsFree ? t.stopListening : t.startTalking}
                aria-pressed={handsFree}
                className={`relative grid h-24 w-24 place-items-center rounded-full text-white shadow-float transition active:scale-95 ${
                  recognition.isListening ? 'bg-red-500 hover:bg-red-600' : 'bg-brand-600 hover:bg-brand-700'
                }`}
              >
                {handsFree ? (
                  <MicOff className="h-10 w-10" aria-hidden="true" />
                ) : (
                  <Mic className="h-11 w-11" aria-hidden="true" />
                )}
              </button>
            </div>
            <p className="text-sm font-semibold text-slate-600">
              {handsFree ? t.stopListening : t.startTalking}
            </p>
            {handsFree && <p className="text-center text-xs text-slate-500">{t.handsFreeHint}</p>}

            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" onClick={stopVoice} className="btn-secondary min-h-[44px] px-4 text-sm" disabled={!isSpeaking && !isPaused}>
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                {t.stopSpeaking}
              </button>
              <button
                type="button"
                onClick={() => (isPaused ? resumeVoice() : pauseVoice())}
                className="btn-secondary min-h-[44px] px-4 text-sm"
                disabled={!isSpeaking && !isPaused}
              >
                {isPaused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
                {isPaused ? t.resume : t.pause}
              </button>
              <button
                type="button"
                onClick={() => {
                  const last = [...messages].reverse().find((message) => message.role === 'assistant');
                  if (last) speak(last.text);
                }}
                className="btn-secondary min-h-[44px] px-4 text-sm"
                disabled={messages.length === 0}
              >
                <Repeat2 className="h-4 w-4" aria-hidden="true" />
                {t.repeat}
              </button>
              <a href="tel:112" className="btn-secondary min-h-[44px] border-red-200 px-4 text-sm text-red-700">
                <Phone className="h-4 w-4" aria-hidden="true" />
                112
              </a>
            </div>
          </div>

          <form onSubmit={submitTyped} className="flex gap-2">
            <label htmlFor="typed-question" className="sr-only">
              {t.typeQuestion}
            </label>
            <input
              id="typed-question"
              ref={inputRef}
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              placeholder={t.typeQuestion}
              className="field"
            />
            <button type="submit" className="btn-primary px-4" aria-label={t.send} disabled={!typed.trim()}>
              <Send className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>

          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">{t.quickPrompts}</p>
            <div className="flex flex-wrap gap-2">
              {QUICK_PROMPTS[language].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleText(prompt)}
                  className="chip min-h-[44px] border border-teal-100 bg-white text-brand-800 hover:bg-brand-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {lastAssistant?.kind === 'emergency' && <EmergencyCallout />}
    </div>
  );
}

function EmergencyCallout() {
  const { t } = useApp();
  return (
    <div className="flex items-center gap-3 rounded-3xl border-2 border-red-200 bg-red-50 p-4">
      <Phone className="h-6 w-6 shrink-0 text-red-600" aria-hidden="true" />
      <p className="flex-1 text-sm font-semibold text-red-800">{t.emergencySub}</p>
      <a href="tel:112" className="btn-primary min-h-[48px] bg-red-600 hover:bg-red-700">
        112
      </a>
    </div>
  );
}
