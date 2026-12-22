/** Demonstration booking configuration. Fees are illustrative and optional. */
export const DEMO_SCHEMA_VERSION = 3;

export const DEMO_BOOKING_CONFIG = {
  /** Set to 0 so the demonstration never invents a mandatory platform charge. */
  platformFeePercent: 0,
  halfDayHours: 4,
  fullDayHours: 8,
} as const;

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
