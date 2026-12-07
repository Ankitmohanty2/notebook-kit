import { describe, expect, it } from "vitest";
import {
  base32Decode,
  base32Encode,
  base64Decode,
  base64Encode,
  bytesToText,
  convertBytes,
  fromCodePoints,
  fromMorse,
  fromUnicodeEscapes,
  hexDecode,
  hexEncode,
  htmlDecode,
  htmlEncode,
  isMorse,
  jsonEscape,
  jsonUnescape,
  regexEscape,
  rot13,
  rot47,
  toCodePoints,
  toMorse,
  toUnicodeEscapes,
  urlDecode,
  urlEncode,
} from "./encoding";

const enc = new TextEncoder();

describe("base64 and base64-decode", () => {
  it("round-trips UTF-8 text", () => {
    const text = "Hello, 世界 👋";
    const b64 = base64Encode(text, { urlSafe: false, wrap: false });
    expect(b64).toBe("SGVsbG8sIOS4lueVjCDwn5GL");
    expect(base64Decode(b64)).toBe(text);
  });
  it("supports URL-safe output without padding", () => {
    expect(base64Encode("??>", { urlSafe: true, wrap: false })).toBe("Pz8-");
    expect(base64Decode("Pz8-")).toBe("??>");
  });
  it("accepts data URLs, whitespace and missing padding", () => {
    expect(base64Decode("data:text/plain;base64,SGk=")).toBe("Hi");
    expect(base64Decode("SG\nk")).toBe("Hi");
  });
  it("rejects invalid input with a clear message", () => {
    expect(() => base64Decode("SGk*")).toThrow(/isn’t a Base64 character/);
    expect(() => base64Decode("A")).toThrow(/truncated/);
    expect(() => base64Decode("/w==")).toThrow(/UTF-8/);
  });
  it("wraps at 76 characters", () => {
    const out = base64Encode("x".repeat(100), { urlSafe: false, wrap: true });
    expect(out.split("\n")[0]).toHaveLength(76);
  });
});

describe("base32-encoder", () => {
  it("matches RFC 4648 test vectors", () => {
    const vectors: [string, string][] = [["", ""], ["f", "MY======"], ["fo", "MZXQ===="], ["foobar", "MZXW6YTBOI======"]];
    for (const [plain, coded] of vectors) {
      expect(base32Encode(enc.encode(plain))).toBe(coded);
      expect(bytesToText(base32Decode(coded))).toBe(plain);
    }
  });
  it("rejects invalid characters", () => {
    expect(() => base32Decode("MZ1")).toThrow(/Base32/);
  });
});

describe("hex-encoder and hex-decoder", () => {
  it("round-trips", () => {
    expect(hexEncode("Hé", { separator: " ", uppercase: true })).toBe("48 C3 A9");
    expect(hexDecode("0x48 0xc3:a9")).toBe("Hé");
  });
  it("rejects odd-length and non-hex input", () => {
    expect(() => hexDecode("abc")).toThrow(/even number/);
    expect(() => hexDecode("zz")).toThrow(/hex digit/);
  });
});

describe("binary-converter, octal-converter, ascii-converter", () => {
  it("encodes and auto-decodes", () => {
    expect(convertBytes("Hi", 2, "auto")).toBe("01001000 01101001");
    expect(convertBytes("01001000 01101001", 2, "auto")).toBe("Hi");
    expect(convertBytes("0100100001101001", 2, "decode")).toBe("Hi");
    expect(convertBytes("Hi", 8, "encode")).toBe("110 151");
    expect(convertBytes("72 105", 10, "auto")).toBe("Hi");
  });
  it("treats a single number as text in auto mode", () => {
    expect(convertBytes("42", 10, "auto")).toBe("52 50");
  });
  it("rejects out-of-range bytes", () => {
    expect(() => convertBytes("300 1", 10, "decode")).toThrow(/larger than one byte/);
  });
});

