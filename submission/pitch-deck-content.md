# AwaazCare pitch deck - text version

## 1. AwaazCare

Voice-first hospital visit guidance for Telangana.

- Hands-free help from the first question to the OPD counter.
- Built for low-literacy and multilingual patients and attendants.
- Working React prototype: voice, typed fallback, demo hospitals, reminders.

## 2. Problem

Getting care is hard before the doctor even sees you.

- Patients and attendants do not know where to register, which department to choose, or what documents to carry.
- Government hospital information is scattered, formal, and often available only in English or dense notices.
- First-time visitors lose time at reception, counters, and wrong departments.
- Emergency signs are easy to miss; people need a clear 112 instruction.

## 3. Users

Who uses AwaazCare.

- Patients visiting government hospitals in Telangana, especially first-generation smartphone users.
- Family attendants who manage registration, documents, appointments, and reminders.
- People more comfortable speaking than typing: Telugu, Hindi, Tamil, or English.
- Users with low vision or low digital confidence who need large targets and spoken answers.

## 4. Solution

One hands-free voice loop, in the user's language.

- Say "awaazcare" then a command; the assistant answers and keeps listening, so no repeated taps are needed.
- Voice navigation opens Guide, Appointments, Hospitals, Reminders, Prep, and Summary.
- Ask naturally for nearby hospitals, registration steps, documents, department choice, helplines, or one hospital's details.
- Answers are short and spoken; every screen also has a typed fallback and large accessible controls.
- All hospital facts are clearly labelled demo/unverified; emergencies always say call 112.

## 5. Dependencies

What it needs to run.

- Frontend: React, TypeScript, Vite, Tailwind, lucide icons.
- Speech: browser Web Speech API for input; local voices or same-origin /api/tts for Telugu, Hindi, Tamil output.
- Maps: OpenStreetMap embed and Google Maps directions links; internet needed, no API key.
- State: localStorage for conversation, journey, appointment plans, and reminders; no account or database.
- Optional AI fallback: /api/chat with a server-side key; app starts fully without any secret keys.
- Hospital records are local demo data in src/data/hospitals.ts, not verified hospital facts.

## 6. Launch plan

From prototype to a pilot people can trust.

- Now: public GitHub repo, Dockerfile with one-command start, 3-minute demo, and this deck.
- Pilot: test with two Hyderabad government hospitals; collect receptionist and patient feedback.
- Trust: replace demo entries with approved names, addresses, phone numbers, and OPD timings.
- Integrate: official appointment links and, only where available, real queue or availability feeds.
- Scale: add more Telangana districts and languages; keep 112, no-diagnosis, and no invented-facts rules.

## 7. Why this can work

Small, honest, and directly useful.

- Voice removes the typing barrier; the wake loop removes repeated button presses.
- The assistant gives administrative guidance, not medical diagnosis, so the safety boundary is clear.
- Docker gives judges a reproducible one-command start with no secrets.
- The demo is deliberately labelled demo data; real launches depend on verified hospital partnerships.
- Success measure: a visitor reaches the right counter with the right documents, faster and with less stress.
