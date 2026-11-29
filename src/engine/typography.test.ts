import { describe, expect, it } from "vitest";
import { assessMeasure, computeTypeScale, DEFAULT_TYPOGRAPHY } from "./typography";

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

    const xl = steps.find((s) => s.name === "xl")!;
    expect(xl.minPx).toBeCloseTo(16 * 1.2 * 1.2, 2);
    expect(xl.maxPx).toBeCloseTo(18 * 1.25 * 1.25, 2);
  });

  it("handles flat scales and inverted raw bounds without emitting -0", () => {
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

    // Ensure minPx <= maxPx even if minBasePx > maxBasePx
    const swappedSteps = computeTypeScale({
      ...DEFAULT_TYPOGRAPHY,
      minBasePx: 20,
      maxBasePx: 16,
      minRatio: 1.25,
      maxRatio: 1.2,
    });
    for (const step of swappedSteps) {
      expect(step.minPx).toBeLessThanOrEqual(step.maxPx);
    }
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

  it("rejects non-finite or non-positive typography parameters", () => {
    expect(() => computeTypeScale({ ...DEFAULT_TYPOGRAPHY, minBasePx: Number.NaN })).toThrow();
    expect(() => computeTypeScale({ ...DEFAULT_TYPOGRAPHY, maxBasePx: Number.POSITIVE_INFINITY })).toThrow();
    expect(() => computeTypeScale({ ...DEFAULT_TYPOGRAPHY, minRatio: 0 })).toThrow();
    expect(() => computeTypeScale({ ...DEFAULT_TYPOGRAPHY, maxRatio: -1.2 })).toThrow();
    expect(() => computeTypeScale({ ...DEFAULT_TYPOGRAPHY, minViewportPx: 0 })).toThrow();
    expect(() => computeTypeScale({ ...DEFAULT_TYPOGRAPHY, maxViewportPx: -320 })).toThrow();

    expect(() => assessMeasure(Number.NaN)).toThrow();
    expect(() => assessMeasure(Number.NEGATIVE_INFINITY)).toThrow();
    expect(() => assessMeasure(0)).toThrow();
    expect(() => assessMeasure(-45)).toThrow();
  });
});
