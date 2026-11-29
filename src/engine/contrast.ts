import { hexToRgb, srgbChannelToLinear, type RgbColor } from "./color";

/** WCAG 2.2 conformance tier for a foreground/background color pair. */
export type WcagLevel = "AAA" | "AA" | "AA-Large" | "Fail";

/** Combined WCAG 2.2 and APCA contrast evaluation for a color pair. */
export interface ContrastMetrics {
  ratio: number;
  wcagLevel: WcagLevel;
  passesAA: boolean;
  passesAALarge: boolean;
  passesAAA: boolean;
  apcaLc: number;
}

function clampFiniteChannel(value: number, channel: "r" | "g" | "b"): number {
  if (!Number.isFinite(value)) {
    throw new Error(`Invalid RGB ${channel} channel: ${value}. Expected a finite number.`);
  }
  return Math.min(255, Math.max(0, value));
}

function clampFiniteRgb(rgb: RgbColor): RgbColor {
  return {
    r: clampFiniteChannel(rgb.r, "r"),
    g: clampFiniteChannel(rgb.g, "g"),
    b: clampFiniteChannel(rgb.b, "b"),
  };
}

/** Computes WCAG 2.2 relative luminance in [0, 1] for an 8-bit sRGB color. */
export function relativeLuminance(rgb: RgbColor): number {
  const { r, g, b } = clampFiniteRgb(rgb);
  return (
    0.2126 * srgbChannelToLinear(r) +
    0.7152 * srgbChannelToLinear(g) +
    0.0722 * srgbChannelToLinear(b)
  );
}

function contrastRatioFromRgb(fg: RgbColor, bg: RgbColor): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Computes the symmetric WCAG 2.2 contrast ratio in [1, 21] for two hex colors. */
export function contrastRatio(fgHex: string, bgHex: string): number {
  return contrastRatioFromRgb(hexToRgb(fgHex), hexToRgb(bgHex));
}

// APCA-W3 0.0.98G-4g perceptual contrast constants
const APCA_TRC = 2.4;
const BLK_THRS = 0.022;
const BLK_CLMP = 1.414;
const DELTA_Y_MIN = 0.0005;
const NORM_BG = 0.56;
const NORM_TXT = 0.57;
const REV_BG = 0.65;
const REV_TXT = 0.62;
const SCALE_BOW = 1.14;
const SCALE_WOB = 1.14;
const LO_BOW_OFFSET = 0.027;
const LO_WOB_OFFSET = 0.027;
const LO_CLIP = 0.1;

function apcaLuminance(rgb: RgbColor): number {
  const { r: r255, g: g255, b: b255 } = clampFiniteRgb(rgb);
  const r = Math.pow(r255 / 255, APCA_TRC);
  const g = Math.pow(g255 / 255, APCA_TRC);
  const b = Math.pow(b255 / 255, APCA_TRC);
  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
  // Soft black clamp lifts near-black luminance to model flare in dark-mode perception.
  return y > BLK_THRS ? y : y + Math.pow(BLK_THRS - y, BLK_CLMP);
}

function apcaContrastFromRgb(fg: RgbColor, bg: RgbColor): number {
  const txtY = apcaLuminance(fg);
  const bgY = apcaLuminance(bg);

  if (Math.abs(bgY - txtY) < DELTA_Y_MIN) {
    return 0;
  }

  let outputContrast = 0;
  if (bgY > txtY) {
    const sapc = (Math.pow(bgY, NORM_BG) - Math.pow(txtY, NORM_TXT)) * SCALE_BOW;
    outputContrast = sapc < LO_CLIP ? 0 : sapc - LO_BOW_OFFSET;
  } else {
    const sapc = (Math.pow(bgY, REV_BG) - Math.pow(txtY, REV_TXT)) * SCALE_WOB;
    outputContrast = sapc > -LO_CLIP ? 0 : sapc + LO_WOB_OFFSET;
  }

  return Number((outputContrast * 100).toFixed(1));
}

/**
 * Computes signed APCA-W3 Lc contrast where positive indicates dark text on light
 * background and negative indicates light text on dark background.
 */
export function apcaContrast(fgHex: string, bgHex: string): number {
  return apcaContrastFromRgb(hexToRgb(fgHex), hexToRgb(bgHex));
}

/** Evaluates WCAG 2.2 ratio/tier thresholds alongside APCA Lc for a foreground/background pair. */
export function evaluateContrast(fgHex: string, bgHex: string): ContrastMetrics {
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  const ratio = contrastRatioFromRgb(fg, bg);
  const passesAAA = ratio >= 7.0;
  const passesAA = ratio >= 4.5;
  const passesAALarge = ratio >= 3.0;

  let wcagLevel: WcagLevel = "Fail";
  if (passesAAA) wcagLevel = "AAA";
  else if (passesAA) wcagLevel = "AA";
  else if (passesAALarge) wcagLevel = "AA-Large";

  return {
    ratio,
    wcagLevel,
    passesAA,
    passesAALarge,
    passesAAA,
    apcaLc: apcaContrastFromRgb(fg, bg),
  };
}
