import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { LANGUAGES, UI } from '../data/content';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import type { AssistantMessage, JourneyState, LanguageCode, ViewId } from '../types';

interface AppContextValue {
  language: LanguageCode;
  setLanguage: (language: LanguageCode) => void;
  t: (typeof UI)['en'];
  speechLang: string;
  view: ViewId;
  navigate: (view: ViewId) => void;
  speak: (text: string) => void;
  stopVoice: () => void;
  pauseVoice: () => void;
  resumeVoice: () => void;
  repeatVoice: () => void;
  isSpeaking: boolean;
  isPaused: boolean;
  synthesisSupported: boolean;
  voiceStatus: 'checking' | 'ready' | 'missing';
  voiceWarning: string | null;
  largeText: boolean;
  setLargeText: (value: boolean) => void;
  voiceStartSignal: number;
  requestVoiceStart: () => void;
  messages: AssistantMessage[];
  addMessage: (message: AssistantMessage) => void;
  clearMessages: () => void;
  journey: JourneyState;
  updateJourney: (patch: Partial<JourneyState>) => void;
  resetJourney: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const VIEWS: ViewId[] = [
  'dashboard',
  'voice',
  'hospitals',
  'guide',
  'appointments',
  'reminders',
  'prep',
  'summary',
];

function viewFromHash(): ViewId {
  const hash = window.location.hash.replace('#', '') as ViewId;
  return VIEWS.includes(hash) ? hash : 'dashboard';
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageStorage] = useLocalStorage<LanguageCode>('awaazcare.language', 'en');
  const [largeText, setLargeTextStorage] = useLocalStorage<boolean>('awaazcare.largeText', false);
  const [messages, setMessages] = useLocalStorage<AssistantMessage[]>('awaazcare.conversation', []);
  const [journey, setJourney] = useLocalStorage<JourneyState>('awaazcare.journey', {});
  const [view, setView] = useState<ViewId>(viewFromHash);
  const [voiceStartSignal, setVoiceStartSignal] = useState(0);

  const speechLang = useMemo(
    () => LANGUAGES.find((item) => item.code === language)?.speechLang ?? 'en-IN',
    [language],
  );
  const voice = useSpeechSynthesis(speechLang);

  useEffect(() => {
    const onHashChange = () => setView(viewFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('font-large', largeText);
    document.documentElement.lang = language;
  }, [largeText, language]);

  const navigate = useCallback((next: ViewId) => {
    window.location.hash = next === 'dashboard' ? '' : next;
    setView(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const setLanguage = useCallback(
    (next: LanguageCode) => {
      setLanguageStorage(next);
      voice.stop();
    },
    [setLanguageStorage, voice],
  );

  const addMessage = useCallback(
    (message: AssistantMessage) => setMessages((previous) => [...previous.slice(-29), message]),
    [setMessages],
  );

  const clearMessages = useCallback(() => setMessages([]), [setMessages]);

  const updateJourney = useCallback(
    (patch: Partial<JourneyState>) =>
      setJourney((previous) => ({ ...previous, ...patch, updatedAt: Date.now() })),
    [setJourney],
  );

  const resetJourney = useCallback(() => setJourney({}), [setJourney]);

  const requestVoiceStart = useCallback(() => setVoiceStartSignal((value) => value + 1), []);

  const value = useMemo<AppContextValue>(
    () => ({
      language,
      setLanguage,
      t: UI[language],
      speechLang,
      view,
      navigate,
      speak: voice.speak,
      stopVoice: voice.stop,
      pauseVoice: voice.pause,
      resumeVoice: voice.resume,
      repeatVoice: voice.repeat,
      isSpeaking: voice.isSpeaking,
      isPaused: voice.isPaused,
      synthesisSupported: voice.supported,
      voiceStatus: voice.voiceStatus,
      voiceWarning: voice.voiceWarning,
      largeText,
      setLargeText: setLargeTextStorage,
      voiceStartSignal,
      requestVoiceStart,
      messages,
      addMessage,
      clearMessages,
      journey,
      updateJourney,
      resetJourney,
    }),
    [
      language,
      setLanguage,
      speechLang,
      view,
      navigate,
      voice,
      largeText,
      setLargeTextStorage,
      voiceStartSignal,
      requestVoiceStart,
      messages,
      addMessage,
      clearMessages,
      journey,
      updateJourney,
      resetJourney,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
