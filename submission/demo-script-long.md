# AwaazCare - longer demo script (about 3 minutes 30 seconds)

Use this only if the updated submission rule says the video must be **greater than 3 minutes**.
If the rule is still **3 minutes or less**, use `submission/demo-script.md` instead.

Keep the browser at `http://localhost:5173/#voice`. Speak slowly and show each screen while explaining it.

## 0:00 - 0:20 | Introduction

```text
Hi judges, I am presenting AwaazCare.
It is an extension of my Round 1 idea.
AwaazCare is a voice-first hospital visit guide for Telangana.
```

## 0:20 - 0:50 | Problem and users

```text
In government hospitals, many patients and attendants do not know where to
register, which department to choose, what documents to carry, or how to ask
for hospital details.

This is harder for first-generation smartphone users and for people who are
more comfortable speaking than typing.

Information is often English-only or scattered across notices, so visitors
lose time at counters and sometimes go to the wrong department.
```

## 0:50 - 1:20 | Solution

```text
AwaazCare solves this with a hands-free voice loop.

The user says "awaazcare" and a command.
The assistant answers, speaks the answer, and keeps listening.
So the user does not need to tap the mic again and again.

It supports Telugu, Hindi, Tamil and English, and every screen also has a
typed fallback and large accessible buttons.
```

## 1:20 - 1:55 | Demo: nearby hospitals

Type or say:

```text
find me a near hospital
```

```text
Here I ask for a nearby hospital.

AwaazCare gives details for a few demo hospitals: name, city, address, phone
number and example OPD timings.

It does not say "more than one hospital has that name" and it does not invent
verified facts. The demo warning stays visible.
```

## 1:55 - 2:20 | Demo: appointments

Type or say:

```text
awaazcare book my appointments
```

```text
Now I say "awaazcare book my appointments".
The Appointments screen opens.

AwaazCare only saves an appointment plan and an official link.
It never claims a confirmed booking, availability, or queue status.
```

## 2:20 - 2:45 | Demo: registration guide and documents

Type or say:

```text
awaazcare open guide
```

```text
Next I open the Guide.

It gives registration steps and a document checklist.
Each item can be read aloud, which helps low-literacy and low-vision users.
```

## 2:45 - 3:05 | Demo: language switch

Type or say:

```text
awaazcare switch to telugu
```

```text
Now I switch language by voice.

The interface and the spoken reply both change to Telugu.
The same hands-free loop continues in the selected language.
```

## 3:05 - 3:20 | Safety

```text
Safety is built in.

There is a visible 112 button.
If someone mentions severe symptoms, AwaazCare says to call 112 immediately.

It does not diagnose, does not prescribe medicines, and does not invent
hospital facts.
```

## 3:20 - 3:40 | Running it and close

Show README line:

```bash
docker compose up --build
```

```text
Judges can run the project with one command:
"docker compose up --build".

No secret keys are needed. Every built-in guidance flow works without any AI
service. The GitHub repo, demo video and pitch deck are public.

Our launch plan is to pilot with two Hyderabad government hospitals, replace
demo data with approved details, add official appointment links, and then
scale to more districts.

AwaazCare helps a visitor reach the right counter with the right documents,
faster and with less stress. Thank you.
```

## Length control

- If the video is still under 3 minutes, speak slower or add 10 seconds on the Guide screen.
- If it is over 4 minutes, shorten the problem section.
- Aim for **3:15 to 3:40**.
