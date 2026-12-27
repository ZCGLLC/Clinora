"use client";

import { useState } from "react";
import { saveAccountSettings } from "@/lib/actions/marketplace";
import { Button } from "@/components/ui/button";

export function AccountSettingsForm({ preferredName, notifyByEmail }: { preferredName: string; notifyByEmail: boolean }) {
  const [message, setMessage] = useState("");
  return (
    <form
      className="mt-3 grid gap-3"
      action={async (formData) => {
        const result = await saveAccountSettings({
          preferredName: String(formData.get("preferredName") || ""),
          notifyByEmail: formData.get("notifyByEmail") === "on",
        });
        setMessage(result.success ? "Settings saved." : result.error || "Settings could not be saved.");
      }}
    >
      <label className="text-sm">
        Preferred name
        <input name="preferredName" defaultValue={preferredName} className="mt-1 block w-full rounded-lg border border-[#E5EAE9] px-3 py-2" />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input name="notifyByEmail" type="checkbox" defaultChecked={notifyByEmail} />
        Email notifications
      </label>
      <Button type="submit">Save preferences</Button>
      {message ? <p className="text-sm text-[#64748B]">{message}</p> : null}
    </form>
  );
}
