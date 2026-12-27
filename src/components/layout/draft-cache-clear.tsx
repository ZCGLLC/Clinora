"use client";

import { useEffect } from "react";

const ROLE_KEY = "clinova_role_user";

export function clearDrafts() {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith("clinova-draft:")) localStorage.removeItem(key);
  }
}

// A full page load drops the previous account's cached views.
function leaveStaleView() {
  window.location.replace(new URL("/dashboard", window.location.origin).href);
}

export function DraftCacheClear({ userId }: { userId: string }) {
  useEffect(() => {
    const previous = localStorage.getItem(ROLE_KEY);
    if (previous && previous !== userId) clearDrafts();
    localStorage.setItem(ROLE_KEY, userId);
    // Another tab switched accounts, so this view belongs to the previous role.
    const onStorage = (event: StorageEvent) => {
      if (event.key === ROLE_KEY && event.newValue && event.newValue !== userId) leaveStaleView();
    };
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted && localStorage.getItem(ROLE_KEY) !== userId) leaveStaleView();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onShow);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onShow);
    };
  }, [userId]);
  return null;
}

export function LogoutForm({ action, children }: { action: () => Promise<void>; children: React.ReactNode }) {
  return (
    <form
      action={action}
      onSubmit={clearDrafts}
    >
      {children}
    </form>
  );
}
