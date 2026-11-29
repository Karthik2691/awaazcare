import { CITY_ALIASES, HOSPITAL_ALIASES, KEYWORDS, LANGUAGES, PHRASES, UI } from '../data/content';
import { DEMO_HOSPITALS } from '../data/hospitals';
import { searchDemoHospitals } from './api';
import type { Hospital, JourneyState, LanguageCode, ViewId } from '../types';

export type AssistantStage = 'idle' | 'awaiting_city' | 'awaiting_department' | 'awaiting_date';

export interface AssistantState {
  stage: AssistantStage;
  city?: string;
  symptom?: string;
  pendingDepartment?: string;
  department?: string;
  visitDate?: string;
  /** Remembers the last hospital discussed so "what time does it open?" works. */
  hospitalId?: string;
}

export interface AssistantReply {
  text: string;
  nextState: AssistantState;
  hospitalIds?: string[];
  navigate?: ViewId;
  language?: LanguageCode;
  kind?: 'hospitals' | 'steps' | 'info' | 'appointment' | 'reminder' | 'emergency';
  /** True when no rule matched, so the caller can ask the AI service. */
  fallback?: boolean;
  /** Facts the guide learned in this turn, so the journey can remember them. */
  journeyPatch?: Partial<JourneyState>;
}

export const initialAssistantState: AssistantState = { stage: 'idle' };

type KeywordSet = (typeof KEYWORDS)[LanguageCode];

/** How people say each language name, in all four app languages. */
const LANGUAGE_WORDS: Record<LanguageCode, string[]> = {
  en: ['english', 'ఇంగ్లీష్', 'अंग्रेज़ी', 'अंग्रेजी', 'ஆங்கிலம்'],
  te: ['telugu', 'తెలుగు', 'तेलुगु', 'தெலுங்கு'],
  hi: ['hindi', 'హిందీ', 'हिंदी', 'இந்தி'],
  ta: ['tamil', 'தமிழ்', 'తమిళం', 'तमिल'],
};

