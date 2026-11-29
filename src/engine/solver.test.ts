import { describe, expect, it } from "vitest";
import { hexToRgb, rgbToOklch } from "./color";
import { contrastRatio } from "./contrast";
import { solveSmartFix } from "./solver";

describe("OKLCH Smart Fix solver", () => {
  it("returns unchanged color when contrast already meets target", () => {
    const result = solveSmartFix("#18181B", "#FAF8F5", "foreground", 4.5);
    expect(result.hex).toBe("#18181B");
    expect(result.reachedTarget).toBe(true);
    expect(result.lightnessDelta).toBe(0);
    expect(result.ratio).toBeGreaterThanOrEqual(4.5);
  });

  it("canonicalizes shorthand hex when contrast already meets target", () => {
    const result = solveSmartFix("#000", "#fff", "foreground", 4.5);
    expect(result.hex).toBe("#000000");
    expect(result.reachedTarget).toBe(true);
    expect(result.lightnessDelta).toBe(0);
    expect(result.ratio).toBeCloseTo(21, 5);
  });

  it("darkens a too-light blue foreground on white while preserving hue", () => {
    const start = "#60A5FA";
    const beforeHue = rgbToOklch(hexToRgb(start)).h;
    const result = solveSmartFix(start, "#FFFFFF", "foreground", 4.5);

    expect(result.reachedTarget).toBe(true);
    expect(result.ratio).toBeGreaterThanOrEqual(4.5);
    expect(result.lightnessDelta).toBeLessThan(0);
    const afterHue = rgbToOklch(hexToRgb(result.hex)).h;
    expect(Math.abs(afterHue - beforeHue)).toBeLessThan(8);
  });

  it("lightens a too-dark foreground on black while preserving hue", () => {
    const start = "#1E3A8A";
    const beforeHue = rgbToOklch(hexToRgb(start)).h;
    const result = solveSmartFix(start, "#000000", "foreground", 4.5);

    expect(result.reachedTarget).toBe(true);
    expect(result.ratio).toBeGreaterThanOrEqual(4.5);
    expect(result.lightnessDelta).toBeGreaterThan(0);
    const afterHue = rgbToOklch(hexToRgb(result.hex)).h;
    expect(Math.abs(afterHue - beforeHue)).toBeLessThan(8);
  });

  it("can lighten or darken background when background side is adjusted", () => {
    const result = solveSmartFix("#FFFFFF", "#60A5FA", "background", 4.5);
    expect(result.reachedTarget).toBe(true);
    expect(contrastRatio("#FFFFFF", result.hex)).toBeGreaterThanOrEqual(4.5);
  });

  it("reports reachedTarget=false and picks highest-contrast endpoint for impossible targets", () => {
    const result = solveSmartFix("#808080", "#808080", "foreground", 7.0);
    expect(result.reachedTarget).toBe(false);
    expect(result.hex === "#FFFFFF" || result.hex === "#000000").toBe(true);
    expect(result.ratio).toBeGreaterThan(3.5);
  });

  it("throws on invalid targetRatio or malformed hex inputs", () => {
    for (const badTarget of [0, -4.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => solveSmartFix("#18181B", "#FFFFFF", "foreground", badTarget)).toThrow(Error);
    }
    expect(() => solveSmartFix("#GGGGGG", "#FFFFFF", "foreground", 4.5)).toThrow(Error);
    expect(() => solveSmartFix("#FFFFFF", "not-hex", "background", 4.5)).toThrow(Error);
  });
});
