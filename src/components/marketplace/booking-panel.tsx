"use client";

import { useId, useMemo, useRef, useState, useTransition } from "react";
import { guardedWrite, newOperationKey, resilientRead } from "@/lib/network/resilience";
import { createBookingRequest } from "@/lib/actions/marketplace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  clinicHoursForDate,
  isClinicOpenOnDate,
  resourceHasConflict,
  sessionWithinHours,
} from "@/lib/demo/hours";
import { lowestStartingPrice, quoteBooking } from "@/lib/demo/pricing";
import { formatPkrFromPaisa, quoteSettlement } from "@/lib/money/settlement";
import { formatPKR } from "@/lib/utils";
import type { Clinic, ClinicResource, PublicBookingSlot } from "@/types";

export function BookingPanel({
  clinic,
  resources,
  bookings,
  initialDate = "",
  selectedDate,
  onDateChange,
}: {
  clinic: Clinic;
  resources: ClinicResource[];
  bookings: PublicBookingSlot[];
  initialDate?: string;
  selectedDate?: string;
  onDateChange?: (date: string) => void;
}) {
  const [resourceId, setResourceId] = useState(resources[0]?.id || "");
  const [internalDate, setInternalDate] = useState(initialDate);
  const date = selectedDate ?? internalDate;
  function setDate(value: string) {
    setInternalDate(value);
    onDateChange?.(value);
  }
  const [start, setStart] = useState("10:00");
  const [end, setEnd] = useState("14:00");
  const [notes, setNotes] = useState("");
  const [includeAssistant, setIncludeAssistant] = useState(false);
  const [includeEquipment, setIncludeEquipment] = useState(false);
  const [includeConsumables, setIncludeConsumables] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const fieldId = useId();
  const [pending, startTransition] = useTransition();
  const operation = useRef<{ intent: string; key: string } | null>(null);
  const resource = resources.find((r) => r.id === resourceId);

  const hours = date ? clinicHoursForDate(clinic, date) : null;
  const duration = useMemo(() => {
    if (!start || !end) return 0;
    const [sh, sm] = start.split(":").map(Number);
    const [eh, em] = end.split(":").map(Number);
    return (eh * 60 + em - (sh * 60 + sm)) / 60;
  }, [start, end]);

  const quote = resource
    ? quoteBooking({
        resource,
        hours: Math.max(0, duration),
        includeAssistant,
        includeEquipment,
        includeConsumables,
      })
    : null;
  const settlement = quote && quote.total > 0 ? quoteSettlement(quote.total) : null;

  const validation = useMemo(() => {
    if (!date) return null;
    if (end <= start) return "End time must be after start time.";
    if (!isClinicOpenOnDate(clinic, date)) return "The clinic is closed on the selected date.";
    if (!sessionWithinHours(hours, start, end)) {
      return hours
        ? `Select a time within operating hours (${hours.start}–${hours.end}).`
        : "The clinic is closed on the selected date.";
    }
    if (resourceId) {
      const startAt = `${date}T${start}:00+05:00`;
      const endAt = `${date}T${end}:00+05:00`;
      if (resourceHasConflict(bookings, resourceId, startAt, endAt)) {
        return "This resource already has a booking that overlaps the selected time.";
      }
    }
    return null;
  }, [bookings, clinic, date, end, hours, resourceId, start]);

  function submit() {
    if (!date || !resourceId) {
      setMessage("Select a resource and date.");
      return;
    }
    if (validation) {
      setMessage(validation);
      return;
    }
    const startAt = new Date(`${date}T${start}:00+05:00`);
    const endAt = new Date(`${date}T${end}:00+05:00`);
    const request = {
      clinicId: clinic.id,
      resourceId,
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
      notes,
      includeAssistant,
      includeEquipment,
      includeConsumables,
    };
    const intent = JSON.stringify(request);
    if (operation.current?.intent !== intent) operation.current = { intent, key: newOperationKey("booking") };
    const operationKey = operation.current.key;
    startTransition(async () => {
      const outcome = await guardedWrite(
        () => createBookingRequest({ ...request, operationKey }),
        () => resilientRead<{ saved: boolean; id?: string }>(`/api/operations?key=${encodeURIComponent(operationKey)}`),
      );
      if (outcome.kind === "not_saved") {
        setMessage("The booking request was not saved. Check your connection and try again.");
        return;
      }
      if (outcome.kind === "unknown") {
        setMessage("We could not confirm whether the booking request was saved. Check your bookings, or submit again to confirm the same request.");
        return;
      }
      operation.current = null;
      const result = outcome.kind === "done" ? outcome.result : { success: true, error: undefined };
      if (result.success) {
        setSubmitted(true);
        setMessage("Booking request submitted. Confirmation waits for the demonstration deposit.");
        return;
      }
      setMessage(result.error || "Request failed.");
    });
  }

  return (
    <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5 shadow-[0_12px_40px_rgba(16,42,54,0.08)]">
      <p className="text-sm text-[#64748B]">From</p>
      <p className="text-2xl font-semibold text-[#102A36]">
        {formatPKR(lowestStartingPrice(resources))}
        <span className="text-sm font-normal text-[#64748B]"> / hour</span>
      </p>
      {resource ? (
        <p className="mt-1 text-sm text-[#64748B]">
          Selected resource: {formatPKR(resource.hourlyPrice)} / hour
        </p>
      ) : null}
      <div className="mt-4 space-y-3">
        <div>
          <Label htmlFor={`${fieldId}-resource`}>Resource</Label>
          <Select
            id={`${fieldId}-resource`}
            className="mt-1.5"
            value={resourceId}
            onChange={(e) => {
              setResourceId(e.target.value);
              setMessage(null);
            }}
          >
            {resources.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor={`${fieldId}-date`}>Date</Label>
          <Input
            id={`${fieldId}-date`}
            className="mt-1.5"
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setMessage(null);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label htmlFor={`${fieldId}-start`}>Start</Label>
            <Input
              id={`${fieldId}-start`}
              className="mt-1.5"
              type="time"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor={`${fieldId}-end`}>End</Label>
            <Input
              id={`${fieldId}-end`}
              className="mt-1.5"
              type="time"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </div>
        </div>
        {resource?.assistantCharges ? (
          <label className="flex items-center gap-2 text-sm text-[#142D36]">
            <input type="checkbox" checked={includeAssistant} onChange={(e) => setIncludeAssistant(e.target.checked)} />
            Add assistant support ({formatPKR(resource.assistantCharges)}, optional)
          </label>
        ) : null}
        {resource?.equipmentCharges ? (
          <label className="flex items-center gap-2 text-sm text-[#142D36]">
            <input type="checkbox" checked={includeEquipment} onChange={(e) => setIncludeEquipment(e.target.checked)} />
            Add equipment ({formatPKR(resource.equipmentCharges)}, optional)
          </label>
        ) : null}
        {resource?.additionalCharges?.length ? (
          <label className="flex items-center gap-2 text-sm text-[#142D36]">
            <input type="checkbox" checked={includeConsumables} onChange={(e) => setIncludeConsumables(e.target.checked)} />
            Add optional consumables
          </label>
        ) : null}
        <div>
          <Label htmlFor={`${fieldId}-notes`}>Notes</Label>
          <Textarea
            id={`${fieldId}-notes`}
            className="mt-1.5"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Procedure type or equipment needs"
          />
        </div>
        {quote && duration > 0 && date && !validation ? (
          <div className="rounded-xl bg-[#FAFBFA] p-3 text-sm">
            <p className="font-medium text-[#102A36]">Estimated total</p>
            <ul className="mt-2 space-y-1 text-[#64748B]">
              {quote.lines.map((line) => (
                <li key={line.label} className="flex justify-between gap-3">
                  <span>{line.label}</span>
                  <span>{formatPKR(line.amount)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 flex justify-between font-semibold text-[#102A36]">
              <span>Agreed rental base</span>
              <span>{formatPKR(quote.total)}</span>
            </p>
            {settlement ? (
              <ul className="mt-2 space-y-1 text-[#64748B]">
                <li className="flex justify-between gap-3"><span>Your 5% fee</span><span>{formatPkrFromPaisa(settlement.payerFeePaisa)}</span></li>
                <li className="flex justify-between gap-3"><span>Deposit if these terms are accepted</span><span>{formatPkrFromPaisa(settlement.depositPaisa)}</span></li>
                <li className="flex justify-between gap-3"><span>Clinic 5% fee</span><span>{formatPkrFromPaisa(settlement.recipientFeePaisa)}</span></li>
                <li className="flex justify-between gap-3"><span>Expected clinic payout</span><span>{formatPkrFromPaisa(settlement.payoutPaisa)}</span></li>
              </ul>
            ) : null}
            <p className="mt-2 text-xs text-[#64748B]">
              Each side pays 5% of the rental base. The deposit is due only after both parties accept the terms. Figures are demonstration estimates in PKR.
            </p>
          </div>
        ) : null}
        <Button className="w-full" onClick={submit} disabled={pending || submitted || resources.length === 0 || !date || Boolean(validation)}>
          {pending ? "Submitting…" : submitted ? "Request submitted" : "Request booking"}
        </Button>
        {!date ? <p className="text-sm text-[#64748B]">Select a date to see the estimated total.</p> : null}
        {validation && !submitted ? <p className="text-sm text-[#B45309]">{validation}</p> : null}
        {message ? <p className="text-sm text-[#64748B]">{message}</p> : null}
        <p className="text-xs text-[#64748B]">
          Requests require a verified practitioner account. The session is confirmed only after the demonstration deposit succeeds. Confirmed sessions cannot overlap on the same resource.
        </p>
      </div>
    </div>
  );
}
