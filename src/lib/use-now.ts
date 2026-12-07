"use client";

import { useSyncExternalStore } from "react";

const MINUTE = 60_000;

function subscribe(cb: () => void) {
  const id = window.setInterval(cb, MINUTE);
  return () => window.clearInterval(id);
}

/** Current time rounded to the minute; stable between ticks so it is safe during render. */
const snapshot = () => Math.floor(Date.now() / MINUTE) * MINUTE;

export function useNow(): number {
  return useSyncExternalStore(subscribe, snapshot, () => 0);
}
