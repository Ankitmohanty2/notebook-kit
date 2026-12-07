"use client";

import { useCallback, useState } from "react";
import { Field, Segmented, Slider, Toggle } from "@/components/ui/controls";
import { Input, Select } from "@/components/ui/primitives";
import { defaultOptions, type OptionSpec, type OptionValue, type OptionValues } from "../types";

export function useOptions<O extends OptionValues>(specs: readonly OptionSpec[]) {
  const [values, setValues] = useState<O>(() => defaultOptions(specs) as O);
  const set = useCallback((key: string, value: OptionValue) => setValues((v) => ({ ...v, [key]: value })), []);
  const reset = useCallback(() => setValues(defaultOptions(specs) as O), [specs]);
  return { values, set, reset };
}

function OptionControl({ spec, value, onChange }: { spec: OptionSpec; value: OptionValue; onChange: (v: OptionValue) => void }) {
  switch (spec.type) {
    case "toggle":
      return <Toggle checked={value as boolean} onChange={onChange} label={spec.label} description={spec.hint} />;
    case "select":
      if (spec.segmented) {
        return (
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-bold">{spec.label}</span>
            <Segmented
              label={spec.label}
              value={value as string}
              onChange={onChange}
              options={spec.choices.map((c) => ({ value: c.value, label: c.label }))}
            />
            {spec.hint ? <p className="text-[11.5px] text-ink-3">{spec.hint}</p> : null}
          </div>
        );
      }
      return (
        <Field label={spec.label} hint={spec.hint}>
          {(id) => (
            <Select id={id} value={value as string} onChange={(e) => onChange(e.target.value)}>
              {spec.choices.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
      );
    case "slider":
      return (
        <Slider
          label={spec.label}
          value={value as number}
          onChange={onChange}
          min={spec.min}
          max={spec.max}
          step={spec.step}
          format={(v) => `${v}${spec.unit ?? ""}`}
        />
      );
    case "number":
      return (
        <Field label={spec.unit ? `${spec.label} (${spec.unit})` : spec.label} hint={spec.hint}>
          {(id) => (
            <Input
              id={id}
              type="number"
              inputMode="decimal"
              value={Number.isFinite(value as number) ? (value as number) : ""}
              min={spec.min}
              max={spec.max}
              step={spec.step ?? "any"}
              onChange={(e) => onChange(e.target.value === "" ? Number.NaN : Number(e.target.value))}
            />
          )}
        </Field>
      );
    case "text":
      return (
        <Field label={spec.label} hint={spec.hint}>
          {(id) => (
            <Input
              id={id}
              value={value as string}
              placeholder={spec.placeholder}
              maxLength={spec.maxLength}
              onChange={(e) => onChange(e.target.value)}
            />
          )}
        </Field>
      );
    case "color":
      return (
        <Field label={spec.label} hint={spec.hint}>
          {(id) => (
            <span className="flex items-center gap-2">
              <input
                id={id}
                type="color"
                value={value as string}
                onChange={(e) => onChange(e.target.value)}
                className="h-9 w-12 cursor-pointer rounded-[6px] border-2 border-ink bg-field p-0.5"
              />
              <span className="font-mono text-[12px]">{value as string}</span>
            </span>
          )}
        </Field>
      );
  }
}

/** Renders option controls, grouped by `spec.group`, for the settings rail. */
export function OptionsPanel({
  specs,
  values,
  onChange,
}: {
  specs: readonly OptionSpec[];
  values: OptionValues;
  onChange: (key: string, value: OptionValue) => void;
}) {
  const groups = new Map<string, OptionSpec[]>();
  for (const s of specs) {
    const g = s.group ?? "Options";
    groups.set(g, [...(groups.get(g) ?? []), s]);
  }
  return (
    <>
      {[...groups.entries()].map(([group, list]) => (
        <RailSection key={group} title={group}>
          {list.map((spec) => (
            <OptionControl key={spec.key} spec={spec} value={values[spec.key]} onChange={(v) => onChange(spec.key, v)} />
          ))}
        </RailSection>
      ))}
    </>
  );
}

export function RailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b-2 border-line-soft px-4 py-4 last:border-b-0" aria-label={title}>
      <h2 className="label mb-3 text-[10px]">{title}</h2>
      <div className="flex flex-col gap-3.5">{children}</div>
    </section>
  );
}
