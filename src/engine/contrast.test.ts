import { describe, expect, it } from "vitest";
import { apcaContrast, contrastRatio, evaluateContrast, relativeLuminance } from "./contrast";

describe("WCAG 2.2 and APCA contrast", () => {
  it("computes relative luminance for black, white, and linear-segment dark tones", () => {
    expect(relativeLuminance({ r: 0, g: 0, b: 0 })).toBe(0);
    expect(relativeLuminance({ r: 255, g: 255, b: 255 })).toBe(1);
    // Channel 10/255 = 0.039215... lies below the 0.04045 sRGB linear cutoff.
    expect(relativeLuminance({ r: 10, g: 10, b: 10 })).toBeCloseTo(10 / 255 / 12.92, 6);
  });

  it("matches WCAG 2.2 boundary reference ratios and order symmetry", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#000", "#fff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#1D4ED8", "#1D4ED8")).toBeCloseTo(1, 5);
    expect(contrastRatio("#767676", "#FFFFFF")).toBeCloseTo(4.5422, 3);
    expect(contrastRatio("#FFFFFF", "#767676")).toBeCloseTo(4.5422, 3);
    expect(contrastRatio("#777777", "#FFFFFF")).toBeCloseTo(4.4781, 3);
  });

  it("classifies AA, AA-Large, AAA, and Fail levels", () => {
    const aaa = evaluateContrast("#18181B", "#FAF8F5");
    expect(aaa.wcagLevel).toBe("AAA");
    expect(aaa.passesAAA).toBe(true);
    expect(aaa.passesAA).toBe(true);
    expect(aaa.passesAALarge).toBe(true);
    expect(aaa.ratio).toBeGreaterThanOrEqual(7);
    expect(aaa.apcaLc).toBeGreaterThan(90);

    const aa = evaluateContrast("#767676", "#FFFFFF");
    expect(aa.wcagLevel).toBe("AA");
    expect(aa.passesAA).toBe(true);
    expect(aa.passesAAA).toBe(false);
    expect(aa.passesAALarge).toBe(true);

    const largeOnly = evaluateContrast("#8E8E98", "#FAF8F5");
    expect(largeOnly.wcagLevel).toBe("AA-Large");
    expect(largeOnly.passesAALarge).toBe(true);
    expect(largeOnly.passesAA).toBe(false);
    expect(largeOnly.passesAAA).toBe(false);

    const fail = evaluateContrast("#CCCCCC", "#FFFFFF");
    expect(fail.wcagLevel).toBe("Fail");
    expect(fail.passesAALarge).toBe(false);
    expect(fail.passesAA).toBe(false);
    expect(fail.passesAAA).toBe(false);
  });

  it("computes signed APCA Lc values with correct polarity and low-contrast clip", () => {
    const blackOnWhite = apcaContrast("#000000", "#FFFFFF");
    const whiteOnBlack = apcaContrast("#FFFFFF", "#000000");
    expect(blackOnWhite).toBeGreaterThan(100);
    expect(whiteOnBlack).toBeLessThan(-100);

    const same = apcaContrast("#334455", "#334455");
    expect(same).toBe(0);

    expect(apcaContrast("#FCFCFC", "#FFFFFF")).toBe(0);
    expect(apcaContrast("#FFFFFF", "#FCFCFC")).toBe(0);

    const mid = apcaContrast("#767676", "#FFFFFF");
    expect(mid).toBeGreaterThan(60);
    expect(mid).toBeLessThan(85);
  });
});
