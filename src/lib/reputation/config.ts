export const REVIEW_WINDOW_DAYS = 14;
export const REVIEW_TEXT_LIMIT = 1000;
export const RESPONSE_TEXT_LIMIT = 500;
export const MIN_RATE_RESPONSES = 5;
export const LIMITED_HISTORY_REVIEWS = 5;

export const CLINIC_CATEGORIES = [
  { key: "cleanliness", label: "Cleanliness and hygiene" },
  { key: "equipment", label: "Equipment quality and functionality" },
  { key: "staff", label: "Staff professionalism" },
  { key: "listing", label: "Accuracy of clinic listing" },
  { key: "communication", label: "Communication and responsiveness" },
  { key: "supplies", label: "Availability of promised supplies" },
  { key: "value", label: "Value for money" },
] as const;

export const PRACTITIONER_CATEGORIES = [
  { key: "professionalism", label: "Professionalism" },
  { key: "punctuality", label: "Punctuality" },
  { key: "communication", label: "Communication" },
  { key: "equipment", label: "Equipment handling" },
  { key: "protocols", label: "Adherence to clinic protocols" },
  { key: "reliability", label: "Reliability" },
  { key: "collaboration", label: "Collaboration with clinic staff" },
] as const;

export const CLINIC_TAGS = [
  "Excellent facilities",
  "Professional staff",
  "Clean environment",
  "Well-maintained equipment",
  "Accurate listing",
  "Easy communication",
  "Good value",
  "Organized management",
  "Convenient location",
  "Supportive clinical team",
] as const;

export const PRACTITIONER_TAGS = [
  "Arrived on time",
  "Professional conduct",
  "Excellent communication",
  "Reliable",
  "Organized",
  "Respectful",
  "Collaborative",
  "Responsible equipment handling",
  "Well prepared",
] as const;

export const REPORT_REASONS = [
  "Patient confidentiality concerns",
  "Harassment",
  "Discriminatory content",
  "Personal information",
  "Spam",
  "Fraudulent feedback",
  "Conflict of interest",
  "Retaliatory behavior",
  "Inappropriate content",
] as const;

export const BADGE_THRESHOLDS = {
  highlyRated: { minRating: 4.8, minReviews: 20 },
  frequentlyRebooked: { minRepeatRate: 60, minEngagements: 20 },
  communication: { minRating: 4.8, minReviews: 15 },
  clinicFacilities: { minRating: 4.8, minReviews: 15 },
  clinicStaff: { minRating: 4.8, minReviews: 15 },
  clinicResponsive: { maxHours: 6, minSamples: 8 },
  practitionerReliable: { minRating: 4.8, minReviews: 15 },
  practitionerPunctual: { minRating: 4.8, minReviews: 15 },
} as const;

export const DOUBLE_BLIND_NOTICE =
  "Your review will become visible once both parties have submitted their feedback or the review period has ended.";

export const CONFIDENTIALITY_WARNING =
  "Protect patient confidentiality. Do not include patient names, photographs, contact information, medical records, identifying treatment details or other confidential information.";
