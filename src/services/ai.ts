import type { AssistantMessage, LanguageCode } from '../types';

const LANGUAGE_NAMES: Record<LanguageCode, string> = {
  en: 'English',
  te: 'Telugu',
  hi: 'Hindi',
  ta: 'Tamil',
};

/**
 * Optional AI fallback for questions the rule-based guide does not recognise.
 * The key stays on the server at /api/chat; it is never sent to the browser.
 * If the service is missing or fails, callers fall back to the local rules.
 */
export async function askAi(
  input: string,
  language: LanguageCode,
  history: AssistantMessage[],
): Promise<string | null> {
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: input,
        language,
        languageName: LANGUAGE_NAMES[language],
        history: history.slice(-8).map(({ role, text }) => ({ role, content: text })),
      }),
    });

    if (!response.ok) return null;
    const data = (await response.json()) as { reply?: unknown };
    const reply = typeof data.reply === 'string' ? data.reply.trim() : '';
    return reply || null;
  } catch {
    return null;
  }
}
