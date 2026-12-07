"use client";

import { Switch as RadixSwitch } from "radix-ui";
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SegmentedProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: readonly { value: T; label: ReactNode }[];
  label: string;
  className?: string;
}

/** Segmented control: a radio group rendered as joined buttons. */
export function Segmented<T extends string>({ value, onChange, options, label, className }: SegmentedProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("flex rounded-[6px] border-2 border-ink bg-field p-0.5", className)}
    >
      {options.map((opt) => {
        const on = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(opt.value)}
            className={cn(
              "h-7 flex-1 rounded-[4px] px-2 text-[12px] font-bold whitespace-nowrap transition-colors",
              on ? "bg-ink text-paper" : "text-ink-2 hover:bg-hover",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
}

export function Toggle({ checked, onChange, label, description }: ToggleProps) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="min-w-0 text-[12.5px] font-semibold">
        <span id={`${id}-label`}>{label}</span>
        {description ? (
          <span id={`${id}-desc`} className="block text-[11.5px] font-normal text-ink-3">
            {description}
          </span>
        ) : null}
      </label>
      <RadixSwitch.Root
        id={id}
        aria-labelledby={`${id}-label`}
        aria-describedby={description ? `${id}-desc` : undefined}
        checked={checked}
        onCheckedChange={onChange}
        className="relative h-[22px] w-[40px] shrink-0 rounded-[5px] border-2 border-ink bg-field transition-colors data-[state=checked]:bg-ink"
      >
        <RadixSwitch.Thumb className="block size-[14px] translate-x-[2px] rounded-[3px] border-2 border-ink bg-surface transition-transform data-[state=checked]:translate-x-[20px] data-[state=checked]:border-paper" />
      </RadixSwitch.Root>
    </div>
  );
}

interface FieldProps {
  label: ReactNode;
  hint?: ReactNode;
  children: (id: string) => ReactNode;
  className?: string;
}

/** Labelled form row; passes a generated id to the control for label association. */
export function Field({ label, hint, children, className }: FieldProps) {
  const id = useId();
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-[12px] font-bold">
        {label}
      </label>
      {children(id)}
      {hint ? <p className="text-[11.5px] text-ink-3">{hint}</p> : null}
    </div>
  );
}

interface SliderProps {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  label: ReactNode;
  format?: (v: number) => string;
}

export function Slider({ value, onChange, min, max, step = 1, label, format }: SliderProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-[12px] font-bold">
          {label}
        </label>
        <span className="font-mono text-[11.5px] font-bold">{format ? format(value) : value}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--ink)]"
      />
    </div>
  );
}
