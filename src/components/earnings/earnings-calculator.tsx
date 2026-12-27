"use client";

import Link from "@/components/ui/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { BarChart, BreakdownChart, LineChart } from "@/components/earnings/charts";
import { DISCLAIMER, Metric, NumberField, PRIVACY, SelectField } from "@/components/earnings/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CLINIC_EXPENSE_FIELDS,
  CLINIC_SPECIALTIES,
  RENTAL_SPACE_TYPES,
  calculateClinic,
  clinicAtOccupancy,
  clinicScenarios,
  defaultClinicInput,
  type ClinicCalculatorInput,
  type RentalSpaceInput,
} from "@/lib/finance/clinic";
import { compareEmployment, defaultEmploymentInput, formatRentalDuration, type EmploymentInput } from "@/lib/finance/employment";
import { clinicInsights, practitionerInsights, visitingInsights } from "@/lib/finance/insights";
import { buildFinancialPdf, downloadBlob, moneyLine } from "@/lib/finance/pdf";
import { formatMoney, formatPercent, formatQuantity, newId } from "@/lib/finance/numbers";
import {
  OWN_MONTHLY_FIELDS,
  OWN_UPFRONT_FIELDS,
  compareOwnership,
  defaultOwnershipInput,
  type OwnershipInput,
} from "@/lib/finance/ownership";
import {
  DERMA_PROCEDURE_SAMPLES,
  DENTAL_PROCEDURE_SAMPLES,
  PRACTITIONER_EXPENSE_FIELDS,
  PRACTITIONER_SPECIALTIES,
  calculatePractitioner,
  defaultPractitionerInput,
  practitionerScenarios,
  type PractitionerCalculatorInput,
  type ProcedureInput,
} from "@/lib/finance/practitioner";
import {
  clearSavedFinancialData,
  clearSession,
  readScenarios,
  readSession,
  writeScenarios,
  writeSession,
  type SavedScenario,
} from "@/lib/finance/storage";
import { calculateVisiting, combineIncome, defaultVisitingInput, visitingScenarios, type VisitingInput } from "@/lib/finance/visiting";

type Role = "clinic" | "practitioner";
type PracticeView = "independent" | "employment" | "ownership" | "visiting";

type SessionState = {
  role: Role;
  practiceView: PracticeView;
  clinic: ClinicCalculatorInput;
  practitioner: PractitionerCalculatorInput;
  employment: EmploymentInput;
  ownership: OwnershipInput;
  visiting: VisitingInput;
  combinePractice: boolean;
  combineVisiting: boolean;
  combineEmployment: boolean;
};

function defaultSession(role: Role): SessionState {
  return {
    role,
    practiceView: "independent",
    clinic: defaultClinicInput(),
    practitioner: defaultPractitionerInput(),
    employment: defaultEmploymentInput(),
    ownership: defaultOwnershipInput(),
    visiting: defaultVisitingInput(),
    combinePractice: false,
    combineVisiting: false,
    combineEmployment: false,
  };
}

