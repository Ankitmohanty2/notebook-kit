"use client";

import { useEffect, useRef } from "react";
import { useHandoffStore } from "@/lib/files/handoff";

/**
 * Delivers files or text handed over from another page (e.g. the homepage Universal Drop)
 * to the tool once, on mount.
 */
export function useHandoff(slug: string, onReceive: (payload: { files: File[]; text: string | null }) => void) {
  const handler = useRef(onReceive);
  useEffect(() => {
    handler.current = onReceive;
  });
  useEffect(() => {
    const payload = useHandoffStore.getState().take(slug);
    if (payload && (payload.files.length || payload.text)) handler.current(payload);
  }, [slug]);
}
