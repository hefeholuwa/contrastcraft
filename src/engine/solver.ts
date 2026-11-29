import { hexToRgb, oklchToHex, rgbToHex, rgbToOklch, type OklchColor } from "./color";
import { contrastRatio } from "./contrast";

/** Color slot adjusted by the OKLCH Smart Fix solver. */
export type AdjustableSide = "foreground" | "background";

/** Result returned by `solveSmartFix`. */
export interface SmartFixResult {
  hex: string;
  ratio: number;
  reachedTarget: boolean;
  lightnessDelta: number;
}

interface LightnessCandidate {
  hex: string;
  l: number;
  ratio: number;
}

const SEARCH_ITERATIONS = 28;

function measurePair(candidateHex: string, fixedHex: string, side: AdjustableSide): number {
  return side === "foreground"
    ? contrastRatio(candidateHex, fixedHex)
    : contrastRatio(fixedHex, candidateHex);
}

function searchDirection(
  baseOklch: OklchColor,
  fixedHex: string,
  side: AdjustableSide,
  targetRatio: number,
  darker: boolean,
  extremeRatio: number,
): LightnessCandidate | null {
  if (extremeRatio < targetRatio) {
    return null;
  }

  const extremeL = darker ? 0 : 1;
  let passing: LightnessCandidate = {
    hex: darker ? "#000000" : "#FFFFFF",
    l: extremeL,
    ratio: extremeRatio,
  };
  let failingL = baseOklch.l;

  for (let i = 0; i < SEARCH_ITERATIONS; i++) {
    const mid = (passing.l + failingL) / 2;
    const midHex = oklchToHex({ l: mid, c: baseOklch.c, h: baseOklch.h });
    const midRatio = measurePair(midHex, fixedHex, side);
    if (midRatio >= targetRatio) {
      passing = { hex: midHex, l: mid, ratio: midRatio };
    } else {
      failingL = mid;
    }
  }

  return passing;
}

/**
 * Adjusts OKLCH lightness on `side` (preserving chroma and hue up to sRGB gamut mapping)
 * to find the minimal perceptual shift that reaches `targetRatio`, or falls back to `#FFFFFF`/`#000000`.
 */
export function solveSmartFix(
  fgHex: string,
  bgHex: string,
  side: AdjustableSide,
  targetRatio: number,
): SmartFixResult {
  if (!Number.isFinite(targetRatio) || targetRatio < 1 || targetRatio > 21) {
    throw new Error("Target contrast ratio must be a finite number between 1 and 21");
  }

  const mutableHex = side === "foreground" ? fgHex : bgHex;
  const fixedHex = side === "foreground" ? bgHex : fgHex;
  const initialRatio = contrastRatio(fgHex, bgHex);
  const mutableRgb = hexToRgb(mutableHex);

  if (initialRatio >= targetRatio) {
    return {
      hex: rgbToHex(mutableRgb),
      ratio: initialRatio,
      reachedTarget: true,
      lightnessDelta: 0,
    };
  }

  const rawOklch = rgbToOklch(mutableRgb);
  const baseChroma = rawOklch.c < 1e-6 ? 0 : rawOklch.c;
  const baseOklch: OklchColor = {
    l: rawOklch.l,
    c: baseChroma,
    h: baseChroma === 0 ? 0 : rawOklch.h,
  };

  const blackRatio = measurePair("#000000", fixedHex, side);
  const whiteRatio = measurePair("#FFFFFF", fixedHex, side);

  const candidates = [
    searchDirection(baseOklch, fixedHex, side, targetRatio, true, blackRatio),
    searchDirection(baseOklch, fixedHex, side, targetRatio, false, whiteRatio),
  ].filter((candidate): candidate is LightnessCandidate => candidate !== null);

  if (candidates.length > 0) {
    const chosen = candidates.reduce((closest, current) =>
      Math.abs(current.l - baseOklch.l) < Math.abs(closest.l - baseOklch.l) ? current : closest,
    );
    return {
      hex: chosen.hex,
      ratio: chosen.ratio,
      reachedTarget: true,
      lightnessDelta: Math.abs(chosen.l - baseOklch.l),
    };
  }

  const useWhite = whiteRatio >= blackRatio;
  const fallbackHex = useWhite ? "#FFFFFF" : "#000000";
  const fallbackRatio = useWhite ? whiteRatio : blackRatio;
  const fallbackL = useWhite ? 1 : 0;

  return {
    hex: fallbackHex,
    ratio: fallbackRatio,
    // Both #000000 and #FFFFFF already failed targetRatio above.
    reachedTarget: false,
    lightnessDelta: Math.abs(fallbackL - baseOklch.l),
  };
}