export function EarningsCalculator({ initialRole, initialMode = "independent" }: { initialRole: Role; initialMode?: PracticeView }) {
  const router = useRouter();
  const [state, setState] = useState<SessionState>(() => defaultSession(initialRole));
  const [ready, setReady] = useState(false);
  const [scenarios, setScenarios] = useState<SavedScenario[]>([]);
  const [scenarioName, setScenarioName] = useState("My scenario");
  const [compareIds, setCompareIds] = useState<string[]>([]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const stored = readSession(defaultSession(initialRole));
      setState({ ...stored, role: initialRole, practiceView: initialRole === "practitioner" ? initialMode : stored.practiceView });
      setScenarios(readScenarios());
      setReady(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [initialRole, initialMode]);

  useEffect(() => {
    if (ready) writeSession(state);
  }, [ready, state]);

  const clinicResult = useMemo(() => calculateClinic(state.clinic), [state.clinic]);
  const practiceResult = useMemo(() => calculatePractitioner(state.practitioner), [state.practitioner]);
  const employmentResult = useMemo(
    () =>
      practiceResult
        ? compareEmployment(state.employment, practiceResult, state.practitioner.workingDays, {
            rentalHoursPerDay: state.practitioner.rentalHoursPerDay,
            workingDays: state.practitioner.workingDays,
            appointmentMinutes: state.practitioner.appointmentMinutes,
            hourlyRate: state.practitioner.hourlyRate,
            payerFeePercent: state.practitioner.serviceFeePercent,
          })
        : null,
    [practiceResult, state.employment, state.practitioner.workingDays, state.practitioner.appointmentMinutes, state.practitioner.hourlyRate, state.practitioner.rentalHoursPerDay, state.practitioner.serviceFeePercent],
  );
  const ownershipResult = useMemo(() => compareOwnership(state.ownership), [state.ownership]);
  const visitingResult = useMemo(() => calculateVisiting(state.visiting), [state.visiting]);

  function updateClinic(patch: Partial<ClinicCalculatorInput>) {
    setState((current) => ({ ...current, clinic: { ...current.clinic, ...patch } }));
  }

  function downloadReport() {
    const visitingMode = state.role === "practitioner" && state.practiceView === "visiting";
    const employmentMode = state.role === "practitioner" && state.practiceView === "employment";
    const ownershipMode = state.role === "practitioner" && state.practiceView === "ownership";
    const sections = visitingMode && visitingResult
      ? [
          {
            heading: "Assumptions",
            lines: [
              `Assignments per month: ${state.visiting.assignmentsPerMonth}`,
              `Compensation arrangement: ${state.visiting.model}`,
              moneyLine("Compensation per assignment", state.visiting.compensationPerAssignment),
              `Hours per assignment: ${state.visiting.hoursPerAssignment}`,
              moneyLine("Transport per assignment", state.visiting.transportPerAssignment),
              moneyLine("Materials per assignment", state.visiting.materialsPerAssignment),
              moneyLine("Other expenses per assignment", state.visiting.otherPerAssignment),
              `Clinova recipient fee: ${formatPercent(state.visiting.platformFeePercent)} of assignment compensation`,
            ],
          },
          {
            heading: "Monthly And Annual Projections",
            lines: [
              moneyLine("Monthly gross", visitingResult.monthlyGross),
              moneyLine("Monthly operating expenses", visitingResult.monthlyExpenses),
              moneyLine("Monthly net before Clinova fees", visitingResult.monthlyGross - visitingResult.monthlyExpenses),
              moneyLine("Monthly Clinova recipient fee", visitingResult.monthlyPlatformFee),
              moneyLine("Monthly net", visitingResult.monthlyNet),
              moneyLine("Annual net", visitingResult.annualNet),
            ],
          },
          {
            heading: "Expense Breakdown",
            lines: [
              moneyLine("Transportation", visitingResult.monthlyTransport),
              moneyLine("Materials", visitingResult.monthlyMaterials),
              moneyLine("Other expenses", visitingResult.monthlyOther),
              moneyLine("Platform fees", visitingResult.monthlyPlatformFee),
              moneyLine("Total operating expenses", visitingResult.monthlyExpenses),
              moneyLine("Total expenses including fees", visitingResult.monthlyExpenses + visitingResult.monthlyPlatformFee),
              moneyLine("Remaining earnings", visitingResult.monthlyNet),
            ],
          },
          {
            heading: "Scenario Comparison",
            lines: visitingScenarios(state.visiting).map((scenario) => `${scenario.label}: ${scenario.result ? formatMoney(scenario.result.monthlyNet) : "Unavailable"}`),
          },
          { heading: "Break-Even Analysis", lines: ["Visiting assignments use the entered compensation and expenses. A break-even point is unavailable when assignments or compensation are zero."] },
          { heading: "Capacity Warnings", lines: ["No appointment-capacity warning applies to this visiting assignment model."] },
          {
            heading: "Financial Insights",
            lines: visitingInsights(state.visiting, visitingResult).map((insight) => insight.text),
          },
        ]
      : state.role === "clinic" && clinicResult
        ? [
            { heading: "Assumptions", lines: [`Occupancy: ${formatPercent(state.clinic.occupancyPercent)}`, `Hours per day: ${state.clinic.hoursPerDay}`, `Days per month: ${state.clinic.daysPerMonth}`, moneyLine("Hourly rental", state.clinic.hourlyRate), `Rental spaces: ${state.clinic.multiSpace ? state.clinic.rentalSpaces.length : state.clinic.spaceCount}`, `Clinova recipient fee: ${formatPercent(state.clinic.commissionPercent)} of rental revenue`] },
            { heading: "Monthly And Annual Projections", lines: [moneyLine("Gross monthly revenue", clinicResult.grossMonthlyRevenue), moneyLine("Net monthly contribution", clinicResult.netMonthlyContribution), moneyLine("Annual gross revenue", clinicResult.annualGrossRevenue), moneyLine("Annual net contribution", clinicResult.annualNetContribution)] },
            { heading: "Expense Breakdown", lines: [moneyLine("Commission", clinicResult.commission), moneyLine("Operating expenses", clinicResult.additionalExpenses), moneyLine("Total expenses", clinicResult.commission + clinicResult.additionalExpenses), moneyLine("Remaining earnings", clinicResult.netMonthlyContribution)] },
            { heading: "Break-Even Analysis", lines: [clinicResult.breakEvenOccupancy === null ? "Break-even occupancy: Unavailable" : `Break-even occupancy: ${formatPercent(clinicResult.breakEvenOccupancy)}`, clinicResult.breakEvenNote || "Break-even occupancy is reachable within the entered assumptions."] },
            { heading: "Scenario Comparison", lines: clinicScenarios(state.clinic).map((scenario) => `${scenario.label}: ${scenario.result ? formatMoney(scenario.result.netMonthlyContribution) : "Unavailable"}`) },
            { heading: "Capacity Warnings", lines: ["Clinic projections use the entered hours and occupancy. They are not historical bookings."] },
            { heading: "Financial Insights", lines: clinicInsights(state.clinic, clinicResult).map((insight) => insight.text) },
          ]
        : employmentMode && employmentResult
          ? [
              { heading: "Assumptions", lines: [moneyLine("Monthly salary", state.employment.monthlySalary), `Working days: ${state.practitioner.workingDays}`, `Rental hours per day: ${state.practitioner.rentalHoursPerDay}`, `Appointment duration: ${state.practitioner.appointmentMinutes} minutes`, `Clinova payer fee: ${formatPercent(state.practitioner.serviceFeePercent)} of clinic rental charges`] },
              { heading: "Monthly And Annual Projections", lines: [moneyLine("Employment monthly value", employmentResult.employmentMonthlyValue), moneyLine("Independent monthly earnings", employmentResult.independentMonthly), moneyLine("Employment annual value", employmentResult.employmentAnnualValue), moneyLine("Independent annual earnings", employmentResult.independentAnnual)] },
              { heading: "Break-Even Analysis", lines: [(employmentResult.finalRequiredMonthlyPatients ?? employmentResult.requiredMonthlyPatients) === null ? (employmentResult.targetImpossibleReason || "Required patient volume: Unavailable") : `Appointments needed to match employment: ${employmentResult.finalRequiredMonthlyPatients ?? employmentResult.requiredMonthlyPatients}`, employmentResult.finalRentalHours === null ? "Rental time for that volume: Unavailable" : `Rental time for that volume: ${formatRentalDuration(employmentResult.finalRentalHours)}`, employmentResult.additionalRentalHours === null ? "Extra rental time: None" : `Extra rental time: ${formatRentalDuration(employmentResult.additionalRentalHours)}`, employmentResult.additionalRentalCost === null ? "Extra rent: None" : moneyLine("Extra rent", employmentResult.additionalRentalCost), employmentResult.finalRentalCost === null ? "Rental expense for that volume: Unavailable" : moneyLine("Rental expense for that volume", employmentResult.finalRentalCost)] },
              { heading: "Capacity Warnings", lines: [employmentResult.capacityWarning || "The entered rental schedule covers the estimated matching volume.", employmentResult.matchNote || "No additional schedule note."] },
              { heading: "Scenario Comparison", lines: [moneyLine("Monthly difference", employmentResult.monthlyDifference), moneyLine("Annual difference", employmentResult.annualDifference)] },
              { heading: "Financial Insights", lines: practitionerInsights(state.practitioner, practiceResult!, employmentResult, ownershipResult).map((insight) => insight.text) },
            ]
          : ownershipMode && ownershipResult
            ? [
                { heading: "Assumptions", lines: ["Rent versus ownership comparison using the entered capital and monthly costs."] },
                { heading: "Monthly And Annual Projections", lines: [moneyLine("Monthly owning costs", ownershipResult.owningMonthly), moneyLine("Monthly renting costs", ownershipResult.rentingMonthly), moneyLine("First-year cash, owning", ownershipResult.owningFirstYear), moneyLine("First-year cash, renting", ownershipResult.rentingFirstYear)] },
                { heading: "Break-Even Analysis", lines: [ownershipResult.crossoverNote] },
                { heading: "Scenario Comparison", lines: [moneyLine("Five-year cash difference", ownershipResult.fiveYearDifference)] },
                { heading: "Capacity Warnings", lines: ["Ownership figures are planning estimates, not a recommendation to buy or rent."] },
                { heading: "Financial Insights", lines: practitionerInsights(state.practitioner, practiceResult!, employmentResult, ownershipResult).map((insight) => insight.text) },
              ]
        : practiceResult
          ? [
              { heading: "Assumptions", lines: [`Patients per day: ${state.practitioner.patientsPerDay}`, `Rental hours per day: ${state.practitioner.rentalHoursPerDay}`, `Working days: ${state.practitioner.workingDays}`, `Appointment duration: ${state.practitioner.appointmentMinutes} minutes`, moneyLine("Clinic rental rate per hour", state.practitioner.hourlyRate), `Clinova payer fee: ${formatPercent(state.practitioner.serviceFeePercent)} of clinic rental charges only`] },
              { heading: "Monthly And Annual Projections", lines: [moneyLine("Gross monthly revenue", practiceResult.grossMonthlyRevenue), moneyLine("Net monthly earnings", practiceResult.netMonthlyEarnings), moneyLine("Annual earnings", practiceResult.annualEarnings)] },
              { heading: "Expense Breakdown", lines: [moneyLine("Materials", practiceResult.materialExpenses), moneyLine("Laboratory expenses", practiceResult.laboratoryExpenses), moneyLine("Clinic rental", practiceResult.rentalExpenses), moneyLine("Clinova fee on clinic rental", practiceResult.serviceFee), moneyLine("Assistant and professional expenses", practiceResult.additionalExpenses), moneyLine("Total expenses", practiceResult.totalExpenses), moneyLine("Remaining earnings", practiceResult.netMonthlyEarnings)] },
              { heading: "Break-Even Analysis", lines: [practiceResult.breakEvenMonthlyPatients === null ? "Break-even monthly patients: Unavailable" : `Break-even monthly patients: ${practiceResult.breakEvenMonthlyPatients}`, practiceResult.breakEvenNote || "Break-even volume is reachable with the entered assumptions."] },
              { heading: "Scenario Comparison", lines: practitionerScenarios(state.practitioner).map((scenario) => `${scenario.label}: ${scenario.result ? formatMoney(scenario.result.netMonthlyEarnings) : "Unavailable"}`) },
              { heading: "Capacity Warnings", lines: [practiceResult.capacityWarning || "No capacity warning.", employmentResult?.capacityWarning || "Employment comparison is within the entered schedule or not selected."] },
              { heading: "Financial Insights", lines: practitionerInsights(state.practitioner, practiceResult, employmentResult, ownershipResult).map((insight) => insight.text) },
            ]
          : [{ heading: "Inputs", lines: ["Check the calculator inputs before downloading a report."] }];

    const charts = visitingMode && visitingResult
      ? [
          { title: "Visiting Assignment Income", rows: visitingScenarios(state.visiting).map((scenario) => ({ label: scenario.label, value: scenario.result?.monthlyNet ?? 0 })) },
          { title: "Visiting Expense Breakdown", rows: [{ label: "Transportation", value: visitingResult.monthlyTransport }, { label: "Materials", value: visitingResult.monthlyMaterials }, { label: "Other expenses", value: visitingResult.monthlyOther }, { label: "Platform fees", value: visitingResult.monthlyPlatformFee }, { label: "Total expenses including fees", value: visitingResult.monthlyExpenses + visitingResult.monthlyPlatformFee }, { label: "Remaining earnings", value: visitingResult.monthlyNet }] },
        ]
      : state.role === "clinic" && clinicResult
        ? [
            { title: "Occupancy Vs Revenue", rows: [{ label: "Occupancy percent", value: clinicResult.occupancyPercent }, { label: "Gross monthly revenue", value: clinicResult.grossMonthlyRevenue }] },
            { title: "Gross Vs Net Revenue", rows: [{ label: "Gross monthly revenue", value: clinicResult.grossMonthlyRevenue }, { label: "Net monthly contribution", value: clinicResult.netMonthlyContribution }] },
            { title: "Monthly And Annual Projections", rows: [{ label: "Monthly gross", value: clinicResult.grossMonthlyRevenue }, { label: "Annual gross", value: clinicResult.annualGrossRevenue }, { label: "Monthly net", value: clinicResult.netMonthlyContribution }, { label: "Annual net", value: clinicResult.annualNetContribution }] },
            { title: "Expense Breakdown", rows: [{ label: "Commission", value: clinicResult.commission }, { label: "Operating expenses", value: clinicResult.additionalExpenses }] },
            { title: "Break-Even Occupancy", rows: [{ label: "Current occupancy percent", value: clinicResult.occupancyPercent }, { label: "Break-even occupancy percent", value: clinicResult.breakEvenOccupancy ?? 0 }] },
            ...(clinicResult.spaces.length > 0 ? [{ title: "Revenue By Rental Space", rows: clinicResult.spaces.map((space) => ({ label: space.name, value: space.grossMonthlyRevenue })) }] : []),
          ]
        : practiceResult
          ? [
              { title: "Patient Volume Vs Earnings", rows: practitionerScenarios(state.practitioner).map((scenario) => ({ label: scenario.label, value: scenario.result?.netMonthlyEarnings ?? 0 })) },
              { title: "Expense Breakdown", rows: [{ label: "Materials", value: practiceResult.materialExpenses }, { label: "Laboratory expenses", value: practiceResult.laboratoryExpenses }, { label: "Clinic rental", value: practiceResult.rentalExpenses }, { label: "Assistant and professional expenses", value: practiceResult.additionalExpenses }, { label: "Platform fees", value: practiceResult.serviceFee }, { label: "Remaining earnings", value: practiceResult.netMonthlyEarnings }] },
              ...(employmentResult ? [{ title: "Employment Vs Independent Practice", rows: [{ label: "Employment monthly value", value: employmentResult.employmentMonthlyValue }, { label: "Independent monthly earnings", value: employmentResult.independentMonthly }] }] : []),
              ...(ownershipResult ? [{ title: "Renting Vs Clinic Ownership", rows: [{ label: "Monthly renting costs", value: ownershipResult.rentingMonthly }, { label: "Monthly owning costs", value: ownershipResult.owningMonthly }] }] : []),
            ]
          : [];

    const blob = buildFinancialPdf({
      title: "Financial Report",
      role: state.role === "clinic" ? "Clinic owner" : "Practitioner",
      mode: state.role === "clinic" ? "Clinic rental revenue" : state.practiceView,
      generatedAt: new Date().toLocaleString("en-PK", { timeZone: "Asia/Karachi" }),
      sections,
      charts,
      disclaimer: DISCLAIMER,
    });
    downloadBlob(blob, state.role === "clinic" ? "Clinova_Clinic_Revenue_Report.pdf" : "Clinova_Practitioner_Earnings_Report.pdf");
  }

  const roleScenarios = scenarios.filter((scenario) => scenario.role === state.role);

  return (
    <div className="bg-[#FAFBFA] pb-20 lg:pb-0">
      <div className="calculator-screen">
      <section className="container-page py-12 md:py-16">
        <p className="eyebrow">Earnings calculator</p>
        <h1 className="section-heading mt-3 max-w-3xl">What Could You Earn With Clinova?</h1>
        <p className="prose-muted mt-4 max-w-2xl">
          Explore your financial potential, compare different working arrangements and make informed decisions about your practice.
        </p>
        <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Calculator role">
          <RoleTab active={state.role === "clinic"} onClick={() => { setState((current) => ({ ...current, role: "clinic" })); router.replace("/earnings-calculator?role=clinic"); }}>
            I&apos;m a Clinic Owner
          </RoleTab>
          <RoleTab
            active={state.role === "practitioner"}
            onClick={() => { setState((current) => ({ ...current, role: "practitioner" })); router.replace(`/earnings-calculator?role=practitioner&mode=${state.practiceView}`); }}
          >
            I&apos;m a Practitioner
          </RoleTab>
        </div>
        <p className="mt-4 text-sm text-[#64748B]">Default figures are editable examples, not market rates or verified results.</p>
      </section>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5EAE9] bg-white/95 p-3 shadow-lg backdrop-blur lg:hidden">
        <div className="container-page flex items-center justify-between gap-3">
          <p className="text-xs text-[#64748B]">
            {state.role === "clinic" ? "Monthly rental revenue" : "Estimated monthly earnings"}
          </p>
          <p className="text-lg font-semibold text-[#102A36]">
            {state.role === "clinic"
              ? clinicResult
                ? formatMoney(clinicResult.grossMonthlyRevenue)
                : "Check inputs"
              : state.practiceView === "visiting"
                ? visitingResult
                  ? formatMoney(visitingResult.monthlyNet)
                  : "Check inputs"
                : practiceResult
                  ? formatMoney(practiceResult.netMonthlyEarnings)
                  : "Check inputs"}
          </p>
        </div>
      </div>

      {state.role === "clinic" ? (
        <ClinicPanel
          input={state.clinic}
          result={clinicResult}
          onChange={updateClinic}
          onReset={() => updateClinic(defaultClinicInput())}
        />
      ) : (
        <PractitionerPanel
          state={state}
          practice={practiceResult}
          employment={employmentResult}
          ownership={ownershipResult}
          visiting={visitingResult}
          onChange={setState}
        />
      )}

      <section className="container-page py-12">
        <h2 className="section-heading">Explore Different Scenarios.</h2>
        <p className="prose-muted mt-3">Illustrative scenarios only. Applying one updates the calculator.</p>
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {state.role === "clinic"
            ? clinicScenarios(state.clinic).map((scenario) => (
                <ScenarioCard
                  key={scenario.id}
                  title={scenario.label}
                  rows={
                    scenario.result
                      ? [
                          ["Monthly booked hours", formatQuantity(scenario.result.bookedHours)],
                          ["Gross monthly revenue", formatMoney(scenario.result.grossMonthlyRevenue)],
                          ["Net monthly contribution", formatMoney(scenario.result.netMonthlyContribution)],
                          ["Annual gross revenue", formatMoney(scenario.result.annualGrossRevenue)],
                          ["Annual net contribution", formatMoney(scenario.result.annualNetContribution)],
                        ]
                      : []
                  }
                  onApply={() => {
                    if (state.clinic.multiSpace) {
                      updateClinic({
                        rentalSpaces: state.clinic.rentalSpaces.map((space) => ({
                          ...space,
                          occupancyPercent: scenario.occupancyPercent,
                        })),
                      });
                    } else {
                      updateClinic({ occupancyPercent: scenario.occupancyPercent });
                    }
                  }}
                />
              ))
            : state.practiceView === "visiting"
            ? visitingScenarios(state.visiting).map((scenario) => (
                <ScenarioCard
                  key={scenario.id}
                  title={scenario.label}
                  rows={
                    scenario.result
                      ? [
                          ["Assignments", formatQuantity(scenario.input.assignmentsPerMonth, 0)],
                          ["Monthly gross", formatMoney(scenario.result.monthlyGross)],
                          ["Monthly expenses", formatMoney(scenario.result.monthlyExpenses)],
                          ["Estimated monthly earnings", formatMoney(scenario.result.monthlyNet)],
                          ["Estimated annual earnings", formatMoney(scenario.result.annualNet)],
                        ]
                      : []
                  }
                  onApply={() => setState((current) => ({ ...current, visiting: scenario.input }))}
                />
              ))
            : practitionerScenarios(state.practitioner).map((scenario) => (
                <ScenarioCard
                  key={scenario.id}
                  title={scenario.label}
                  rows={
                    scenario.result
                      ? [
                          ["Monthly patient volume", formatQuantity(scenario.result.monthlyPatients, 0)],
                          ["Gross monthly revenue", formatMoney(scenario.result.grossMonthlyRevenue)],
                          ["Monthly expenses", formatMoney(scenario.result.totalExpenses)],
                          ["Estimated monthly earnings", formatMoney(scenario.result.netMonthlyEarnings)],
                          ["Estimated annual earnings", formatMoney(scenario.result.annualEarnings)],
                          [
                            "Difference from employment",
                            employmentResult
                              ? formatMoney(scenario.result.netMonthlyEarnings - employmentResult.employmentMonthlyValue)
                              : "Unavailable",
                          ],
                        ]
                      : []
                  }
                  warning={scenario.result?.capacityWarning}
                  onApply={() => {
                    if (state.practitioner.calculationMode === "procedure") {
                      setState((current) => ({
                        ...current,
                        practitioner: {
                          ...current.practitioner,
                          procedures: current.practitioner.procedures.map((procedure) => ({
                            ...procedure,
                            count: procedure.count * scenario.factor,
                          })),
                        },
                      }));
                    } else {
                      setState((current) => ({
                        ...current,
                        practitioner: {
                          ...current.practitioner,
                          patientsPerDay: Math.min(50, current.practitioner.patientsPerDay * scenario.factor),
                        },
                      }));
                    }
                  }}
                />
              ))}
        </div>

        <div className="mt-8 rounded-3xl border border-[#E5EAE9] bg-white p-6">
          <h3 className="text-lg font-semibold text-[#102A36]">Saved Scenarios</h3>
          <p className="mt-1 text-sm text-[#64748B]">Save up to three custom scenarios for this role. They stay in this browser.</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Input value={scenarioName} onChange={(event) => setScenarioName(event.target.value)} aria-label="Scenario name" />
            <Button
              type="button"
              onClick={() => {
                if (roleScenarios.length >= 3) return;
                const next = [
                  ...scenarios,
                  {
                    id: newId("scenario"),
                    name: scenarioName.trim() || "Saved scenario",
                    role: state.role,
                    createdAt: new Date().toISOString(),
                    payload: state.role === "clinic" ? state.clinic : state.practitioner,
                  },
                ];
                setScenarios(next);
                writeScenarios(next);
              }}
              disabled={roleScenarios.length >= 3}
            >
              Save Scenario
            </Button>
          </div>
          <ul className="mt-4 space-y-3">
            {roleScenarios.map((scenario) => (
              <li key={scenario.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#FAFBFA] p-3">
                <Input
                  className="max-w-xs"
                  value={scenario.name}
                  aria-label={`Rename ${scenario.name}`}
                  onChange={(event) => {
                    const next = scenarios.map((item) =>
                      item.id === scenario.id ? { ...item, name: event.target.value } : item,
                    );
                    setScenarios(next);
                    writeScenarios(next);
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (scenario.role === "clinic") updateClinic(scenario.payload as ClinicCalculatorInput);
                    else
                      setState((current) => ({
                        ...current,
                        practitioner: scenario.payload as PractitionerCalculatorInput,
                      }));
                  }}
                >
                  Apply
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={roleScenarios.length >= 3}
                  onClick={() => {
                    const next = [
                      ...scenarios,
                      { ...scenario, id: newId("scenario"), name: `${scenario.name} copy` },
                    ];
                    setScenarios(next);
                    writeScenarios(next);
                  }}
                >
                  Duplicate
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const next = scenarios.filter((item) => item.id !== scenario.id);
                    setScenarios(next);
                    writeScenarios(next);
                    setCompareIds((ids) => ids.filter((id) => id !== scenario.id));
                  }}
                >
                  Delete
                </Button>
                <label className="ml-auto flex items-center gap-2 text-sm text-[#64748B]">
                  <input
                    type="checkbox"
                    checked={compareIds.includes(scenario.id)}
                    onChange={(event) => {
                      setCompareIds((ids) =>
                        event.target.checked ? [...ids, scenario.id].slice(-3) : ids.filter((id) => id !== scenario.id),
                      );
                    }}
                  />
                  Compare
                </label>
              </li>
            ))}
          </ul>
          {compareIds.length > 0 ? (
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {roleScenarios
                .filter((scenario) => compareIds.includes(scenario.id))
                .map((scenario) => {
                  const value =
                    scenario.role === "clinic"
                      ? calculateClinic(scenario.payload as ClinicCalculatorInput)?.netMonthlyContribution
                      : calculatePractitioner(scenario.payload as PractitionerCalculatorInput)?.netMonthlyEarnings;
                  return (
                    <Metric
                      key={scenario.id}
                      label={scenario.name}
                      value={value === undefined ? "Unavailable" : formatMoney(value)}
                    />
                  );
                })}
            </div>
          ) : null}
        </div>
      </section>

      <section className="container-page pb-8">
        <h2 className="section-heading">Your Financial Insights</h2>
        <div className="mt-6 grid gap-3">
          {(state.role === "clinic" && clinicResult
            ? clinicInsights(state.clinic, clinicResult)
            : state.practiceView === "visiting" && visitingResult
              ? visitingInsights(state.visiting, visitingResult)
              : practiceResult
                ? practitionerInsights(state.practitioner, practiceResult, employmentResult, ownershipResult)
                : []
          ).map((insight) => (
            <p key={insight.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4 text-sm leading-relaxed text-[#142D36]">
              {insight.text}
            </p>
          ))}
        </div>
      </section>

      <section className="container-page flex flex-wrap gap-3 pb-8 no-print">
        <Button type="button" onClick={downloadReport}>
          Download My Financial Report
        </Button>
        <Button type="button" variant="outline" onClick={() => window.print()}>
          Print Report
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            clearSession();
            setState(defaultSession(state.role));
          }}
        >
          Reset Calculator
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            clearSavedFinancialData();
            setScenarios([]);
            setCompareIds([]);
            setState(defaultSession(state.role));
          }}
        >
          Clear Saved Financial Data
        </Button>
      </section>

      <section className="container-page pb-8">
        <p className="text-sm leading-relaxed text-[#64748B]">{DISCLAIMER}</p>
        <p className="mt-2 text-sm text-[#64748B]">{PRIVACY}</p>
      </section>

      <Conversion role={state.role} visiting={state.role === "practitioner" && state.practiceView === "visiting"} />
      </div>

      <PrintReport
        visiting={state.role === "practitioner" && state.practiceView === "visiting" ? visitingResult : null}
        visitingInput={state.visiting}
        role={state.role}
        clinic={state.clinic}
        clinicResult={clinicResult}
        practitioner={state.practitioner}
        practiceResult={practiceResult}
        employment={employmentResult}
      />
    </div>
  );
}

