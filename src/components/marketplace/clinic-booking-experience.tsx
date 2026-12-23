"use client";

import { useState } from "react";
import { AvailabilityCalendar } from "@/components/marketplace/availability-calendar";
import { BookingPanel } from "@/components/marketplace/booking-panel";
import type { Clinic, ClinicResource, PublicBookingSlot } from "@/types";

export function ClinicBookingExperience({
  clinic,
  resources,
  bookings,
  initialDate = "",
}: {
  clinic: Clinic;
  resources: ClinicResource[];
  bookings: PublicBookingSlot[];
  initialDate?: string;
}) {
  const [date, setDate] = useState(initialDate);

  return (
    <div className="space-y-6">
      <AvailabilityCalendar
        clinic={clinic}
        bookings={bookings}
        selectedDate={date}
        onSelectDate={setDate}
      />
      <div className="hidden lg:block">
        <BookingPanel
          clinic={clinic}
          resources={resources}
          bookings={bookings}
          selectedDate={date}
          onDateChange={setDate}
        />
      </div>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5EAE9] bg-white p-3 lg:hidden">
        <details>
          <summary className="cursor-pointer rounded-xl bg-[#087F78] px-4 py-3 text-center text-sm font-medium text-white">
            Request a session
          </summary>
          <div className="mt-3 max-h-[70vh] overflow-y-auto">
            <BookingPanel
              clinic={clinic}
              resources={resources}
              bookings={bookings}
              selectedDate={date}
              onDateChange={setDate}
            />
          </div>
        </details>
      </div>
    </div>
  );
}
