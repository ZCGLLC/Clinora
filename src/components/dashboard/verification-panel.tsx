"use client";

import { useState } from "react";
import { removePrivateEvidence, submitVerification, uploadPrivateEvidence } from "@/lib/actions/onboarding";
import { Button } from "@/components/ui/button";

export function VerificationPanel({
  entityType,
  files,
}: {
  entityType: "practitioner" | "clinic";
  files: Array<{ id: string; fileName: string; flags: string[] }>;
}) {
  const [message, setMessage] = useState("");
  return (
    <div className="mt-4 space-y-3">
      <form
        className="grid gap-2"
        action={async (formData) => {
          formData.set("entityType", entityType);
          formData.set("type", "registration");
          const result = await uploadPrivateEvidence(formData);
          setMessage(result.message || result.error || "Evidence could not be saved.");
        }}
      >
        <label className="text-sm text-[#102A36]">
          Upload PDF, PNG, JPEG, or text under 1 MB
          <input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" className="mt-1 block w-full text-sm" />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="submit">Save evidence</Button>
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              const data = new FormData();
              data.set("entityType", entityType);
              data.set("type", "registration");
              const result = await uploadPrivateEvidence(data);
              setMessage(result.message || result.error || "The synthetic example could not be saved.");
            }}
          >
            Use synthetic example
          </Button>
          <Button
            type="button"
            onClick={async () => {
              const result = await submitVerification(entityType);
              setMessage(result.message || result.error || "Submission failed.");
            }}
          >
            Submit for review
          </Button>
        </div>
      </form>
      <ul className="space-y-2 text-sm text-[#64748B]">
        {files.map((file) => (
          <li key={file.id} className="rounded-xl bg-[#FAFBFA] px-3 py-2">
            <a href={`/private-files/${file.id}`} className="text-[#087F78] hover:underline">{file.fileName}</a>
            {file.flags.length ? <p className="mt-1">{file.flags.join(" ")}</p> : <p className="mt-1">No extraction flags. A reviewer still decides.</p>}
            <button
              type="button"
              className="mt-1 text-[#087F78] underline"
              onClick={async () => {
                const result = await removePrivateEvidence(file.id);
                setMessage(result.success ? "Evidence removed before review." : result.error || "Could not remove the file.");
              }}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      {message ? <p className="text-sm text-[#64748B]">{message}</p> : null}
    </div>
  );
}
