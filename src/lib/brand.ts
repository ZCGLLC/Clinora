/**
 * Centralized Clinora brand and business settings.
 * Change the platform name, colors, and contact details here.
 */
export const brand = {
  name: "Clinora",
  legalName: "Clinora Technologies",
  tagline: "Your practice. Your terms.",
  description:
    "Rent fully equipped clinical spaces, discover visiting opportunities and connect with qualified healthcare professionals across Pakistan.",
  currency: "PKR",
  currencySymbol: "Rs",
  locale: "en-PK",
  timezone: "Asia/Karachi",
  country: "Pakistan",
  launchSpecialties: ["Dentistry", "Dermatology", "Aesthetic Medicine"] as const,
  contact: {
    email: "hello@clinora.pk",
    supportEmail: "support@clinora.pk",
    phone: "+92 21 0000 0000",
    address: "Karachi, Islamabad, Lahore, Peshawar and Quetta",
  },
  social: {
    linkedin: "#",
    twitter: "#",
    instagram: "#",
  },
  urls: {
    privacy: "/legal/privacy",
    terms: "/legal/terms",
    cookies: "/legal/cookies",
  },
} as const;

export const colors = {
  primaryDark: "#102A36",
  primaryTeal: "#087F78",
  secondaryTeal: "#DDF3EE",
  background: "#FAFBFA",
  white: "#FFFFFF",
  primaryText: "#142D36",
  secondaryText: "#64748B",
  borders: "#E5EAE9",
  success: "#0F766E",
  warning: "#B45309",
  danger: "#B91C1C",
  muted: "#F3F6F5",
} as const;

export type BrandConfig = typeof brand;
