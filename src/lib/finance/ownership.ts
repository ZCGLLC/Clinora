import { sum } from "@/lib/finance/numbers";

export const OWN_UPFRONT_FIELDS = [
  { key: "deposit", label: "Rental security deposit", refundable: true },
  { key: "renovation", label: "Renovation and interior design", refundable: false },
  { key: "chairs", label: "Dental chairs or treatment equipment", refundable: false },
  { key: "instruments", label: "Medical instruments", refundable: false },
  { key: "furniture", label: "Furniture", refundable: false },
  { key: "sterilization", label: "Sterilization equipment", refundable: false },
  { key: "technology", label: "Technology and software", refundable: false },
  { key: "licensing", label: "Licensing and registration", refundable: false },
  { key: "inventory", label: "Initial inventory", refundable: false },
  { key: "marketing", label: "Marketing launch expenses", refundable: false },
  { key: "other", label: "Other startup expenses", refundable: false },
] as const;

export const OWN_MONTHLY_FIELDS = [
  { key: "rent", label: "Property rent" },
  { key: "staff", label: "Staff salaries" },
  { key: "utilities", label: "Utilities" },
  { key: "maintenance", label: "Equipment maintenance" },
  { key: "cleaning", label: "Cleaning" },
  { key: "consumables", label: "Consumables" },
  { key: "marketing", label: "Marketing" },
  { key: "software", label: "Software subscriptions" },
  { key: "financing", label: "Financing payments" },
  { key: "other", label: "Other operating expenses" },
] as const;

export type OwnUpfront = Record<(typeof OWN_UPFRONT_FIELDS)[number]["key"], number>;
export type OwnMonthly = Record<(typeof OWN_MONTHLY_FIELDS)[number]["key"], number>;

export type OwnershipInput = {
  ownUpfront: OwnUpfront;
  ownMonthly: OwnMonthly;
  equipmentFinanced: boolean;
  hourlyRate: number;
  rentalHoursPerDay: number;
  workingDays: number;
  rentEquipment: number;
  rentStaff: number;
  rentConsumables: number;
  rentOther: number;
  rentUpfront: number;
};

export type CashPoint = {
  month: number;
  owning: number;
  renting: number;
};

export type OwnershipComparison = {
  owningInitialCapital: number;
  rentingInitialCapital: number;
  refundableDeposit: number;
  owningMonthly: number;
  rentingMonthly: number;
  owningAnnual: number;
  rentingAnnual: number;
  owningFirstYear: number;
  rentingFirstYear: number;
  owningThreeYear: number;
  rentingThreeYear: number;
  owningFiveYear: number;
  rentingFiveYear: number;
  initialCapitalDifference: number;
  monthlyExpenseDifference: number;
  fiveYearDifference: number;
  crossoverMonth: number | null;
  crossoverNote: string;
  series: CashPoint[];
  financingNote: string | null;
};

export function defaultOwnershipInput(): OwnershipInput {
  return {
    ownUpfront: {
      deposit: 500000,
      renovation: 1500000,
      chairs: 2500000,
      instruments: 800000,
      furniture: 400000,
      sterilization: 350000,
      technology: 200000,
      licensing: 150000,
      inventory: 300000,
      marketing: 250000,
      other: 0,
    },
    ownMonthly: {
      rent: 250000,
      staff: 180000,
      utilities: 40000,
      maintenance: 25000,
      cleaning: 15000,
      consumables: 60000,
      marketing: 30000,
      software: 8000,
      financing: 0,
      other: 0,
    },
    equipmentFinanced: false,
    hourlyRate: 3000,
    rentalHoursPerDay: 4,
    workingDays: 20,
    rentEquipment: 0,
    rentStaff: 0,
    rentConsumables: 60000,
    rentOther: 0,
    rentUpfront: 0,
  };
}

function nonNegative(record: Record<string, number>): boolean {
  return Object.values(record).every((value) => Number.isFinite(value) && value >= 0);
}

export function compareOwnership(input: OwnershipInput): OwnershipComparison | null {
  if (!nonNegative(input.ownUpfront) || !nonNegative(input.ownMonthly)) return null;
  const rentValues = [
    input.hourlyRate,
    input.rentalHoursPerDay,
    input.workingDays,
    input.rentEquipment,
    input.rentStaff,
    input.rentConsumables,
    input.rentOther,
    input.rentUpfront,
  ];
  if (rentValues.some((value) => !Number.isFinite(value) || value < 0)) return null;
  if (input.rentalHoursPerDay < 1 || input.rentalHoursPerDay > 24) return null;
  if (input.workingDays < 1 || input.workingDays > 31) return null;
  if (input.hourlyRate < 100 || input.hourlyRate > 100000) return null;

  const financedPurchase = input.equipmentFinanced
    ? input.ownUpfront.chairs + input.ownUpfront.instruments + input.ownUpfront.sterilization
    : 0;
  const owningInitialCapital = sum(Object.values(input.ownUpfront)) - financedPurchase;
  const owningMonthly = sum(Object.values(input.ownMonthly));
  const rentingMonthly =
    input.rentalHoursPerDay * input.workingDays * input.hourlyRate +
    input.rentEquipment +
    input.rentStaff +
    input.rentConsumables +
    input.rentOther;
  const rentingInitialCapital = input.rentUpfront;

  const series: CashPoint[] = [];
  for (let month = 0; month <= 60; month += 1) {
    series.push({
      month,
      owning: owningInitialCapital + owningMonthly * month,
      renting: rentingInitialCapital + rentingMonthly * month,
    });
  }

  let crossoverMonth: number | null = null;
  for (let month = 1; month <= 60; month += 1) {
    const previous = series[month - 1];
    const current = series[month];
    if (previous.owning > previous.renting && current.owning <= current.renting) {
      crossoverMonth = month;
      break;
    }
  }

  let crossoverNote =
    "Within five years, the cumulative cash required to open a clinic does not fall below the cumulative cash required to rent.";
  if (series[0].owning <= series[0].renting) {
    crossoverNote =
      "At the start, opening a clinic requires no more cash than the renting assumptions entered.";
    crossoverMonth = 0;
  } else if (crossoverMonth !== null) {
    crossoverNote = `On these assumptions, cumulative owning costs fall to the renting total in month ${crossoverMonth}.`;
  }

  return {
    owningInitialCapital,
    rentingInitialCapital,
    refundableDeposit: input.ownUpfront.deposit,
    owningMonthly,
    rentingMonthly,
    owningAnnual: owningMonthly * 12,
    rentingAnnual: rentingMonthly * 12,
    owningFirstYear: owningInitialCapital + owningMonthly * 12,
    rentingFirstYear: rentingInitialCapital + rentingMonthly * 12,
    owningThreeYear: owningInitialCapital + owningMonthly * 36,
    rentingThreeYear: rentingInitialCapital + rentingMonthly * 36,
    owningFiveYear: owningInitialCapital + owningMonthly * 60,
    rentingFiveYear: rentingInitialCapital + rentingMonthly * 60,
    initialCapitalDifference: owningInitialCapital - rentingInitialCapital,
    monthlyExpenseDifference: owningMonthly - rentingMonthly,
    fiveYearDifference:
      owningInitialCapital + owningMonthly * 60 - (rentingInitialCapital + rentingMonthly * 60),
    crossoverMonth,
    crossoverNote,
    series,
    financingNote: input.equipmentFinanced
      ? "Equipment, instruments, and sterilization purchases are treated as financed, so those purchase amounts are excluded from upfront capital and the monthly financing payment is included instead."
      : null,
  };
}
