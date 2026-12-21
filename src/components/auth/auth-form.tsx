"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AuthResult } from "@/lib/auth/actions";

export function AuthForm({
  action,
  submitLabel,
  fields,
  footer,
  hiddenFields,
  initialState = null,
}: {
  action: (prev: AuthResult | null, formData: FormData) => Promise<AuthResult>;
  submitLabel: string;
  fields: Array<{
    name: string;
    label: string;
    type?: string;
    required?: boolean;
    placeholder?: string;
    defaultValue?: string;
  }>;
  footer?: React.ReactNode;
  hiddenFields?: Record<string, string>;
  initialState?: AuthResult | null;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="space-y-4">
      {Object.entries(hiddenFields || {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {fields.map((field) => (
        <div key={field.name}>
          <Label htmlFor={field.name}>{field.label}</Label>
          <Input
            id={field.name}
            name={field.name}
            type={field.type || "text"}
            required={field.required !== false}
            placeholder={field.placeholder}
            defaultValue={field.defaultValue}
            className="mt-1.5"
          />
        </div>
      ))}
      {state?.error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      ) : null}
      {state?.success && (state.message || !state.error) ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 break-all">
          {state.message || "Success. You can continue."}
        </p>
      ) : null}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Please wait…" : submitLabel}
      </Button>
      {footer}
    </form>
  );
}
