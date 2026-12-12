import { describe, expect, it } from "vitest";
import { angleAt, coordinates, atLeft, transition } from "../src/audio/trajectory";
import { testTone } from "../src/audio/tone";
import { rms } from "../src/audio/levels";

describe("spatial sound", () => {
  for (const cycle of [8, 12] as const) {
    it(`positions and returns the source on a ${cycle}-second cycle`, () => {
      expect(angleAt(0, cycle)).toBe(60);
      expect(angleAt(cycle * 0.35, cycle)).toBeCloseTo(0);
      expect(angleAt(cycle * 0.7, cycle)).toBeCloseTo(-60);
      expect(angleAt(cycle * 0.9, cycle)).toBeCloseTo(-60);
      expect(angleAt(cycle, cycle)).toBe(60);
      for (let i = 0; i < cycle * 100; i++) {
        const a = coordinates(angleAt(i / 100, cycle));
        const b = coordinates(angleAt((i+1) / 100, cycle));
        expect(Math.abs(1 - Math.hypot(a.x+b.x, a.z+b.z) / 2)).toBeLessThan(0.001);
      }
      expect(transition(0, true, -0.8, cycle)).toBe(0);
      expect(transition(0, true, 0, cycle)).toBe(60);
      expect(transition(-60, false, 0, cycle)).toBe(0);
    });
  }

  it("uses the left marker only at and beyond the threshold", () => {
    expect(atLeft(-45)).toBe(true);
    expect(atLeft(-44.9)).toBe(false);
    expect(atLeft(60)).toBe(false);
    expect(coordinates(0)).toEqual({x: 0, y: 0, z: -1});
    expect(coordinates(-60).x).toBeLessThan(0);
    expect(coordinates(60).x).toBeGreaterThan(0);
  });

  it("generates four mono phrases with exact silent tails and no clipping", () => {
    const samples = new Float32Array(705600);
    const context = {
      createBuffer(channels: number, length: number, rate: number) {
        expect([channels, length, rate]).toEqual([1, 705600, 44100]);
        return {getChannelData: () => samples};
      },
    };
    testTone(context as unknown as BaseAudioContext);
    expect(samples.every(v => Math.abs(v) < 1)).toBe(true);
    for (let end = 176400; end <= samples.length; end += 176400) {
      expect(rms(samples.subarray(end - 176400, end - 26460))).toBeGreaterThan(.01);
      expect(rms(samples.subarray(end - 26460, end))).toBe(0);
    }
    expect(rms(new Float32Array([0,1]))).toBeCloseTo(Math.SQRT1_2);
  });
});
