export type LanguageCode = 'en' | 'te' | 'hi' | 'ta';

export type ViewId =
  | 'dashboard'
  | 'voice'
  | 'hospitals'
  | 'guide'
  | 'appointments'
  | 'reminders'
  | 'prep'
  | 'summary';

export interface Hospital {
  id: string;
  name: string;
  address: string;
  city: string;
  area: string;
  distanceKm: number | null;
  phone: string | null;
  /** Demo example only. Never present as verified opening hours. */
  timings?: string;
  departments: string[];
  services: string[];
  emergency: boolean;
  latitude: number;
  longitude: number;
  bookingUrl: string | null;
  /** Demo data is never presented as verified hospital information. */
  dataStatus: 'demo' | 'verified';
  lastChecked: string | null;
  /** Where the record came from. Absent on demo records means the local demo dataset. */
  source?: string;
}

export interface HospitalQuery {
  text?: string;
  city?: string;
  department?: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  hospitalIds?: string[];
  kind?: 'hospitals' | 'steps' | 'info' | 'appointment' | 'reminder' | 'emergency';
}

export type ReminderType = 'appointment' | 'visit' | 'medicine';

export interface Reminder {
  id: string;
  title: string;
  type: ReminderType;
  date: string;
  time: string;
  notes: string;
  done: boolean;
  notify: boolean;
  createdAt: number;
}

export interface AppointmentPlan {
  id: string;
  hospitalId: string;
  department: string;
  date: string;
  time: string;
  status: 'plan';
  createdAt: number;
}

export interface GuideStep {
  title: string;
  detail: string;
}

/** Answers the person has given during the guided hospital visit journey. */
export interface JourneyState {
  need?: string;
  city?: string;
  department?: string;
  hospitalIds?: string[];
  registrationReviewed?: boolean;
  visitPrepared?: boolean;
  updatedAt?: number;
}
