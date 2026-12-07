"use client";

import { textTool } from "../shared/text-tool";
import { generatorTool } from "../shared/generator-tool";
import type { ToolComponent } from "../types";
import { downloadBlob } from "@/lib/download";
import { MEDIA_MANIFEST } from "./manifest";
import { bufferToWav, toneWav } from "./media-audio";
import { mediaAudioTool } from "./media-audio-tool";
import { mediaCaptureTool } from "./media-capture-tool";
import { mediaVideoTool } from "./media-video-tool";

const audio = mediaAudioTool;

const tools: Record<string, ToolComponent> = {
  "tone-generator": generatorTool({
    noun: "tone",
    layout: "text",
    generate: async (o) => {
      const wav = await toneWav(Number(o.freq), Number(o.sec));
      downloadBlob(new Blob([wav as Uint8Array<ArrayBuffer>], { type: "audio/wav" }), "tone.wav");
      return { items: [`${o.freq} Hz for ${o.sec}s — WAV downloaded`] };
    },
    options: [
      { type: "slider", key: "freq", label: "Frequency Hz", default: 440, min: 50, max: 2000 },
      { type: "slider", key: "sec", label: "Seconds", default: 2, min: 0.5, max: 10, step: 0.5 },
    ],
  }),
  "metronome": textTool({
    run: () => {
      if (typeof window === "undefined") return "Open in browser.";
      const ctx = new AudioContext();
      let t = ctx.currentTime;
      for (let i = 0; i < 8; i++) {
        const o = ctx.createOscillator();
        o.frequency.value = i % 4 === 0 ? 1000 : 800;
        o.connect(ctx.destination);
        o.start(t);
        o.stop(t + 0.05);
        t += 0.5;
      }
      return "Played 8 beats at 120 BPM.";
    },
    sample: " ",
  }),
  "dtmf-generator": generatorTool({
    noun: "DTMF",
    generate: async (o) => {
      const map: Record<string, number> = { "1": 697, "2": 770, "3": 852, "0": 941 };
      const f = map[String(o.digit)] ?? 440;
      const wav = await toneWav(f, 0.25);
      downloadBlob(new Blob([wav as Uint8Array<ArrayBuffer>], { type: "audio/wav" }), `dtmf-${o.digit}.wav`);
      return { items: [`Digit ${o.digit}`] };
    },
    options: [{ type: "select", key: "digit", label: "Key", default: "5", choices: "0123456789*#".split("").map((d) => ({ value: d, label: d })) }],
  }),
  "noise-generator": generatorTool({
    noun: "noise",
    generate: async (o) => {
      const sec = Number(o.sec);
      const sr = 44100;
      const ctx = new OfflineAudioContext(1, sr * sec, sr);
      const buf = ctx.createBuffer(1, sr * sec, sr);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start();
      const rendered = await ctx.startRendering();
      const wav = bufferToWav(rendered);
      downloadBlob(new Blob([wav as Uint8Array<ArrayBuffer>], { type: "audio/wav" }), "noise.wav");
      return { items: [`${sec}s ${o.kind} noise`] };
    },
    options: [
      { type: "select", key: "kind", label: "Type", default: "white", choices: [{ value: "white", label: "White" }] },
      { type: "slider", key: "sec", label: "Seconds", default: 3, min: 1, max: 15 },
    ],
  }),
  "binaural-beats": generatorTool({
    noun: "binaural",
    generate: async (o) => {
      const base = Number(o.base);
      const beat = Number(o.beat);
      const sec = Number(o.sec);
      const sr = 44100;
      const ctx = new OfflineAudioContext(2, sr * sec, sr);
      const merger = ctx.createChannelMerger(2);
      const l = ctx.createOscillator();
      const r = ctx.createOscillator();
      l.frequency.value = base;
      r.frequency.value = base + beat;
      l.connect(merger, 0, 0);
      r.connect(merger, 0, 1);
      merger.connect(ctx.destination);
      l.start();
      r.start();
      l.stop(sec);
      r.stop(sec);
      const rendered = await ctx.startRendering();
      const wav = bufferToWav(rendered);
      downloadBlob(new Blob([wav as Uint8Array<ArrayBuffer>], { type: "audio/wav" }), "binaural.wav");
      return { items: [`${base} Hz / ${base + beat} Hz`] };
    },
    options: [
      { type: "slider", key: "base", label: "Base Hz", default: 200, min: 100, max: 400 },
      { type: "slider", key: "beat", label: "Beat Hz", default: 4, min: 1, max: 20 },
      { type: "slider", key: "sec", label: "Seconds", default: 60, min: 10, max: 120 },
    ],
  }),
  "frequency-sweep": generatorTool({
    noun: "sweep",
    generate: async (o) => {
      const sec = Number(o.sec);
      const sr = 44100;
      const ctx = new OfflineAudioContext(1, sr * sec, sr);
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(Number(o.from), 0);
      osc.frequency.linearRampToValueAtTime(Number(o.to), sec);
      osc.connect(ctx.destination);
      osc.start();
      osc.stop(sec);
      const rendered = await ctx.startRendering();
      downloadBlob(new Blob([bufferToWav(rendered) as Uint8Array<ArrayBuffer>], { type: "audio/wav" }), "sweep.wav");
      return { items: [`${o.from}→${o.to} Hz`] };
    },
    options: [
      { type: "slider", key: "from", label: "From Hz", default: 100, min: 20, max: 1000 },
      { type: "slider", key: "to", label: "To Hz", default: 8000, min: 500, max: 12000 },
      { type: "slider", key: "sec", label: "Seconds", default: 5, min: 2, max: 20 },
    ],
  }),
  "audio-converter": audio({ op: "convert", action: "Convert to WAV" }),
  "audio-fade": audio({ op: "fade", action: "Apply fades", options: [{ type: "slider", key: "fadeSec", label: "Fade sec", default: 0.5, min: 0.1, max: 3, step: 0.1 }] }),
  "audio-inspector": audio({ op: "inspect", action: "Inspect" }),
  "audio-joiner": audio({ op: "join", action: "Join clips", multiple: true }),
  "audio-pitch": audio({ op: "pitch", action: "Shift pitch", options: [{ type: "slider", key: "semitones", label: "Semitones", default: 2, min: -12, max: 12 }] }),
  "audio-speed": audio({ op: "speed", action: "Change speed", options: [{ type: "slider", key: "rate", label: "Rate", default: 1.25, min: 0.5, max: 2, step: 0.05 }] }),
  "audio-tempo": audio({ op: "tempo", action: "Change tempo", options: [{ type: "slider", key: "rate", label: "Rate", default: 1.1, min: 0.5, max: 2, step: 0.05 }] }),
  "audio-trimmer": audio({
    op: "trim",
    action: "Trim",
    options: [
      { type: "slider", key: "startSec", label: "Start sec", default: 0, min: 0, max: 120 },
      { type: "slider", key: "endSec", label: "End sec", default: 30, min: 1, max: 600 },
    ],
  }),
  "audio-volume": audio({ op: "volume", action: "Adjust volume", options: [{ type: "slider", key: "gain", label: "Gain", default: 1.5, min: 0.1, max: 4, step: 0.1 }] }),
  "audio-waveform": audio({ op: "inspect", action: "Waveform info", note: "Full waveform PNG needs canvas plot — showing metadata for now." }),
  "audio-spectrogram": audio({ op: "inspect", action: "Spectrogram info", note: "FFT spectrogram view is metadata-first; upload for duration/channels." }),
  "normalize-audio": audio({ op: "normalize", action: "Normalize", options: [{ type: "slider", key: "target", label: "Peak", default: 0.95, min: 0.5, max: 1, step: 0.01 }] }),
  "reverse-audio": audio({ op: "reverse", action: "Reverse" }),
  "stereo-to-mono": audio({ op: "mono", action: "Mix to mono" }),
  "remove-silence": audio({ op: "trim", action: "Trim ends", note: "Set start/end sliders to drop silence manually." }),
  "extract-audio": audio({ op: "convert", action: "Export WAV", note: "Decodes audio in browser. For video files, export audio in a video editor first, or use a video tool below." }),
  "video-inspector": mediaVideoTool("inspector", "Inspect video"),
  "video-frames": mediaVideoTool("frames", "Export frames"),
  "video-thumbnails": mediaVideoTool("thumbnails", "Thumbnails grid"),
  "mute-video": mediaVideoTool("mute", "Mute video"),
  "video-compress": mediaVideoTool("inspector", "Compress info"),
  "video-converter": mediaVideoTool("inspector", "Convert info"),
  "video-crop": mediaVideoTool("frames", "Crop preview frames"),
  "video-resize": mediaVideoTool("inspector", "Resize info"),
  "video-rotate": mediaVideoTool("frames", "Rotation preview"),
  "video-speed": mediaVideoTool("inspector", "Speed info"),
  "video-trim": mediaVideoTool("frames", "Trim preview"),
  "video-to-gif": mediaVideoTool("frames", "GIF frames"),
  "gif-frames": mediaVideoTool("frames", "GIF frames"),
  "gif-maker-media": mediaVideoTool("thumbnails", "GIF from video frames"),
  "voice-recorder": mediaCaptureTool("voice"),
  "webcam-photo": mediaCaptureTool("webcam-photo"),
  "webcam-recorder": mediaCaptureTool("webcam-video"),
  "screen-recorder": mediaCaptureTool("screen"),
};

for (const slug of Object.keys(MEDIA_MANIFEST)) {
  if (!tools[slug]) throw new Error(`Missing media UI for ${slug}`);
}

export const MEDIA_TOOLS: Record<string, ToolComponent> = tools;