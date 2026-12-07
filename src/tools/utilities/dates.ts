import { ToolError } from "../types";
import { num } from "./math";

export function addDays(dateStr: string, days: string): string {
  const d = new Date(dateStr.trim());
  if (Number.isNaN(d.getTime())) throw new ToolError("Enter a date like 2026-12-07 or Dec 7, 2026.");
  d.setDate(d.getDate() + Math.round(num(days)));
  return d.toISOString().slice(0, 10);
}

export function dateDifference(a: string, b: string): string {
  const d1 = new Date(a.trim());
  const d2 = new Date(b.trim());
  if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) throw new ToolError("Enter two valid dates.");
  const ms = Math.abs(d2.getTime() - d1.getTime());
  const days = Math.floor(ms / 86400000);
  return `${days} days (${(days / 7).toFixed(2)} weeks)`;
}

export function age(birth: string): string {
  const b = new Date(birth.trim());
  if (Number.isNaN(b.getTime())) throw new ToolError("Enter a birth date.");
  const now = new Date();
  let years = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) years--;
  return `${years} years old`;
}

export function iso8601(dateStr: string): string {
  const d = new Date(dateStr.trim());
  if (Number.isNaN(d.getTime())) throw new ToolError("Enter a date/time.");
  return d.toISOString();
}

export function weekNumber(dateStr: string): string {
  const d = new Date(dateStr.trim());
  if (Number.isNaN(d.getTime())) throw new ToolError("Enter a date.");
  const one = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - one.getTime()) / 86400000 + one.getDay() + 1) / 7);
  return `Week ${week} (approx.)`;
}

export function workingDays(a: string, b: string): string {
  let from = new Date(a.trim());
  let to = new Date(b.trim());
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) throw new ToolError("Enter two valid dates.");
  if (from > to) [from, to] = [to, from];
  let n = 0;
  const cur = new Date(from);
  while (cur <= to) {
    const day = cur.getDay();
    if (day !== 0 && day !== 6) n++;
    cur.setDate(cur.getDate() + 1);
  }
  return `${n} working days (Mon–Fri)`;
}

export function relativeTime(dateStr: string): string {
  const d = new Date(dateStr.trim());
  if (Number.isNaN(d.getTime())) throw new ToolError("Enter a date/time.");
  const sec = Math.round((d.getTime() - Date.now()) / 1000);
  const abs = Math.abs(sec);
  const unit = abs < 60 ? "seconds" : abs < 3600 ? "minutes" : abs < 86400 ? "hours" : "days";
  const n = abs < 60 ? abs : abs < 3600 ? Math.round(abs / 60) : abs < 86400 ? Math.round(abs / 3600) : Math.round(abs / 86400);
  return sec < 0 ? `${n} ${unit} ago` : `in ${n} ${unit}`;
}