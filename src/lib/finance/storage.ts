export const SESSION_KEY = "clinora-earnings-session";
export const SCENARIO_KEY = "clinora-earnings-scenarios";

export type SavedScenario = {
  id: string;
  name: string;
  role: "clinic" | "practitioner";
  createdAt: string;
  payload: unknown;
};

export function readSession<T>(fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as Partial<T>) };
  } catch {
    return fallback;
  }
}

export function writeSession(value: unknown): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(value));
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(SESSION_KEY);
}

export function readScenarios(): SavedScenario[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SCENARIO_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedScenario[];
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

export function writeScenarios(scenarios: SavedScenario[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SCENARIO_KEY, JSON.stringify(scenarios.slice(0, 12)));
}

export function clearSavedFinancialData(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(SESSION_KEY);
  window.localStorage.removeItem(SCENARIO_KEY);
}
