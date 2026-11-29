import { hexToRgb, rgbToHex, srgbChannelToLinear } from "./color";

/** Supported color vision deficiency simulation modes. */
export type CvdMode = "none" | "deuteranopia" | "protanopia" | "tritanopia" | "grayscale";

/** Ordered CVD simulation options with human-readable labels. */
export const CVD_MODES: ReadonlyArray<{ id: CvdMode; label: string }> = [
  { id: "none", label: "Normal vision" },
  { id: "deuteranopia", label: "Deuteranopia" },
  { id: "protanopia", label: "Protanopia" },
  { id: "tritanopia", label: "Tritanopia" },
  { id: "grayscale", label: "Grayscale" },
];

type MatrixRow = readonly [number, number, number];
type Matrix3x3 = readonly [MatrixRow, MatrixRow, MatrixRow];
type DichromacyMode = "protanopia" | "deuteranopia" | "tritanopia";

// Viénot / Machado severity 1.0 linear-RGB simulation matrices.
const CVD_MATRICES: Record<DichromacyMode, Matrix3x3> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

function toSrgb255(linear: number): number {
  const clamped = Math.min(1, Math.max(0, linear));
  const srgb01 =
    clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.min(255, Math.max(0, Math.round(srgb01 * 255)));
}

/** Simulates how a hex color appears under the given color vision deficiency mode. */
export function simulateCvd(hex: string, mode: CvdMode): string {
  const rgb = hexToRgb(hex);
  if (mode === "none") {
    return rgbToHex(rgb);
  }

  const r = srgbChannelToLinear(rgb.r);
  const g = srgbChannelToLinear(rgb.g);
  const b = srgbChannelToLinear(rgb.b);

  if (mode === "grayscale") {
    const y = toSrgb255(0.2126 * r + 0.7152 * g + 0.0722 * b);
    return rgbToHex({ r: y, g: y, b: y });
  }

  const [rowR, rowG, rowB] = CVD_MATRICES[mode];
  const applyRow = (row: MatrixRow) => toSrgb255(row[0] * r + row[1] * g + row[2] * b);

  return rgbToHex({
    r: applyRow(rowR),
    g: applyRow(rowG),
    b: applyRow(rowB),
  });
}