const normalize = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[\u200C\u200D]/g, '')
    .replace(/[^\p{L}\p{M}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function editDistance(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const table = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  for (let i = 0; i < rows; i += 1) table[i][0] = i;
  for (let j = 0; j < cols; j += 1) table[0][j] = j;
  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      table[i][j] = Math.min(
        table[i - 1][j] + 1,
        table[i][j - 1] + 1,
        table[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return table[rows - 1][cols - 1];
}

function wordMatches(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 4 || b.length < 4) return false;
  // Same first and last letters prevent unrelated short words from colliding
  // (for example "feel" and "fees") while still allowing "gude" for "guide".
  if (a[0] !== b[0] || a[a.length - 1] !== b[b.length - 1]) return false;
  if (Math.abs(a.length - b.length) > 2) return false;
  const limit = Math.min(a.length, b.length) >= 7 ? 2 : 1;
  return editDistance(a, b) <= limit;
}

/** Accepts exact words, small spelling mistakes and natural phrasing. */
const includesAny = (text: string, words: string[]): boolean => {
  const hay = normalize(text);
  const tokens = hay.split(' ').filter(Boolean);
  return words.some((word) => {
    const needle = normalize(word);
    if (!needle) return false;
    // Short keywords must be whole words: "fee" must not match "feel".
    if (needle.length >= 4 && hay.includes(needle)) return true;
    const parts = needle.split(' ');
    if (parts.length === 1) {
      const part = parts[0];
      return tokens.some((token) => token === part || wordMatches(token, part));
    }
    return tokens.some((_, index) =>
      parts.every((part, offset) => {
        const token = tokens[index + offset];
        if (!token) return false;
        if (part.length < 4) return part === token;
        return part === token || wordMatches(part, token);
      }),
    );
  });
};

/** Match words from every supported language, even if the selected language differs. */
function allKeywords(language: LanguageCode): KeywordSet {
  const merged: KeywordSet = { ...KEYWORDS[language] };
  for (const meta of LANGUAGES) {
    const source = KEYWORDS[meta.code];
    const record = merged as unknown as Record<string, string[] | KeywordSet['navCommands']>;
    for (const key of Object.keys(source) as (keyof KeywordSet)[]) {
      const value = source[key];
      if (key === 'navCommands') {
        merged.navCommands = [...merged.navCommands, ...(value as KeywordSet['navCommands'])];
      } else {
        record[key] = Array.from(
          new Set([...(record[key] as string[]), ...(value as string[])]),
        );
      }
    }
  }
  return merged;
}

function extractCity(text: string, language: LanguageCode): string | undefined {
  const lower = text.toLowerCase();
  for (const lang of LANGUAGES) {
    const aliases = CITY_ALIASES[lang.code];
    for (const [alias, canonical] of Object.entries(aliases)) {
      if (lower.includes(alias.toLowerCase())) return canonical;
    }
    for (const canonical of new Set(Object.values(aliases))) {
      if (lower.includes(canonical.toLowerCase())) return canonical;
    }
  }
  void language;
  return undefined;
}

function detectDepartment(text: string, language: LanguageCode): string | undefined {
  const words = allKeywords(language);
  if (includesAny(text, words.ortho)) return 'Orthopedics';
  if (includesAny(text, words.eye)) return 'Ophthalmology';
  if (includesAny(text, words.dental)) return 'Dentistry';
  if (includesAny(text, words.child)) return 'Pediatrics';
  if (includesAny(text, words.heart)) return 'Cardiology';
  if (includesAny(text, words.skin)) return 'Dermatology';
  if (includesAny(text, words.fever)) return 'General Medicine';
  return undefined;
}

function detectVisitDate(text: string, language: LanguageCode): string | undefined {
  const words = allKeywords(language);
  if (includesAny(text, words.today)) return 'today';
  if (includesAny(text, words.tomorrow)) return 'tomorrow';
  return undefined;
}

function cleanArea(text: string): string {
  return text
    .replace(/[?.!]/g, '')
    .replace(
      /\b(i need|i want|find|show|nearby|government|hospital|doctor|for|please|the|a|my|to|ఆసుపత్రి|అవసరం|చూపించు|अस्पताल|चाहिए|தேவை|மருத்துவமனை)\b/gi,
      '',
    )
    .trim();
}

const WAKE_WORDS = ['awaazcare', 'aawazcare', 'avaazcare', 'avazcare', 'aavazcare', 'aawajcare'];
const WAKE_PAIRS = [
  ['awaaz', 'care'],
  ['aawaz', 'care'],
  ['avaaz', 'care'],
  ['avaz', 'care'],
  ['aavaz', 'care'],
];

/**
 * Removes the spoken assistant name from a command, so
 * "awaazcare book my appointments" becomes "book my appointments".
 * Also accepts common speech-to-text variants and the two-word form.
 */
export function stripWakeWord(input: string): { text: string; heard: boolean } {
  const tokens = normalize(input).split(' ').filter(Boolean);
  const kept: string[] = [];
  let heard = false;
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (
      !heard &&
      WAKE_PAIRS.some(([first, second]) => token === first && tokens[index + 1] === second)
    ) {
      heard = true;
      index += 1;
      continue;
    }
    if (!heard && WAKE_WORDS.some((word) => token === word || wordMatches(token, word))) {
      heard = true;
      continue;
    }
    kept.push(token);
  }
  return { text: kept.join(' '), heard };
}

function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');
}

/**
 * Finds which demo hospital a spoken name most likely refers to. A city match
 * is weighted heavily so "Government General Hospital in Chennai" does not
 * select the Hyderabad record with the same name.
 */
function findNamedHospital(input: string, language: LanguageCode): { hospital: Hospital; score: number }[] {
  const city = extractCity(input, language);
  const matches: { hospital: Hospital; score: number }[] = [];
  for (const hospital of DEMO_HOSPITALS) {
    // A city or area alone must never count as a hospital name. Otherwise a
    // request like "hospital in Hyderabad" looks like many same-name hospitals.
    let nameScore = 0;
    if (includesAny(input, HOSPITAL_ALIASES[hospital.id] ?? [])) nameScore += 3;
    if (includesAny(input, [hospital.name])) nameScore += 2;
    if (nameScore < 2) continue;

    let score = nameScore;
    if (includesAny(input, [hospital.area])) score += 1;
    if (city && city === hospital.city) score += 4;
    if (city && city !== hospital.city) score -= 5;
    if (score >= 2) matches.push({ hospital, score });
  }
  return matches.sort((a, b) => b.score - a.score);
}

function describeHospital(hospital: Hospital, language: LanguageCode): string {
  const phrases = PHRASES[language];
  const ui = UI[language];
  return [
    fillTemplate(phrases.detailIntro, { name: hospital.name, city: hospital.city }),
    fillTemplate(phrases.detailAddress, { address: hospital.address }),
    `${ui.contact}: ${hospital.phone ?? ui.notAvailable}.`,
    fillTemplate(phrases.detailTimings, { timings: hospital.timings ?? ui.notAvailable }),
    `${ui.departments}: ${hospital.departments.join(', ')}.`,
    `${ui.services}: ${hospital.services.join(', ')}.`,
    phrases.demoWarning,
  ].join(' ');
}

/** A shorter hospital summary for "find me a nearby hospital" requests. */
function summarizeHospital(hospital: Hospital, language: LanguageCode): string {
  const phrases = PHRASES[language];
  const ui = UI[language];
  return [
    fillTemplate(phrases.detailIntro, { name: hospital.name, city: hospital.city }),
    fillTemplate(phrases.detailAddress, { address: hospital.address }),
    `${ui.contact}: ${hospital.phone ?? ui.notAvailable}.`,
    fillTemplate(phrases.detailTimings, { timings: hospital.timings ?? ui.notAvailable }),
  ].join(' ');
}

/** Gives a few demo hospital details instead of only asking which hospital. */
function fewHospitalReply(text: string, language: LanguageCode): AssistantReply | undefined {
  const city = extractCity(text, language);
  const hospitals = city ? searchDemoHospitals({ city }) : DEMO_HOSPITALS.slice(0, 3);
  if (hospitals.length === 0) return undefined;

  const picked = hospitals.slice(0, 3);
  const hospitalIds = picked.map((hospital) => hospital.id);
  const summaries = picked
    .map((hospital, index) => `${index + 1}. ${summarizeHospital(hospital, language)}`)
    .join(' ');
  const phrases = PHRASES[language];
  return {
    text: `${phrases.nearbyDetailsIntro} ${summaries} ${phrases.demoWarning}`,
    nextState: { stage: 'idle', city, hospitalId: hospitalIds[0] },
    hospitalIds,
    kind: 'hospitals',
    journeyPatch: { city, hospitalIds },
  };
}

/**
 * Rule-based multilingual dialogue manager.
 * It is deterministic and intentionally conservative: no invented availability,
 * diagnoses, or hospital facts. Replace with an LLM/backend later if desired.
 */
export function respondToUser(
  input: string,
  language: LanguageCode,
  state: AssistantState,
): AssistantReply {
  const text = normalize(input);
  const words = allKeywords(language);
  const phrases = PHRASES[language];
  const idle = (): AssistantState => ({ stage: 'idle', hospitalId: state.hospitalId });

  if (!text) {
    return { text: phrases.fallback, nextState: state, fallback: true };
  }

  // Safety first: severe symptoms and emergencies never get mixed with admin guidance.
  if (includesAny(text, words.severe)) {
    return { text: phrases.severe, nextState: idle(), kind: 'emergency' };
  }
  if (includesAny(text, words.emergency)) {
    return { text: phrases.emergency, nextState: idle(), kind: 'emergency' };
  }
  if (includesAny(text, words.thanks)) {
    return { text: phrases.thanks, nextState: idle() };
  }

  // "switch the language" shifts to the next language; naming one switches to it.
  if (includesAny(text, words.languageSwitch)) {
    const named = LANGUAGES.find((meta) => includesAny(text, LANGUAGE_WORDS[meta.code]));
    const currentIndex = LANGUAGES.findIndex((meta) => meta.code === language);
    const target = named ?? LANGUAGES[(currentIndex + 1) % LANGUAGES.length];
    return {
      text: fillTemplate(PHRASES[target.code].languageSwitched, {
        language: target.nativeLabel,
      }),
      language: target.code,
      nextState: idle(),
      kind: 'info',
    };
  }

  // Details of one particular hospital: name, address, phone, example timings,
  // departments and services. This stays demo data and is always marked as such.
  const namedHospitals = findNamedHospital(text, language);
  const wantsDetails = includesAny(text, words.hospitalDetails);
  const genericFind = includesAny(text, [
    'find a hospital',
    'find hospital',
    'nearby hospital',
    'hospital near me',
    'list of hospitals',
    'show hospitals',
    'government hospital',
  ]);
  const bestHospital = namedHospitals[0];
  if (wantsDetails || (bestHospital && !genericFind)) {
    if (!bestHospital) {
      const remembered = state.hospitalId
        ? DEMO_HOSPITALS.find((item) => item.id === state.hospitalId)
        : undefined;
      if (remembered) {
        return {
          text: describeHospital(remembered, language),
          nextState: idle(),
          hospitalIds: [remembered.id],
          kind: 'hospitals',
        };
      }
      return { text: phrases.detailAsk, nextState: idle(), kind: 'info' };
    }
    if (namedHospitals.length > 1 && namedHospitals[1].score === bestHospital.score) {
      return { text: phrases.detailAmbiguous, nextState: idle(), kind: 'info' };
    }
    const { hospital } = bestHospital;
    return {
      text: describeHospital(hospital, language),
      nextState: { stage: 'idle', city: hospital.city, hospitalId: hospital.id },
      hospitalIds: [hospital.id],
      kind: 'hospitals',
      journeyPatch: { city: hospital.city, hospitalIds: [hospital.id] },
    };
  }

  // General hospital-visit information. These answers stay high level and
  // never claim hospital-specific fees, timings, eligibility or availability.
  if (includesAny(text, words.helpline)) {
    return { text: phrases.helplines, nextState: idle(), kind: 'info' };
  }
  if (includesAny(text, words.faq)) {
    return { text: phrases.faq, nextState: idle(), kind: 'info' };
  }
  if (includesAny(text, words.department)) {
    return { text: phrases.department, nextState: idle(), kind: 'info' };
  }

  // Voice navigation: "open guide", "open reminders", etc.
  const command = words.navCommands.find((item) => includesAny(text, item.words));
  if (command) {
    const label = (UI[language] as unknown as Record<string, string>)[command.labelKey] ?? command.labelKey;
    const disclaimer = command.view === 'appointments' ? ` ${UI[language].appointmentPromise}` : '';
    return {
      text: `${phrases.opening} ${label}.${disclaimer}`,
      nextState: idle(),
      navigate: command.view,
      kind: command.view === 'appointments' ? 'appointment' : 'info',
    };
  }

  // A general nearby-hospital request should give a few demo hospital details
  // straight away, instead of only asking the person to name one hospital.
  if (
    state.stage === 'idle' &&
    !includesAny(text, words.directions) &&
    !detectDepartment(text, language) &&
    (genericFind || includesAny(text, words.hospital))
  ) {
    const nearby = fewHospitalReply(text, language);
    if (nearby) return nearby;
  }

  // Follow-up answers take priority over fresh intents.
  if (state.stage === 'awaiting_department') {
    const isYes = includesAny(text, words.yes);
    const isNo = includesAny(text, words.no);
    if (isYes || isNo) {
      const department = isYes ? state.pendingDepartment : undefined;
      const hospitals = searchDemoHospitals({ city: state.city, department });
      if (hospitals.length === 0) {
        return { text: phrases.noHospitals, nextState: idle() };
      }
      const hospitalIds = hospitals.slice(0, 5).map((hospital) => hospital.id);
      return {
        text: `${phrases.foundHospitals} ${phrases.demoWarning}`,
        nextState: { stage: 'idle', city: state.city, department },
        hospitalIds,
        kind: 'hospitals',
        journeyPatch: { city: state.city, department, hospitalIds },
      };
    }
  }

  if (state.stage === 'awaiting_city') {
    const city = extractCity(text, language) ?? cleanArea(text);
    if (city) {
      const department = detectDepartment(text, language) ?? state.pendingDepartment;
      if (department) {
        return {
          text: phrases.askDepartment,
          nextState: { stage: 'awaiting_department', city, pendingDepartment: department },
          journeyPatch: { city, department: undefined },
        };
      }
      const hospitals = searchDemoHospitals({ city });
      if (hospitals.length === 0) {
        return { text: phrases.noHospitals, nextState: idle() };
      }
      const hospitalIds = hospitals.slice(0, 5).map((hospital) => hospital.id);
      return {
        text: `${phrases.foundHospitals} ${phrases.demoWarning}`,
        nextState: { stage: 'idle', city },
        hospitalIds,
        kind: 'hospitals',
        journeyPatch: { city, hospitalIds },
      };
    }
    return { text: phrases.askLocation, nextState: state };
  }

  if (includesAny(text, words.documents)) {
    return {
      text: `${phrases.documents} ${phrases.demoWarning}`,
      nextState: idle(),
      kind: 'steps',
      journeyPatch: { registrationReviewed: true },
    };
  }
  if (includesAny(text, words.registration)) {
    return {
      text: phrases.registration,
      nextState: idle(),
      kind: 'steps',
      journeyPatch: { registrationReviewed: true },
    };
  }
  if (includesAny(text, words.appointment)) {
    return { text: phrases.appointment, nextState: idle(), kind: 'appointment' };
  }
  if (includesAny(text, words.reminder)) {
    return { text: phrases.reminder, nextState: idle(), kind: 'reminder' };
  }
  if (includesAny(text, words.queue)) {
    return { text: phrases.queueUnavailable, nextState: idle() };
  }
  if (includesAny(text, words.directions)) {
    const city = extractCity(text, language);
    const hospitals = searchDemoHospitals({ city });
    if (hospitals.length === 0) {
      return { text: phrases.askWhichHospital, nextState: { stage: 'awaiting_city' }, navigate: 'hospitals' };
    }
    const hospitalIds = hospitals.slice(0, 5).map((hospital) => hospital.id);
    return {
      text: `${phrases.foundHospitals} ${phrases.demoWarning}`,
      nextState: idle(),
      hospitalIds,
      navigate: 'hospitals',
      kind: 'hospitals',
      journeyPatch: { hospitalIds, city },
    };
  }

  if (includesAny(text, words.hospital) || state.stage === 'awaiting_date') {
    const city = extractCity(text, language);
    const symptomDepartment = detectDepartment(text, language);
    const visitDate = detectVisitDate(text, language);

    if (!city) {
      return {
        text: phrases.askLocation,
        nextState: {
          stage: 'awaiting_city',
          symptom: symptomDepartment ? phrases.departmentOrtho : undefined,
          pendingDepartment: symptomDepartment,
          visitDate,
        },
      };
    }

    if (symptomDepartment) {
      return {
        text: phrases.askDepartment,
        nextState: {
          stage: 'awaiting_department',
          city,
          pendingDepartment: symptomDepartment,
          visitDate,
        },
      };
    }

    const hospitals = searchDemoHospitals({ city });
    if (hospitals.length === 0) {
      return { text: phrases.noHospitals, nextState: idle() };
    }
    const hospitalIds = hospitals.slice(0, 5).map((hospital) => hospital.id);
    return {
      text: `${phrases.foundHospitals} ${phrases.demoWarning}`,
      nextState: { stage: 'idle', city, visitDate },
      hospitalIds,
      kind: 'hospitals',
      journeyPatch: { city, hospitalIds },
    };
  }

  if (includesAny(text, words.medicine)) {
    return { text: phrases.reminder, nextState: idle(), kind: 'reminder' };
  }

  if (includesAny(text, ['hello', 'hi ', 'namaste', 'నమస్తే', 'नमस्ते', 'வணக்கம்'])) {
    return { text: phrases.greeting, nextState: idle() };
  }

  return { text: `${phrases.fallback} ${phrases.noDiagnosis}`, nextState: state, fallback: true };
}