function RoleTab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`rounded-full px-4 py-2 text-sm font-medium ${active ? "bg-[#102A36] text-white" : "border border-[#E5EAE9] bg-white text-[#142D36]"}`}
    >
      {children}
    </button>
  );
}

function ClinicPanel({
  input,
  result,
  onChange,
  onReset,
}: {
  input: ClinicCalculatorInput;
  result: ReturnType<typeof calculateClinic>;
  onChange: (patch: Partial<ClinicCalculatorInput>) => void;
  onReset: () => void;
}) {
  const occupancyRows = [0, 25, 50, 75, 100].map((occupancy) => ({
    label: `${occupancy}%`,
    value: clinicAtOccupancy(input, occupancy)?.grossMonthlyRevenue ?? 0,
  }));
  const cumulative = Array.from({ length: 12 }, (_, index) => ({
    label: `Month ${index + 1}`,
    value: (result?.grossMonthlyRevenue ?? 0) * (index + 1),
  }));

  return (
    <section className="container-page grid gap-6 pb-8 lg:grid-cols-[1.05fr_0.95fr]">
      <div className="space-y-5 rounded-3xl border border-[#E5EAE9] bg-white p-6">
        <div>
          <h2 className="text-2xl font-semibold text-[#102A36]">Turn Unused Clinical Space Into Additional Revenue.</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
            Estimate how much your clinic could generate by making available chairs and treatment rooms accessible to independent healthcare professionals.
          </p>
        </div>
        <SelectField label="Clinic specialty" value={input.specialty} options={CLINIC_SPECIALTIES} onChange={(specialty) => onChange({ specialty })} />
        {!input.multiSpace ? (
          <>
            <SelectField label="Rental space type" value={input.spaceType} options={RENTAL_SPACE_TYPES} onChange={(spaceType) => onChange({ spaceType })} />
            <NumberField label="Number of available spaces" value={input.spaceCount} min={1} max={50} onChange={(spaceCount) => onChange({ spaceCount })} />
            <NumberField label="Available hours per day per space" value={input.hoursPerDay} min={1} max={24} step={0.5} onChange={(hoursPerDay) => onChange({ hoursPerDay })} />
            <NumberField label="Available days per month" value={input.daysPerMonth} min={1} max={31} onChange={(daysPerMonth) => onChange({ daysPerMonth })} />
            <NumberField label="Hourly rental rate (PKR)" value={input.hourlyRate} min={100} max={100000} step={100} onChange={(hourlyRate) => onChange({ hourlyRate })} />
            <NumberField
              label="Expected occupancy rate (%)"
              value={input.occupancyPercent}
              min={0}
              max={100}
              hint="Occupancy represents the percentage of your available rental hours that you expect practitioners to book."
              onChange={(occupancyPercent) => onChange({ occupancyPercent })}
            />
          </>
        ) : (
          <SpaceEditor spaces={input.rentalSpaces} onChange={(rentalSpaces) => onChange({ rentalSpaces })} />
        )}
        <NumberField
          label="Optional platform commission (%)"
          value={input.commissionPercent}
          min={0}
          max={30}
          hint="Default Clinova projection uses the clinic recipient fee of 5%. Set this to 0 for a comparison without fees. Calculator figures never change a demonstration agreement."
          onChange={(commissionPercent) => onChange({ commissionPercent })}
        />
        <details className="rounded-2xl border border-[#E5EAE9] p-4">
          <summary className="cursor-pointer font-medium text-[#102A36]">Include Additional Operating Expenses</summary>
          <p className="mt-2 text-sm text-[#64748B]">Enter incremental rental-related expenses to estimate additional contribution.</p>
          <div className="mt-4 space-y-4">
            {CLINIC_EXPENSE_FIELDS.map((field) => (
              <NumberField
                key={field.key}
                label={field.label}
                value={input.expenses[field.key]}
                min={0}
                max={100000000}
                step={1000}
                onChange={(value) => onChange({ expenses: { ...input.expenses, [field.key]: value } })}
              />
            ))}
          </div>
        </details>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (input.multiSpace) {
                onChange({ multiSpace: false });
                return;
              }
              onChange({
                multiSpace: true,
                rentalSpaces: Array.from({ length: Math.min(Math.max(input.spaceCount, 1) + 1, 8) }, (_, index) => ({
                  id: `space-${index + 1}`,
                  name: `${input.spaceType} ${index + 1}`,
                  type: input.spaceType,
                  hourlyRate: input.hourlyRate,
                  hoursPerDay: input.hoursPerDay,
                  daysPerMonth: input.daysPerMonth,
                  occupancyPercent: input.occupancyPercent,
                })),
              });
            }}
          >
            {input.multiSpace ? "Use simple calculator" : "Add Another Rental Space"}
          </Button>
          <Button type="button" variant="ghost" onClick={onReset}>
            Restore Default Values
          </Button>
        </div>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-3xl bg-[#102A36] p-6 text-white">
          <p className="text-sm text-white/70">Your estimated monthly rental revenue</p>
          <p className="mt-2 font-[family-name:var(--font-instrument)] text-5xl">
            {result ? formatMoney(result.grossMonthlyRevenue) : "Check inputs"}
          </p>
          <p className="mt-3 text-sm text-white/70">Gross revenue, before expenses and any optional commission.</p>
        </div>
        {result ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Metric label="Estimated annual gross revenue" value={formatMoney(result.annualGrossRevenue)} />
              <Metric label="Estimated monthly net contribution" value={formatMoney(result.netMonthlyContribution)} />
              <Metric label="Estimated annual net contribution" value={formatMoney(result.annualNetContribution)} />
              <Metric label="Available monthly rental hours" value={formatQuantity(result.availableHours)} />
              <Metric label="Expected booked hours" value={formatQuantity(result.bookedHours)} />
              <Metric label="Remaining unbooked hours" value={formatQuantity(result.unbookedHours)} />
              <Metric label="Maximum monthly earning potential" value={formatMoney(result.maximumMonthlyRevenue)} />
              <Metric label="Estimated additional expenses" value={formatMoney(result.additionalExpenses)} />
              <Metric label="Estimated platform commission" value={formatMoney(result.commission)} />
              <Metric label="Break-Even Occupancy" value={formatPercent(result.breakEvenOccupancy)} />
              <Metric label="Average daily rental revenue" value={result.dailyGrossRevenue === null ? "Unavailable" : formatMoney(result.dailyGrossRevenue)} />
            </div>
            {result.breakEvenNote ? <p className="text-sm text-[#B45309]">{result.breakEvenNote}</p> : null}
            {input.multiSpace ? (
              <p className="text-sm text-[#64748B]">
                Consolidated occupancy is total booked hours divided by total available hours. Break-even uses each space&apos;s share of available hours and its hourly rate, after the optional commission. Shared expenses are counted once.
              </p>
            ) : null}
            <BarChart title="Occupancy Vs Revenue" rows={occupancyRows} highlight={`${input.multiSpace ? Math.round(result.occupancyPercent) : input.occupancyPercent}%`} scalable />
            <BarChart title="Gross Vs Net Revenue" rows={[{ label: "Gross monthly revenue", value: result.grossMonthlyRevenue }, { label: "Net monthly contribution", value: result.netMonthlyContribution }]} scalable />
            <LineChart title="Monthly And Annual Revenue Projection" points={cumulative} scalable />
            <BarChart title="Break-Even Occupancy" rows={[{ label: "Current occupancy percent", value: result.occupancyPercent }, { label: "Break-even occupancy percent", value: result.breakEvenOccupancy ?? 0 }]} />
            <BreakdownChart
              title="Revenue Breakdown"
              rows={[
                { label: "Net contribution", value: Math.max(0, result.netMonthlyContribution) },
                { label: "Operating expenses", value: result.additionalExpenses },
                { label: "Commission", value: result.commission },
              ]}
            />
            {result.netMonthlyContribution < 0 ? (
              <BarChart title="Negative Monthly Contribution" rows={[{ label: "Net contribution", value: result.netMonthlyContribution }]} />
            ) : null}
            {input.multiSpace ? (
              <BarChart
                title="Revenue By Rental Space"
                rows={result.spaces.map((space) => ({ label: space.name, value: space.grossMonthlyRevenue }))}
              />
            ) : null}
          </>
        ) : (
          <p className="text-sm text-[#B45309]">Enter values within the allowed ranges to see projections.</p>
        )}
      </aside>
    </section>
  );
}

