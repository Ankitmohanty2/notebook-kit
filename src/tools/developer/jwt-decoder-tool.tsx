"use client";

import { Check, Copy, Eraser, Sparkles } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "@/components/ui/toast";
import { copyText } from "@/lib/download";
import { cn, errorMessage } from "@/lib/utils";
import { BarButton, Notice, PaneBar, PaneTitle, ToolFrame } from "../shared/frame";
import { ToolError } from "../types";
import { formatClaimTime, parseJwt, verifyJwtHs256, type ParsedJwt } from "./extras";

const SAMPLE =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";

const TIME_CLAIMS = new Set(["iat", "exp", "nbf"]);

function JwtSegments({ token }: { token: string }) {
  const parts = token.split(".");
  if (parts.length < 2) return <span className="break-all">{token}</span>;
  return (
    <span className="break-all font-mono text-[13px] leading-relaxed">
      <span className="text-danger">{parts[0]}</span>
      <span className="text-ink">.</span>
      <span className="text-[var(--color-accent)]">{parts[1]}</span>
      {parts[2] ? (
        <>
          <span className="text-ink">.</span>
          <span className="text-info">{parts[2]}</span>
        </>
      ) : null}
    </span>
  );
}

function JsonBlock({ title, json, badge }: { title: string; json: string; badge?: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (await copyText(json)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } else toast.error("Clipboard access was blocked.");
  };
  return (
    <div className="flex min-h-0 flex-col border-b-2 border-ink last:border-b-0">
      <PaneBar
        actions={
          <BarButton type="button" onClick={() => void copy()}>
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
            Copy
          </BarButton>
        }
      >
        <PaneTitle>{title}</PaneTitle>
        {badge}
      </PaneBar>
      <pre className="scrollbar-thin max-h-[280px] min-h-[120px] flex-1 overflow-auto bg-surface-2 p-3 font-mono text-[12.5px] leading-relaxed whitespace-pre-wrap">
        {json}
      </pre>
    </div>
  );
}

function ClaimRows({ payload }: { payload: Record<string, unknown> }) {
  const entries = Object.entries(payload);
  if (!entries.length) return <p className="p-3 text-[13px] text-ink-3">No claims.</p>;
  return (
    <ul>
      {entries.map(([key, val]) => {
        let display: string;
        if (TIME_CLAIMS.has(key) && typeof val === "number") display = formatClaimTime(val);
        else if (typeof val === "object" && val !== null) display = JSON.stringify(val);
        else display = String(val);
        return (
          <li key={key} className="grid gap-1 border-b border-line-soft px-4 py-2.5 last:border-b-0 sm:grid-cols-[7rem_1fr]">
            <span className="text-[11.5px] font-bold text-ink-3">{key}</span>
            <span className="font-mono text-[12.5px] break-all text-ink">{display}</span>
          </li>
        );
      })}
    </ul>
  );
}

function ExpiryBadge({ expiry }: { expiry: ParsedJwt["expiry"] }) {
  if (expiry === "none") return null;
  const label = expiry === "expired" ? "Expired" : expiry === "not-yet" ? "Not active yet" : "Not expired";
  const tone =
    expiry === "expired" ? "bg-danger-soft text-danger" : expiry === "not-yet" ? "bg-warning-soft text-ink" : "bg-success-soft text-success";
  return <span className={cn("ms-2 rounded-[4px] px-2 py-0.5 text-[10px] font-bold uppercase", tone)}>{label}</span>;
}

