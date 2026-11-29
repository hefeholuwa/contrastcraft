import { describe, expect, it } from "vitest";
import { hexToRgb } from "./color";
import { CVD_MODES, simulateCvd } from "./cvd";

function euclideanRgbDistance(hexA: string, hexB: string): number {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
}

describe("Color vision deficiency simulation", () => {
  it("exposes supported CVD modes with human-readable labels", () => {
    expect(CVD_MODES).toEqual([
      { id: "none", label: "Normal vision" },
      { id: "deuteranopia", label: "Deuteranopia" },
      { id: "protanopia", label: "Protanopia" },
      { id: "tritanopia", label: "Tritanopia" },
      { id: "grayscale", label: "Grayscale" },
    ]);
  });

  it("returns identical canonical hex when mode is none and rejects invalid hex", () => {
    expect(simulateCvd("#1D4ED8", "none")).toBe("#1D4ED8");
    expect(simulateCvd("#abc", "none")).toBe("#AABBCC");
    expect(() => simulateCvd("#GGGGGG", "none")).toThrow(Error);
  });

  it("keeps pure black, mid-gray, and pure white invariant across all CVD modes", () => {
    const modes = ["deuteranopia", "protanopia", "tritanopia", "grayscale"] as const;
    for (const mode of modes) {
      expect(simulateCvd("#000000", mode)).toBe("#000000");
      expect(simulateCvd("#808080", mode)).toBe("#808080");
      expect(simulateCvd("#FFFFFF", mode)).toBe("#FFFFFF");
    }
  });

  it("converts saturated colors into grayscale with identical R/G/B channels", () => {
    const gray = simulateCvd("#D92D20", "grayscale");
    expect(gray.slice(1, 3)).toBe(gray.slice(3, 5));
    expect(gray.slice(3, 5)).toBe(gray.slice(5, 7));
  });

  it("reduces Euclidean RGB distance between red and green under deuteranopia and protanopia", () => {
    const baselineDistance = euclideanRgbDistance("#DC2626", "#16A34A");

    const deutRed = simulateCvd("#DC2626", "deuteranopia");
    const deutGreen = simulateCvd("#16A34A", "deuteranopia");
    expect(deutRed).not.toBe("#DC2626");
    expect(deutGreen).not.toBe("#16A34A");
    expect(euclideanRgbDistance(deutRed, deutGreen)).toBeLessThan(baselineDistance);

    const protanRed = simulateCvd("#DC2626", "protanopia");
    const protanGreen = simulateCvd("#16A34A", "protanopia");
    expect(euclideanRgbDistance(protanRed, protanGreen)).toBeLessThan(baselineDistance);
  });

  it("matches Machado, Oliveira & Fernandes (2009) severity 1.0 reference simulation outputs", () => {
    expect(simulateCvd("#DC2626", "protanopia")).toBe("#635923");
    expect(simulateCvd("#DC2626", "deuteranopia")).toBe("#8F801B");
    expect(simulateCvd("#DC2626", "tritanopia")).toBe("#F3002A");

    expect(simulateCvd("#1D4ED8", "protanopia")).toBe("#0065DC");
    expect(simulateCvd("#1D4ED8", "deuteranopia")).toBe("#0053D5");
    expect(simulateCvd("#1D4ED8", "tritanopia")).toBe("#00738C");

    expect(simulateCvd("#16A34A", "protanopia")).toBe("#A49442");
    expect(simulateCvd("#16A34A", "deuteranopia")).toBe("#958951");
    expect(simulateCvd("#16A34A", "tritanopia")).toBe("#00A08F");
  });
});
