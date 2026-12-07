"use client";

import { useEffect } from "react";
import { usePrefsStore } from "@/lib/storage/prefs-store";
import { useUserStore } from "@/lib/storage/user-store";
import { ThemeSync } from "./theme-toggle";

/** Loads persisted client state once per session. Renders nothing. */
export function ClientBootstrap() {
  useEffect(() => {
    void usePrefsStore.persist.rehydrate();
    void useUserStore.getState().hydrate();
  }, []);
  return <ThemeSync />;
}
