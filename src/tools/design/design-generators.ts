import { parseHex } from "./colors";

export function fluidClamp(min: number, pref: number, max: number, prop = "font-size") {
  return `${prop}: clamp(${min}px, ${pref}vw, ${max}px);`;
}

export function colorBlindnessFilter(kind: string) {
  const map: Record<string, string> = {
    protanopia: "url('#protanopia')",
    deuteranopia: "url('#deuteranopia')",
    tritanopia: "url('#tritanopia')",
    achromatopsia: "grayscale(100%)",
  };
  const f = map[kind] ?? map.deuteranopia;
  return `filter: ${f};`;
}

export function colorBlindnessSvgDefs() {
  return `<svg xmlns='http://www.w3.org/2000/svg' width='0' height='0'><filter id='protanopia'><feColorMatrix values='0.567 0.433 0 0 0 0.558 0.442 0 0 0 0 0.242 0.758 0 0 0 0 1 0'/></filter><filter id='deuteranopia'><feColorMatrix values='0.625 0.375 0 0 0 0.7 0.3 0 0 0 0 0.3 0.7 0 0 0 0 1 0'/></filter><filter id='tritanopia'><feColorMatrix values='0.95 0.05 0 0 0 0 0.433 0.567 0 0 0 0.475 0.525 0 0 0 0 1 0'/></filter></svg>`;
}

export function cssBlob(radius: number, color: string) {
  const r = `${radius}%`;
  return `background: ${color}; border-radius: ${r} ${100 - radius}% ${r} ${100 - radius}% / ${100 - radius}% ${r} ${100 - radius}% ${r};`;
}

export function cssButton(bg: string, fg: string, radius: number, pad: number) {
  return [
    `.btn{display:inline-block;padding:${pad}px ${pad * 2}px;border-radius:${radius}px;background:${bg};color:${fg};font:600 14px/1.2 system-ui;border:2px solid #111;box-shadow:4px 4px 0 #111;cursor:pointer;}`,
    `.btn:hover{transform:translate(2px,2px);box-shadow:2px 2px 0 #111;}`,
  ].join("\n");
}

export function cssPattern(kind: string, c1: string, c2: string, size: number) {
  if (kind === "dots") return `background-color:${c1};background-image:radial-gradient(${c2} 2px,transparent 2px);background-size:${size}px ${size}px;`;
  if (kind === "grid") return `background-color:${c1};background-image:linear-gradient(${c2} 1px,transparent 1px),linear-gradient(90deg,${c2} 1px,transparent 1px);background-size:${size}px ${size}px;`;
  return `background:repeating-linear-gradient(45deg,${c1},${c1} 10px,${c2} 10px,${c2} 20px);`;
}

export function fontInspectorSample(stack: string) {
  return `font-family: ${stack || "system-ui, sans-serif"};\nfont-size: 18px;\nline-height: 1.5;`;
}

const PAIRS: [string, string][] = [
  ["Georgia, serif", "system-ui, sans-serif"],
  ["'Palatino Linotype', serif", "'Trebuchet MS', sans-serif"],
  ["'Courier New', monospace", "Verdana, sans-serif"],
  ["'Times New Roman', serif", "Arial, sans-serif"],
];

export function fontPairing(index: number) {
  const [h, b] = PAIRS[index % PAIRS.length]!;
  return `/* Heading */\nh1,h2{font-family:${h};}\n/* Body */\nbody{font-family:${b};}`;
}

export function glassmorphism(bg: string, blur: number, opacity: number) {
  return `background:${bg}${Math.round(opacity * 255).toString(16).padStart(2, "0")};backdrop-filter:blur(${blur}px);-webkit-backdrop-filter:blur(${blur}px);border:1px solid rgba(255,255,255,0.35);box-shadow:0 8px 32px rgba(0,0,0,0.12);`;
}

export function gridCalculator(columns: number, gap: number, max: number) {
  return [
    `display: grid;`,
    `grid-template-columns: repeat(${columns}, minmax(0, 1fr));`,
    `gap: ${gap}px;`,
    `max-width: ${max}px;`,
  ].join("\n");
}

export function neoBrutalism(bg: string, border: number) {
  return `background:${bg};border:${border}px solid #111;box-shadow:${border * 2}px ${border * 2}px 0 #111;`;
}

export function neumorphism(bg: string, depth: number, inset: boolean) {
  const d = inset ? "inset " : "";
  return `background:${bg};box-shadow:${d}${depth}px ${depth}px ${depth * 2}px rgba(0,0,0,0.15),${d}-${depth}px -${depth}px ${depth * 2}px rgba(255,255,255,0.7);border-radius:16px;`;
}

export function noiseTexture(opacity: number) {
  return `background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)' opacity='${opacity}'/%3E%3C/svg%3E");`;
}

export function patternHero(kind: string, c1: string, c2: string) {
  if (kind === "zigzag") return `background:linear-gradient(135deg,${c1} 25%,transparent 25%) -50px 0,linear-gradient(225deg,${c1} 25%,transparent 25%) -50px 0,linear-gradient(315deg,${c1} 25%,transparent 25%),linear-gradient(45deg,${c1} 25%,transparent 25%);background-size:100px 100px;background-color:${c2};`;
  return cssPattern(kind, c1, c2, 24);
}

export function spacingScale(base: number, steps: number) {
  return Array.from({ length: steps }, (_, i) => `--space-${i}: ${base * 2 ** i}px;`).join("\n");
}

export function inspectSvg(svg: string) {
  const tags = [...svg.matchAll(/<([a-z][a-z0-9]*)/gi)].map((m) => m[1]!.toLowerCase());
  const counts: Record<string, number> = {};
  for (const t of tags) counts[t] = (counts[t] ?? 0) + 1;
  const w = svg.match(/width=["']([^"']+)/i)?.[1] ?? "?";
  const h = svg.match(/height=["']([^"']+)/i)?.[1] ?? "?";
  const lines = [`Size: ${w} × ${h}`, `Elements: ${tags.length}`, "Tags:", ...Object.entries(counts).map(([k, v]) => `  ${k}: ${v}`)];
  return lines.join("\n");
}

export function optimizeSvg(svg: string) {
  return svg
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s+/g, " ")
    .replace(/>\s+</g, "><")
    .trim();
}

export function textShadow(layers: number, color: string) {
  return Array.from({ length: layers }, (_, i) => `${i + 1}px ${i + 1}px 0 ${color}`).join(", ");
}

export function viewportMeta(width: number, scale: number) {
  return `<meta name="viewport" content="width=${width}, initial-scale=${scale}, viewport-fit=cover">`;
}

export function simulateOnHex(hex: string, kind: string) {
  const { r, g, b } = parseHex(hex);
  return `.swatch{background:${hex};} /* simulated ${kind} preview uses filter on element */\n${colorBlindnessFilter(kind)}\n/* sample rgb ${r},${g},${b} */`;
}