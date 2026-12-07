"use client";

import { generatorTool } from "../shared/generator-tool";
import { textTool } from "../shared/text-tool";
import type { OptionSpec, ToolComponent } from "../types";
import {
  ALPHABETS,
  entropyBits,
  idsForOnePercentCollision,
  lorem,
  nanoid,
  passphrase,
  passphraseEntropy,
  password,
  passwordEntropy,
  pickFromList,
  pin,
  randomBase64,
  randomHex,
  randomNumbers,
  randomText,
  uuidV4,
  uuidV7,
  type PassphraseOptions,
  type PasswordOptions,
} from "./generators";

const count = (max = 100, def = 5): OptionSpec => ({ type: "slider", key: "count", label: "How many", default: def, min: 1, max });
const times = <T,>(n: number, f: () => T) => Array.from({ length: n }, f);

const loadWords = () => import("./eff-wordlist").then((m) => m.EFF_WORDS);

type Alphabet = keyof typeof ALPHABETS | "custom";
const ALPHABET_CHOICES: { value: Alphabet; label: string }[] = [
  { value: "alphanumeric", label: "Letters and digits (A–Z, a–z, 0–9)" },
  { value: "letters", label: "Letters only" },
  { value: "lowercase", label: "Lowercase and digits" },
  { value: "digits", label: "Digits only" },
  { value: "hex", label: "Hex (0–9, a–f)" },
  { value: "urlSafe", label: "URL-safe (A–Z, a–z, 0–9, _ -)" },
  { value: "custom", label: "Custom…" },
];
const alphabetOf = (a: Alphabet, custom: string) => (a === "custom" ? custom : ALPHABETS[a]);

