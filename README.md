# AwaazCare

Voice-first guidance for hospital visits: find nearby government hospitals, understand OPD registration, documents, appointments and reminders in Telugu, Hindi, Tamil or English.

## Run locally

Requirements: Node.js 18+ (Node 20/22 recommended).

```bash
npm install
npm run dev
```

Open **http://localhost:5173**.

Production check and preview:

```bash
npm run build
npm run preview
```

Type-check only:

```bash
npm run typecheck
```

## Docker (one command)

Requires Docker Desktop with Compose.

```bash
docker compose up --build
```

Open **http://localhost:5173**. To stop it, press `Ctrl+C` or run `docker compose down`.

This needs no secret keys. The optional `/api/chat` AI fallback stays disabled without a key; every built-in hospital-guidance flow still works. The container uses `vite preview`, so the same-origin `/api/tts` proxy remains available for Telugu, Hindi and Tamil voice output.

Alternative without Compose:

```bash
docker build -t awaazcare .
docker run --rm -p 5173:5173 awaazcare
```

## Deploying the optional live link

`vercel.json` builds `dist`. Vercel serverless routes live in `api/tts.js` and `api/chat.js`, so Telugu/Hindi/Tamil speech and the optional AI fallback work there too. No secret key is needed for the default experience. Add `AI_API_KEY` only if you want ChatGPT-style fallback answers. If you deploy somewhere without those routes, typed fallback still works.

## What works today

| Feature | Status | Notes |
| --- | --- | --- |
| Voice assistant | ✅ | Web Speech API recognition + speech synthesis; mic button, listening/speaking indicators, repeat, stop, pause/resume. Works in Chrome/Edge on desktop and Android. Telugu/Hindi/Tamil use an online voice when the device has no local voice. |
| AwaazCare (wake word) | ✅ | The assistant greets you on open ("Hi, I am AwaazCare. How can I help you today?"), then keeps listening. Say **"awaazcare"** (or "awaaz care") followed by any command: "awaazcare book my appointments", "awaazcare open guide", "awaazcare switch to telugu". Saying just the name gets a short confirmation. "awaazcare switch the language" shifts to the next language; naming a language switches directly. |
| Language selection | ✅ | Telugu, Hindi, Tamil, English. UI text and assistant replies change language; Telugu-first shortcut on the dashboard. |
| Typed fallback | ✅ | Available on the voice screen for browsers without speech support or when microphone permission is denied. |
| Conversation flow | ✅ | Rule-based, one question at a time: asks location, confirms preferred department, then shows hospital cards. Handles registration, documents, appointments, reminders, directions, queue unavailability and emergencies. |
| Hospital finder | ✅ | Search city/area and department, list/map toggle, cards with distance, departments, services, contact and Google Maps directions. |
| Hospital details by voice | ✅ | Ask about a named hospital ("tell me about Osmania General Hospital", "when does Gandhi Hospital open", "jj hospital phone number"). The assistant speaks address, phone, example OPD timings, departments, services and a demo warning. Follow-ups like "what time does it open?" refer to the last hospital. All four languages work. |
| Map view | ✅ | OpenStreetMap embed with marker; no API key required. Needs internet access. |
| Registration guide | ✅ | Eight plain-language steps plus document checklist, each with a "read aloud" button. |
| Appointment assistance | ✅ | Choose hospital, department, date, time; checks for an official booking link; saves a **plan/reminder**, never a confirmed booking. |
| Reminders | ✅ | Local-storage visit/appointment/medicine reminders, done/delete, optional browser notifications while the app is open. |
| Accessibility | ✅ | Large tap targets, high-contrast teal theme, larger-text toggle, keyboard focus rings, mobile bottom navigation. |
| Emergency support | ✅ | 112 call button and urgent-symptom escalation in the assistant. |
| Backend API boundary | ✅ | `src/services/api.ts` switches between demo and HTTP adapters using `VITE_API_BASE_URL`. |

## What needs external APIs / real data

- **Hospital data:** `src/data/hospitals.ts` contains clearly labelled **demo data**. Distances, phone numbers, services and the `timings` shown in voice answers/cards are examples, not verified opening hours. Always confirm with the hospital before travelling. Never use them for real medical decisions.
- **Verified status / live queue status:** No reliable public feed is wired in. The UI explicitly says queue information is unavailable.
- **Real appointment booking:** The demo booking link (`example.com`) exists only to demonstrate the "link available" state. Real booking requires an official hospital/health-system API and confirmation from that system.
- **Notifications when the app is closed:** Requires a push service/service worker; current reminders only fire while the tab is open.
- **Speech recognition:** Browser-dependent. Safari/Firefox support varies; typed fallback always works. Speech recognition in Chrome sends audio to Google's speech service. The AwaazCare wake loop starts on page load when the browser allows microphone access; if the browser blocks auto-start or speech on load, tap the mic button once to arm it. Voice features on a phone need HTTPS (or localhost); plain `http://192.168.x.x` may block the microphone.
- **Telugu/Hindi/Tamil speech output:** Most Windows systems only ship English voices. The app detects a matching local voice first; if none exists it requests audio through the same-origin `/api/tts` proxy in `vite.config.ts` (Google TTS). Vite dev and preview include this proxy. For static deployment, provide the same `/api/tts?ie=UTF-8&client=tw-ob&tl=te&q=...` route on your backend or set `VITE_TTS_PROXY`. If neither local nor online voice works, the UI shows a localized warning and the typed fallback still works.
- **Maps:** The OpenStreetMap embed and Google Maps directions links require internet access; no key is needed.

## Connecting a real backend

Create `.env` (see `.env.example`):

```env
VITE_API_BASE_URL=https://your-api.example.com
```

Expected endpoints:

- `GET /hospitals?q=&city=&department=` → `Hospital[]`
- `GET /hospitals/:id` → `Hospital`

The `Hospital` shape is defined in `src/types.ts`. On fetch errors the hospital finder shows an error message instead of silently displaying stale data.

## ChatGPT-style answers (optional)

Create `.env.local` in the project root:

```env
AI_API_KEY=your-api-key-here
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
```

Then restart `npm run dev`. Any OpenAI-compatible chat endpoint works; for example Gemini's OpenAI compatibility layer is `https://generativelanguage.googleapis.com/v1beta/openai`.

The key stays on the server in the `/api/chat` route and is never sent to the browser. Known flows (emergency, navigation, hospitals, registration, documents, appointments, reminders, OPD/department/helpline questions) still use the built-in rules instantly. Any other question is sent to the AI service with strict instructions: no diagnosis, no prescriptions, no invented hospital facts, no booking/queue claims, and 112 for emergencies. If no key is configured or the service fails, the app falls back to the local guide with no console-breaking error.

> AI answers can still be wrong. Verify important hospital details with the hospital itself.

## Project structure

```
src/
  components/       UI sections (Dashboard, VoiceAssistant, HospitalFinder, etc.)
  context/          Language, navigation, speech and conversation state
  data/             Multilingual content and demo hospital data
  hooks/            Speech recognition, speech synthesis, local storage
  services/         Backend-ready API boundary, dialogue engine and optional AI client
  types.ts          Shared TypeScript types
```

## Safety note

AwaazCare provides hospital navigation and administrative guidance only. It does not diagnose conditions or confirm appointments. For emergencies call **112**.
