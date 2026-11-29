/** 8-bit sRGB color with integer channels in [0, 255]. */
export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

/** Perceptual OKLCH color with lightness in [0, 1], chroma >= 0, and hue in [0, 360). */
export interface OklchColor {
  l: number;
  c: number;
  h: number;
}

/** Canonical opaque color representation across Hex, sRGB, and OKLCH. */
export interface ParsedColor {
  hex: string;
  rgb: RgbColor;
  oklch: OklchColor;
}

/** Discriminated result returned by `parseColor`. */
export type ColorParseResult =
  | { ok: true; value: ParsedColor }
  | { ok: false; error: string };

const ALPHA_HEX_RE = /^#(?:[0-9a-f]{4}|[0-9a-f]{8})$/i;
const OPAQUE_HEX_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const HEX_RGB_RE = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const RGB_CHANNELS_RE =
  /^(\d{1,3}(?:\.\d+)?)\s*(?:,|\s)\s*(\d{1,3}(?:\.\d+)?)\s*(?:,|\s)\s*(\d{1,3}(?:\.\d+)?)$/;
const HSL_RE =
  /^hsl\(\s*(-?\d+(?:\.\d+)?)(?:deg)?\s*(?:,|\s)\s*(\d+(?:\.\d+)?)%\s*(?:,|\s)\s*(\d+(?:\.\d+)?)%\s*\)$/i;
const OKLCH_RE =
  /^oklch\(\s*(-?\d+(?:\.\d+)?)(%?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)(?:deg)?\s*\)$/i;

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function normalizeHue(h: number): number {
  return ((h % 360) + 360) % 360;
}

/** Converts an 8-bit sRGB channel in [0, 255] to linearized [0, 1] sRGB. */
export function srgbChannelToLinear(channel255: number): number {
  if (!Number.isFinite(channel255)) {
    throw new Error(`Invalid sRGB channel value: ${channel255}. Expected a finite number.`);
  }
  const c = Math.min(255, Math.max(0, channel255)) / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** Converts a linearized [0, 1] sRGB channel value to gamma-encoded [0, 1] sRGB. */
export function linearChannelToSrgb01(linear: number): number {
  if (linear <= 0.0031308) {
    return 12.92 * linear;
  }
  return 1.055 * Math.pow(linear, 1 / 2.4) - 0.055;
}

/** Converts a linearized sRGB channel (clamped to [0, 1]) to an 8-bit [0, 255] channel. */
export function linearToSrgb255(linear: number): number {
  if (!Number.isFinite(linear)) {
    throw new Error(`Invalid linear sRGB value: ${linear}. Expected a finite number.`);
  }
  return clampByte(linearChannelToSrgb01(Math.max(0, Math.min(1, linear))) * 255);
}

/** Formats an sRGB color as an uppercase `#RRGGBB` string. */
export function rgbToHex(rgb: RgbColor): string {
  const toHex = (n: number) => clampByte(n).toString(16).padStart(2, "0").toUpperCase();
  return `#${toHex(rgb.r)}${toHex(rgb.g)}${toHex(rgb.b)}`;
}

/** Converts a 3-digit or 6-digit hex string (with or without `#`) to 8-bit sRGB. */
export function hexToRgb(hex: string): RgbColor {
  const match = hex.trim().match(HEX_RGB_RE);
  if (!match) {
    throw new Error(`Invalid hex color: "${hex}". Expected #RGB or #RRGGBB.`);
  }
  const clean = match[1];
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0] + clean[0], 16),
      g: parseInt(clean[1] + clean[1], 16),
      b: parseInt(clean[2] + clean[2], 16),
    };
  }
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

/** Converts 8-bit sRGB to OKLCH using Bjorn Ottosson's Oklab matrices. */
export function rgbToOklch(rgb: RgbColor): OklchColor {
  const r = srgbChannelToLinear(rgb.r);
  const g = srgbChannelToLinear(rgb.g);
  const b = srgbChannelToLinear(rgb.b);

  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const okL = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const okA = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const okB = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const rawC = Math.hypot(okA, okB);
  const isAchromatic = rawC < 1e-6;
  // Zero out chroma and hue on achromatic colors so floating-point residuals do not tilt neutral grays.
  return {
    l: Math.max(0, Math.min(1, okL)),
    c: isAchromatic ? 0 : rawC,
    h: isAchromatic ? 0 : normalizeHue((Math.atan2(okB, okA) * 180) / Math.PI),
  };
}

function oklchToLinearSrgb(oklch: OklchColor): { r: number; g: number; b: number } {
  const rad = (oklch.h * Math.PI) / 180;
  const okA = oklch.c * Math.cos(rad);
  const okB = oklch.c * Math.sin(rad);

  const l_ = oklch.l + 0.3963377774 * okA + 0.2158037573 * okB;
  const m_ = oklch.l - 0.1055613458 * okA - 0.0638541728 * okB;
  const s_ = oklch.l - 0.0894841775 * okA - 1.291485548 * okB;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  return {
    r: +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  };
}

function isInLinearSrgbGamut(c: { r: number; g: number; b: number }): boolean {
  const eps = 1e-6;
  return (
    c.r >= -eps &&
    c.r <= 1 + eps &&
    c.g >= -eps &&
    c.g <= 1 + eps &&
    c.b >= -eps &&
    c.b <= 1 + eps
  );
}

/**
 * Converts OKLCH to 8-bit sRGB, binary-searching chroma toward 0 when out of gamut
 * so lightness and hue remain faithful instead of clipping RGB channels independently.
 */
