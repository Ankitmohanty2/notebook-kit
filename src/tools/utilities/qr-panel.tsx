"use client";

import QRCode from "qrcode";
import { Download } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BarButton, PaneBar, PaneTitle, ToolFrame } from "../shared/frame";
import { OptionsPanel, useOptions } from "../shared/options";
import type { OptionSpec, ToolComponent, ToolProps } from "../types";

type QrKind = "text" | "vcard" | "wifi";

const SPECS: readonly OptionSpec[] = [
  { type: "slider", key: "size", label: "Size (px)", default: 280, min: 128, max: 512, step: 8 },
  {
    type: "select",
    key: "ecc",
    label: "Error correction",
    default: "M",
    choices: [
      { value: "L", label: "Low" },
      { value: "M", label: "Medium" },
      { value: "Q", label: "Quartile" },
      { value: "H", label: "High" },
    ],
  },
];

function buildPayload(kind: QrKind, input: string): string {
  if (kind === "text") return input;
  const lines = input.split(/\r?\n/).map((l) => l.trim());
  if (kind === "vcard") {
    const [name, phone, email] = lines;
    return ["BEGIN:VCARD", "VERSION:3.0", `FN:${name ?? ""}`, phone ? `TEL:${phone}` : "", email ? `EMAIL:${email}` : "", "END:VCARD"]
      .filter(Boolean)
      .join("\n");
  }
  const [ssid, password, security = "WPA"] = lines;
  return `WIFI:T:${security};S:${ssid ?? ""};P:${password ?? ""};;`;
}

export function makeQrTool(kind: QrKind, placeholders: { input: string }): ToolComponent {
  return function QrTool({ slug }: ToolProps) {
    const [input, setInput] = useState("");
    const { values, set } = useOptions(SPECS);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [error, setError] = useState<string | null>(null);
    const payload = input.trim() ? buildPayload(kind, input) : "";

    useEffect(() => {
      const c = canvasRef.current;
      if (!c || !payload) return;
      setError(null);
      QRCode.toCanvas(c, payload, {
        width: Number(values.size),
        errorCorrectionLevel: values.ecc as "L" | "M" | "Q" | "H",
        margin: 2,
      }).catch((e) => setError(e instanceof Error ? e.message : "Could not generate QR."));
    }, [payload, values.size, values.ecc]);

    const download = () => {
      const c = canvasRef.current;
      if (!c) return;
      const a = document.createElement("a");
      a.href = c.toDataURL("image/png");
      a.download = `${slug}.png`;
      a.click();
    };

    return (
      <ToolFrame
        status={error ?? (payload ? "QR ready" : "Enter content")}
        tone={error ? "error" : payload ? "ok" : "idle"}
        rail={<OptionsPanel specs={SPECS} values={values} onChange={set} />}
      >
        <PaneBar
          actions={
            <BarButton type="button" onClick={download} disabled={!payload}>
              <Download />
              PNG
            </BarButton>
          }
        >
          <PaneTitle>{kind === "text" ? "Content" : kind === "vcard" ? "Contact (lines)" : "Wi‑Fi (lines)"}</PaneTitle>
        </PaneBar>
        <div className="flex flex-1 flex-col gap-4 p-4 lg:flex-row">
          <textarea
            className="min-h-[160px] flex-1 resize-y border-2 border-ink bg-paper p-3 font-mono text-sm"
            placeholder={placeholders.input}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <canvas ref={canvasRef} className="mx-auto border-2 border-ink bg-white" aria-label="QR code preview" />
        </div>
      </ToolFrame>
    );
  };
}