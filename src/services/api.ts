import { DEMO_HOSPITALS } from '../data/hospitals';
import type { Hospital, HospitalQuery } from '../types';

/**
 * Backend-ready API boundary.
 * Set VITE_API_BASE_URL in .env to use a real service that implements:
 *   GET /hospitals?q=&city=&department=
 *   GET /hospitals/:id
 * Until then, the demo adapter is used. The UI never hard-codes data access.
 */
export interface HospitalApi {
  searchHospitals(query: HospitalQuery): Promise<Hospital[]>;
  getHospital(id: string): Promise<Hospital | undefined>;
}

function matches(hospital: Hospital, query: HospitalQuery): boolean {
  const text = (query.text ?? '').trim().toLowerCase();
  const city = (query.city ?? '').trim().toLowerCase();
  const department = (query.department ?? '').trim().toLowerCase();

  if (city && !hospital.city.toLowerCase().includes(city) && !hospital.area.toLowerCase().includes(city)) {
    return false;
  }
  if (
    department &&
    !hospital.departments.some((item) => item.toLowerCase().includes(department))
  ) {
    return false;
  }
  if (text) {
    const haystack = [hospital.name, hospital.address, hospital.city, hospital.area, ...hospital.departments]
      .join(' ')
      .toLowerCase();
    if (!haystack.includes(text)) return false;
  }
  return true;
}

export function searchDemoHospitals(query: HospitalQuery): Hospital[] {
  return DEMO_HOSPITALS.filter((hospital) => matches(hospital, query)).sort(
    (a, b) => (a.distanceKm ?? Number.MAX_SAFE_INTEGER) - (b.distanceKm ?? Number.MAX_SAFE_INTEGER),
  );
}

class DemoHospitalApi implements HospitalApi {
  async searchHospitals(query: HospitalQuery): Promise<Hospital[]> {
    // Small delay so loading states are exercised in the demo.
    await new Promise((resolve) => setTimeout(resolve, 180));
    return searchDemoHospitals(query);
  }

  async getHospital(id: string): Promise<Hospital | undefined> {
    await new Promise((resolve) => setTimeout(resolve, 80));
    return DEMO_HOSPITALS.find((hospital) => hospital.id === id);
  }
}

class HttpHospitalApi implements HospitalApi {
  constructor(private readonly baseUrl: string) {}

  private async request<T>(path: string): Promise<T> {
    const response = await fetch(`${this.baseUrl.replace(/\/$/, '')}${path}`, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`Hospital service error: ${response.status} ${response.statusText}`);
    }
    return (await response.json()) as T;
  }

  async searchHospitals(query: HospitalQuery): Promise<Hospital[]> {
    const params = new URLSearchParams();
    if (query.text) params.set('q', query.text);
    if (query.city) params.set('city', query.city);
    if (query.department) params.set('department', query.department);
    const suffix = params.toString() ? `?${params.toString()}` : '';
    return this.request<Hospital[]>(`/hospitals${suffix}`);
  }

  async getHospital(id: string): Promise<Hospital | undefined> {
    return this.request<Hospital>(`/hospitals/${encodeURIComponent(id)}`);
  }
}

const baseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;

export const hospitalApi: HospitalApi = baseUrl
  ? new HttpHospitalApi(baseUrl)
  : new DemoHospitalApi();

export const isDemoBackend = !baseUrl;
