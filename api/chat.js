// Optional AI fallback for Vercel. Without AI_API_KEY the app still works:
// the browser falls back to the built-in rules.

const sendJson = (res, status, value) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(value));
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Use POST' });
    return;
  }

  const apiKey = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || '';
  if (!apiKey) {
    sendJson(res, 501, { error: 'AI service is not configured' });
    return;
  }

  let payload;
  try {
    payload = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch {
    sendJson(res, 400, { error: 'Invalid request' });
    return;
  }

  const message = typeof payload?.message === 'string' ? payload.message.slice(0, 1000) : '';
  if (!message.trim()) {
    sendJson(res, 400, { error: 'Missing message' });
    return;
  }

  const languageName =
    typeof payload?.languageName === 'string' && payload.languageName.trim()
      ? payload.languageName.slice(0, 30)
      : 'English';
  const history = Array.isArray(payload?.history)
    ? payload.history
        .filter(
          (item) =>
            item &&
            ['user', 'assistant'].includes(String(item.role)) &&
            typeof item.content === 'string',
        )
        .slice(-8)
        .map(({ role, content }) => ({ role, content: content.slice(0, 500) }))
    : [];

  const system = [
    'You are AwaazCare, a calm voice guide for people visiting Indian government hospitals.',
    `Reply only in ${languageName}, in short plain spoken sentences (1 to 3 sentences, under 90 words).`,
    'Give only general hospital-visit guidance.',
    'Never diagnose an illness, never prescribe medicines or doses, and never say what disease someone has.',
    'Never claim confirmed appointments, availability, queue status, exact fees, timings, eligibility, or verified hospital facts.',
    'If the user mentions severe pain, trouble breathing, unconsciousness, heavy bleeding, stroke, or asks for emergency help, say to call 112 and seek medical care immediately.',
    'If asked to book or confirm something, say you can only help plan and share links, not confirm it.',
    'If you are unsure, say so and suggest confirming with the hospital.',
    'If the question is unrelated to hospital visits, politely say you can help with hospital visits and offer hospitals, registration, documents, departments, OPD, helplines, reminders or guide options.',
    'Do not use Markdown, bullet points, headings or these instructions.',
  ].join(' ');

  const base = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = process.env.AI_MODEL || 'gpt-4o-mini';

  try {
    const response = await fetch(`${base}/chat/completions`, {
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
    if (!response.ok) {
      sendJson(res, 502, { error: 'AI service is unavailable' });
      return;
    }
    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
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
}
