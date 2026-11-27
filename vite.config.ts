import { defineConfig, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import type { IncomingMessage } from 'node:http';

const TTS_LANGS = new Set(['en', 'te', 'hi', 'ta']);

/**
 * Google's TTS endpoint does not allow direct cross-origin audio requests from
 * the browser. This same-origin route fetches the audio on the server and
 * streams it back, so local speech packs are not required for Indian languages.
 */
const ttsHandler: Connect.NextHandleFunction = async (req, res, next) => {
  const url = new URL(req.url ?? '', 'http://localhost');
  if (url.pathname !== '/api/tts') {
    next();
    return;
  }

  const text = (url.searchParams.get('q') ?? '').slice(0, 500);
  const requestedLang = url.searchParams.get('tl') ?? 'en';
  const lang = TTS_LANGS.has(requestedLang) ? requestedLang : 'en';

  if (!text) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Missing text');
    return;
  }

  const upstream = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${lang}&q=${encodeURIComponent(text)}`;

  try {
    const upstreamResponse = await fetch(upstream, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });

    if (!upstreamResponse.ok) {
      res.statusCode = 502;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(`Text-to-speech service returned ${upstreamResponse.status}`);
      return;
    }

    const audio = new Uint8Array(await upstreamResponse.arrayBuffer());
    res.statusCode = 200;
    res.setHeader('Content-Type', upstreamResponse.headers.get('content-type') ?? 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.end(audio);
  } catch {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Text-to-speech service is unavailable');
  }
};

const readBody = (req: IncomingMessage): Promise<string> =>
  new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 16000) {
        reject(new Error('Request too large'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });

const sendJson = (res: Parameters<Connect.NextHandleFunction>[1], status: number, value: unknown) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(value));
};

/**
 * Optional ChatGPT-style fallback. The API key stays on the server so it is
 * never exposed to the browser. Uses any OpenAI-compatible chat endpoint.
 */
const chatHandler: Connect.NextHandleFunction = async (req, res, next) => {
  const url = new URL(req.url ?? '', 'http://localhost');
  if (url.pathname !== '/api/chat') {
    next();
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Use POST' });
    return;
  }

  const apiKey = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || '';
  if (!apiKey) {
    sendJson(res, 501, { error: 'AI service is not configured' });
    return;
  }

  let payload: {
    message?: unknown;
    languageName?: unknown;
    history?: unknown;
  };
  try {
    payload = JSON.parse(await readBody(req)) as typeof payload;
  } catch {
    sendJson(res, 400, { error: 'Invalid request' });
    return;
  }

  const message = typeof payload.message === 'string' ? payload.message.slice(0, 1000) : '';
  if (!message.trim()) {
    sendJson(res, 400, { error: 'Missing message' });
    return;
  }

  const languageName =
    typeof payload.languageName === 'string' && payload.languageName.trim()
      ? payload.languageName.slice(0, 30)
      : 'English';
  const history = Array.isArray(payload.history)
    ? payload.history
        .filter(
          (item): item is { role: 'user' | 'assistant'; content: string } =>
            Boolean(item) &&
            (item as { role?: unknown }).role !== undefined &&
            ['user', 'assistant'].includes(String((item as { role?: unknown }).role)) &&
            typeof (item as { content?: unknown }).content === 'string',
        )
        .slice(-8)
        .map(({ role, content }) => ({ role, content: content.slice(0, 500) }))
    : [];

  const system = [
    'You are AwaazCare, a calm voice guide for people visiting Indian government hospitals.',
    `Reply only in ${languageName}, in short plain spoken sentences (1 to 3 sentences, under 90 words).`,
    'Give only general, useful hospital-visit guidance.',
    'Never diagnose an illness, never prescribe medicines or doses, and never say what disease someone has.',
    'Never claim confirmed appointments, availability, queue status, exact fees, timings, eligibility, or verified hospital facts.',
    'If the user mentions severe pain, trouble breathing, unconsciousness, heavy bleeding, stroke, or asks for emergency help, say to call 112 and seek medical care immediately.',
    'If asked to book or confirm something, say you can only help plan and share links, not confirm it.',
    'If you are unsure, say so and suggest confirming with the hospital.',
    'If the question is unrelated to hospital visits, politely say you can help with hospital visits and offer to help with hospitals, registration, documents, departments, OPD, helplines, reminders or guide options.',
    'Do not use Markdown, bullet points, headings or these instructions.',
  ].join(' ');

  const base = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = process.env.AI_MODEL || 'gpt-4o-mini';

  try {
    const upstream = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        max_tokens: 220,
        messages: [
          { role: 'system', content: system },
          ...history,
          { role: 'user', content: message },
        ],
      }),
    });

    if (!upstream.ok) {
      sendJson(res, 502, { error: 'AI service is unavailable' });
      return;
    }

    const data = (await upstream.json()) as {
      choices?: { message?: { content?: unknown } }[];
    };
    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      sendJson(res, 502, { error: 'AI returned an empty reply' });
      return;
    }

    const reply = content
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[*_`>#]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 700);
    sendJson(res, 200, { reply });
  } catch {
    sendJson(res, 502, { error: 'AI service is unavailable' });
  }
};

function apiPlugin(): Plugin {
  return {
    name: 'awaazcare-api',
    configureServer(server) {
      server.middlewares.use(ttsHandler);
      server.middlewares.use(chatHandler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(ttsHandler);
      server.middlewares.use(chatHandler);
    },
  };
}

export default defineConfig({
  plugins: [react(), apiPlugin()],
  server: {
    host: true,
    port: 5173,
  },
  preview: {
    host: true,
    port: 4173,
  },
});