function SpaceEditor({
  spaces,
  onChange,
}: {
  spaces: RentalSpaceInput[];
  onChange: (spaces: RentalSpaceInput[]) => void;
}) {
  function update(id: string, patch: Partial<RentalSpaceInput>) {
    onChange(spaces.map((space) => (space.id === id ? { ...space, ...patch } : space)));
  }
  return (
    <div className="space-y-4">
      {spaces.map((space, index) => (
        <div key={space.id} className="rounded-2xl border border-[#E5EAE9] p-4">
          <div className="flex items-center justify-between gap-2">
            <Input value={space.name} aria-label={`Space ${index + 1} name`} onChange={(event) => update(space.id, { name: event.target.value })} />
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange(spaces.filter((item) => item.id !== space.id))} disabled={spaces.length === 1}>
              Remove
            </Button>
          </div>
          <div className="mt-3 space-y-3">
            <SelectField label="Rental type" value={space.type} options={RENTAL_SPACE_TYPES} onChange={(type) => update(space.id, { type })} />
            <NumberField label="Hourly rate" value={space.hourlyRate} min={100} max={100000} step={100} onChange={(hourlyRate) => update(space.id, { hourlyRate })} />
            <NumberField label="Hours per day" value={space.hoursPerDay} min={1} max={24} step={0.5} onChange={(hoursPerDay) => update(space.id, { hoursPerDay })} />
            <NumberField label="Days per month" value={space.daysPerMonth} min={1} max={31} onChange={(daysPerMonth) => update(space.id, { daysPerMonth })} />
            <NumberField label="Occupancy (%)" value={space.occupancyPercent} min={0} max={100} onChange={(occupancyPercent) => update(space.id, { occupancyPercent })} />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => onChange([...spaces, { ...space, id: newId("space"), name: `${space.name} copy` }])}
          >
            Duplicate
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        onClick={() =>
          onChange([
            ...spaces,
            {
              id: newId("space"),
              name: `Rental space ${spaces.length + 1}`,
              type: "Treatment Room",
              hourlyRate: 3000,
              hoursPerDay: 4,
              daysPerMonth: 25,
              occupancyPercent: 50,
            },
          ])
        }
      >
        Add rental space
      </Button>
    </div>
  );
}

function PractitionerPanel({
  state,
  practice,
  employment,
  ownership,
  visiting,
  onChange,
}: {
  state: SessionState;
  practice: ReturnType<typeof calculatePractitioner>;
  employment: ReturnType<typeof compareEmployment>;
  ownership: ReturnType<typeof compareOwnership>;
  visiting: ReturnType<typeof calculateVisiting>;
  onChange: React.Dispatch<React.SetStateAction<SessionState>>;
}) {
  const input = state.practitioner;
  function update(patch: Partial<PractitionerCalculatorInput>) {
    onChange((current) => ({ ...current, practitioner: { ...current.practitioner, ...patch } }));
  }

  return (
    <section className="container-page pb-8">
      <div className="mb-6 flex flex-wrap gap-2">
        {(
          [
            ["independent", "Independent Practice"],
            ["employment", "Employment Vs. Independence"],
            ["ownership", "Rent Vs. Own A Clinic"],
            ["visiting", "Visiting Specialist Earnings"],
          ] as const
        ).map(([id, label]) => (
          <Button key={id} type="button" variant={state.practiceView === id ? "dark" : "outline"} onClick={() => { onChange((current) => ({ ...current, practiceView: id })); window.history.replaceState(null, "", `/earnings-calculator?role=practitioner&mode=${id}`); }}>
            {label}
          </Button>
        ))}
      </div>

      {state.practiceView === "independent" ? (
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="space-y-5 rounded-3xl border border-[#E5EAE9] bg-white p-6">
            <div>
              <h2 className="text-2xl font-semibold text-[#102A36]">Build Your Practice. Calculate Your Potential.</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                Discover what you could earn by treating your own patients, renting equipped clinical spaces and accepting visiting assignments through Clinova.
              </p>
            </div>
            <SelectField label="Professional specialty" value={input.specialty} options={PRACTITIONER_SPECIALTIES} onChange={(specialty) => update({ specialty })} />
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant={input.calculationMode === "average" ? "dark" : "outline"} onClick={() => update({ calculationMode: "average" })}>
                Average revenue
              </Button>
              <Button type="button" variant={input.calculationMode === "procedure" ? "dark" : "outline"} onClick={() => update({ calculationMode: "procedure" })}>
                Calculate by Procedure
              </Button>
            </div>
            {input.calculationMode === "average" ? (
              <>
                <NumberField label="Average patients per working day" value={input.patientsPerDay} min={0} max={50} step={0.5} onChange={(patientsPerDay) => update({ patientsPerDay })} />
                <NumberField label="Average revenue per patient (PKR)" value={input.revenuePerPatient} min={0} max={1000000} step={100} onChange={(revenuePerPatient) => update({ revenuePerPatient })} />
                <NumberField label="Average material cost per patient (PKR)" value={input.materialCostPerPatient} min={0} max={1000000} step={50} onChange={(materialCostPerPatient) => update({ materialCostPerPatient })} />
              </>
            ) : (
              <ProcedureEditor
                procedures={input.procedures}
                specialty={input.specialty}
                onChange={(procedures) => update({ procedures })}
              />
            )}
            <NumberField label="Working days per month" value={input.workingDays} min={1} max={31} onChange={(workingDays) => update({ workingDays })} />
            <NumberField label="Rental hours per day" value={input.rentalHoursPerDay} min={1} max={24} step={0.5} onChange={(rentalHoursPerDay) => update({ rentalHoursPerDay })} />
            <NumberField label="Clinic rental rate per hour (PKR)" value={input.hourlyRate} min={100} max={100000} step={100} onChange={(hourlyRate) => update({ hourlyRate })} />
            <NumberField
              label="Average appointment duration (minutes)"
              value={input.appointmentMinutes}
              min={5}
              max={240}
              hint="Used only to check whether the entered patient volume fits the rented hours. This is not a clinical recommendation."
              onChange={(appointmentMinutes) => update({ appointmentMinutes })}
            />
            <NumberField
              label="Clinova fee on clinic rental (%)"
              value={input.serviceFeePercent}
              min={0}
              max={30}
              hint="Clinova's practitioner fee is 5% of clinic rental charges only. It is not charged on patient revenue."
              onChange={(serviceFeePercent) => update({ serviceFeePercent })}
            />
            <details className="rounded-2xl border border-[#E5EAE9] p-4">
              <summary className="cursor-pointer font-medium text-[#102A36]">Additional Monthly Expenses</summary>
              <p className="mt-2 text-sm text-[#64748B]">Do not repeat costs already included in the rental rate or material cost.</p>
              <div className="mt-4 space-y-4">
                {PRACTITIONER_EXPENSE_FIELDS.map((field) => (
                  <NumberField
                    key={field.key}
                    label={field.label}
                    value={input.expenses[field.key]}
                    min={0}
                    max={100000000}
                    step={500}
                    onChange={(value) => update({ expenses: { ...input.expenses, [field.key]: value } })}
                  />
                ))}
              </div>
            </details>
          </div>
          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-3xl bg-[#102A36] p-6 text-white">
              <p className="text-sm text-white/70">Your estimated monthly earnings</p>
              <p className="mt-2 font-[family-name:var(--font-instrument)] text-5xl">
                {practice ? formatMoney(practice.netMonthlyEarnings) : "Check inputs"}
              </p>
            </div>
            {practice ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Metric label="Monthly patient volume" value={formatQuantity(practice.monthlyPatients, 0)} />
                  <Metric label="Gross monthly patient revenue" value={formatMoney(practice.grossMonthlyRevenue)} />
                  <Metric label="Monthly clinic rental expenses" value={formatMoney(practice.rentalExpenses)} />
                  <Metric label="Monthly material expenses" value={formatMoney(practice.materialExpenses)} />
                  <Metric label="Monthly laboratory expenses" value={formatMoney(practice.laboratoryExpenses)} />
                  <Metric label="Assistant and professional expenses" value={formatMoney(practice.additionalExpenses)} />
                  <Metric label="Clinova fee on clinic rental" value={formatMoney(practice.serviceFee)} />
                  <Metric label="Total expenses" value={formatMoney(practice.totalExpenses)} />
                  <Metric label="Remaining earnings" value={formatMoney(practice.netMonthlyEarnings)} />
                  <Metric label="Estimated monthly earnings" value={formatMoney(practice.netMonthlyEarnings)} />
                  <Metric label="Estimated annual earnings" value={formatMoney(practice.annualEarnings)} />
                  <Metric label="Average daily earnings" value={practice.dailyEarnings === null ? "Unavailable" : formatMoney(practice.dailyEarnings)} />
                  <Metric label="Effective earnings per rented hour" value={practice.hourlyEarnings === null ? "Unavailable" : formatMoney(practice.hourlyEarnings)} />
                  <Metric label="Earnings margin" value={formatPercent(practice.earningsMargin)} />
                  <Metric label="Break-even monthly patients" value={practice.breakEvenMonthlyPatients === null ? "Unavailable" : formatQuantity(practice.breakEvenMonthlyPatients, 0)} />
                  <Metric label="Break-even patients per day" value={practice.breakEvenPatientsPerDay === null ? "Unavailable" : formatQuantity(practice.breakEvenPatientsPerDay)} />
                </div>
                {practice.capacityWarning ? <p className="text-sm text-[#B45309]">{practice.capacityWarning}</p> : null}
                {practice.breakEvenNote ? <p className="text-sm text-[#B45309]">{practice.breakEvenNote}</p> : null}
                <BreakdownChart
                  title="Monthly Earnings Breakdown"
                  rows={[
                    { label: "Materials", value: practice.materialExpenses },
                    { label: "Laboratory expenses", value: practice.laboratoryExpenses },
                    { label: "Clinic rental", value: practice.rentalExpenses },
                    { label: "Assistant and professional expenses", value: practice.additionalExpenses },
                    { label: "Clinova fee on clinic rental", value: practice.serviceFee },
                    { label: "Total expenses", value: practice.totalExpenses },
                    { label: "Remaining earnings", value: practice.netMonthlyEarnings },
                  ]}
                />
                <BarChart
                  scalable
                  title="Patient Volume Vs Earnings"
                  rows={[0.6, 1, 1.4].map((factor) => {
                    const scenario = practitionerScenarios(input).find((item) => item.factor === factor);
                    return {
                      label: `${Math.round(factor * 100)}% volume`,
                      value: scenario?.result?.netMonthlyEarnings ?? 0,
                    };
                  })}
                />
                {practice.procedureBreakdown.length > 0 ? (
                  <BarChart
                    title="Procedure Revenue Breakdown"
                    rows={practice.procedureBreakdown.map((item) => ({ label: item.name, value: item.revenue }))}
                  />
                ) : null}
              </>
            ) : (
              <p className="text-sm text-[#B45309]">Enter values within the allowed ranges to see projections.</p>
            )}
          </aside>
        </div>
      ) : null}

      {state.practiceView === "employment" ? (
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-semibold text-[#102A36]">Is Independent Practice Right For You?</h2>
            <p className="mt-2 max-w-2xl text-sm text-[#64748B]">
              Compare your current employment income with the potential financial outcome of managing your own practice through Clinova.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <NumberField label="Current monthly salary (PKR)" value={state.employment.monthlySalary} min={0} max={10000000} step={1000} onChange={(monthlySalary) => onChange((current) => ({ ...current, employment: { ...current.employment, monthlySalary } }))} />
            <NumberField label="Average monthly commissions (PKR)" value={state.employment.monthlyCommissions} min={0} max={10000000} step={1000} onChange={(monthlyCommissions) => onChange((current) => ({ ...current, employment: { ...current.employment, monthlyCommissions } }))} />
            <NumberField label="Monthly employment benefits value (PKR)" value={state.employment.monthlyBenefits} min={0} max={10000000} step={1000} onChange={(monthlyBenefits) => onChange((current) => ({ ...current, employment: { ...current.employment, monthlyBenefits } }))} />
            <NumberField label="Monthly employment-related expenses (PKR)" value={state.employment.monthlyExpenses} min={0} max={10000000} step={1000} onChange={(monthlyExpenses) => onChange((current) => ({ ...current, employment: { ...current.employment, monthlyExpenses } }))} />
            <NumberField label="Current working hours per week" value={state.employment.hoursPerWeek} min={0} max={100} onChange={(hoursPerWeek) => onChange((current) => ({ ...current, employment: { ...current.employment, hoursPerWeek } }))} />
            <NumberField label="Current working days per month" value={state.employment.workingDays} min={1} max={31} onChange={(workingDays) => onChange((current) => ({ ...current, employment: { ...current.employment, workingDays } }))} />
          </div>
          {employment ? (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <ComparisonColumn
                  title="Current Employment"
                  rows={[
                    ["Gross monthly income", formatMoney(employment.employmentGross)],
                    ["Monthly expenses", formatMoney(employment.employmentExpenses)],
                    ["Estimated monthly earnings", formatMoney(employment.employmentMonthlyValue)],
                    ["Estimated annual earnings", formatMoney(employment.employmentAnnualValue)],
                    ["Monthly working hours", employment.employmentMonthlyHours === null ? "Unavailable" : formatQuantity(employment.employmentMonthlyHours)],
                    ["Effective hourly earnings", employment.employmentHourly === null ? "Unavailable" : formatMoney(employment.employmentHourly)],
                    ["Upfront investment", "Usually none"],
                    ["Income variability", "Often steadier, with paid leave where provided"],
                    ["Scheduling flexibility", "Usually set by the employer"],
                    ["Patient acquisition", "Usually handled by the employer"],
                    ["Operating expenses", "Usually carried by the employer"],
                  ]}
                />
                <ComparisonColumn
                  title="Independent Practice Through Clinova"
                  rows={[
                    ["Gross monthly income", formatMoney(employment.independentGross)],
                    ["Monthly expenses", formatMoney(employment.independentExpenses)],
                    ["Estimated monthly earnings", formatMoney(employment.independentMonthly)],
                    ["Estimated annual earnings", formatMoney(employment.independentAnnual)],
                    ["Monthly working hours", formatQuantity(employment.independentMonthlyHours)],
                    ["Effective hourly earnings", employment.independentHourly === null ? "Unavailable" : formatMoney(employment.independentHourly)],
                    ["Upfront investment", "Usually lower than opening a clinic, but not always zero"],
                    ["Income variability", "Depends on patient demand"],
                    ["Scheduling flexibility", "Depends on clinic availability"],
                    ["Patient acquisition", "Your responsibility"],
                    ["Operating expenses", "Your responsibility, including rental hours"],
                  ]}
                />
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <Metric label="Estimated monthly financial difference" value={formatMoney(employment.monthlyDifference)} />
                <Metric label="Estimated annual financial difference" value={formatMoney(employment.annualDifference)} />
                <Metric label="Percentage difference" value={formatPercent(employment.percentageDifference)} />
              </div>
              {employment.capacityWarning ? (
                <p className="rounded-2xl border border-[#F3D2A2] bg-[#FFF8EE] p-4 text-sm text-[#102A36]">{employment.matchNote}</p>
              ) : (employment.finalRequiredMonthlyPatients ?? employment.requiredMonthlyPatients) !== null ? (
                <p className="rounded-2xl bg-white p-4 text-sm text-[#142D36]">
                  Based on your assumptions, you would need approximately {formatQuantity(employment.finalRequiredMonthlyPatients ?? employment.requiredMonthlyPatients ?? 0, 0)} patients per month to match your current employment income.
                  {employment.maxMonthlyAppointments !== null ? ` Your current rental schedule accommodates approximately ${employment.maxMonthlyAppointments} appointments per month.` : ""}
                </p>
              ) : (
                <p className="text-sm text-[#B45309]">{employment.targetImpossibleReason || employment.matchNote}</p>
              )}
              <p className="text-sm text-[#64748B]">
                Employment may provide benefits, income stability and paid leave. Independent practice may require additional administrative and patient acquisition time.
              </p>
              <BarChart
                title="Employment Vs Independence"
                rows={[
                  { label: "Employment monthly", value: employment.employmentMonthlyValue },
                  { label: "Independent monthly", value: employment.independentMonthly },
                  { label: "Employment annual", value: employment.employmentAnnualValue },
                  { label: "Independent annual", value: employment.independentAnnual },
                ]}
              />
            </>
          ) : null}
        </div>
      ) : null}

      {state.practiceView === "ownership" ? (
        <OwnershipPanel input={state.ownership} result={ownership} onChange={(ownershipInput) => onChange((current) => ({ ...current, ownership: ownershipInput }))} />
      ) : null}

      {state.practiceView === "visiting" ? (
        <VisitingPanel
          input={state.visiting}
          result={visiting}
          practice={practice}
          employment={employment}
          combine={{
            practice: state.combinePractice,
            visiting: state.combineVisiting,
            employment: state.combineEmployment,
          }}
          onCombine={(patch) => onChange((current) => ({ ...current, ...patch }))}
          onChange={(visitingInput) => onChange((current) => ({ ...current, visiting: visitingInput }))}
        />
      ) : null}
    </section>
  );
}

function ProcedureEditor({
  procedures,
  specialty,
  onChange,
}: {
  procedures: ProcedureInput[];
  specialty: string;
  onChange: (procedures: ProcedureInput[]) => void;
}) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-[#64748B]">Sample figures are editable illustrative assumptions, not verified market rates or recommended fees. Procedure revenue replaces average patient revenue while this method is selected.</p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          const samples = specialty === "Dermatologist" || specialty === "Aesthetic Physician" ? DERMA_PROCEDURE_SAMPLES : DENTAL_PROCEDURE_SAMPLES;
          onChange(samples.map((sample) => ({ ...sample, id: newId("procedure") })));
        }}
      >
        Load sample procedures
      </Button>
      {procedures.map((procedure) => (
        <div key={procedure.id} className="space-y-2 rounded-2xl border border-[#E5EAE9] p-3">
          <Input value={procedure.name} aria-label="Procedure name" onChange={(event) => onChange(procedures.map((item) => (item.id === procedure.id ? { ...item, name: event.target.value } : item)))} />
          <div className="grid gap-2 sm:grid-cols-2">
            <LabeledNumber label="Per month" value={procedure.count} onChange={(count) => onChange(procedures.map((item) => (item.id === procedure.id ? { ...item, count } : item)))} />
            <LabeledNumber label="Revenue" value={procedure.revenue} onChange={(revenue) => onChange(procedures.map((item) => (item.id === procedure.id ? { ...item, revenue } : item)))} />
            <LabeledNumber label="Material cost" value={procedure.materialCost} onChange={(materialCost) => onChange(procedures.map((item) => (item.id === procedure.id ? { ...item, materialCost } : item)))} />
            <LabeledNumber label="Laboratory cost" value={procedure.laboratoryCost} onChange={(laboratoryCost) => onChange(procedures.map((item) => (item.id === procedure.id ? { ...item, laboratoryCost } : item)))} />
            <LabeledNumber label="Minutes" value={procedure.minutes} onChange={(minutes) => onChange(procedures.map((item) => (item.id === procedure.id ? { ...item, minutes } : item)))} />
          </div>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => onChange([...procedures, { ...procedure, id: newId("procedure"), name: `${procedure.name} copy` }])}>Duplicate</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => onChange(procedures.filter((item) => item.id !== procedure.id))}>Remove</Button>
          </div>
        </div>
      ))}
      <Button type="button" variant="outline" onClick={() => onChange([...procedures, { id: newId("procedure"), name: "Other procedure", count: 1, revenue: 0, materialCost: 0, laboratoryCost: 0, minutes: 30 }])}>
        Add procedure
      </Button>
    </div>
  );
}

