/** Fluid modular type scale configuration and prose measure settings. */
export interface TypographyConfig {
  minBasePx: number;
  maxBasePx: number;
  minRatio: number;
  maxRatio: number;
  minViewportPx: number;
  maxViewportPx: number;
  measureCh: number;
}

/** Allowed UI and URL-state bounds for typography parameters. */
export const TYPOGRAPHY_BOUNDS = {
  minBasePx: { min: 14, max: 20 },
  maxBasePx: { min: 16, max: 24 },
  minRatio: { min: 1.125, max: 1.333 },
  maxRatio: { min: 1.2, max: 1.5 },
  minViewportPx: { min: 320, max: 480 },
  maxViewportPx: { min: 1024, max: 1600 },
  measureCh: { min: 40, max: 90 },
} as const;

/** Default typography configuration used on workspace reset. */
export const DEFAULT_TYPOGRAPHY: TypographyConfig = {
  minBasePx: 16,
  maxBasePx: 18,
  minRatio: 1.2,
  maxRatio: 1.25,
  minViewportPx: 375,
  maxViewportPx: 1280,
  measureCh: 65,
};

/** Single computed step in the fluid modular type scale. */
export interface TypeStep {
  name: "xs" | "sm" | "base" | "lg" | "xl" | "2xl" | "3xl";
  exponent: number;
  /** Ordered `clamp()` lower pixel bound (`Math.min(rawMinPx, rawMaxPx)`), rounded to 2 decimal places. */
  minPx: number;
  /** Ordered `clamp()` upper pixel bound (`Math.max(rawMinPx, rawMaxPx)`), rounded to 2 decimal places. */
  maxPx: number;
  clampCss: string;
}

const STEPS: ReadonlyArray<{ name: TypeStep["name"]; exponent: number }> = [
  { name: "xs", exponent: -2 },
  { name: "sm", exponent: -1 },
  { name: "base", exponent: 0 },
  { name: "lg", exponent: 1 },
  { name: "xl", exponent: 2 },
  { name: "2xl", exponent: 3 },
  { name: "3xl", exponent: 4 },
];

function assertPositiveFinite(value: number, label: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`Invalid ${label}: ${value}. Expected a finite number greater than 0.`);
  }
}

function round4(n: number): number {
  const rounded = Number(n.toFixed(4));
  return rounded === 0 ? 0 : rounded;
}

/** Computes all 7 fluid modular type scale steps with CSS `clamp()` expressions. */
export function computeTypeScale(config: TypographyConfig): TypeStep[] {
  assertPositiveFinite(config.minBasePx, "minBasePx");
  assertPositiveFinite(config.maxBasePx, "maxBasePx");
  assertPositiveFinite(config.minRatio, "minRatio");
  assertPositiveFinite(config.maxRatio, "maxRatio");
  assertPositiveFinite(config.minViewportPx, "minViewportPx");
  assertPositiveFinite(config.maxViewportPx, "maxViewportPx");

  if (config.maxViewportPx <= config.minViewportPx) {
    throw new Error("maxViewportPx must be greater than minViewportPx");
  }

  const viewportSpan = config.maxViewportPx - config.minViewportPx;

  return STEPS.map(({ name, exponent }) => {
    const rawMinPx = config.minBasePx * Math.pow(config.minRatio, exponent);
    const rawMaxPx = config.maxBasePx * Math.pow(config.maxRatio, exponent);
    const minPx = Math.min(rawMinPx, rawMaxPx);
    const maxPx = Math.max(rawMinPx, rawMaxPx);

    const slope = (rawMaxPx - rawMinPx) / viewportSpan;
    const interceptRem = (rawMinPx - slope * config.minViewportPx) / 16;
    const roundedSlopeVw = round4(slope * 100);
    const minRem = round4(minPx / 16);
    const maxRem = round4(maxPx / 16);
    const sign = roundedSlopeVw >= 0 ? "+" : "-";

    const clampCss = `clamp(${minRem}rem, ${round4(interceptRem)}rem ${sign} ${Math.abs(roundedSlopeVw)}vw, ${maxRem}rem)`;

    return {
      name,
      exponent,
      minPx: Number(minPx.toFixed(2)),
      maxPx: Number(maxPx.toFixed(2)),
      clampCss,
    };
  });
}

/** Evaluation of prose line length against ergonomic reading bounds. */
export interface MeasureAssessment {
  status: "narrow" | "optimal" | "wide";
  label: string;
}

/** Evaluates line-length measure in `ch` units against the 45–75ch optimal reading range. */
export function assessMeasure(measureCh: number): MeasureAssessment {
  assertPositiveFinite(measureCh, "measureCh");

  if (measureCh < 45) {
    return { status: "narrow", label: "Too narrow: causes frequent hyphenation or choppy line breaks." };
  }
  if (measureCh > 75) {
    return { status: "wide", label: "Too wide: harder for readers to track from line end back to start." };
  }
  return { status: "optimal", label: "Optimal measure: comfortable 45 to 75 characters per line." };
}
