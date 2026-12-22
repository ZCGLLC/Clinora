import { DEMO_BOOKING_CONFIG } from "@/lib/demo/constants";
import type { ClinicResource } from "@/types";

export interface BookingQuoteInput {
  resource: ClinicResource;
  hours: number;
  includeAssistant?: boolean;
  includeEquipment?: boolean;
  includeConsumables?: boolean;
}

export interface BookingQuoteLine {
  label: string;
  amount: number;
  illustrative?: boolean;
}

export interface BookingQuote {
  hours: number;
  rateLabel: string;
  lines: BookingQuoteLine[];
  total: number;
}

export function lowestStartingPrice(resources: ClinicResource[]): number {
  const available = resources.filter((resource) => resource.available && resource.hourlyPrice > 0);
  const pool = available.length > 0 ? available : resources.filter((resource) => resource.hourlyPrice > 0);
  if (pool.length === 0) return 0;
  return Math.min(...pool.map((resource) => resource.hourlyPrice));
}

export function quoteBooking(input: BookingQuoteInput): BookingQuote {
  const hours = Math.max(0, input.hours);
  const lines: BookingQuoteLine[] = [];
  let rental = 0;
  let rateLabel = "Hourly rental";

  if (hours >= DEMO_BOOKING_CONFIG.fullDayHours) {
    rental = input.resource.fullDayPrice;
    rateLabel = "Full-day rate";
  } else if (hours >= DEMO_BOOKING_CONFIG.halfDayHours) {
    rental = input.resource.halfDayPrice;
    rateLabel = "Half-day rate";
  } else {
    rental = Math.round(input.resource.hourlyPrice * hours);
    rateLabel = "Hourly rental";
  }

  if (hours > 0) {
    lines.push({
      label: `${rateLabel} · ${input.resource.name}`,
      amount: rental,
    });
  }

  if (input.includeAssistant && input.resource.assistantCharges) {
    lines.push({
      label: "Assistant support (optional, illustrative)",
      amount: input.resource.assistantCharges,
      illustrative: true,
    });
  }

  if (input.includeEquipment && input.resource.equipmentCharges) {
    lines.push({
      label: "Equipment add-on (optional, illustrative)",
      amount: input.resource.equipmentCharges,
      illustrative: true,
    });
  }

  if (input.includeConsumables && input.resource.additionalCharges?.length) {
    for (const charge of input.resource.additionalCharges) {
      lines.push({
        label: `${charge.label} (optional, illustrative)`,
        amount: charge.amount,
        illustrative: true,
      });
    }
  }

  const subtotal = lines.reduce((sum, line) => sum + line.amount, 0);
  if (DEMO_BOOKING_CONFIG.platformFeePercent > 0 && subtotal > 0) {
    lines.push({
      label: `Platform fee ${DEMO_BOOKING_CONFIG.platformFeePercent}% (illustrative)`,
      amount: Math.round(subtotal * (DEMO_BOOKING_CONFIG.platformFeePercent / 100)),
      illustrative: true,
    });
  }

  return {
    hours,
    rateLabel,
    lines,
    total: lines.reduce((sum, line) => sum + line.amount, 0),
  };
}
