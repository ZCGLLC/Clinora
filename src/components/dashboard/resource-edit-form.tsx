"use client";

import { useState } from "react";
import { updateClinicResource } from "@/lib/actions/marketplace";
import { Button } from "@/components/ui/button";

export function ResourceEditForm({ resourceId, hourlyPrice, available }: { resourceId: string; hourlyPrice: number; available: boolean }) {
  const [message, setMessage] = useState("");
  return (
    <form
      className="mt-3 flex flex-wrap items-end gap-2"
      action={async (formData) => {
        const result = await updateClinicResource({
          resourceId,
          hourlyPrice: Number(formData.get("hourlyPrice")),
          available: formData.get("available") === "on",
        });
        setMessage(result.success ? "Resource saved. Existing funded bookings keep their agreed price." : result.error || "The resource could not be saved.");
      }}
    >
      <label className="text-sm">
        Hourly rate
        <input name="hourlyPrice" type="number" min="1" step="1" defaultValue={hourlyPrice} className="mt-1 block w-32 rounded-lg border border-[#E5EAE9] px-3 py-2" />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input name="available" type="checkbox" defaultChecked={available} />
        Available for new bookings
      </label>
      <Button type="submit" size="sm">Save rate</Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={async () => {
          const result = await updateClinicResource({ resourceId, hourlyPrice, available: false, archived: true });
          setMessage(result.success ? "Resource archived. Existing bookings and receipts stay available." : result.error || "The resource could not be archived.");
        }}
      >
        Archive
      </Button>
      {message ? <p className="w-full text-sm text-[#64748B]">{message}</p> : null}
    </form>
  );
}
