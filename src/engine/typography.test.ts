import { describe, expect, it } from "vitest";
import {
  assessMeasure,
  computeTypeScale,
  DEFAULT_TYPOGRAPHY,
  TYPOGRAPHY_BOUNDS,
  type TypographyConfig,
} from "./typography";

interface ParsedClamp {
  minRem: number;
  interceptRem: number;
  slopeVw: number;
  maxRem: number;
}

function parseClampCss(clampCss: string): ParsedClamp {
  const match = clampCss.match(
    /^clamp\((-?\d+(?:\.\d+)?)rem, (-?\d+(?:\.\d+)?)rem ([+-]) (\d+(?:\.\d+)?)vw, (-?\d+(?:\.\d+)?)rem\)$/,
  );
  if (!match) {
    throw new Error(`Unexpected clamp() format: ${clampCss}`);
  }
  const [, minStr, interceptStr, sign, slopeStr, maxStr] = match;
  const slopeMagnitude = Number(slopeStr);
  return {
    minRem: Number(minStr),
    interceptRem: Number(interceptStr),
    slopeVw: sign === "-" ? -slopeMagnitude : slopeMagnitude,
    maxRem: Number(maxStr),
  };
}

function evaluatePreferredPx(clampCss: string, vw: number): number {
  const { interceptRem, slopeVw } = parseClampCss(clampCss);
  return interceptRem * 16 + (slopeVw / 100) * vw;
}