export const JwtDecoderTool: import("../types").ToolComponent = function JwtDecoderTool() {
  const [token, setToken] = useState("");
  const deferred = useDeferredValue(token);
  const [secret, setSecret] = useState("");
  const [verifyResult, setVerifyResult] = useState<{ key: string; ok: boolean } | null>(null);

  const parsed = useMemo(() => {
    if (!deferred.trim()) return null;
    try {
      return { ok: true as const, data: parseJwt(deferred) };
    } catch (e) {
      return { ok: false as const, error: e instanceof ToolError ? e.message : errorMessage(e) };
    }
  }, [deferred]);

  const canVerifyHs256 =
    parsed?.ok &&
    Boolean(parsed.data.signaturePart) &&
    secret.trim().length > 0 &&
    (!parsed.data.alg || parsed.data.alg === "HS256");

  const verifyKey =
    canVerifyHs256 && parsed?.ok ? `${parsed.data.token}\0${secret}` : "";

  useEffect(() => {
    if (!verifyKey || !parsed?.ok) return;
    let cancelled = false;
    void verifyJwtHs256(parsed.data.token, secret).then((ok) => {
      if (!cancelled) setVerifyResult({ key: verifyKey, ok });
    });
    return () => {
      cancelled = true;
    };
  }, [verifyKey, parsed, secret]);

  const signatureOk = !verifyKey ? null : verifyResult?.key === verifyKey ? verifyResult.ok : null;
  const verifying = Boolean(verifyKey) && verifyResult?.key !== verifyKey;

  const status = !deferred.trim()
    ? "Paste an encoded JWT"
    : parsed?.ok
      ? signatureOk === true
        ? "Decoded locally · signature verified (HS256)"
        : verifying && canVerifyHs256
          ? "Checking signature…"
          : "Decoded locally · signature not verified"
      : parsed?.error ?? "";

  const tone = parsed && !parsed.ok ? "error" : signatureOk === true ? "ok" : parsed?.ok ? "warning" : "idle";

  return (
    <ToolFrame status={status} tone={tone}>
      <div className="border-b-2 border-ink px-3 py-2">
        <Notice tone="warning">
          Decoding does not verify the signature by itself. Anyone can craft claims. Only trust a JWT after your server verifies it. This
          token never leaves your browser.
        </Notice>
      </div>
      <div className="grid min-h-0 flex-1 lg:grid-cols-2">
        <section className="flex min-h-0 flex-col border-b-2 border-ink lg:border-b-0 lg:border-e-2">
          <PaneBar
            actions={
              <>
                <BarButton type="button" onClick={() => setToken(SAMPLE)}>
                  <Sparkles aria-hidden />
                  Sample
                </BarButton>
                <BarButton type="button" onClick={() => setToken("")} disabled={!token}>
                  <Eraser aria-hidden />
                  Clear
                </BarButton>
              </>
            }
          >
            <PaneTitle>Encoded token</PaneTitle>
          </PaneBar>
          <div className="relative min-h-[160px] flex-1">
            {token.trim() ? (
              <div className="pointer-events-none absolute inset-0 overflow-auto p-3 opacity-0" aria-hidden>
                <JwtSegments token={token.trim()} />
              </div>
            ) : null}
            <textarea
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste JWT here (eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…)"
              spellCheck={false}
              className="scrollbar-thin min-h-[200px] w-full flex-1 resize-none bg-field p-3 font-mono text-[13px] leading-relaxed caret-ink outline-none focus-visible:bg-surface"
            />
          </div>
          {token.trim() && parsed?.ok ? (
            <div className="border-t-2 border-ink bg-surface-2 p-3">
              <JwtSegments token={parsed.data.token} />
            </div>
          ) : null}
        </section>

        <section className="flex min-h-0 flex-col overflow-y-auto">
          {parsed?.ok ? (
            <>
              <JsonBlock title="Header" json={JSON.stringify(parsed.data.header, null, 2)} />
              <JsonBlock
                title="Payload"
                json={JSON.stringify(parsed.data.payload, null, 2)}
                badge={<ExpiryBadge expiry={parsed.data.expiry} />}
              />
            </>
          ) : parsed && !parsed.ok ? (
            <div className="p-3">
              <Notice tone="error">{parsed.error}</Notice>
            </div>
          ) : (
            <p className="p-4 text-[13px] text-ink-3">Header and payload appear here as you paste a token.</p>
          )}
        </section>
      </div>

      {parsed?.ok ? (
        <div className="grid border-t-2 border-ink lg:grid-cols-2">
          <div>
            <PaneBar>
              <PaneTitle>Claims</PaneTitle>
            </PaneBar>
            <ClaimRows payload={parsed.data.payload} />
          </div>
          <div className="border-t-2 border-ink lg:border-t-0 lg:border-s-2">
            <PaneBar>
              <PaneTitle>Signature</PaneTitle>
            </PaneBar>
            <div className="space-y-3 p-4">
              <p className="font-mono text-[12px] break-all text-info">
                {parsed.data.signaturePart ?? "No signature segment (unsigned JWT)."}
              </p>
              {parsed.data.signaturePart ? (
                <>
                  <p className="text-[12px] text-ink-2">
                    Verify with shared secret (HS256): computed locally with Web Crypto.
                  </p>
                  <label className="block text-[11.5px] font-bold text-ink-3">
                    Secret
                    <input
                      type="password"
                      value={secret}
                      onChange={(e) => setSecret(e.target.value)}
                      className="field mt-1 h-10 w-full font-mono text-[13px]"
                      placeholder="HMAC signing secret"
                      autoComplete="off"
                    />
                  </label>
                  {secret.trim() && parsed.data.alg && parsed.data.alg !== "HS256" ? (
                    <Notice tone="info">Local verification supports HS256 only. Algorithm is {parsed.data.alg}.</Notice>
                  ) : null}
                  {signatureOk === true ? <Notice tone="info">Signature matches this secret.</Notice> : null}
                  {signatureOk === false && !verifying ? <Notice tone="error">Signature does not match this secret.</Notice> : null}
                </>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </ToolFrame>
  );
};