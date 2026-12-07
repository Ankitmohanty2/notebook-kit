"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BarButton, PaneTitle, ToolFrame } from "../shared/frame";
import type { ToolComponent } from "../types";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export const StopwatchTool: ToolComponent = function StopwatchTool() {
  const [ms, setMs] = useState(0);
  const [running, setRunning] = useState(false);
  const base = useRef(0);
  const startedAt = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    startedAt.current = Date.now();
    const id = setInterval(() => setMs(base.current + Date.now() - (startedAt.current ?? 0)), 50);
    return () => clearInterval(id);
  }, [running]);

  const totalSec = Math.floor(ms / 1000);
  const display = `${pad(Math.floor(totalSec / 3600))}:${pad(Math.floor((totalSec % 3600) / 60))}:${pad(totalSec % 60)}.${Math.floor((ms % 1000) / 100)}`;

  return (
    <ToolFrame status={running ? "Running" : "Stopped"} tone={running ? "busy" : "idle"}>
      <div className="flex flex-1 flex-col items-center justify-center gap-6 p-8">
        <p className="font-mono text-5xl font-bold tabular-nums">{display}</p>
        <div className="flex gap-2">
          <BarButton
            type="button"
            onClick={() =>
              setRunning((r) => {
                if (r && startedAt.current) base.current += Date.now() - startedAt.current;
                return !r;
              })
            }
          >
            {running ? <Pause /> : <Play />}
            {running ? "Pause" : "Start"}
          </BarButton>
          <BarButton
            type="button"
            onClick={() => {
              setRunning(false);
              base.current = 0;
              setMs(0);
            }}
          >
            <RotateCcw />
            Reset
          </BarButton>
        </div>
      </div>
    </ToolFrame>
  );
};

export function makeCountdownTool(fixedSeconds?: number): ToolComponent {
  return function CountdownTool() {
    const [target, setTarget] = useState(fixedSeconds ?? 300);
    const [left, setLeft] = useState(fixedSeconds ?? 300);
    const [running, setRunning] = useState(false);

    useEffect(() => {
      if (!running || left <= 0) return;
      const id = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
      return () => clearInterval(id);
    }, [running, left]);

    useEffect(() => {
      if (left === 0) setRunning(false);
    }, [left]);

    const display = `${pad(Math.floor(left / 60))}:${pad(left % 60)}`;

    return (
      <ToolFrame status={left === 0 ? "Done" : running ? `${left}s left` : "Paused"} tone={left === 0 ? "ok" : running ? "busy" : "idle"}>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
          <PaneTitle>{fixedSeconds ? "Pomodoro" : "Countdown"}</PaneTitle>
          <p className="font-mono text-6xl font-bold">{display}</p>
          {!fixedSeconds ? (
            <input
              type="number"
              className="w-32 border-2 border-ink px-2 py-1 font-mono"
              value={target}
              min={1}
              onChange={(e) => {
                const n = Math.max(1, Number(e.target.value));
                setTarget(n);
                setLeft(n);
                setRunning(false);
              }}
            />
          ) : null}
          <div className="flex gap-2">
            <BarButton type="button" onClick={() => setRunning((r) => !r)} disabled={left === 0}>
              {running ? <Pause /> : <Play />}
              {running ? "Pause" : "Start"}
            </BarButton>
            <BarButton
              type="button"
              onClick={() => {
                setRunning(false);
                setLeft(fixedSeconds ?? target);
              }}
            >
              <RotateCcw />
              Reset
            </BarButton>
          </div>
        </div>
      </ToolFrame>
    );
  };
}

export const TimerTool: ToolComponent = makeCountdownTool();

export const PomodoroTool: ToolComponent = makeCountdownTool(25 * 60);

export const CountdownDateTool: ToolComponent = function CountdownDateTool() {
  const [target, setTarget] = useState("");
  const [left, setLeft] = useState("");

  useEffect(() => {
    if (!target) return;
    const id = setInterval(() => {
      const end = new Date(target).getTime();
      const diff = end - Date.now();
      if (Number.isNaN(end)) {
        setLeft("Invalid date");
        return;
      }
      if (diff <= 0) {
        setLeft("Reached");
        return;
      }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setLeft(`${d}d ${h}h ${m}m ${s}s`);
    }, 1000);
    return () => clearInterval(id);
  }, [target]);

  return (
    <ToolFrame status={left || "Pick a date/time"} tone={left === "Reached" ? "ok" : "idle"}>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
        <input
          type="datetime-local"
          className="border-2 border-ink px-3 py-2"
          value={target}
          onChange={(e) => setTarget(e.target.value)}
        />
        <p className="font-mono text-3xl font-bold">{left}</p>
      </div>
    </ToolFrame>
  );
};

export const QrScannerTool: ToolComponent = function QrScannerTool() {
  const [result, setResult] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const onFile = async (file: File) => {
    setErr(null);
    setResult(null);
    type Detected = { rawValue: string };
    type BarcodeDetectorLike = new (opts?: { formats: string[] }) => { detect(src: ImageBitmap): Promise<Detected[]> };
    const Detector =
      typeof window !== "undefined" ? (window as Window & { BarcodeDetector?: BarcodeDetectorLike }).BarcodeDetector : undefined;
    if (!Detector) {
      setErr("This browser has no BarcodeDetector. Try Chrome or Edge with an image containing a QR code.");
      return;
    }
    try {
      const detector = new Detector({ formats: ["qr_code"] });
      const bitmap = await createImageBitmap(file);
      const codes = await detector.detect(bitmap);
      if (!codes.length) setErr("No QR code found in that image.");
      else setResult(codes.map((c) => c.rawValue).join("\n"));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Scan failed.");
    }
  };

  return (
    <ToolFrame status={err ?? result ?? "Upload a QR image"} tone={err ? "error" : result ? "ok" : "idle"}>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void onFile(f);
          }}
        />
        {result ? <pre className="max-w-lg whitespace-pre-wrap break-all border-2 border-ink p-3 text-sm">{result}</pre> : null}
      </div>
    </ToolFrame>
  );
};