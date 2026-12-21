"use client";

import { useTransition } from "react";
import { switchDashboardAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import type { ActiveDashboard, UserRole } from "@/types";

export function DashboardSwitcher({
  roles,
}: {
  roles: UserRole[];
}) {
  const [pending, startTransition] = useTransition();

  function switchTo(dashboard: ActiveDashboard) {
    startTransition(async () => {
      await switchDashboardAction(dashboard);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {roles.includes("practitioner") ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() => switchTo("practitioner")}
        >
          Practitioner
        </Button>
      ) : null}
      {roles.includes("clinic_owner") ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() => switchTo("clinic")}
        >
          Clinic
        </Button>
      ) : null}
      {roles.includes("admin") ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() => switchTo("admin")}
        >
          Admin
        </Button>
      ) : null}
    </div>
  );
}
