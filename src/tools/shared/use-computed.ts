"use client";

import { useEffect, useState } from "react";
import { errorMessage } from "@/lib/utils";
import { ToolError } from "../types";

export type Computed<T> =
  | { state: "idle" }
  | { state: "busy" }
  | { state: "ok"; value: T }
  | { state: "error"; error: string };

export function describeError(e: unknown): string {
  return e instanceof ToolError ? e.message : `Couldn’t process this input: ${errorMessage(e)}`;
}

type Immediate<T> = Computed<T> | { state: "pending"; promise: Promise<T> };

/**
 * Runs a sync or async computation whenever `deps` change. Sync results are available in the
 * same render; async ones report "busy" until they settle, and stale results are discarded.
 */
function run<T>(compute: (() => T | Promise<T>) | null): Immediate<T> {
  if (!compute) return { state: "idle" };
  try {
    const v = compute();
    if (v instanceof Promise) return { state: "pending", promise: v };
    return { state: "ok", value: v };
  } catch (e) {
    return { state: "error", error: describeError(e) };
  }
}

const sameDeps = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((v, i) => Object.is(v, b[i]));

export function useComputed<T>(compute: (() => T | Promise<T>) | null, deps: readonly unknown[]): Computed<T> {
  const [memo, setMemo] = useState(() => ({ deps, value: run(compute) }));
  let immediate = memo.value;
  if (!sameDeps(memo.deps, deps)) {
    immediate = run(compute);
    setMemo({ deps, value: immediate });
  }

  const [settled, setSettled] = useState<{ promise: Promise<T>; result: Computed<T> } | null>(null);

  useEffect(() => {
    if (immediate.state !== "pending") return;
    let live = true;
    const { promise } = immediate;
    promise.then(
      (value) => live && setSettled({ promise, result: { state: "ok", value } }),
      (e: unknown) => live && setSettled({ promise, result: { state: "error", error: describeError(e) } }),
    );
    return () => {
      live = false;
    };
  }, [immediate]);

  if (immediate.state !== "pending") return immediate;
  return settled?.promise === immediate.promise ? settled.result : { state: "busy" };
}
