// Vercel serverless equivalent of the Vite preview /api/tts route.
// Keeps Google TTS behind the same origin and needs no API key.

const LANGS = new Set(['en', 'te', 'hi', 'ta']);

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.end('Use GET');
    return;
  }

  const text = String(req.query.q ?? '').slice(0, 500);
  const requested = String(req.query.tl ?? 'en');
  const lang = LANGS.has(requested) ? requested : 'en';

  if (!text) {
    res.statusCode = 400;
    res.end('Missing text');
    return;
  }

  const upstream = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${lang}&q=${encodeURIComponent(text)}`;

  try {
    const response = await fetch(upstream, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });
    if (!response.ok) {
      res.statusCode = 502;
      res.end(`Text-to-speech service returned ${response.status}`);
      return;
    }
    res.statusCode = 200;
    res.setHeader('Content-Type', response.headers.get('content-type') ?? 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.statusCode = 502;
    res.end('Text-to-speech service is unavailable');
  }
}