function LabeledNumber({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="text-xs text-[#64748B]">
      {label}
      <Input
        className="mt-1"
        type="number"
        value={Number.isFinite(value) ? value : 0}
        onChange={(event) => {
          const next = Number(event.target.value);
          onChange(Number.isFinite(next) ? next : 0);
        }}
      />
    </label>
  );
}

function ComparisonColumn({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="rounded-3xl border border-[#E5EAE9] bg-white p-5">
      <h3 className="text-lg font-semibold text-[#102A36]">{title}</h3>
      <dl className="mt-4 space-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-[#64748B]">{label}</dt>
            <dd className="text-right font-medium text-[#102A36]">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function OwnershipPanel({
  input,
  result,
  onChange,
}: {
  input: OwnershipInput;
  result: ReturnType<typeof compareOwnership>;
  onChange: (input: OwnershipInput) => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-[#102A36]">Do You Need To Own A Clinic To Build Your Practice?</h2>
        <p className="mt-2 max-w-2xl text-sm text-[#64748B]">
          Compare the cash required to open a clinic with renting clinical space. Equipment resale value, financing terms, taxes, depreciation, inflation and changing rental rates are excluded unless you model them.
        </p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-3xl border border-[#E5EAE9] bg-white p-5">
          <h3 className="font-semibold text-[#102A36]">Opening A Clinic</h3>
          {OWN_UPFRONT_FIELDS.map((field) => (
            <LabeledNumber key={field.key} label={`${field.label}${field.refundable ? " (refundable)" : ""}`} value={input.ownUpfront[field.key]} onChange={(value) => onChange({ ...input, ownUpfront: { ...input.ownUpfront, [field.key]: value } })} />
          ))}
          {OWN_MONTHLY_FIELDS.map((field) => (
            <LabeledNumber key={field.key} label={field.label} value={input.ownMonthly[field.key]} onChange={(value) => onChange({ ...input, ownMonthly: { ...input.ownMonthly, [field.key]: value } })} />
          ))}
          <label className="flex items-center gap-2 text-sm text-[#142D36]">
            <input type="checkbox" checked={input.equipmentFinanced} onChange={(event) => onChange({ ...input, equipmentFinanced: event.target.checked })} />
            Equipment is financed
          </label>
        </div>
        <div className="space-y-3 rounded-3xl border border-[#E5EAE9] bg-white p-5">
          <h3 className="font-semibold text-[#102A36]">Renting Through Clinova</h3>
          <LabeledNumber label="Hourly clinic rental rate" value={input.hourlyRate} onChange={(hourlyRate) => onChange({ ...input, hourlyRate })} />
          <LabeledNumber label="Rental hours per day" value={input.rentalHoursPerDay} onChange={(rentalHoursPerDay) => onChange({ ...input, rentalHoursPerDay })} />
          <LabeledNumber label="Working days per month" value={input.workingDays} onChange={(workingDays) => onChange({ ...input, workingDays })} />
          <LabeledNumber label="Additional equipment charges" value={input.rentEquipment} onChange={(rentEquipment) => onChange({ ...input, rentEquipment })} />
          <LabeledNumber label="Additional staff charges" value={input.rentStaff} onChange={(rentStaff) => onChange({ ...input, rentStaff })} />
          <LabeledNumber label="Consumables" value={input.rentConsumables} onChange={(rentConsumables) => onChange({ ...input, rentConsumables })} />
          <LabeledNumber label="Other professional expenses" value={input.rentOther} onChange={(rentOther) => onChange({ ...input, rentOther })} />
          <LabeledNumber label="Required upfront investment" value={input.rentUpfront} onChange={(rentUpfront) => onChange({ ...input, rentUpfront })} />
        </div>
      </div>
      {result ? (
        <>
          <div className="grid gap-3 md:grid-cols-3">
            <Metric label="Initial capital, owning" value={formatMoney(result.owningInitialCapital)} />
            <Metric label="Initial capital, renting" value={formatMoney(result.rentingInitialCapital)} />
            <Metric label="Refundable deposit included in owning" value={formatMoney(result.refundableDeposit)} />
            <Metric label="Monthly operating costs, owning" value={formatMoney(result.owningMonthly)} />
            <Metric label="Monthly operating costs, renting" value={formatMoney(result.rentingMonthly)} />
            <Metric label="Initial capital difference" value={formatMoney(result.initialCapitalDifference)} />
            <Metric label="First-year cash, owning" value={formatMoney(result.owningFirstYear)} />
            <Metric label="First-year cash, renting" value={formatMoney(result.rentingFirstYear)} />
            <Metric label="Five-year cash difference" value={formatMoney(result.fiveYearDifference)} />
            <Metric label="Three-year cash, owning" value={formatMoney(result.owningThreeYear)} />
            <Metric label="Three-year cash, renting" value={formatMoney(result.rentingThreeYear)} />
            <Metric label="Monthly expense difference" value={formatMoney(result.monthlyExpenseDifference)} />
          </div>
          <p className="text-sm text-[#142D36]">{result.crossoverNote}</p>
          {result.financingNote ? <p className="text-sm text-[#64748B]">{result.financingNote}</p> : null}
          <LineChart
            title="Cumulative Cash Requirements Over Five Years"
            points={result.series.filter((point) => point.month % 6 === 0).map((point) => ({ label: `Month ${point.month}`, value: point.renting }))}
            second={result.series.filter((point) => point.month % 6 === 0).map((point) => ({ label: `Month ${point.month}`, value: point.owning }))}
          />
        </>
      ) : (
        <p className="text-sm text-[#B45309]">Enter non-negative amounts and valid rental hours to compare.</p>
      )}
    </div>
  );
}

function VisitingPanel({
  input,
  result,
  practice,
  employment,
  combine,
  onChange,
  onCombine,
}: {
  input: VisitingInput;
  result: ReturnType<typeof calculateVisiting>;
  practice: ReturnType<typeof calculatePractitioner>;
  employment: ReturnType<typeof compareEmployment>;
  combine: { practice: boolean; visiting: boolean; employment: boolean };
  onChange: (input: VisitingInput) => void;
  onCombine: (patch: Partial<SessionState>) => void;
}) {
  const streams = [
    combine.practice && practice ? { id: "practice" as const, label: "Independent practice", monthly: practice.netMonthlyEarnings, hours: practice.scheduledHours } : null,
    combine.visiting && result ? { id: "visiting" as const, label: "Visiting specialist", monthly: result.monthlyNet, hours: result.monthlyHours } : null,
    combine.employment && employment ? { id: "employment" as const, label: "Employment", monthly: employment.employmentMonthlyValue, hours: employment.employmentMonthlyHours ?? 0 } : null,
  ].filter((stream) => stream !== null);
  const combined = streams.length > 0 ? combineIncome(streams) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4 rounded-3xl border border-[#E5EAE9] bg-white p-6">
        <h2 className="text-2xl font-semibold text-[#102A36]">Estimate Your Earnings As A Visiting Specialist.</h2>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["fixed", "Fixed payment"],
              ["percent", "Percentage of revenue"],
              ["hourly", "Hourly fee"],
            ] as const
          ).map(([id, label]) => (
            <Button key={id} type="button" size="sm" variant={input.model === id ? "dark" : "outline"} onClick={() => onChange({ ...input, model: id })}>
              {label}
            </Button>
          ))}
        </div>
        <NumberField label="Assignments per month" value={input.assignmentsPerMonth} min={0} max={60} onChange={(assignmentsPerMonth) => onChange({ ...input, assignmentsPerMonth })} />
        {input.model === "fixed" ? <NumberField label="Compensation per assignment (PKR)" value={input.compensationPerAssignment} min={0} max={1000000} step={500} onChange={(compensationPerAssignment) => onChange({ ...input, compensationPerAssignment })} /> : null}
        {input.model === "percent" ? (
          <>
            <NumberField label="Average procedure revenue (PKR)" value={input.procedureRevenue} min={0} max={1000000} step={500} onChange={(procedureRevenue) => onChange({ ...input, procedureRevenue })} />
            <NumberField label="Professional revenue share (%)" value={input.revenueSharePercent} min={0} max={100} onChange={(revenueSharePercent) => onChange({ ...input, revenueSharePercent })} />
          </>
        ) : null}
        {input.model === "hourly" ? <NumberField label="Hourly professional fee (PKR)" value={input.hourlyFee} min={0} max={100000} step={100} onChange={(hourlyFee) => onChange({ ...input, hourlyFee })} /> : null}
        <NumberField label="Average hours per assignment" value={input.hoursPerAssignment} min={0} max={24} step={0.5} onChange={(hoursPerAssignment) => onChange({ ...input, hoursPerAssignment })} />
        <NumberField label="Transportation cost per assignment (PKR)" value={input.transportPerAssignment} min={0} max={100000} step={100} onChange={(transportPerAssignment) => onChange({ ...input, transportPerAssignment })} />
        <NumberField label="Professional material expenses (PKR)" value={input.materialsPerAssignment} min={0} max={100000} step={100} onChange={(materialsPerAssignment) => onChange({ ...input, materialsPerAssignment })} />
        <NumberField label="Other expenses per assignment (PKR)" value={input.otherPerAssignment} min={0} max={100000} step={100} onChange={(otherPerAssignment) => onChange({ ...input, otherPerAssignment })} />
        <NumberField label="Optional hypothetical platform fee (%)" value={input.platformFeePercent} min={0} max={30} hint="Default Clinova projection uses the practitioner recipient fee of 5% on assignment compensation. Set this to 0 for a comparison without fees." onChange={(platformFeePercent) => onChange({ ...input, platformFeePercent })} />
      </div>
      <div className="space-y-4">
        {result ? (
          <>
            <Metric label="Gross compensation per assignment" value={formatMoney(result.grossPerAssignment)} />
            <Metric label="Net earnings per assignment" value={formatMoney(result.netPerAssignment)} />
            <Metric label="Estimated monthly earnings" value={formatMoney(result.monthlyNet)} emphasis />
            <Metric label="Estimated annual earnings" value={formatMoney(result.annualNet)} />
            <Metric label="Total monthly working hours" value={formatQuantity(result.monthlyHours)} />
            <Metric label="Effective hourly earnings" value={result.hourlyEarnings === null ? "Unavailable" : formatMoney(result.hourlyEarnings)} />
            <Metric label="Monthly transportation expenses" value={formatMoney(result.monthlyTransport)} />
            <Metric label="Monthly materials" value={formatMoney(result.monthlyMaterials)} />
            <Metric label="Monthly other expenses" value={formatMoney(result.monthlyOther)} />
            <Metric label="Monthly platform fees" value={formatMoney(result.monthlyPlatformFee)} />
            <Metric label="Operating expenses before Clinova fees" value={formatMoney(result.monthlyExpenses)} />
            <Metric label="Earnings before Clinova fees" value={formatMoney(result.monthlyGross - result.monthlyExpenses)} />
            <BreakdownChart
              title="Visiting Assignment Expense Breakdown"
              rows={[
                { label: "Transportation", value: result.monthlyTransport },
                { label: "Materials", value: result.monthlyMaterials },
                { label: "Other expenses", value: result.monthlyOther },
                { label: "Platform fees", value: result.monthlyPlatformFee },
                { label: "Remaining earnings", value: result.monthlyNet },
              ]}
            />
            <BarChart
              scalable
              title="Visiting Assignment Income"
              rows={visitingScenarios(input).map((scenario) => ({
                label: scenario.label,
                value: scenario.result?.monthlyNet ?? 0,
              }))}
            />
          </>
        ) : null}
        <div className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
          <p className="font-medium text-[#102A36]">Combined professional income</p>
          <p className="mt-1 text-sm text-[#64748B]">Income streams are combined only when you select them. Check for overlapping hours and duplicate expenses.</p>
          <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={combine.practice} onChange={(event) => onCombine({ combinePractice: event.target.checked })} /> Independent practice</label>
          <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={combine.visiting} onChange={(event) => onCombine({ combineVisiting: event.target.checked })} /> Visiting specialist</label>
          <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={combine.employment} onChange={(event) => onCombine({ combineEmployment: event.target.checked })} /> Existing employment</label>
          {combined ? (
            <>
              <p className="mt-3 text-sm font-medium text-[#102A36]">Combined monthly earnings: {formatMoney(combined.monthly)}</p>
              {combined.hours > 220 ? <p className="mt-2 text-sm text-[#B45309]">Selected streams total more than 220 hours a month. Check whether the hours overlap.</p> : null}
              <BreakdownChart title="Combined Income Breakdown" rows={combined.streams.map((stream) => ({ label: stream.label, value: Math.max(0, stream.monthly) }))} />
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ScenarioCard({
  title,
  rows,
  warning,
  onApply,
}: {
  title: string;
  rows: [string, string][];
  warning?: string | null;
  onApply: () => void;
}) {
  return (
    <div className="rounded-3xl border border-[#E5EAE9] bg-white p-5">
      <h3 className="font-semibold text-[#102A36]">{title}</h3>
      <dl className="mt-3 space-y-1 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-[#64748B]">{label}</dt>
            <dd className="font-medium text-[#102A36]">{value}</dd>
          </div>
        ))}
      </dl>
      {warning ? <p className="mt-2 text-xs text-[#B45309]">{warning}</p> : null}
      <Button type="button" variant="outline" className="mt-4" onClick={onApply}>
        Apply scenario
      </Button>
    </div>
  );
}

function Conversion({ role, visiting }: { role: Role; visiting: boolean }) {
  if (role === "clinic") {
    return (
      <section className="container-page pb-16">
        <div className="rounded-[2rem] bg-[#102A36] px-8 py-12 text-white">
          <h2 className="font-[family-name:var(--font-instrument)] text-4xl">Ready To Put Your Unused Space To Work?</h2>
          <p className="mt-3 max-w-2xl text-white/80">Make your clinical facilities available to independent healthcare professionals and manage your availability on your terms.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild className="bg-white text-[#102A36] hover:bg-[#DDF3EE]"><Link href="/get-started?role=clinic">List Your Clinic</Link></Button>
            <Button asChild variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10"><Link href="/how-it-works">Explore How It Works</Link></Button>
          </div>
        </div>
      </section>
    );
  }
  if (visiting) {
    return (
      <section className="container-page pb-16">
        <div className="rounded-[2rem] bg-[#102A36] px-8 py-12 text-white">
          <h2 className="font-[family-name:var(--font-instrument)] text-4xl">Put Your Expertise To Work.</h2>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild className="bg-white text-[#102A36] hover:bg-[#DDF3EE]"><Link href="/opportunities">Explore Available Opportunities</Link></Button>
            <Button asChild variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10"><Link href="/get-started?role=practitioner">Create Your Professional Profile</Link></Button>
          </div>
        </div>
      </section>
    );
  }
  return (
    <section className="container-page pb-16">
      <div className="rounded-[2rem] bg-[#102A36] px-8 py-12 text-white">
        <h2 className="font-[family-name:var(--font-instrument)] text-4xl">Ready To Build Your Independent Practice?</h2>
        <p className="mt-3 max-w-2xl text-white/80">Discover equipped clinics, connect with healthcare facilities and explore new professional opportunities.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild className="bg-white text-[#102A36] hover:bg-[#DDF3EE]"><Link href="/get-started?role=practitioner">Join as a Practitioner</Link></Button>
          <Button asChild variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10"><Link href="/clinics">Find a Clinic</Link></Button>
        </div>
      </div>
    </section>
  );
}

function PrintReport({
  role,
  clinic,
  clinicResult,
  practitioner,
  practiceResult,
  employment,
  visiting,
  visitingInput,
}: {
  role: Role;
  clinic: ClinicCalculatorInput;
  clinicResult: ReturnType<typeof calculateClinic>;
  practitioner: PractitionerCalculatorInput;
  practiceResult: ReturnType<typeof calculatePractitioner>;
  employment: ReturnType<typeof compareEmployment>;
  visiting: ReturnType<typeof calculateVisiting>;
  visitingInput: VisitingInput;
}) {
  return (
    <section className="print-only container-page py-8">
      <p className="text-sm font-semibold tracking-[0.16em] text-[#087F78] uppercase">Clinova</p>
      <h2 className="mt-2 text-3xl font-semibold text-[#102A36]">
        {role === "clinic" ? "Clinic Revenue Report" : "Practitioner Earnings Report"}
      </h2>
      <p className="mt-2 text-sm text-[#64748B]">Generated {new Date().toLocaleDateString("en-PK")}</p>
      <p className="mt-1 text-sm text-[#64748B]">Role: {role === "clinic" ? "Clinic owner" : "Practitioner"}</p>
      <p className="text-sm text-[#64748B]">Specialty: {role === "clinic" ? clinic.specialty : practitioner.specialty}</p>
      {role === "clinic" && clinicResult ? (
        <div className="mt-6 space-y-2 text-sm">
          <p>Gross monthly revenue: {formatMoney(clinicResult.grossMonthlyRevenue)}</p>
          <p>Annual gross revenue: {formatMoney(clinicResult.annualGrossRevenue)}</p>
          <p>Monthly net contribution: {formatMoney(clinicResult.netMonthlyContribution)}</p>
          <p>Annual net contribution: {formatMoney(clinicResult.annualNetContribution)}</p>
          <p>Break-even occupancy: {formatPercent(clinicResult.breakEvenOccupancy)}</p>
          <p>Additional expenses: {formatMoney(clinicResult.additionalExpenses)}</p>
          <p>Optional commission: {formatMoney(clinicResult.commission)}</p>
        </div>
      ) : null}
      {role === "practitioner" && visiting ? (
        <div className="mt-6 space-y-2 text-sm">
          <p>Calculator mode: Visiting specialist earnings</p>
          <p>Assignments per month: {visitingInput.assignmentsPerMonth}</p>
          <p>Compensation per assignment: {formatMoney(visitingInput.compensationPerAssignment)}</p>
          <p>Transportation per assignment: {formatMoney(visitingInput.transportPerAssignment)}</p>
          <p>Other expenses per assignment: {formatMoney(visitingInput.otherPerAssignment)}</p>
          <p>Monthly gross: {formatMoney(visiting.monthlyGross)}</p>
          <p>Monthly expenses: {formatMoney(visiting.monthlyExpenses)}</p>
          <p>Monthly net earnings: {formatMoney(visiting.monthlyNet)}</p>
          <p>Annual net earnings: {formatMoney(visiting.annualNet)}</p>
        </div>
      ) : null}
      {role === "practitioner" && !visiting && practiceResult ? (
        <div className="mt-6 space-y-2 text-sm">
          <p>Monthly earnings: {formatMoney(practiceResult.netMonthlyEarnings)}</p>
          <p>Annual earnings: {formatMoney(practiceResult.annualEarnings)}</p>
          <p>Gross monthly revenue: {formatMoney(practiceResult.grossMonthlyRevenue)}</p>
          <p>Rental expenses: {formatMoney(practiceResult.rentalExpenses)}</p>
          <p>Material expenses: {formatMoney(practiceResult.materialExpenses)}</p>
          <p>Laboratory expenses: {formatMoney(practiceResult.laboratoryExpenses)}</p>
          <p>Break-even monthly patients: {practiceResult.breakEvenMonthlyPatients ?? "Unavailable"}</p>
          {employment ? <p>Employment monthly value: {formatMoney(employment.employmentMonthlyValue)}</p> : null}
          {employment?.capacityWarning ? <p>{employment.capacityWarning}</p> : null}
        </div>
      ) : null}
      <p className="mt-6 text-xs leading-relaxed text-[#64748B]">{DISCLAIMER}</p>
    </section>
  );
}
