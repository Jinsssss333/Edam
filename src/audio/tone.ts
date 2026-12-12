const rate = 44100;

// Four gentle, voiced chords. Leave the last 600 ms of every phrase untouched.
export function testTone(context: BaseAudioContext) {
  const out = context.createBuffer(1, 16 * rate, rate);
  const samples = out.getChannelData(0);
  const notes = [
    [220, 330, 440], [196, 294, 392], [174.61, 261.63, 349.23], [196, 293.66, 440],
  ];
  const tau = Math.PI * 2;
  notes.forEach((chord, phrase) => {
    for (let i = 0; i < 149940; i++) {
      const t = i / rate;
      let value = 0;
      for (let n = 0; n < chord.length; n++) {
        const local = t - n * 0.62;
        if (local < 0) continue;
        const phase = tau * chord[n] * local + 0.14 * Math.sin(8 * local);
        const envelope = (1 - Math.exp(-9 * local)) * Math.exp(-0.78 * local);
        value += envelope * (Math.sin(phase) + 0.29 * Math.sin(2 * phase)
          + 0.15 * Math.sin(3 * phase) + 0.06 * Math.sin(4 * phase));
      }
      samples[phrase * 4 * rate + i] = 0.17 * value * Math.min(1, (3.4 - t) / 0.48);
    }
  });
  return out;
}
