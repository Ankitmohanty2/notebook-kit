import { describe, expect, it } from "vitest";
import { EFF_WORDS } from "./eff-wordlist";
import {
  ALPHABETS,
  CHARSETS,
  entropyBits,
  idsForOnePercentCollision,
  isTrivialPin,
  lorem,
  nanoid,
  passphrase,
  pickFromList,
  randomNumbers,
  passphraseEntropy,
  password,
  passwordEntropy,
  pin,
  randomBase64,
  randomHex,
  randomText,
  strengthLabel,
  uuidV4,
  uuidV7,
  UUID_RE,
} from "./generators";

const all = { length: 16, upper: true, lower: true, digits: true, symbols: true, avoidAmbiguous: false };

describe("password-generator", () => {
  it("includes every selected character type", () => {
    for (let i = 0; i < 200; i++) {
      const p = password({ ...all, length: 4 });
      expect(p).toHaveLength(4);
      expect(p).toMatch(/[A-Z]/);
      expect(p).toMatch(/[a-z]/);
      expect(p).toMatch(/\d/);
      expect([...p].some((c) => CHARSETS.symbols.includes(c))).toBe(true);
    }
  });
  it("avoids ambiguous characters when asked", () => {
    const p = Array.from({ length: 50 }, () => password({ ...all, length: 64, avoidAmbiguous: true })).join("");
    expect(p).not.toMatch(/[Il1O0o|`'"]/);
  });
  it("validates options", () => {
    expect(() => password({ ...all, upper: false, lower: false, digits: false, symbols: false })).toThrow(/at least one/);
    expect(() => password({ ...all, length: 3 })).toThrow(/between 4/);
  });
  it("reports entropy", () => {
    expect(passwordEntropy({ ...all, length: 10, upper: false, symbols: false })).toBeCloseTo(10 * Math.log2(36));
    expect(strengthLabel(entropyBits(8, 26))).toBe("Weak");
    expect(strengthLabel(100)).toBe("Very strong");
  });
  it("produces distinct values", () => {
    expect(new Set(Array.from({ length: 100 }, () => password(all))).size).toBe(100);
  });
});

describe("passphrase-generator", () => {
  it("uses the 7776-word EFF list", () => {
    expect(EFF_WORDS).toHaveLength(7776);
    expect(new Set(EFF_WORDS).size).toBe(7776);
  });
  it("builds passphrases with options", () => {
    const p = passphrase(EFF_WORDS, { words: 5, separator: "-", capitalize: true, addNumber: true });
    const parts = p.split("-");
    expect(parts).toHaveLength(5);
    expect(parts.every((w) => /^[A-Z]/.test(w))).toBe(true);
    expect(p).toMatch(/\d/);
    expect(passphraseEntropy(7776, { words: 6, separator: " ", capitalize: false, addNumber: false })).toBeCloseTo(77.5, 1);
  });
});

describe("pin-generator", () => {
  it("generates numeric PINs and can avoid trivial ones", () => {
    for (let i = 0; i < 200; i++) {
      const p = pin(4, true);
      expect(p).toMatch(/^\d{4}$/);
      expect(isTrivialPin(p)).toBe(false);
    }
    expect(isTrivialPin("1111")).toBe(true);
    expect(isTrivialPin("1234")).toBe(true);
    expect(isTrivialPin("9876")).toBe(true);
    expect(isTrivialPin("1357")).toBe(false);
  });
});

describe("random-string, random-hex, random-base64, secret-generator", () => {
  it("draws only from the alphabet", () => {
    expect(randomText(500, ALPHABETS.hex)).toMatch(/^[0-9a-f]{500}$/);
    expect(() => randomText(5, "aaaa")).toThrow(/two different/);
  });
  it("encodes random bytes", () => {
    expect(randomHex(16)).toMatch(/^[0-9a-f]{32}$/);
    expect(randomBase64(32, false)).toMatch(/^[A-Za-z0-9+/]{43}=$/);
    expect(randomBase64(32, true)).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(() => randomHex(0)).toThrow(/between 1 and 4096/);
  });
  it("is roughly uniform", () => {
    const counts = new Map<string, number>();
    for (const c of randomText(8000, ALPHABETS.hex) + randomText(8000, ALPHABETS.hex)) counts.set(c, (counts.get(c) ?? 0) + 1);
    for (const n of counts.values()) expect(n).toBeGreaterThan(800);
  });
});

describe("uuid-generator and nanoid-generator", () => {
  it("creates valid v4 and v7 UUIDs", () => {
    const v4 = uuidV4();
    expect(v4).toMatch(UUID_RE);
    expect(v4[14]).toBe("4");
    const v7 = uuidV7(Date.UTC(2027, 0, 1));
    expect(v7).toMatch(UUID_RE);
    expect(v7[14]).toBe("7");
    expect(parseInt(v7.replace(/-/g, "").slice(0, 12), 16)).toBe(Date.UTC(2027, 0, 1));
  });
  it("orders v7 UUIDs by time", () => {
    expect(uuidV7(1000) < uuidV7(2000)).toBe(true);
  });
  it("creates Nano IDs", () => {
    expect(nanoid(21)).toMatch(/^[A-Za-z0-9_-]{21}$/);
    expect(idsForOnePercentCollision(64, 21)).toBeGreaterThan(1e15);
  });
});

describe("random-number and random-picker", () => {
  it("stays in range and honours unique and sort", () => {
    const n = randomNumbers({ min: 1, max: 10, count: 10, unique: true, sort: true });
    expect(n).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const m = randomNumbers({ min: -5, max: 5, count: 500, unique: false, sort: false });
    expect(m.every((x) => x >= -5 && x <= 5)).toBe(true);
    expect(() => randomNumbers({ min: 1, max: 3, count: 4, unique: true, sort: false })).toThrow(/Only 3 unique/);
    expect(() => randomNumbers({ min: 5, max: 1, count: 1, unique: false, sort: false })).toThrow(/larger/);
  });
  it("picks entries from a list", () => {
    const picks = pickFromList("a\nb\n\n c \nd", 4, true);
    expect([...picks].sort()).toEqual(["a", "b", "c", "d"]);
    expect(() => pickFromList("a\nb", 3, true)).toThrow(/only has 2 entries/);
    expect(pickFromList("a", 3, false)).toEqual(["a", "a", "a"]);
    expect(() => pickFromList("  \n", 1, true)).toThrow(/at least one/);
  });
});

describe("lorem-ipsum", () => {
  it("generates the requested amount", () => {
    expect(lorem({ unit: "words", count: 7, startWithLorem: true }).split(" ")).toHaveLength(7);
    expect(lorem({ unit: "words", count: 7, startWithLorem: true })).toMatch(/^Lorem ipsum /);
    expect(lorem({ unit: "paragraphs", count: 3, startWithLorem: false }).split("\n\n")).toHaveLength(3);
    expect(lorem({ unit: "sentences", count: 4, startWithLorem: true })).toMatch(/^Lorem ipsum dolor sit amet/);
  });
});