export const GENERATOR_TOOLS: Record<string, ToolComponent> = {
  "password-generator": generatorTool<PasswordOptions & { count: number }>({
    noun: "passwords",
    generate: (o) => ({ items: times(o.count, () => password(o)), bits: passwordEntropy(o) }),
    options: [
      { type: "slider", key: "length", label: "Length", default: 20, min: 4, max: 128 },
      count(50, 5),
      { type: "toggle", key: "upper", label: "Uppercase (A–Z)", default: true, group: "Characters" },
      { type: "toggle", key: "lower", label: "Lowercase (a–z)", default: true, group: "Characters" },
      { type: "toggle", key: "digits", label: "Digits (0–9)", default: true, group: "Characters" },
      { type: "toggle", key: "symbols", label: "Symbols (!@#…)", default: true, group: "Characters" },
      {
        type: "toggle",
        key: "avoidAmbiguous",
        label: "Avoid look-alikes",
        hint: "Leaves out I, l, 1, O, 0, o and quote marks.",
        default: false,
        group: "Characters",
      },
    ],
    note: "Each password contains at least one character of every selected type. Nothing is stored or sent anywhere.",
  }),
  "passphrase-generator": generatorTool<PassphraseOptions & { count: number }>({
    noun: "passphrases",
    generate: async (o) => {
      const words = await loadWords();
      return { items: times(o.count, () => passphrase(words, o)), bits: passphraseEntropy(words.length, o) };
    },
    options: [
      { type: "slider", key: "words", label: "Words", default: 6, min: 3, max: 12 },
      count(50, 5),
      {
        type: "select",
        key: "separator",
        label: "Separator",
        default: "-",
        segmented: true,
        choices: [
          { value: "-", label: "-" },
          { value: " ", label: "Space" },
          { value: ".", label: "." },
          { value: "_", label: "_" },
          { value: "", label: "None" },
        ],
      },
      { type: "toggle", key: "capitalize", label: "Capitalise words", default: false },
      { type: "toggle", key: "addNumber", label: "Add a digit", hint: "Some sites insist on one.", default: false },
    ],
    note: (
      <>
        Words come from the EFF Large Wordlist (7,776 words, ©{" "}
        <a className="underline" href="https://www.eff.org/dice" target="_blank" rel="noreferrer">
          Electronic Frontier Foundation
        </a>
        , CC BY 3.0 US). Each word adds about 12.9 bits.
      </>
    ),
  }),
  "pin-generator": generatorTool<{ length: number; count: number; avoidTrivial: boolean }>({
    noun: "PINs",
    generate: (o) => ({ items: times(o.count, () => pin(o.length, o.avoidTrivial)), bits: entropyBits(o.length, 10) }),
    options: [
      { type: "slider", key: "length", label: "Digits", default: 6, min: 4, max: 12 },
      count(50, 5),
      { type: "toggle", key: "avoidTrivial", label: "Skip easy PINs", hint: "No repeated digits like 0000 or runs like 1234.", default: true },
    ],
  }),
  "random-string": generatorTool<{ length: number; count: number; alphabet: Alphabet; custom: string }>({
    noun: "strings",
    generate: (o) => {
      const alphabet = alphabetOf(o.alphabet, o.custom);
      return {
        items: times(o.count, () => randomText(o.length, alphabet)),
        bits: entropyBits(o.length, new Set(alphabet).size),
      };
    },
    options: [
      { type: "slider", key: "length", label: "Length", default: 24, min: 1, max: 256 },
      count(100, 5),
      { type: "select", key: "alphabet", label: "Characters", default: "alphanumeric", choices: ALPHABET_CHOICES },
      { type: "text", key: "custom", label: "Custom characters", hint: "Used when Characters is Custom.", default: "abc123", maxLength: 500 },
    ],
  }),
  "random-hex": generatorTool<{ bytes: number; count: number; uppercase: boolean }>({
    noun: "hex strings",
    generate: (o) => ({ items: times(o.count, () => randomHex(o.bytes, o.uppercase)), bits: o.bytes * 8 }),
    options: [
      { type: "slider", key: "bytes", label: "Bytes", hint: "Each byte is two hex digits.", default: 16, min: 1, max: 128 },
      count(100, 5),
      { type: "toggle", key: "uppercase", label: "Uppercase", default: false },
    ],
  }),
  "random-base64": generatorTool<{ bytes: number; count: number; urlSafe: boolean }>({
    noun: "keys",
    generate: (o) => ({ items: times(o.count, () => randomBase64(o.bytes, o.urlSafe)), bits: o.bytes * 8 }),
    options: [
      { type: "slider", key: "bytes", label: "Bytes", default: 32, min: 1, max: 128 },
      count(100, 5),
      { type: "toggle", key: "urlSafe", label: "URL-safe", hint: "Uses - and _ and drops the = padding.", default: false },
    ],
  }),
  "secret-generator": generatorTool<{ bits: string; format: string; prefix: string; count: number }>({
    noun: "secrets",
    generate: (o) => {
      const bytes = Number(o.bits) / 8;
      const make = () =>
        o.prefix + (o.format === "hex" ? randomHex(bytes) : randomBase64(bytes, o.format === "base64url"));
      return { items: times(o.count, make), bits: Number(o.bits) };
    },
    options: [
      {
        type: "select",
        key: "bits",
        label: "Strength",
        default: "256",
        segmented: true,
        choices: [
          { value: "128", label: "128-bit" },
          { value: "256", label: "256-bit" },
          { value: "512", label: "512-bit" },
        ],
      },
      {
        type: "select",
        key: "format",
        label: "Format",
        default: "base64url",
        choices: [
          { value: "base64url", label: "Base64 URL-safe" },
          { value: "base64", label: "Base64" },
          { value: "hex", label: "Hex" },
        ],
      },
      { type: "text", key: "prefix", label: "Prefix", hint: "Optional, e.g. sk_live_", default: "", maxLength: 40 },
      count(20, 1),
    ],
    note: "256 bits is plenty for HMAC/JWT signing keys, session secrets and API keys.",
  }),
  "uuid-generator": generatorTool<{ version: string; count: number; uppercase: boolean; hyphens: boolean }>({
    noun: "UUIDs",
    generate: (o) => {
      const items = times(o.count, () => {
        let id = o.version === "7" ? uuidV7() : uuidV4();
        if (!o.hyphens) id = id.replace(/-/g, "");
        return o.uppercase ? id.toUpperCase() : id;
      });
      return { items, bits: o.version === "7" ? 74 : 122 };
    },
    options: [
      {
        type: "select",
        key: "version",
        label: "Version",
        default: "4",
        segmented: true,
        choices: [
          { value: "4", label: "v4 random" },
          { value: "7", label: "v7 time-ordered" },
        ],
        hint: "v7 starts with a timestamp, so new IDs sort after older ones.",
      },
      count(100, 10),
      { type: "toggle", key: "hyphens", label: "Hyphens", default: true },
      { type: "toggle", key: "uppercase", label: "Uppercase", default: false },
    ],
  }),
  "nanoid-generator": generatorTool<{ size: number; count: number; alphabet: Alphabet; custom: string }>({
    noun: "IDs",
    generate: (o) => {
      const alphabet = alphabetOf(o.alphabet, o.custom);
      return { items: times(o.count, () => nanoid(o.size, alphabet)), bits: entropyBits(o.size, new Set(alphabet).size) };
    },
    options: [
      { type: "slider", key: "size", label: "Length", default: 21, min: 4, max: 64 },
      count(100, 10),
      { type: "select", key: "alphabet", label: "Alphabet", default: "urlSafe", choices: ALPHABET_CHOICES },
      { type: "text", key: "custom", label: "Custom alphabet", hint: "Used when Alphabet is Custom.", default: "0123456789abcdef", maxLength: 256 },
    ],
    note: (() => {
      const n = idsForOnePercentCollision(64, 21);
      return `The default 21-character URL-safe ID needs about ${n.toExponential(1)} IDs before a 1% chance of any collision.`;
    })(),
  }),
  "random-number": generatorTool<{ min: number; max: number; count: number; unique: boolean; sort: boolean }>({
    noun: "numbers",
    generate: (o) => ({ items: randomNumbers(o).map(String) }),
    options: [
      { type: "number", key: "min", label: "Minimum", default: 1, step: 1 },
      { type: "number", key: "max", label: "Maximum", default: 100, step: 1 },
      count(1000, 1),
      { type: "toggle", key: "unique", label: "No repeats", default: false },
      { type: "toggle", key: "sort", label: "Sort ascending", default: false },
    ],
    note: "Both ends are included. Numbers are drawn uniformly with no modulo bias.",
  }),
  "lorem-ipsum": generatorTool<{ unit: "paragraphs" | "sentences" | "words"; count: number; startWithLorem: boolean }>({
    noun: "blocks",
    layout: "text",
    generate: (o) => ({ items: [lorem(o)] }),
    options: [
      {
        type: "select",
        key: "unit",
        label: "Generate",
        default: "paragraphs",
        segmented: true,
        choices: [
          { value: "paragraphs", label: "Paragraphs" },
          { value: "sentences", label: "Sentences" },
          { value: "words", label: "Words" },
        ],
      },
      { type: "slider", key: "count", label: "How many", default: 3, min: 1, max: 50 },
      { type: "toggle", key: "startWithLorem", label: "Start with “Lorem ipsum”", default: true },
    ],
  }),
  "random-picker": textTool<{ count: number; unique: boolean }>({
    run: (input, o) => pickFromList(input, o.count, o.unique).join("\n"),
    inputLabel: "Entries, one per line",
    outputLabel: "Picked",
    placeholder: "Alice\nBob\nCharlie",
    sample: "Alice\nBob\nCharlie\nDana\nEli\nFatima\nGus",
    rerunLabel: "Pick again",
    options: [
      { type: "slider", key: "count", label: "How many to pick", default: 1, min: 1, max: 100 },
      { type: "toggle", key: "unique", label: "Each entry once", hint: "Turn off to allow the same entry twice.", default: true },
    ],
    note: "Every entry has the same chance. Blank lines are ignored.",
  }),
};
