"""Generate the AwaazCare hackathon pitch deck PDF with prototype screenshots.

Run with any Python environment that has reportlab and pillow installed. The
PDF contains selectable text plus real screenshots from the running app.
"""

from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfgen import canvas

BASE = Path(__file__).parent
OUTPUT = BASE / "AwaazCare-Pitch-Deck.pdf"
SHOTS = BASE / "screenshots"

W, H = 960, 540
MARGIN = 64
FONT = "Helvetica"
BOLD = "Helvetica-Bold"

TEAL = HexColor("#0F766E")
DARK = HexColor("#0F172A")
MUTED = HexColor("#475569")
PALE = HexColor("#F8FAFC")
WHITE = HexColor("#FFFFFF")
LINE = HexColor("#CBD5E1")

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
            "Patients do not know where to register, which department to choose, or what documents to carry.",
            "Government hospital information is scattered, formal, and often English-only.",
            "First-time visitors lose time at reception and wrong counters.",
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
            "Every answer is also on screen; typed fallback and large accessible controls remain available.",
            "All hospital facts are clearly labelled demo/unverified; emergencies always say call 112.",
        ],
    },
    {
        "title": "Prototype: voice answers",
        "subtitle": "A generic nearby-hospital request returns useful demo details",
        "bullets": [
            "Three demo hospitals are spoken and shown: name, city, address, phone and example timings.",
            "No ambiguity message and no fabricated verified facts; the demo warning stays visible.",
        ],
        "images": [
            {"path": SHOTS / "01-voice-near-hospital.png", "label": "Voice screen: 'find me a near hospital' -> three demo hospital details"},
        ],
    },
    {
        "title": "Prototype: home and hospitals",
        "subtitle": "Clear entry points and a searchable demo hospital list",
        "bullets": [
            "Dashboard offers Telugu-first language choice, large buttons and journey progress.",
            "Hospital finder shows demo cards with distance, departments, services, contact and map link.",
        ],
        "images": [
            {"path": SHOTS / "02-dashboard.png", "label": "Dashboard"},
            {"path": SHOTS / "03-hospitals.png", "label": "Hospital finder"},
        ],
    },
    {
        "title": "Prototype: guide and appointments",
        "subtitle": "Administrative guidance, never a confirmed booking",
        "bullets": [
            "Registration guide gives eight plain steps plus a document checklist with read-aloud buttons.",
            "Appointments save a plan and official link; the app never claims a confirmed booking or queue status.",
        ],
        "images": [
            {"path": SHOTS / "04-guide.png", "label": "Registration guide"},
            {"path": SHOTS / "05-appointments.png", "label": "Appointment plan"},
        ],
    },
    {
        "title": "Prototype: multilingual voice",
        "subtitle": "Switch language by voice, then keep the same hands-free loop",
        "bullets": [
            "Saying 'awaazcare switch to telugu' changes the UI and the spoken reply.",
            "The typed fallback still works when the microphone is blocked or speech is unsupported.",
        ],
        "images": [
            {"path": SHOTS / "06-voice-telugu.png", "label": "Voice screen after switching to Telugu"},
        ],
    },
    {
        "title": "Dependencies",
        "subtitle": "What it needs to run",
        "bullets": [
            "Frontend: React, TypeScript, Vite, Tailwind, lucide icons.",
            "Speech: browser Web Speech API for input; local voices or same-origin /api/tts for Telugu, Hindi, Tamil output.",
            "Maps: OpenStreetMap embed and Google Maps directions links; internet needed, no API key.",
            "State: localStorage for conversation, journey, appointment plans and reminders; no account or database.",
            "Optional AI fallback: /api/chat with a server-side key; app starts fully without any secret keys.",
            "Hospital records are local demo data, not verified hospital facts.",
        ],
    },
    {
        "title": "Launch plan and why it can work",
        "subtitle": "Small, honest, and directly useful",
        "bullets": [
            "Now: public GitHub repo, Docker one-command start, 3-minute demo, and this deck with prototype images.",
            "Pilot: test with two Hyderabad government hospitals; collect receptionist and patient feedback.",
            "Trust: replace demo entries with approved names, addresses, phone numbers and OPD timings.",
            "Integrate official appointment links, and real queue feeds only where available.",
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


def draw_bullets(pdf, bullets, x, y, width, size=15, line_height=24):
    for bullet in bullets:
        lines = wrap(bullet, FONT, size, width - 26)
        pdf.setFillColor(TEAL)
        pdf.circle(x + 5, y + 5, 3.2, fill=1, stroke=0)
        pdf.setFillColor(DARK)
        pdf.setFont(FONT, size)
        for line in lines:
            pdf.drawString(x + 22, y, line)
            y -= line_height
        y -= 10
    return y


def draw_header(pdf, slide):
    pdf.setFillColor(TEAL)
    pdf.rect(0, H - 14, W, 14, fill=1, stroke=0)

    pdf.setFillColor(DARK)
    pdf.setFont(BOLD, 30)
    pdf.drawString(MARGIN, H - 70, slide["title"])

    pdf.setFillColor(MUTED)
    pdf.setFont(FONT, 15)
    pdf.drawString(MARGIN, H - 98, slide["subtitle"])


def draw_footer(pdf, index):
    pdf.setFillColor(MUTED)
    pdf.setFont(FONT, 10)
    pdf.drawString(MARGIN, 22, "AwaazCare | Telangana | Healthcare access")
    pdf.drawRightString(W - MARGIN, 22, f"{index + 1} / {len(SLIDES)}")


def draw_image_fit(pdf, path, x, y, w, h):
    reader = ImageReader(str(path))
    iw, ih = reader.getSize()
    scale = min(w / iw, h / ih)
    dw, dh = iw * scale, ih * scale
    pdf.drawImage(
        reader,
        x + (w - dw) / 2,
        y + (h - dh) / 2,
        width=dw,
        height=dh,
        preserveAspectRatio=True,
        mask="auto",
    )
    pdf.setStrokeColor(LINE)
    pdf.setLineWidth(1)
    pdf.roundRect(x, y, w, h, 8, fill=0, stroke=1)


def draw_slide(pdf, index, slide):
    pdf.setFillColor(PALE)
    pdf.rect(0, 0, W, H, fill=1, stroke=0)
    draw_header(pdf, slide)

    images = slide.get("images", [])
    if images:
        after_bullets = draw_bullets(
            pdf, slide["bullets"], MARGIN, H - 140, W - 2 * MARGIN, size=13.5, line_height=19
        )
        area_top = max(after_bullets - 6, 150)
        area_bottom = 78
        area_h = area_top - area_bottom
        gap = 16
        img_w = (W - 2 * MARGIN - gap * (len(images) - 1)) / len(images)

        for i, item in enumerate(images):
            x = MARGIN + i * (img_w + gap)
            draw_image_fit(pdf, item["path"], x, area_bottom, img_w, area_h)
            pdf.setFillColor(MUTED)
            pdf.setFont(FONT, 10)
            pdf.drawCentredString(x + img_w / 2, 58, item["label"])
    else:
        draw_bullets(pdf, slide["bullets"], MARGIN, H - 158, W - 2 * MARGIN)

    draw_footer(pdf, index)


def main():
    pdf = canvas.Canvas(str(OUTPUT), pagesize=(W, H))
    pdf.setTitle("AwaazCare - Hackathon Pitch Deck with Prototype Images")
    pdf.setAuthor("AwaazCare")
    pdf.setSubject("Voice-first hospital visit guidance for Telangana")
    for index, slide in enumerate(SLIDES):
        draw_slide(pdf, index, slide)
        pdf.showPage()
    pdf.save()
    print(f"Wrote {OUTPUT} ({len(SLIDES)} slides)")


if __name__ == "__main__":
    main()
