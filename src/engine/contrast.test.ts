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
    expect(apcaContrast("#000000", "#FFFFFF")).toBeCloseTo(106, 1);
    expect(apcaContrast("#FFFFFF", "#000000")).toBeCloseTo(-107.9, 1);
    expect(apcaContrast("#595959", "#FFFFFF")).toBeCloseTo(84.3, 1);

    const same = apcaContrast("#334455", "#334455");
    expect(same).toBe(0);

    expect(apcaContrast("#FCFCFC", "#FFFFFF")).toBe(0);
    expect(apcaContrast("#FFFFFF", "#FCFCFC")).toBe(0);

    const mid = apcaContrast("#767676", "#FFFFFF");
    expect(mid).toBeGreaterThan(60);
    expect(mid).toBeLessThan(85);
  });

  it("applies BLK_THRS soft black clamp (0.022) on dark colors", () => {
    // #000000 and #111111 lie well below BLK_THRS (0.022); soft clamp lifts Y
    // (without soft clamp, #111111 on #FFFFFF would score 108.5 instead of 105.4).
    expect(apcaContrast("#111111", "#FFFFFF")).toBeCloseTo(105.4, 1);
    // #333333 (raw Y ~0.0210) sits just below BLK_THRS, while #343434 (raw Y ~0.02201) sits just above.
    expect(apcaContrast("#333333", "#FFFFFF")).toBeCloseTo(98.7, 1);
    expect(apcaContrast("#333333", "#000000")).toBe(0);
    expect(apcaContrast("#FFFFFF", "#333333")).toBeCloseTo(-102.0, 1);
    expect(apcaContrast("#343434", "#FFFFFF")).toBeCloseTo(98.4, 1);
    expect(apcaContrast("#FFFFFF", "#343434")).toBeCloseTo(-101.8, 1);
  });

  it("distinguishes DELTA_Y_MIN (0.0005) short-circuit from LO_CLIP (0.1) boundary", () => {
    // #0C0C0C on #000000 has |bgY - txtY| ~0.000463 < DELTA_Y_MIN (0.0005).
    expect(apcaContrast("#0C0C0C", "#000000")).toBe(0);
    expect(apcaContrast("#FFFFFF", "#FFFFFF")).toBe(0);

    // #EFEFEF on #FFFFFF exceeds DELTA_Y_MIN (dY ~0.144) but sapc ~0.0967 < LO_CLIP (0.1).
    expect(apcaContrast("#EFEFEF", "#FFFFFF")).toBe(0);
    // #EEEEEE on #FFFFFF has sapc ~0.1027 >= LO_CLIP (0.1) and exits the clip zone.
    expect(apcaContrast("#EEEEEE", "#FFFFFF")).toBeCloseTo(7.6, 1);

    // Reverse polarity LO_CLIP boundary: #3C3C3C (sapc ~-0.0982) clips vs #3D3D3D (sapc ~-0.1015).
    expect(apcaContrast("#3C3C3C", "#000000")).toBe(0);
    expect(apcaContrast("#3D3D3D", "#000000")).toBeCloseTo(-7.5, 1);
  });

  it("accepts lowercase and shorthand hex and throws on malformed hex inputs", () => {
    expect(contrastRatio("#aabbcc", "#fff")).toBeCloseTo(
      contrastRatio("#AABBCC", "#FFFFFF"),
      6,
    );
    expect(apcaContrast("#fff", "#000")).toBeCloseTo(-107.9, 1);
    expect(evaluateContrast("#aabbcc", "#fff")).toEqual(
      evaluateContrast("#AABBCC", "#FFFFFF"),
    );

    for (const bad of ["", "#GGGGGG", "#12345678", "#12345"]) {
      expect(() => contrastRatio(bad, "#FFFFFF")).toThrow(Error);
      expect(() => apcaContrast("#FFFFFF", bad)).toThrow(Error);
      expect(() => evaluateContrast(bad, "#FFFFFF")).toThrow(Error);
    }
  });

  it("clamps out-of-range channels and throws on non-finite RGB in relativeLuminance", () => {
    expect(relativeLuminance({ r: -10, g: -50, b: -1 })).toBe(0);
    expect(relativeLuminance({ r: 300, g: 260, b: 999 })).toBe(1);
    expect(() => relativeLuminance({ r: Number.NaN, g: 0, b: 0 })).toThrow(Error);
    expect(() => relativeLuminance({ r: 0, g: Number.POSITIVE_INFINITY, b: 0 })).toThrow(Error);
    expect(() => relativeLuminance({ r: 0, g: 0, b: Number.NEGATIVE_INFINITY })).toThrow(Error);
  });
});
