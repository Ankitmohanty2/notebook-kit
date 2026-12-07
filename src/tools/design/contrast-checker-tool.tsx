"use client";

import { useMemo, useState } from "react";
import { ToolFrame } from "../shared/frame";
import type { ToolComponent } from "../types";
import { contrastRatio } from "./design";
import { normalizeHex } from "./gradients";

function wcag(ratio: number) {
  return {
    normalAA: ratio >= 4.5,
    largeAA: ratio >= 3,
    normalAAA: ratio >= 7,
    largeAAA: ratio >= 4.5,
  };
}

export const ContrastCheckerTool: ToolComponent = function ContrastCheckerTool() {
  const [fg, setFg] = useState("#111827");
  const [bg, setBg] = useState("#ffffff");

  const ratio = useMemo(() => Number(contrastRatio(normalizeHex(fg), normalizeHex(bg))), [fg, bg]);
  const grades = useMemo(() => wcag(ratio), [ratio]);

  return (
    <ToolFrame status={`${ratio}:1 contrast ratio`} tone="ok">
      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[320px] flex-col items-center justify-center border-b-2 border-ink p-8 lg:border-b-0 lg:border-e-2" style={{ background: normalizeHex(bg), color: normalizeHex(fg) }}>
          <p className="text-[2rem] font-black tracking-tight">Large heading</p>
          <p className="mt-2 max-w-md text-center text-[15px]">Body text preview for readability. The quick brown fox jumps over the lazy dog.</p>
        </div>
        <div className="space-y-4 p-4">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold">Text</span>
            <input type="color" value={normalizeHex(fg)} onChange={(e) => setFg(e.target.value)} className="h-10 rounded-[6px] border-2 border-ink" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold">Background</span>
            <input type="color" value={normalizeHex(bg)} onChange={(e) => setBg(e.target.value)} className="h-10 rounded-[6px] border-2 border-ink" />
          </label>
          <dl className="card-flat space-y-2 border-2 border-ink p-3 text-[12px]">
            <h2 className="label text-[10px]">WCAG 2</h2>
            <div className="flex justify-between">
              <dt>Ratio</dt>
              <dd className="font-mono font-bold">{ratio}:1</dd>
            </div>
            <div className="flex justify-between">
              <dt>Normal text AA</dt>
              <dd className={grades.normalAA ? "text-success" : "text-danger"}>{grades.normalAA ? "Pass" : "Fail"}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Large text AA</dt>
              <dd className={grades.largeAA ? "text-success" : "text-danger"}>{grades.largeAA ? "Pass" : "Fail"}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Normal text AAA</dt>
              <dd className={grades.normalAAA ? "text-success" : "text-danger"}>{grades.normalAAA ? "Pass" : "Fail"}</dd>
            </div>
          </dl>
        </div>
      </div>
    </ToolFrame>
  );
};