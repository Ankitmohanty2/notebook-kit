"use client";

import QRCode from "qrcode";
import { useCallback, useState } from "react";
import { Dropzone } from "@/components/files/dropzone";
import { Button } from "@/components/ui/button";
import { downloadBlob } from "@/lib/download";
import { formatClaimTime, jwtExpiryState, parseJwt } from "../developer/extras";
import { generatorTool } from "../shared/generator-tool";
import { insightTool } from "../shared/insight-tool";
import { textTool } from "../shared/text-tool";
import { BarButton, Notice, PaneBar, PaneTitle, ToolFrame } from "../shared/frame";
import type { OptionSpec, ToolComponent, ToolProps } from "../types";
import { decryptFile, decryptText, encryptFile, encryptText, fileHash, redactText, totpCode } from "./crypto";
import { readExif, stripExif } from "./exif";
import { keyPairBundle, rsaPem, sshEd25519, sshRsa } from "./keys";

function FileCryptoTool({
  slug,
  mode,
  accept,
  run,
}: {
  slug: string;
  mode: "encrypt" | "decrypt" | "hash" | "exif-view" | "exif-strip";
  accept: string;
  run: (bytes: Uint8Array, name: string, opts: Record<string, string>) => Promise<{ bytes?: Uint8Array; mime?: string; name?: string; text?: string }>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [algo, setAlgo] = useState("sha256");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const pick = (f: File) => {
    setFile(f);
    setError(null);
    setText("");
  };
  const go = useCallback(async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const r = await run(bytes, file.name, { password, algo });
      if (r.text != null) setText(r.text);
      if (r.bytes && r.mime && r.name) downloadBlob(new Blob([r.bytes as Uint8Array<ArrayBuffer>], { type: r.mime }), r.name);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }, [file, password, algo, run]);
  return (
    <ToolFrame
      status={busy ? "Working…" : file ? file.name : "Add a file"}
      tone={busy ? "busy" : text ? "ok" : file ? "idle" : "idle"}
      rail={
        <>
          {(mode === "encrypt" || mode === "decrypt") && (
            <label className="flex flex-col gap-1 px-3 py-2 text-[12px]">
              <span className="font-bold text-ink-2">Password</span>
              <input
                type="password"
                className="rounded border-2 border-line-soft px-2 py-1.5 font-mono text-[13px]"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
          )}
          {mode === "hash" && (
            <label className="flex flex-col gap-1 px-3 py-2 text-[12px]">
              <span className="font-bold text-ink-2">Algorithm</span>
              <select className="rounded border-2 border-line-soft px-2 py-1.5" value={algo} onChange={(e) => setAlgo(e.target.value)}>
                <option value="sha256">SHA-256</option>
                <option value="sha384">SHA-384</option>
                <option value="sha512">SHA-512</option>
                <option value="sha1">SHA-1</option>
              </select>
            </label>
          )}
          <div className="px-3 py-2">
            <Button variant="primary" disabled={!file || busy} onClick={() => void go()}>
              Run
            </Button>
          </div>
        </>
      }
    >
      {!file ? (
        <div className="flex flex-1 items-center justify-center p-8">
          <Dropzone title="Drop a file" accept={accept} onFiles={(fs) => pick(fs[0])} onReject={setError}>
            {error ? <Notice tone="error">{error}</Notice> : null}
          </Dropzone>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <PaneBar actions={<BarButton onClick={() => setFile(null)}>Start over</BarButton>}>
            <PaneTitle>{slug}</PaneTitle>
          </PaneBar>
          {error ? <Notice tone="error">{error}</Notice> : null}
          {text ? (
            <pre className="scrollbar-thin m-4 flex-1 overflow-auto rounded border-2 border-line-soft bg-paper p-4 font-mono text-[12px] whitespace-pre-wrap">
              {text}
            </pre>
          ) : mode === "hash" ? (
            <p className="p-4 text-[13px] text-ink-2">Press Run to compute the checksum.</p>
          ) : (
            <p className="p-4 text-[13px] text-ink-2">Press Run to download the result.</p>
          )}
        </div>
      )}
    </ToolFrame>
  );
}

function fileTool(mode: Parameters<typeof FileCryptoTool>[0]["mode"], accept: string, run: Parameters<typeof FileCryptoTool>[0]["run"]): ToolComponent {
  return function Tool({ slug }: ToolProps) {
    return <FileCryptoTool slug={slug} mode={mode} accept={accept} run={run} />;
  };
}

function parseOtpauth(input: string): string {
  const t = input.trim();
  if (t.startsWith("otpauth://")) {
    const u = new URL(t);
    const secret = u.searchParams.get("secret");
    if (secret) return secret;
  }
  return t.replace(/\s+/g, "");
}

