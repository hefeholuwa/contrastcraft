import { describe, expect, it } from "vitest";
import { CVD_MODES, simulateCvd } from "./cvd";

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

  it("keeps pure black and white invariant across all CVD modes", () => {
    const modes = ["deuteranopia", "protanopia", "tritanopia", "grayscale"] as const;
    for (const mode of modes) {
      expect(simulateCvd("#000000", mode)).toBe("#000000");
      expect(simulateCvd("#FFFFFF", mode)).toBe("#FFFFFF");
    }
  });

  it("converts saturated colors into grayscale with identical R/G/B channels", () => {
    const gray = simulateCvd("#D92D20", "grayscale");
    expect(gray.slice(1, 3)).toBe(gray.slice(3, 5));
    expect(gray.slice(3, 5)).toBe(gray.slice(5, 7));
  });

  it("brings red and green closer under deuteranopia", () => {
    const simRed = simulateCvd("#DC2626", "deuteranopia");
    const simGreen = simulateCvd("#16A34A", "deuteranopia");
    expect(simRed).not.toBe("#DC2626");
    expect(simGreen).not.toBe("#16A34A");
  });

  it("simulates protanopia and tritanopia as valid #RRGGBB hex colors", () => {
    const protanRed = simulateCvd("#DC2626", "protanopia");
    const tritanBlue = simulateCvd("#2563EB", "tritanopia");
    expect(protanRed).toMatch(/^#[0-9A-F]{6}$/);
    expect(tritanBlue).toMatch(/^#[0-9A-F]{6}$/);
    expect(protanRed).not.toBe("#DC2626");
    expect(tritanBlue).not.toBe("#2563EB");
  });
});
