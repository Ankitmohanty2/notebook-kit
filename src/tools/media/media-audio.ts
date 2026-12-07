export async function decodeAudio(bytes: Uint8Array): Promise<AudioBuffer> {
  const ctx = new AudioContext();
  const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  return ctx.decodeAudioData(buf);
}

export function bufferToWav(buffer: AudioBuffer): Uint8Array {
  const numCh = buffer.numberOfChannels;
  const rate = buffer.sampleRate;
  const len = buffer.length;
  const interleaved = new Float32Array(len * numCh);
  for (let ch = 0; ch < numCh; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < len; i++) interleaved[i * numCh + ch] = data[i];
  }
  const pcm = new Int16Array(interleaved.length);
  for (let i = 0; i < interleaved.length; i++) pcm[i] = Math.max(-32768, Math.min(32767, interleaved[i] * 32767));
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const write = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i));
  };
  write(0, "RIFF");
  view.setUint32(4, 36 + pcm.byteLength, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * numCh * 2, true);
  view.setUint16(32, numCh * 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, pcm.byteLength, true);
  const out = new Uint8Array(44 + pcm.byteLength);
  out.set(new Uint8Array(header), 0);
  out.set(new Uint8Array(pcm.buffer), 44);
  return out;
}

export async function toneWav(freq: number, seconds: number, sampleRate = 44100): Promise<Uint8Array> {
  const ctx = new OfflineAudioContext(1, sampleRate * seconds, sampleRate);
  const osc = ctx.createOscillator();
  osc.frequency.value = freq;
  osc.connect(ctx.destination);
  osc.start();
  osc.stop(seconds);
  const rendered = await ctx.startRendering();
  return bufferToWav(rendered);
}