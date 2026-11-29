import { hexToRgb, type RgbColor } from "./color";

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

function linearizeSrgbChannel(channel255: number): number {
  const c = channel255 / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** Computes WCAG 2.2 relative luminance in [0, 1] for an 8-bit sRGB color. */
export function relativeLuminance(rgb: RgbColor): number {
  return (
    0.2126 * linearizeSrgbChannel(rgb.r) +
    0.7152 * linearizeSrgbChannel(rgb.g) +
    0.0722 * linearizeSrgbChannel(rgb.b)
  );
}

/** Computes the symmetric WCAG 2.2 contrast ratio in [1, 21] for two hex colors. */
export function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(hexToRgb(fgHex));
  const l2 = relativeLuminance(hexToRgb(bgHex));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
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
  const r = Math.pow(rgb.r / 255, APCA_TRC);
  const g = Math.pow(rgb.g / 255, APCA_TRC);
  const b = Math.pow(rgb.b / 255, APCA_TRC);
  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
  // Soft black clamp lifts near-black luminance to model flare in dark-mode perception.
  return y > BLK_THRS ? y : y + Math.pow(BLK_THRS - y, BLK_CLMP);
}

/**
 * Computes signed APCA-W3 Lc contrast where positive indicates dark text on light
 * background and negative indicates light text on dark background.
 */
export function apcaContrast(fgHex: string, bgHex: string): number {
  const txtY = apcaLuminance(hexToRgb(fgHex));
  const bgY = apcaLuminance(hexToRgb(bgHex));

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

/** Evaluates WCAG 2.2 ratio/tier thresholds alongside APCA Lc for a foreground/background pair. */
export function evaluateContrast(fgHex: string, bgHex: string): ContrastMetrics {
  const ratio = contrastRatio(fgHex, bgHex);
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
    apcaLc: apcaContrast(fgHex, bgHex),
  };
}