describe("url-encoder and url-decoder", () => {
  it("encodes components and full URLs", () => {
    expect(urlEncode("a b&c/é", { mode: "component", spaceAsPlus: false })).toBe("a%20b%26c%2F%C3%A9");
    expect(urlEncode("https://x.com/a b?q=1", { mode: "uri", spaceAsPlus: false })).toBe("https://x.com/a%20b?q=1");
    expect(urlEncode("a b", { mode: "component", spaceAsPlus: true })).toBe("a+b");
  });
  it("decodes and reports malformed sequences", () => {
    expect(urlDecode("a+b%20c%C3%A9", { plusAsSpace: true })).toBe("a b cé");
    expect(() => urlDecode("100%", { plusAsSpace: false })).toThrow(/percent-encoding/);
  });
});

describe("html-entities and html-decode", () => {
  it("escapes markup characters", () => {
    expect(htmlEncode(`<a href="x">Tom & 'Jerry'</a>`, { nonAscii: false })).toBe(
      "&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;",
    );
    expect(htmlEncode("café", { nonAscii: true })).toBe("caf&#233;");
  });
  it("decodes named and numeric entities", () => {
    expect(htmlDecode("&copy; 2027 &mdash; &lt;b&gt; &#8364; &unknown;")).toBe("© 2027 — <b> € &unknown;");
  });
});

describe("rot13", () => {
  it("is its own inverse", () => {
    expect(rot13("Hello, World!")).toBe("Uryyb, Jbeyq!");
    expect(rot13(rot13("Round trip"))).toBe("Round trip");
    expect(rot47(rot47("p@ss w0rd!"))).toBe("p@ss w0rd!");
  });
});

describe("morse-code", () => {
  it("encodes and decodes", () => {
    expect(toMorse("SOS help")).toBe("... --- ... / .... . .-.. .--.");
    expect(fromMorse("... --- ... / .... . .-.. .--.")).toBe("SOS HELP");
    expect(isMorse("... ---")).toBe(true);
    expect(isMorse("hello")).toBe(false);
  });
  it("reports unknown symbols", () => {
    expect(() => fromMorse("........")).toThrow(/isn’t a Morse/);
  });
});

describe("code-point-converter and unicode-converter", () => {
  it("converts to and from code points", () => {
    expect(toCodePoints("A😀", { format: "U+" })).toBe("U+0041 U+1F600");
    expect(toCodePoints("A", { format: "html" })).toBe("&#x41;");
    expect(fromCodePoints("U+0041 128512 0x42 &#x43; &#68;")).toBe("A😀BCD");
    expect(() => fromCodePoints("U+110000")).toThrow(/outside/);
  });
  it("escapes and unescapes", () => {
    expect(toUnicodeEscapes("é😀", { style: "js", asciiToo: false })).toBe("\\u00E9\\uD83D\\uDE00");
    expect(toUnicodeEscapes("é😀", { style: "es6", asciiToo: false })).toBe("\\u{E9}\\u{1F600}");
    expect(toUnicodeEscapes("😀", { style: "python", asciiToo: false })).toBe("\\U0001F600");
    expect(fromUnicodeEscapes("\\u00E9\\uD83D\\uDE00 \\u{1F44B} \\U0001F600")).toBe("é😀 👋 😀");
  });
});

describe("json-escape and json-unescape", () => {
  it("round-trips control characters and quotes", () => {
    const s = 'Line "one"\n\tTab \\ slash';
    const escaped = jsonEscape(s, { quotes: false });
    expect(escaped).toBe('Line \\"one\\"\\n\\tTab \\\\ slash');
    expect(jsonUnescape(escaped)).toBe(s);
    expect(jsonUnescape(`"${escaped}"`)).toBe(s);
  });
  it("rejects bad escapes", () => {
    expect(() => jsonUnescape("\\x41")).toThrow(/valid JSON string/);
  });
});

describe("regex-escape", () => {
  it("escapes every metacharacter", () => {
    const input = "a.b*c+(d)?[e]{f}|^$\\/-";
    expect(new RegExp(regexEscape(input)).test(input)).toBe(true);
    expect(regexEscape("1+1=2")).toBe("1\\+1=2");
  });
});
