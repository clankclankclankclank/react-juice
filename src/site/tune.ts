/** A short, made-up loop for the audio player demo, so the site doesn't have to load a song. */
export function tune() {
  const rate = 22050;
  const beat = 0.5;
  const chords = [[220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [130.8, 196, 246.9, 329.6], [196, 246.9, 293.7, 349.2]];
  const melody = [659, 0, 587, 523, 0, 494, 523, 0, 587, 0, 659, 784, 0, 659, 587, 0, 523, 0, 494, 440, 0, 392, 440, 494, 0, 587, 0, 494, 440, 0, 392, 0];
  const length = Math.round(rate * beat * 32);
  const mix = new Float32Array(length);
  const add = (from: number, seconds: number, sound: (t: number) => number) => {
    const start = Math.round(from * rate);
    for (let i = 0; i < seconds * rate && start + i < length; i++) mix[start + i] += sound(i / rate);
  };
  const wave = (hertz: number, t: number) => Math.sin(6.283 * hertz * t) + 0.28 * Math.sin(12.566 * hertz * t) + 0.1 * Math.sin(18.85 * hertz * t);
  for (let i = 0; i < 32; i++) {
    const chord = chords[(i >> 2) % 4];
    if (i % 4 === 0) for (const hertz of chord) add(i * beat, 2.1, t => 0.06 * wave(hertz, t) * Math.min(1, t * 30) * Math.exp(-t * 1.5));
    if (i % 2 === 0) add(i * beat, 0.24, t => 0.36 * Math.sin(6.283 * (46 * t + 5 * (1 - Math.exp(-t * 34)))) * Math.exp(-t * 14));
    if (i % 2 === 1) add(i * beat, 0.12, t => 0.07 * (Math.random() * 2 - 1) * Math.exp(-t * 32));
    add(i * beat, 0.9, t => 0.2 * Math.sin(3.1416 * chord[0] * t) * Math.min(1, t * 60) * Math.exp(-t * 3));
    if (melody[i]) add(i * beat, 0.8, t => 0.075 * wave(melody[i], t + 0.0006 * Math.sin(t * 34)) * Math.min(1, t * 50) * Math.exp(-t * 3.6));
  }
  const file = new DataView(new ArrayBuffer(44 + length * 2));
  const text = (at: number, word: string) => [...word].forEach((letter, i) => file.setUint8(at + i, letter.charCodeAt(0)));
  text(0, 'RIFF');
  file.setUint32(4, 36 + length * 2, true);
  text(8, 'WAVEfmt ');
  file.setUint32(16, 16, true);
  file.setUint16(20, 1, true);
  file.setUint16(22, 1, true);
  file.setUint32(24, rate, true);
  file.setUint32(28, rate * 2, true);
  file.setUint16(32, 2, true);
  file.setUint16(34, 16, true);
  text(36, 'data');
  file.setUint32(40, length * 2, true);
  mix.forEach((value, i) => file.setInt16(44 + i * 2, Math.tanh(value * 1.3) * 26000, true));
  return URL.createObjectURL(new Blob([file], { type: 'audio/wav' }));
}
