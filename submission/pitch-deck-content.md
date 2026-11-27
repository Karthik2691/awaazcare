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

## 5. Prototype: voice answers

A generic nearby-hospital request returns useful demo details.

- Three demo hospitals are spoken and shown: name, city, address, phone and example timings.
- No ambiguity message and no fabricated verified facts; the demo warning stays visible.
- Screenshot: `submission/screenshots/01-voice-near-hospital.png`

## 6. Prototype: home and hospitals

Clear entry points and a searchable demo hospital list.

- Dashboard offers Telugu-first language choice, large buttons and journey progress.
- Hospital finder shows demo cards with distance, departments, services, contact and map link.
- Screenshots: `submission/screenshots/02-dashboard.png`, `submission/screenshots/03-hospitals.png`

## 7. Prototype: guide and appointments

Administrative guidance, never a confirmed booking.

- Registration guide gives eight plain steps plus a document checklist with read-aloud buttons.
- Appointments save a plan and official link; the app never claims a confirmed booking or queue status.
- Screenshots: `submission/screenshots/04-guide.png`, `submission/screenshots/05-appointments.png`

## 8. Prototype: multilingual voice

Switch language by voice, then keep the same hands-free loop.

- Saying "awaazcare switch to telugu" changes the UI and the spoken reply.
- The typed fallback still works when the microphone is blocked or speech is unsupported.
- Screenshot: `submission/screenshots/06-voice-telugu.png`

## 9. Dependencies

What it needs to run.

- Frontend: React, TypeScript, Vite, Tailwind, lucide icons.
- Speech: browser Web Speech API for input; local voices or same-origin /api/tts for Telugu, Hindi, Tamil output.
- Maps: OpenStreetMap embed and Google Maps directions links; internet needed, no API key.
- State: localStorage for conversation, journey, appointment plans, and reminders; no account or database.
- Optional AI fallback: /api/chat with a server-side key; app starts fully without any secret keys.
- Hospital records are local demo data in src/data/hospitals.ts, not verified hospital facts.

## 10. Launch plan and why it can work

Small, honest, and directly useful.

- Now: public GitHub repo, Dockerfile with one-command start, 3-minute demo, and this deck with prototype images.
- Pilot: test with two Hyderabad government hospitals; collect receptionist and patient feedback.
- Trust: replace demo entries with approved names, addresses, phone numbers, and OPD timings.
- Integrate: official appointment links and, only where available, real queue or availability feeds.
- Scale: add more Telangana districts and languages; keep 112, no-diagnosis, and no invented-facts rules.
- Voice removes the typing barrier; the wake loop removes repeated button presses.
- Docker gives judges a reproducible one-command start with no secrets.
- The demo is deliberately labelled demo data; real launches depend on verified hospital partnerships.
- Success measure: a visitor reaches the right counter with the right documents, faster and with less stress.
