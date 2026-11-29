import { describe, expect, it } from "vitest";
import {
  formatOklch,
  formatRgb,
  hexToRgb,
  oklchToHex,
  oklchToRgb,
  parseColor,
  rgbToHex,
  rgbToOklch,
  srgbChannelToLinear,
} from "./color";

describe("color parsing and conversion", () => {
  it("parses 3-digit and 6-digit hex codes and normalizes uppercase", () => {
    const short = parseColor("#0af");
    expect(short.ok).toBe(true);
    if (short.ok) {
      expect(short.value.hex).toBe("#00AAFF");
      expect(short.value.rgb).toEqual({ r: 0, g: 170, b: 255 });
    }

    const full = parseColor("  #1d4ed8 ");
    expect(full.ok).toBe(true);
    if (full.ok) {
      expect(full.value.hex).toBe("#1D4ED8");
      expect(full.value.rgb).toEqual({ r: 29, g: 78, b: 216 });
    }
  });

  it("rejects alpha hex and semi-transparent rgba with a clear error", () => {
    const hex4 = parseColor("#1238");
    expect(hex4.ok).toBe(false);
    if (!hex4.ok) {
      expect(hex4.error.toLowerCase()).toContain("alpha");
    }

    const hex8 = parseColor("#11223380");
    expect(hex8.ok).toBe(false);
    if (!hex8.ok) {
      expect(hex8.error.toLowerCase()).toContain("alpha");
    }

    const rgba = parseColor("rgba(10, 20, 30, 0.5)");
    expect(rgba.ok).toBe(false);
    if (!rgba.ok) {
      expect(rgba.error.toLowerCase()).toContain("alpha");
    }

    const slashAlpha = parseColor("rgb(10 20 30 / 0.5)");
    expect(slashAlpha.ok).toBe(false);
    if (!slashAlpha.ok) {
      expect(slashAlpha.error.toLowerCase()).toContain("alpha");
    }
  });

  it("parses rgb(), space-separated rgb, hsl(), and oklch() inputs", () => {
    const rgb = parseColor("rgb(255, 128, 0)");
    expect(rgb.ok).toBe(true);
    if (rgb.ok) expect(rgb.value.hex).toBe("#FF8000");

    const spaceRgb = parseColor("255 128 0");
    expect(spaceRgb.ok).toBe(true);
    if (spaceRgb.ok) expect(spaceRgb.value.hex).toBe("#FF8000");

    const modernRgb = parseColor("rgb(255 128 0)");
    expect(modernRgb.ok).toBe(true);
    if (modernRgb.ok) expect(modernRgb.value.hex).toBe("#FF8000");

    const hsl = parseColor("hsl(120, 100%, 50%)");
    expect(hsl.ok).toBe(true);
    if (hsl.ok) expect(hsl.value.hex).toBe("#00FF00");

    const oklch = parseColor("oklch(0.62 0.21 260)");
    expect(oklch.ok).toBe(true);
    if (oklch.ok) {
      expect(oklch.value.hex).toMatch(/^#[0-9A-F]{6}$/);
    }

    const oklchPct = parseColor("oklch(62% 0.21 260deg)");
    expect(oklchPct.ok).toBe(true);
    if (oklchPct.ok && oklch.ok) {
      expect(oklchPct.value.hex).toBe(oklch.value.hex);
    }
  });

  it("returns validation errors for malformed or out-of-range inputs", () => {
    expect(parseColor("   ").ok).toBe(false);
    expect(parseColor("not-a-color").ok).toBe(false);
    expect(parseColor("rgb(300, 0, 0)").ok).toBe(false);
    expect(parseColor("rgb(10, 20, 30").ok).toBe(false);
    expect(parseColor("10 20 30)").ok).toBe(false);
    expect(parseColor("hsl(0, 150%, 50%)").ok).toBe(false);
    expect(parseColor("oklch(1.2 0.2 260)").ok).toBe(false);
    expect(parseColor("oklch(0.5 0.6 260)").ok).toBe(false);
    expect(parseColor("#12345").ok).toBe(false);
  });

  it("preserves colors across sRGB -> OKLCH -> sRGB round-trip", () => {
    const samples = ["#000000", "#FFFFFF", "#1D4ED8", "#15803D", "#B91C1C", "#FAF8F5"];
    for (const hex of samples) {
      const rgb = hexToRgb(hex);
      const oklch = rgbToOklch(rgb);
      const back = oklchToHex(oklch);
      const backRgb = hexToRgb(back);
      expect(Math.abs(backRgb.r - rgb.r)).toBeLessThanOrEqual(1);
      expect(Math.abs(backRgb.g - rgb.g)).toBeLessThanOrEqual(1);
      expect(Math.abs(backRgb.b - rgb.b)).toBeLessThanOrEqual(1);
    }
  });

  it("gamut-maps out-of-gamut OKLCH colors back into valid sRGB channels", () => {
    const vivid = oklchToRgb({ l: 0.7, c: 0.4, h: 145 });
    expect(vivid.r).toBeGreaterThanOrEqual(0);
    expect(vivid.r).toBeLessThanOrEqual(255);
    expect(vivid.g).toBeGreaterThanOrEqual(0);
    expect(vivid.g).toBeLessThanOrEqual(255);
    expect(vivid.b).toBeGreaterThanOrEqual(0);
    expect(vivid.b).toBeLessThanOrEqual(255);

    expect(oklchToRgb({ l: 0, c: 0.3, h: 120 })).toEqual({ r: 0, g: 0, b: 0 });
    expect(oklchToRgb({ l: 1, c: 0.3, h: 120 })).toEqual({ r: 255, g: 255, b: 255 });
  });

  it("formats RGB and OKLCH display strings cleanly", () => {
    expect(formatRgb({ r: 29, g: 78, b: 216 })).toBe("rgb(29, 78, 216)");
    expect(formatOklch({ l: 0.51234, c: 0.19421, h: 263.72 })).toBe("oklch(0.512 0.194 263.7)");
    expect(rgbToHex({ r: 0, g: 15, b: 255 })).toBe("#000FFF");
  });

  it("parses valid 3/6-digit hex (with or without #) and throws on malformed hex in hexToRgb", () => {
    expect(hexToRgb("#000")).toEqual({ r: 0, g: 0, b: 0 });
    expect(hexToRgb("#fff")).toEqual({ r: 255, g: 255, b: 255 });
    expect(hexToRgb("0af")).toEqual({ r: 0, g: 170, b: 255 });
    expect(hexToRgb("  #aabbcc  ")).toEqual({ r: 170, g: 187, b: 204 });
    expect(hexToRgb("1D4ED8")).toEqual({ r: 29, g: 78, b: 216 });

    for (const invalid of [
      "",
      "   ",
      "#",
      "#12",
      "#1234",
      "#12345",
      "#12345678",
      "#123G56",
      "#GGGGGG",
      "##000",
    ]) {
      expect(() => hexToRgb(invalid)).toThrow(Error);
    }
  });

  it("linearizes sRGB channels with [0, 255] clamping and finite validation", () => {
    expect(srgbChannelToLinear(0)).toBe(0);
    expect(srgbChannelToLinear(255)).toBe(1);
    expect(srgbChannelToLinear(10)).toBeCloseTo(10 / 255 / 12.92, 6);
    expect(srgbChannelToLinear(-20)).toBe(0);
    expect(srgbChannelToLinear(300)).toBe(1);
    expect(() => srgbChannelToLinear(Number.NaN)).toThrow(Error);
    expect(() => srgbChannelToLinear(Number.POSITIVE_INFINITY)).toThrow(Error);
    expect(() => srgbChannelToLinear(Number.NEGATIVE_INFINITY)).toThrow(Error);
  });
});
