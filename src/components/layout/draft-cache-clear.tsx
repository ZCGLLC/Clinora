"use client";

import { useEffect } from "react";

export function DraftCacheClear({ userId }: { userId: string }) {
  useEffect(() => {
    const previous = sessionStorage.getItem("clinova_role_user");
    if (previous && previous !== userId) {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith("clinova-draft:")) localStorage.removeItem(key);
      }
    }
    sessionStorage.setItem("clinova_role_user", userId);
  }, [userId]);
  return null;
}
