"use client";

import { useEffect } from "react";
import { markNotificationsRead } from "@/lib/actions/marketplace";

export function MarkNotificationsRead() {
  useEffect(() => {
    void markNotificationsRead();
  }, []);
  return null;
}
