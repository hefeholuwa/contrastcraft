import { describe, expect, it } from "vitest";
import { hexToRgb, oklchToHex, rgbToOklch } from "./color";
import { contrastRatio } from "./contrast";
import { solveSmartFix } from "./solver";

function modularHueDiff(a: number, b: number): number {
  const diff = Math.abs(a - b);
  return Math.min(diff, 360 - diff);
}

describe("OKLCH Smart Fix solver", () => {
  it("returns unchanged color when contrast already meets target", () => {
    const result = solveSmartFix("#18181B", "#FAF8F5", "foreground", 4.5);
    expect(result.hex).toBe("#18181B");
    expect(result.reachedTarget).toBe(true);
    expect(result.lightnessDelta).toBe(0);
    expect(result.ratio).toBeGreaterThanOrEqual(4.5);

    const minTarget = solveSmartFix("#808080", "#808080", "foreground", 1);
    expect(minTarget.hex).toBe("#808080");
    expect(minTarget.reachedTarget).toBe(true);
    expect(minTarget.lightnessDelta).toBe(0);

    const maxTarget = solveSmartFix("#000000", "#FFFFFF", "foreground", 21);
    expect(maxTarget.hex).toBe("#000000");
    expect(maxTarget.reachedTarget).toBe(true);
    expect(maxTarget.lightnessDelta).toBe(0);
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
    const before = rgbToOklch(hexToRgb(start));
    const result = solveSmartFix(start, "#FFFFFF", "foreground", 4.5);

    expect(result.reachedTarget).toBe(true);
    expect(result.ratio).toBeGreaterThanOrEqual(4.5);
    expect(result.lightnessDelta).toBeGreaterThan(0);

    const after = rgbToOklch(hexToRgb(result.hex));
    expect(after.l).toBeLessThan(before.l);
    expect(modularHueDiff(after.h, before.h)).toBeLessThan(8);
  });

  it("lightens a too-dark foreground on black while preserving hue", () => {
    const start = "#1E3A8A";
    const before = rgbToOklch(hexToRgb(start));
    const result = solveSmartFix(start, "#000000", "foreground", 4.5);

    expect(result.reachedTarget).toBe(true);
    expect(result.ratio).toBeGreaterThanOrEqual(4.5);
    expect(result.lightnessDelta).toBeGreaterThan(0);

    const after = rgbToOklch(hexToRgb(result.hex));
    expect(after.l).toBeGreaterThan(before.l);
    expect(modularHueDiff(after.h, before.h)).toBeLessThan(8);
  });

  it("lightens a too-dark background and darkens a too-light background when background side is adjusted", () => {
    const lightenedNeutral = solveSmartFix("#18181B", "#27272A", "background", 4.5);
    expect(lightenedNeutral.reachedTarget).toBe(true);
    expect(lightenedNeutral.lightnessDelta).toBeGreaterThan(0);
    expect(contrastRatio("#18181B", lightenedNeutral.hex)).toBeGreaterThanOrEqual(4.5);
    expect(rgbToOklch(hexToRgb(lightenedNeutral.hex)).l).toBeGreaterThan(
      rgbToOklch(hexToRgb("#27272A")).l,
    );

    const lightenedBlue = solveSmartFix("#18181B", "#1E3A8A", "background", 4.5);
    expect(lightenedBlue.reachedTarget).toBe(true);
    expect(contrastRatio("#18181B", lightenedBlue.hex)).toBeGreaterThanOrEqual(4.5);
    expect(rgbToOklch(hexToRgb(lightenedBlue.hex)).l).toBeGreaterThan(
      rgbToOklch(hexToRgb("#1E3A8A")).l,
    );

    const darkenedBg = solveSmartFix("#FFFFFF", "#60A5FA", "background", 4.5);
    expect(darkenedBg.reachedTarget).toBe(true);
    expect(contrastRatio("#FFFFFF", darkenedBg.hex)).toBeGreaterThanOrEqual(4.5);
    expect(rgbToOklch(hexToRgb(darkenedBg.hex)).l).toBeLessThan(
      rgbToOklch(hexToRgb("#60A5FA")).l,
    );
  });

  it("keeps neutral grays strictly on the r=g=b neutral axis across light and dark backgrounds", () => {
    for (const gray of ["#808080", "#AAAAAA", "#333333"]) {
      expect(rgbToOklch(hexToRgb(gray)).c).toBe(0);

      for (const fixed of ["#FFFFFF", "#000000"]) {
        for (const target of [3.0, 4.5]) {
          const solved = solveSmartFix(gray, fixed, "foreground", target);
          const rgb = hexToRgb(solved.hex);
          expect(solved.reachedTarget).toBe(true);
          expect(rgb.r).toBe(rgb.g);
          expect(rgb.g).toBe(rgb.b);
        }
      }
    }
  });

  it("chooses the closer direction in OKLCH lightness when both directions can reach target", () => {
    // #808080 on #808080 @ 3.0: darker (#373737, dL ~0.261) is closer than lighter (#E1E1E1, dL ~0.308).
    const preferDarker = solveSmartFix("#808080", "#808080", "foreground", 3.0);
    expect(preferDarker.reachedTarget).toBe(true);
    expect(rgbToOklch(hexToRgb(preferDarker.hex)).l).toBeLessThan(
      rgbToOklch(hexToRgb("#808080")).l,
    );
    expect(preferDarker.lightnessDelta).toBeLessThan(0.28);

    // #94A3B8 on #64748B @ 3.0: lighter (#BFCFE4, dL ~0.137) is closer than darker (#1F2B3C, dL ~0.423).
    const preferLighter = solveSmartFix("#94A3B8", "#64748B", "foreground", 3.0);
    expect(preferLighter.reachedTarget).toBe(true);
    expect(rgbToOklch(hexToRgb(preferLighter.hex)).l).toBeGreaterThan(
      rgbToOklch(hexToRgb("#94A3B8")).l,
    );
    expect(preferLighter.lightnessDelta).toBeLessThan(0.16);
  });

  it("reports reachedTarget=false and picks exact highest-contrast endpoint for impossible targets", () => {
    // Against #808080: #000000 yields ~5.32:1 while #FFFFFF yields ~3.95:1.
    const preferBlack = solveSmartFix("#808080", "#808080", "foreground", 7.0);
    expect(preferBlack.reachedTarget).toBe(false);
    expect(preferBlack.hex).toBe("#000000");
    expect(preferBlack.ratio).toBeCloseTo(contrastRatio("#000000", "#808080"), 5);
    expect(preferBlack.lightnessDelta).toBeCloseTo(rgbToOklch(hexToRgb("#808080")).l, 4);

    // Against #222222: #FFFFFF yields ~15.9:1 while #000000 yields ~1.32:1.
    const preferWhite = solveSmartFix("#222222", "#222222", "foreground", 18.0);
    expect(preferWhite.reachedTarget).toBe(false);
    expect(preferWhite.hex).toBe("#FFFFFF");
    expect(preferWhite.ratio).toBeCloseTo(contrastRatio("#FFFFFF", "#222222"), 5);
    expect(preferWhite.lightnessDelta).toBeCloseTo(1 - rgbToOklch(hexToRgb("#222222")).l, 4);
  });

  it("finds a minimal lightness shift and preserves modular hue near the 0/360 boundary", () => {
    for (const start of ["#60A5FA", "#FB7185", "#FF80AA"]) {
      const before = rgbToOklch(hexToRgb(start));
      const result = solveSmartFix(start, "#FFFFFF", "foreground", 4.5);
      const after = rgbToOklch(hexToRgb(result.hex));

      expect(result.reachedTarget).toBe(true);
      expect(result.lightnessDelta).toBeGreaterThanOrEqual(0);
      expect(result.ratio).toBeGreaterThanOrEqual(4.5);
      expect(result.ratio).toBeLessThan(4.7);
      expect(modularHueDiff(after.h, before.h)).toBeLessThan(8);

      const stepBackL = after.l + Math.sign(before.l - after.l) * 0.01;
      const steppedBackHex = oklchToHex({ l: stepBackL, c: before.c, h: before.h });
      expect(contrastRatio(steppedBackHex, "#FFFFFF")).toBeLessThan(4.5);
    }
  });

  it("throws on out-of-domain targetRatio outside [1, 21] or malformed hex inputs", () => {
    for (const badTarget of [
      0,
      0.5,
      0.999,
      -4.5,
      21.001,
      22,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]) {
      expect(() => solveSmartFix("#18181B", "#FFFFFF", "foreground", badTarget)).toThrow(
        /between 1 and 21/,
      );
    }
    expect(() => solveSmartFix("#GGGGGG", "#FFFFFF", "foreground", 4.5)).toThrow(Error);
    expect(() => solveSmartFix("#FFFFFF", "not-hex", "background", 4.5)).toThrow(Error);
  });
});
