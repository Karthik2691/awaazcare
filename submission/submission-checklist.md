# AwaazCare hackathon submission checklist

Submit only once. The three required items are below. The live link is optional.

## 1. Code on GitHub - required

- Project name: **AwaazCare**
- Make the repository **public**.
- Push the whole project root, including:
  - `Dockerfile`
  - `docker-compose.yml`
  - `README.md`
  - `package.json` and `package-lock.json`
  - `src/`
- Do **not** commit `.env`, `.env.local`, `node_modules/`, or `dist/`. `.gitignore` already excludes them.
- One-command startup for judges:

  ```bash
  docker compose up --build
  ```

  Then open `http://localhost:5173`.

- Paste the public repo URL into the form, for example:
  `https://github.com/<your-username>/awaazcare`

## 2. YouTube demo - required

- Upload a recording that is **3 minutes or less**.
- Follow `submission/demo-script.md` if the rule is 3 minutes or less.
- If the rule says greater than 3 minutes, follow `submission/demo-script-long.md` (about 3:30).
- Set visibility to **public** or **unlisted**.
- Paste the YouTube URL into the form.

## 3. Pitch deck PDF - required

- Choose this file in the form:
  `submission/AwaazCare-Pitch-Deck.pdf`
- It is 10 slides, about 1.5 MB, and contains selectable text plus 6 real prototype screenshots.
- It covers: problem, users, solution, prototype evidence, dependencies, launch plan, and why it can work.
- Source screenshots are in `submission/screenshots/`.
- Text-only source is in `submission/pitch-deck-content.md`.

## 4. Live link - optional

- Vercel: import the GitHub repo and deploy; `vercel.json`, `api/tts.js`, and `api/chat.js` are already included. No secret key is needed.
- Docker hosts such as Render, Railway, or Fly.io: the `/api/tts` route works exactly like local preview.
- Other static hosts: the app opens and typed fallback works, but Indian-language speech needs an equivalent `/api/tts` route.
- Check that the link opens before submitting. Do not submit a dead link.

## Before you submit

- [ ] GitHub repo is public.
- [ ] App starts with `docker compose up --build` and no secret keys.
- [ ] YouTube demo is public or unlisted and under 3 minutes.
- [ ] Pitch deck is the PDF from `submission/`.
- [ ] All links stay public and working until 2 Dec.
- [ ] Read the build requirements to the end.
