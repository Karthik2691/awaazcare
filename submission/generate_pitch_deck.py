"""Generate the AwaazCare hackathon pitch deck PDF.

Run with any Python environment that has reportlab installed. The generated
PDF contains selectable text (not images), which matches the submission rule
"We read the words, not the pictures".
"""

from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfgen import canvas

OUTPUT = Path(__file__).with_name("AwaazCare-Pitch-Deck.pdf")

W, H = 960, 540
MARGIN = 64
FONT = "Helvetica"
BOLD = "Helvetica-Bold"

SLIDES = [
    {
        "title": "AwaazCare",
        "subtitle": "Voice-first hospital visit guidance for Telangana",
        "bullets": [
            "Hands-free help from the first question to the OPD counter.",
            "Built for low-literacy and multilingual patients and attendants.",
            "Working React prototype: voice, typed fallback, demo hospitals, reminders.",
        ],
    },
    {
        "title": "Problem",
        "subtitle": "Getting care is hard before the doctor even sees you",
        "bullets": [
            "Patients and attendants do not know where to register, which department to choose, or what documents to carry.",
            "Government hospital information is scattered, formal, and often available only in English or dense notices.",
            "First-time visitors lose time at reception, counters, and wrong departments.",
            "Emergency signs are easy to miss; people need a clear 112 instruction.",
        ],
    },
    {
        "title": "Users",
        "subtitle": "Who uses AwaazCare",
        "bullets": [
            "Patients visiting government hospitals in Telangana, especially first-generation smartphone users.",
            "Family attendants who manage registration, documents, appointments, and reminders.",
            "People more comfortable speaking than typing: Telugu, Hindi, Tamil, or English.",
            "Users with low vision or low digital confidence who need large targets and spoken answers.",
        ],
    },
    {
        "title": "Solution",
        "subtitle": "One hands-free voice loop, in the user's language",
        "bullets": [
            "Say 'awaazcare' then a command; the assistant answers and keeps listening, so no repeated taps are needed.",
            "Voice navigation opens Guide, Appointments, Hospitals, Reminders, Prep, and Summary.",
            "Ask naturally for nearby hospitals, registration steps, documents, department choice, helplines, or one hospital's details.",
            "Answers are short and spoken; every screen also has a typed fallback and large accessible controls.",
            "All hospital facts are clearly labelled demo/unverified; emergencies always say call 112.",
        ],
    },
    {
        "title": "Dependencies",
        "subtitle": "What it needs to run",
        "bullets": [
            "Frontend: React, TypeScript, Vite, Tailwind, lucide icons.",
            "Speech: browser Web Speech API for input; local voices or same-origin /api/tts for Telugu, Hindi, Tamil output.",
            "Maps: OpenStreetMap embed and Google Maps directions links; internet needed, no API key.",
            "State: localStorage for conversation, journey, appointment plans, and reminders; no account or database.",
            "Optional AI fallback: /api/chat with a server-side key; app starts fully without any secret keys.",
            "Hospital records are local demo data in src/data/hospitals.ts, not verified hospital facts.",
        ],
    },
    {
        "title": "Launch plan",
        "subtitle": "From prototype to a pilot people can trust",
        "bullets": [
            "Now: public GitHub repo, Dockerfile with one-command start, 3-minute demo, and this deck.",
            "Pilot: test with two Hyderabad government hospitals; collect receptionist and patient feedback.",
            "Trust: replace demo entries with approved names, addresses, phone numbers, and OPD timings.",
            "Integrate: official appointment links and, only where available, real queue or availability feeds.",
            "Scale: add more Telangana districts and languages; keep 112, no-diagnosis, and no invented-facts rules.",
        ],
    },
    {
        "title": "Why this can work",
        "subtitle": "Small, honest, and directly useful",
        "bullets": [
            "Voice removes the typing barrier; the wake loop removes repeated button presses.",
            "The assistant gives administrative guidance, not medical diagnosis, so the safety boundary is clear.",
            "Docker gives judges a reproducible one-command start with no secrets.",
            "The demo is deliberately labelled demo data; real launches depend on verified hospital partnerships.",
            "Success measure: a visitor reaches the right counter with the right documents, faster and with less stress.",
        ],
    },
]


def wrap(text, font, size, max_width):
    lines = []
    current = ""
    for word in text.split():
        candidate = f"{current} {word}".strip()
        if pdfmetrics.stringWidth(candidate, font, size) <= max_width:
            current = candidate
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def draw_slide(pdf, index, slide):
    teal = HexColor("#0F766E")
    dark = HexColor("#0F172A")
    muted = HexColor("#475569")

    pdf.setFillColor(HexColor("#F8FAFC"))
    pdf.rect(0, 0, W, H, fill=1, stroke=0)

    pdf.setFillColor(teal)
    pdf.rect(0, H - 14, W, 14, fill=1, stroke=0)

    pdf.setFillColor(dark)
    pdf.setFont(BOLD, 34)
    pdf.drawString(MARGIN, H - 78, slide["title"])

    pdf.setFillColor(muted)
    pdf.setFont(FONT, 16)
    pdf.drawString(MARGIN, H - 110, slide["subtitle"])

    y = H - 158
    for bullet in slide["bullets"]:
        lines = wrap(bullet, FONT, 15, W - 2 * MARGIN - 28)
        pdf.setFillColor(teal)
        pdf.circle(MARGIN + 5, y + 5, 3.2, fill=1, stroke=0)
        pdf.setFillColor(dark)
        pdf.setFont(FONT, 15)
        for line in lines:
            pdf.drawString(MARGIN + 22, y, line)
            y -= 24
        y -= 10

    pdf.setFillColor(muted)
    pdf.setFont(FONT, 10)
    pdf.drawString(MARGIN, 28, "AwaazCare | Telangana | Healthcare access")
    pdf.drawRightString(W - MARGIN, 28, f"{index + 1} / {len(SLIDES)}")


def main():
    pdf = canvas.Canvas(str(OUTPUT), pagesize=(W, H))
    pdf.setTitle("AwaazCare - Hackathon Pitch Deck")
    pdf.setAuthor("AwaazCare")
    pdf.setSubject("Voice-first hospital visit guidance for Telangana")
    for index, slide in enumerate(SLIDES):
        draw_slide(pdf, index, slide)
        pdf.showPage()
    pdf.save()
    print(f"Wrote {OUTPUT} ({len(SLIDES)} slides)")


if __name__ == "__main__":
    main()
