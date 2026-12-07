import { bufferToWav, decodeAudio } from "./media-audio";

export type AudioOp =
  | "convert"
  | "fade"
  | "volume"
  | "trim"
  | "reverse"
  | "normalize"
  | "mono"
  | "speed"
  | "tempo"
  | "pitch"
  | "join"
  | "inspect";

export async function decodeFile(file: File): Promise<AudioBuffer> {
  const buf = new Uint8Array(await file.arrayBuffer());
  return decodeAudio(buf);
}

function mixToMono(buffer: AudioBuffer): Float32Array {
  const len = buffer.length;
  const out = new Float32Array(len);
  const ch = buffer.numberOfChannels;
  for (let c = 0; c < ch; c++) {
    const d = buffer.getChannelData(c);
    for (let i = 0; i < len; i++) out[i]! += d[i]! / ch;
  }
  return out;
}

function cloneBuffer(ctx: OfflineAudioContext | AudioContext, buffer: AudioBuffer, length?: number): AudioBuffer {
  const len = length ?? buffer.length;
  const out = ctx.createBuffer(buffer.numberOfChannels, len, buffer.sampleRate);
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    out.copyToChannel(buffer.getChannelData(ch).slice(0, len), ch);
  }
  return out;
}

export async function processAudioBuffer(buffer: AudioBuffer, op: AudioOp, options: Record<string, number | string | boolean> = {}): Promise<AudioBuffer | string> {
  if (op === "inspect") {
    const ch = buffer.numberOfChannels;
    const dur = buffer.duration;
    return [`Duration: ${dur.toFixed(2)}s`, `Sample rate: ${buffer.sampleRate} Hz`, `Channels: ${ch}`, `Frames: ${buffer.length}`].join("\n");
  }

  const sampleRate = buffer.sampleRate;
  let work = buffer;

  if (op === "trim") {
    const start = Number(options.startSec ?? 0);
    const end = Number(options.endSec ?? buffer.duration);
    const s = Math.max(0, Math.floor(start * sampleRate));
    const e = Math.min(buffer.length, Math.floor(end * sampleRate));
    const ctx = new AudioContext();
    work = cloneBuffer(ctx, buffer, e - s);
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      work.copyToChannel(buffer.getChannelData(ch).subarray(s, e), ch);
    }
    await ctx.close();
  }

  if (op === "reverse") {
    const ctx = new AudioContext();
    work = cloneBuffer(ctx, work);
    for (let ch = 0; ch < work.numberOfChannels; ch++) {
      const d = work.getChannelData(ch);
      d.reverse();
    }
    await ctx.close();
  }

  if (op === "mono") {
    const ctx = new AudioContext();
    const mono = ctx.createBuffer(1, work.length, sampleRate);
    mono.copyToChannel(Float32Array.from(mixToMono(work)), 0);
    await ctx.close();
    work = mono;
  }

  if (op === "volume" || op === "normalize" || op === "fade") {
    const ctx = new OfflineAudioContext(work.numberOfChannels, work.length, sampleRate);
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = work;
    src.connect(gain);
    gain.connect(ctx.destination);
    if (op === "volume") gain.gain.value = Number(options.gain ?? 1.5);
    if (op === "normalize") {
      let peak = 0;
      for (let ch = 0; ch < work.numberOfChannels; ch++) {
        const d = work.getChannelData(ch);
        for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]!));
      }
      gain.gain.value = peak > 0 ? Number(options.target ?? 0.95) / peak : 1;
    }
    if (op === "fade") {
      const fade = Number(options.fadeSec ?? 0.5);
      const t0 = ctx.currentTime;
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(1, t0 + fade);
      gain.gain.setValueAtTime(1, t0 + work.duration - fade);
      gain.gain.linearRampToValueAtTime(0, t0 + work.duration);
    }
    src.start();
    work = await ctx.startRendering();
  }

  const rate = op === "speed" ? Number(options.rate ?? 1.25) : op === "tempo" ? Number(options.rate ?? 1.1) : op === "pitch" ? 2 ** (Number(options.semitones ?? 2) / 12) : 1;
  if (rate !== 1 && (op === "speed" || op === "tempo" || op === "pitch")) {
    const len = Math.floor(work.length / rate);
    const ctx = new OfflineAudioContext(work.numberOfChannels, len, sampleRate);
    const src = ctx.createBufferSource();
    src.buffer = work;
  src.playbackRate.value = op === "tempo" ? rate : rate;
    src.connect(ctx.destination);
    src.start();
    work = await ctx.startRendering();
  }

  return work;
}

export async function joinBuffers(buffers: AudioBuffer[]): Promise<AudioBuffer> {
  if (!buffers.length) throw new Error("No audio files.");
  const rate = buffers[0]!.sampleRate;
  const total = buffers.reduce((n, b) => n + b.length, 0);
  const ctx = new AudioContext();
  const out = ctx.createBuffer(1, total, rate);
  const channel = out.getChannelData(0);
  let offset = 0;
  for (const b of buffers) {
    const mono = mixToMono(b);
    channel.set(mono, offset);
    offset += b.length;
  }
  await ctx.close();
  return out;
}

export async function fileToWav(file: File, op: AudioOp, options: Record<string, number | string | boolean> = {}): Promise<Uint8Array> {
  const result = await processAudioBuffer(await decodeFile(file), op, options);
  if (typeof result === "string") throw new Error("Unexpected text result");
  return bufferToWav(result);
}