const BITS: OptionSpec = {
  type: "select",
  key: "bits",
  label: "RSA bits",
  default: "2048",
  choices: [
    { value: "2048", label: "2048" },
    { value: "3072", label: "3072" },
    { value: "4096", label: "4096" },
  ],
};

export const SECURITY_TOOLS: Record<string, ToolComponent> = {
  "encrypt-text": textTool({
    run: async (t, o) => encryptText(t, String(o.password)),
    options: [{ type: "text", key: "password", label: "Password", default: "" }],
    sample: "Meeting at dawn.",
    note: "Output is v1.salt.iv.cipher — keep the password safe.",
  }),
  "decrypt-text": textTool({
    run: async (t, o) => decryptText(t, String(o.password)),
    options: [{ type: "text", key: "password", label: "Password", default: "" }],
    placeholder: "v1....",
  }),
  "encrypt-file": fileTool("encrypt", "*/*", async (bytes, name, o) => {
    const out = await encryptFile(bytes, o.password);
    return { bytes: out, mime: "application/octet-stream", name: `${name}.enc` };
  }),
  "decrypt-file": fileTool("decrypt", ".enc,application/octet-stream", async (bytes, name, o) => {
    const out = await decryptFile(bytes, o.password);
    const base = name.endsWith(".enc") ? name.slice(0, -4) : name;
    return { bytes: out, mime: "application/octet-stream", name: base || "decrypted.bin" };
  }),
  "file-hash": fileTool("hash", "*/*", async (bytes, _n, o) => ({ text: await fileHash(bytes, o.algo) })),
  "text-redactor": textTool({ run: (t) => redactText(t), sample: "Email me at ada@example.com or call 555-0100." }),
  "jwt-inspect": insightTool({
    run: (token) => {
      const p = parseJwt(token);
      const rows = Object.entries(p.payload).map(([k, v]) => ({
        label: k,
        value: ["iat", "exp", "nbf"].includes(k) && typeof v === "number" ? formatClaimTime(v) : JSON.stringify(v),
        mono: true,
      }));
      return {
        metrics: [
          { label: "Algorithm", value: p.alg ?? "—" },
          { label: "Expiry", value: p.expiry },
        ],
        rows,
        summary: jwtExpiryState(p.payload) === "expired" ? "Token is expired." : "Decoded locally.",
      };
    },
    singleLine: false,
    placeholder: "Paste JWT",
  }),
  "totp-generator": textTool({
    run: async (input) => {
      const secret = parseOtpauth(input);
      const code = await totpCode(secret);
      let qr = "";
      try {
        qr = await QRCode.toDataURL(`otpauth://totp/NotebookKit?secret=${secret}&issuer=NotebookKit`);
      } catch {
        /* ignore */
      }
      return qr ? `${code}\n\nQR (data URL):\n${qr}` : code;
    },
    placeholder: "Base32 secret or otpauth:// URL",
    note: "Codes refresh every 30 seconds. Re-run to update.",
    rerunLabel: "Refresh code",
  }),
  "rsa-key-generator": generatorTool<{ bits: string }>({
    noun: "key pair",
    layout: "text",
    generate: async (o) => ({ items: [await rsaPem(Number(o.bits))] }),
    options: [BITS],
  }),
  "key-pair-generator": generatorTool<{ kind: string; bits: string }>({
    noun: "key pair",
    layout: "text",
    generate: async (o) => ({ items: [await keyPairBundle(o.kind, Number(o.bits))] }),
    options: [
      {
        type: "select",
        key: "kind",
        label: "Kind",
        default: "ed25519",
        choices: [
          { value: "ed25519", label: "Ed25519" },
          { value: "rsa", label: "RSA" },
          { value: "ecdsa", label: "ECDSA P-256" },
        ],
      },
      BITS,
    ],
  }),
  "ssh-key-generator": generatorTool<{ kind: string; bits: string; comment: string }>({
    noun: "SSH keys",
    layout: "text",
    generate: async (o) => ({
      items: [o.kind === "rsa" ? await sshRsa(Number(o.bits), o.comment) : await sshEd25519(o.comment)],
    }),
    options: [
      {
        type: "select",
        key: "kind",
        label: "Kind",
        default: "ed25519",
        choices: [
          { value: "ed25519", label: "Ed25519" },
          { value: "rsa", label: "RSA" },
        ],
      },
      BITS,
      { type: "text", key: "comment", label: "Comment", default: "notebook-kit" },
    ],
  }),
  "exif-viewer": fileTool("exif-view", "image/*", async (bytes) => ({ text: await readExif(bytes) })),
  "exif-remover": fileTool("exif-strip", "image/*", async (bytes, name) => {
    const r = await stripExif(bytes, name);
    return { bytes: r.bytes, mime: r.mime, name: r.name };
  }),
};