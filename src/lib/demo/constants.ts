/** Demonstration booking configuration. Fees are illustrative and optional. */
export const DEMO_SCHEMA_VERSION = 10;

export const DEMO_BOOKING_CONFIG = {
  /** Set to 0 so the demonstration never invents a mandatory platform charge. */
  platformFeePercent: 0,
  halfDayHours: 4,
  fullDayHours: 8,
} as const;

export const PAKISTAN_CITIES = ["Karachi", "Islamabad", "Lahore", "Peshawar", "Quetta"] as const;

export const KARACHI_AREAS = [
  "Malir Cantt",
  "DHA",
  "Clifton",
  "PECHS",
  "Gulshan-e-Iqbal",
  "North Nazimabad",
  "Bahadurabad",
  "Gulistan-e-Johar",
  "Shahrah-e-Faisal",
] as const;

export const CITY_AREAS: Record<(typeof PAKISTAN_CITIES)[number], readonly string[]> = {
  Karachi: KARACHI_AREAS,
  Islamabad: ["F-6", "F-7", "F-8", "F-10", "G-9", "Blue Area", "Bahria Enclave", "I-8"],
  Lahore: ["Gulberg", "DHA Lahore", "Johar Town", "Model Town", "Lahore Cantt", "Garden Town", "Bahria Town Lahore"],
  Peshawar: ["University Town", "Hayatabad", "Peshawar Saddar", "Peshawar Cantt", "Gulbahar", "Warsak Road"],
  Quetta: ["Jinnah Town", "Satellite Town", "Quetta Cantt", "Samungli Road", "Brewery Road", "Zarghoon Road"],
};

export const ALL_AREAS = PAKISTAN_CITIES.flatMap((city) => [...CITY_AREAS[city]]);

export const LOCATION_OPTIONS = [...PAKISTAN_CITIES, ...ALL_AREAS];

export function isPakistanCity(value: string): value is (typeof PAKISTAN_CITIES)[number] {
  return (PAKISTAN_CITIES as readonly string[]).includes(value);
}

export function neighbourhoodsForCities(cities: string[]): string[] {
  const selected = cities.filter(isPakistanCity);
  if (selected.length === 0) return [...ALL_AREAS];
  return selected.flatMap((city) => [...CITY_AREAS[city]]);
}

export function locationOptionsForSelection(selected: string[]): string[] {
  return [...PAKISTAN_CITIES, ...neighbourhoodsForCities(selected.filter(isPakistanCity))];
}

export function keepLocationsForCities(selected: string[]): string[] {
  const cities = selected.filter(isPakistanCity);
  if (cities.length === 0) return selected;
  const allowed = new Set(neighbourhoodsForCities(cities));
  return selected.filter((item) => isPakistanCity(item) || allowed.has(item));
}

export const AREA_COORDINATES: Record<string, { lat: number; lng: number }> = {
  "Malir Cantt": { lat: 24.8934, lng: 67.2071 },
  DHA: { lat: 24.8131, lng: 67.067 },
  Clifton: { lat: 24.8138, lng: 67.0299 },
  PECHS: { lat: 24.873, lng: 67.06 },
  "Gulshan-e-Iqbal": { lat: 24.918, lng: 67.097 },
  "North Nazimabad": { lat: 24.934, lng: 67.037 },
  Bahadurabad: { lat: 24.882, lng: 67.068 },
  "Gulistan-e-Johar": { lat: 24.925, lng: 67.137 },
  "Shahrah-e-Faisal": { lat: 24.86, lng: 67.08 },
  "F-6": { lat: 33.729, lng: 73.074 },
  "F-7": { lat: 33.721, lng: 73.057 },
  "F-8": { lat: 33.71, lng: 73.04 },
  "F-10": { lat: 33.693, lng: 73.012 },
  "G-9": { lat: 33.69, lng: 73.03 },
  "Blue Area": { lat: 33.708, lng: 73.055 },
  "Bahria Enclave": { lat: 33.55, lng: 73.15 },
  "I-8": { lat: 33.668, lng: 73.075 },
  Gulberg: { lat: 31.51, lng: 74.344 },
  "DHA Lahore": { lat: 31.47, lng: 74.41 },
  "Johar Town": { lat: 31.47, lng: 74.29 },
  "Model Town": { lat: 31.48, lng: 74.32 },
  "Lahore Cantt": { lat: 31.52, lng: 74.38 },
  "Garden Town": { lat: 31.5, lng: 74.32 },
  "Bahria Town Lahore": { lat: 31.37, lng: 74.18 },
  "University Town": { lat: 33.999, lng: 71.49 },
  Hayatabad: { lat: 33.98, lng: 71.44 },
  "Peshawar Saddar": { lat: 34.0, lng: 71.54 },
  "Peshawar Cantt": { lat: 34.005, lng: 71.545 },
  Gulbahar: { lat: 34.02, lng: 71.56 },
  "Warsak Road": { lat: 34.03, lng: 71.5 },
  "Jinnah Town": { lat: 30.19, lng: 67.01 },
  "Satellite Town": { lat: 30.2, lng: 66.99 },
  "Quetta Cantt": { lat: 30.18, lng: 67.0 },
  "Samungli Road": { lat: 30.21, lng: 66.97 },
  "Brewery Road": { lat: 30.185, lng: 66.995 },
  "Zarghoon Road": { lat: 30.195, lng: 67.015 },
};

export const CITY_COORDINATES: Record<(typeof PAKISTAN_CITIES)[number], { lat: number; lng: number }> = {
  Karachi: { lat: 24.86, lng: 67.01 },
  Islamabad: { lat: 33.684, lng: 73.048 },
  Lahore: { lat: 31.52, lng: 74.358 },
  Peshawar: { lat: 34.015, lng: 71.525 },
  Quetta: { lat: 30.18, lng: 66.975 },
};

export const CLINICAL_AMENITIES = [
  "Digital X-ray",
  "Dental chair",
  "Dental assistant",
  "Sterilization equipment",
  "Intraoral camera",
  "Laser equipment",
  "Consultation room",
  "Treatment bed",
] as const;

export const WEEKDAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;