export function oklchToRgb(oklch: OklchColor): RgbColor {
  const clampedL = Math.max(0, Math.min(1, oklch.l));
  const clampedC = Math.max(0, oklch.c);
  const normH = normalizeHue(oklch.h);

  if (clampedL <= 0) return { r: 0, g: 0, b: 0 };
  if (clampedL >= 1) return { r: 255, g: 255, b: 255 };

  let candidate = oklchToLinearSrgb({ l: clampedL, c: clampedC, h: normH });
  if (!isInLinearSrgbGamut(candidate)) {
    let low = 0;
    let high = clampedC;
    for (let i = 0; i < 24; i++) {
      const mid = (low + high) / 2;
      const test = oklchToLinearSrgb({ l: clampedL, c: mid, h: normH });
      if (isInLinearSrgbGamut(test)) {
        low = mid;
        candidate = test;
      } else {
        high = mid;
      }
    }
    candidate = oklchToLinearSrgb({ l: clampedL, c: low, h: normH });
  }

  return {
    r: linearToSrgb255(candidate.r),
    g: linearToSrgb255(candidate.g),
    b: linearToSrgb255(candidate.b),
  };
}

/** Converts an OKLCH color (with gamut mapping) to `#RRGGBB`. */
export function oklchToHex(oklch: OklchColor): string {
  return rgbToHex(oklchToRgb(oklch));
}

function hslToRgb(h: number, sPct: number, lPct: number): RgbColor {
  const s = sPct / 100;
  const l = lPct / 100;
  const hue = normalizeHue(h);
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hue < 60) [r1, g1, b1] = [c, x, 0];
  else if (hue < 120) [r1, g1, b1] = [x, c, 0];
  else if (hue < 180) [r1, g1, b1] = [0, c, x];
  else if (hue < 240) [r1, g1, b1] = [0, x, c];
  else if (hue < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];

  return {
    r: clampByte((r1 + m) * 255),
    g: clampByte((g1 + m) * 255),
    b: clampByte((b1 + m) * 255),
  };
}

function buildParsedResult(rgb: RgbColor): ColorParseResult {
  return {
    ok: true,
    value: { hex: rgbToHex(rgb), rgb, oklch: rgbToOklch(rgb) },
  };
}

function parseRgbInput(input: string): ColorParseResult | null {
  const inner = /^rgb\(/i.test(input)
    ? input.endsWith(")")
      ? input.slice(4, -1).trim()
      : null
    : input;
  if (inner === null) return null;

  const match = inner.match(RGB_CHANNELS_RE);
  if (!match) return null;

  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  if (r > 255 || g > 255 || b > 255) {
    return { ok: false, error: "RGB channels must be between 0 and 255." };
  }
  return buildParsedResult({ r: clampByte(r), g: clampByte(g), b: clampByte(b) });
}

function parseHslInput(input: string): ColorParseResult | null {
  const match = input.match(HSL_RE);
  if (!match) return null;

  const h = Number(match[1]);
  const s = Number(match[2]);
  const l = Number(match[3]);
  if (s > 100 || l > 100) {
    return { ok: false, error: "HSL saturation and lightness must be between 0% and 100%." };
  }
  return buildParsedResult(hslToRgb(h, s, l));
}

function parseOklchInput(input: string): ColorParseResult | null {
  const match = input.match(OKLCH_RE);
  if (!match) return null;

  const rawL = Number(match[1]);
  const l = match[2] === "%" ? rawL / 100 : rawL;
  const c = Number(match[3]);
  const h = Number(match[4]);
  if (l < 0 || l > 1) {
    return { ok: false, error: "OKLCH lightness must be between 0 and 1 (or 0% to 100%)." };
  }
  if (c < 0 || c > 0.5) {
    return { ok: false, error: "OKLCH chroma must be between 0 and 0.5." };
  }
  return buildParsedResult(oklchToRgb({ l, c, h: normalizeHue(h) }));
}

/**
 * Parses an opaque color string in Hex (`#RGB`/`#RRGGBB`), RGB (`rgb(...)` or `r g b`),
 * HSL (`hsl(...)`), or OKLCH (`oklch(...)`) format, rejecting alpha transparency.
 */
export function parseColor(raw: string): ColorParseResult {
  const input = raw.trim();
  if (!input) {
    return { ok: false, error: "Enter a Hex, RGB, HSL, or OKLCH color." };
  }

  if (ALPHA_HEX_RE.test(input)) {
    return {
      ok: false,
      error: "Alpha transparency is not supported; use an opaque #RGB or #RRGGBB color.",
    };
  }

  if (OPAQUE_HEX_RE.test(input)) {
    return buildParsedResult(hexToRgb(input));
  }

  if (/^rgba\(/i.test(input) || /^hsla\(/i.test(input) || /\//.test(input)) {
    return {
      ok: false,
      error: "Alpha transparency is not supported; use an opaque color.",
    };
  }

  return (
    parseRgbInput(input) ??
    parseHslInput(input) ??
    parseOklchInput(input) ?? {
      ok: false,
      error:
        "Invalid color format. Try #1D4ED8, rgb(29, 78, 216), hsl(224, 76%, 48%), or oklch(0.51 0.19 264).",
    }
  );
}

/** Formats an sRGB color as `rgb(r, g, b)`. */
export function formatRgb(rgb: RgbColor): string {
  return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
}

/** Formats an OKLCH color as `oklch(L C H)` with rounded display precision. */
export function formatOklch(oklch: OklchColor): string {
  return `oklch(${oklch.l.toFixed(3)} ${oklch.c.toFixed(3)} ${oklch.h.toFixed(1)})`;
}
