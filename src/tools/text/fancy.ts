/** Unicode "fancy text" styles built from the Mathematical Alphanumeric Symbols block and friends. */

type Style = { label: string; convert: (s: string) => string };

const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER = "abcdefghijklmnopqrstuvwxyz";

function alphabet(upperStart: number, lowerStart: number, digitStart: number | null, exceptions: Record<string, number> = {}) {
  return (s: string) =>
    [...s]
      .map((ch) => {
        if (exceptions[ch]) return String.fromCodePoint(exceptions[ch]);
        const u = UPPER.indexOf(ch);
        if (u >= 0) return String.fromCodePoint(upperStart + u);
        const l = LOWER.indexOf(ch);
        if (l >= 0) return String.fromCodePoint(lowerStart + l);
        if (digitStart !== null && ch >= "0" && ch <= "9") return String.fromCodePoint(digitStart + Number(ch));
        return ch;
      })
      .join("");
}

function mapChars(map: Record<string, string>) {
  return (s: string) => [...s].map((c) => map[c] ?? map[c.toLowerCase()] ?? c).join("");
}

const SMALL_CAPS: Record<string, string> = Object.fromEntries(
  [..."abcdefghijklmnopqrstuvwxyz"].map((c, i) => [c, [..."ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ"][i]]),
);

const UPSIDE: Record<string, string> = {
  a: "ɐ", b: "q", c: "ɔ", d: "p", e: "ǝ", f: "ɟ", g: "ƃ", h: "ɥ", i: "ᴉ", j: "ɾ", k: "ʞ", l: "l", m: "ɯ", n: "u",
  o: "o", p: "d", q: "b", r: "ɹ", s: "s", t: "ʇ", u: "n", v: "ʌ", w: "ʍ", x: "x", y: "ʎ", z: "z",
  A: "∀", B: "ꓭ", C: "Ɔ", D: "ꓷ", E: "Ǝ", F: "Ⅎ", G: "⅁", H: "H", I: "I", J: "ſ", K: "ꓘ", L: "˥", M: "W", N: "N",
  O: "O", P: "Ԁ", Q: "Ὁ", R: "ꓤ", S: "S", T: "⊥", U: "∩", V: "Λ", W: "M", X: "X", Y: "⅄", Z: "Z",
  "1": "Ɩ", "2": "ᘔ", "3": "Ɛ", "4": "ㄣ", "5": "ϛ", "6": "9", "7": "ㄥ", "8": "8", "9": "6", "0": "0",
  ".": "˙", ",": "'", "'": ",", '"': "„", "?": "¿", "!": "¡", "(": ")", ")": "(", "[": "]", "]": "[", "{": "}",
  "}": "{", "<": ">", ">": "<", "_": "‾", "&": "⅋", ";": "؛",
};

const combine = (mark: string) => (s: string) => [...s].map((c) => (/\s/.test(c) ? c : c + mark)).join("");

export const upsideDown = (s: string) => [...s].map((c) => UPSIDE[c] ?? c).reverse().join("");

export const STYLES = {
  bold: { label: "Bold", convert: alphabet(0x1d400, 0x1d41a, 0x1d7ce) },
  italic: { label: "Italic", convert: alphabet(0x1d434, 0x1d44e, null, { h: 0x210e }) },
  boldItalic: { label: "Bold italic", convert: alphabet(0x1d468, 0x1d482, null) },
  sansBold: { label: "Sans bold", convert: alphabet(0x1d5d4, 0x1d5ee, 0x1d7ec) },
  sansItalic: { label: "Sans italic", convert: alphabet(0x1d608, 0x1d622, null) },
  script: {
    label: "Cursive",
    convert: alphabet(0x1d49c, 0x1d4b6, null, {
      B: 0x212c, E: 0x2130, F: 0x2131, H: 0x210b, I: 0x2110, L: 0x2112, M: 0x2133, R: 0x211b, e: 0x212f, g: 0x210a, o: 0x2134,
    }),
  },
  boldScript: { label: "Bold cursive", convert: alphabet(0x1d4d0, 0x1d4ea, null) },
  fraktur: { label: "Gothic", convert: alphabet(0x1d504, 0x1d51e, null, { C: 0x212d, H: 0x210c, I: 0x2111, R: 0x211c, Z: 0x2128 }) },
  doubleStruck: {
    label: "Double-struck",
    convert: alphabet(0x1d538, 0x1d552, 0x1d7d8, { C: 0x2102, H: 0x210d, N: 0x2115, P: 0x2119, Q: 0x211a, R: 0x211d, Z: 0x2124 }),
  },
  monospace: { label: "Monospace", convert: alphabet(0x1d670, 0x1d68a, 0x1d7f6) },
  bubble: {
    label: "Bubble",
    convert: (s: string) =>
      alphabet(0x24b6, 0x24d0, null)(s).replace(/[0-9]/g, (d) => (d === "0" ? "\u24EA" : String.fromCodePoint(0x245f + Number(d)))),
  },
  fullwidth: { label: "Wide", convert: alphabet(0xff21, 0xff41, 0xff10) },
  smallCaps: { label: "Small caps", convert: mapChars(SMALL_CAPS) },
  strikethrough: { label: "Strikethrough", convert: combine("\u0336") },
  underline: { label: "Underline", convert: combine("\u0332") },
  upsideDown: { label: "Upside down", convert: upsideDown },
} satisfies Record<string, Style>;

export type StyleId = keyof typeof STYLES;

const REVERSE_SMALL_CAPS = Object.fromEntries(Object.entries(SMALL_CAPS).map(([k, v]) => [v, k]));

/** Converts styled Unicode letters back to plain ASCII where a mapping exists. */
export function fancyToPlain(s: string): string {
  return [...s.normalize("NFKC").replace(/[\u0332\u0336\u0335\u0338]/g, "")]
    .map((c) => REVERSE_SMALL_CAPS[c] ?? c)
    .join("");
}
