"use client";

import { useSyncExternalStore } from "react";

function subscribe() {
  return () => undefined;
}

function readNotice() {
  return (
    sessionStorage.getItem("clinova-review-notice") ||
    sessionStorage.getItem("clinora-review-notice") ||
    ""
  );
}

export function ReviewNotice() {
  const notice = useSyncExternalStore(subscribe, readNotice, () => "");
  if (!notice) return null;
  return <p className="rounded-2xl bg-[#DDF3EE] p-3 text-sm text-[#102A36]">{notice}</p>;
}