describe("Fluid typography scale and measure checks", () => {
  it("generates all 7 scale steps with valid CSS clamp() strings", () => {
    const steps = computeTypeScale(DEFAULT_TYPOGRAPHY);
    expect(steps.map((s) => s.name)).toEqual(["xs", "sm", "base", "lg", "xl", "2xl", "3xl"]);
    expect(steps.map((s) => s.exponent)).toEqual([-2, -1, 0, 1, 2, 3, 4]);

    const xs = steps.find((s) => s.name === "xs")!;
    expect(xs.minPx).toBeCloseTo(16 / (1.2 * 1.2), 2);
    expect(xs.maxPx).toBeCloseTo(18 / (1.25 * 1.25), 2);

    const sm = steps.find((s) => s.name === "sm")!;
    expect(sm.minPx).toBeCloseTo(16 / 1.2, 2);
    expect(sm.maxPx).toBeCloseTo(18 / 1.25, 2);

    const base = steps.find((s) => s.name === "base")!;
    expect(base.minPx).toBeCloseTo(16, 4);
    expect(base.maxPx).toBeCloseTo(18, 4);
    expect(base.clampCss).toMatch(/^clamp\(1rem, .*rem \+ .*vw, 1\.125rem\)$/);
    expect(evaluatePreferredPx(base.clampCss, DEFAULT_TYPOGRAPHY.minViewportPx)).toBeCloseTo(16, 2);
    expect(evaluatePreferredPx(base.clampCss, DEFAULT_TYPOGRAPHY.maxViewportPx)).toBeCloseTo(18, 2);

    const lg = steps.find((s) => s.name === "lg")!;
    expect(lg.minPx).toBeCloseTo(16 * 1.2, 2);
    expect(lg.maxPx).toBeCloseTo(18 * 1.25, 2);

    const xl = steps.find((s) => s.name === "xl")!;
    expect(xl.minPx).toBeCloseTo(16 * 1.2 * 1.2, 2);
    expect(xl.maxPx).toBeCloseTo(18 * 1.25 * 1.25, 2);

    const step2xl = steps.find((s) => s.name === "2xl")!;
    expect(step2xl.minPx).toBeCloseTo(16 * 1.2 ** 3, 2);
    expect(step2xl.maxPx).toBeCloseTo(18 * 1.25 ** 3, 2);

    const step3xl = steps.find((s) => s.name === "3xl")!;
    expect(step3xl.minPx).toBeCloseTo(16 * 1.2 ** 4, 2);
    expect(step3xl.maxPx).toBeCloseTo(18 * 1.25 ** 4, 2);
  });

  it("handles flat scales, shrinking steps, and inverted raw bounds without emitting -0", () => {
    const flatSteps = computeTypeScale({
      ...DEFAULT_TYPOGRAPHY,
      minBasePx: 16,
      maxBasePx: 16,
      minRatio: 1.2,
      maxRatio: 1.2,
    });
    const base = flatSteps.find((s) => s.name === "base")!;
    expect(base.clampCss).toBe("clamp(1rem, 1rem + 0vw, 1rem)");

    // Ensure tiny negative intercept rounding toward zero emits 0rem, never -0rem
    const nearZeroInterceptSteps = computeTypeScale({
      ...DEFAULT_TYPOGRAPHY,
      minBasePx: 16,
      maxBasePx: 32.0001,
      minRatio: 1,
      maxRatio: 1,
      minViewportPx: 400,
      maxViewportPx: 800,
    });
    const nearZeroBase = nearZeroInterceptSteps.find((s) => s.name === "base")!;
    expect(nearZeroBase.clampCss).toBe("clamp(1rem, 0rem + 4vw, 2rem)");
    for (const step of nearZeroInterceptSteps) {
      expect(step.clampCss).not.toContain("-0rem");
      expect(step.clampCss).not.toContain("-0vw");
    }

    // Ensure tiny negative slope rounding toward zero emits + 0vw, never - 0vw
    const nearZeroNegativeSlope = computeTypeScale({
      ...DEFAULT_TYPOGRAPHY,
      minBasePx: 16.0001,
      maxBasePx: 16,
      minRatio: 1,
      maxRatio: 1,
    });
    const nearZeroSlopeBase = nearZeroNegativeSlope.find((s) => s.name === "base")!;
    expect(nearZeroSlopeBase.clampCss).toBe("clamp(1rem, 1rem + 0vw, 1rem)");
    expect(nearZeroSlopeBase.clampCss).not.toContain("- 0vw");

    // Shrinking xs/sm when maxRatio outpaces minRatio (rawMinPx > rawMaxPx)
    const divergentConfig: TypographyConfig = {
      ...DEFAULT_TYPOGRAPHY,
      minBasePx: 16,
      maxBasePx: 18,
      minRatio: 1.125,
      maxRatio: 1.5,
    };
    const divergentSteps = computeTypeScale(divergentConfig);
    for (const stepName of ["xs", "sm"] as const) {
      const step = divergentSteps.find((s) => s.name === stepName)!;
      const rawMinPx = divergentConfig.minBasePx * Math.pow(divergentConfig.minRatio, step.exponent);
      const rawMaxPx = divergentConfig.maxBasePx * Math.pow(divergentConfig.maxRatio, step.exponent);
      expect(rawMinPx).toBeGreaterThan(rawMaxPx);
      expect(step.minPx).toBeLessThanOrEqual(step.maxPx);
      expect(step.clampCss).toContain(" - ");
      expect(evaluatePreferredPx(step.clampCss, divergentConfig.minViewportPx)).toBeCloseTo(rawMinPx, 2);
      expect(evaluatePreferredPx(step.clampCss, divergentConfig.maxViewportPx)).toBeCloseTo(rawMaxPx, 2);
    }

    // Shrinking base when minBasePx > maxBasePx
    const swappedConfig: TypographyConfig = {
      ...DEFAULT_TYPOGRAPHY,
      minBasePx: 20,
      maxBasePx: 16,
      minRatio: 1.25,
      maxRatio: 1.2,
    };
    const swappedSteps = computeTypeScale(swappedConfig);
    for (const step of swappedSteps) {
      expect(step.minPx).toBeLessThanOrEqual(step.maxPx);
    }
    const swappedBase = swappedSteps.find((s) => s.name === "base")!;
    expect(swappedBase.clampCss).toContain(" - ");
    expect(evaluatePreferredPx(swappedBase.clampCss, swappedConfig.minViewportPx)).toBeCloseTo(20, 2);
    expect(evaluatePreferredPx(swappedBase.clampCss, swappedConfig.maxViewportPx)).toBeCloseTo(16, 2);
  });

  it("assesses line-length measure warnings at boundaries cleanly", () => {
    expect(assessMeasure(38).status).toBe("narrow");
    expect(assessMeasure(44).status).toBe("narrow");
    expect(assessMeasure(45).status).toBe("optimal");
    expect(assessMeasure(65).status).toBe("optimal");
    expect(assessMeasure(75).status).toBe("optimal");
    expect(assessMeasure(76).status).toBe("wide");
    expect(assessMeasure(82).status).toBe("wide");
  });

  it("rejects invalid typography parameters and non-increasing viewport bounds", () => {
    expect(() => computeTypeScale({ ...DEFAULT_TYPOGRAPHY, minBasePx: Number.NaN })).toThrow();
    expect(() => computeTypeScale({ ...DEFAULT_TYPOGRAPHY, maxBasePx: Number.POSITIVE_INFINITY })).toThrow();
    expect(() => computeTypeScale({ ...DEFAULT_TYPOGRAPHY, minRatio: 0 })).toThrow();
    expect(() => computeTypeScale({ ...DEFAULT_TYPOGRAPHY, maxRatio: -1.2 })).toThrow();
    expect(() => computeTypeScale({ ...DEFAULT_TYPOGRAPHY, minViewportPx: 0 })).toThrow();
    expect(() => computeTypeScale({ ...DEFAULT_TYPOGRAPHY, maxViewportPx: -320 })).toThrow();
    expect(() =>
      computeTypeScale({ ...DEFAULT_TYPOGRAPHY, minViewportPx: 800, maxViewportPx: 800 }),
    ).toThrow("maxViewportPx must be greater than minViewportPx");
    expect(() =>
      computeTypeScale({ ...DEFAULT_TYPOGRAPHY, minViewportPx: 1280, maxViewportPx: 375 }),
    ).toThrow("maxViewportPx must be greater than minViewportPx");

    expect(() => assessMeasure(Number.NaN)).toThrow();
    expect(() => assessMeasure(Number.NEGATIVE_INFINITY)).toThrow();
    expect(() => assessMeasure(0)).toThrow();
    expect(() => assessMeasure(-45)).toThrow();
  });

  it("defines valid TYPOGRAPHY_BOUNDS encompassing DEFAULT_TYPOGRAPHY", () => {
    for (const [key, bound] of Object.entries(TYPOGRAPHY_BOUNDS) as Array<
      [keyof typeof TYPOGRAPHY_BOUNDS, { min: number; max: number }]
    >) {
      expect(bound.min).toBeLessThan(bound.max);
      expect(DEFAULT_TYPOGRAPHY[key]).toBeGreaterThanOrEqual(bound.min);
      expect(DEFAULT_TYPOGRAPHY[key]).toBeLessThanOrEqual(bound.max);
    }
  });
});
