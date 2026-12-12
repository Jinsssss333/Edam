export function rms(samples: Float32Array) {
  let sum = 0;
  for (const sample of samples) sum += sample * sample;
  return samples.length ? Math.sqrt(sum / samples.length) : 0;
}

export function meter(analyser: AnalyserNode) {
  analyser.fftSize = 2048;
  const samples = new Float32Array(analyser.fftSize);
  let level = 0;
  return () => {
    analyser.getFloatTimeDomainData(samples);
    const value = rms(samples);
    level = value < 0.00001 ? 0 : level * 0.45 + value * 0.55;
    return level;
  };
}
