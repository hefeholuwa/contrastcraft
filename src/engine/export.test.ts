import { describe, expect, it } from "vitest";
import { DEFAULT_PRESET } from "../data/presets";
import { DEFAULT_TYPOGRAPHY } from "./typography";
import {
  exportCssVariables,
  exportDesignTokensJson,
  exportTailwindV4Theme,
} from "./export";

describe("Design token exporters", () => {
  it("exports valid CSS custom properties for light, dark, and typography", () => {
    const css = exportCssVariables(DEFAULT_PRESET.tokens, DEFAULT_TYPOGRAPHY);
    expect(css).toContain(":root {");
    expect(css).toContain("--cc-background: #FAF8F5;");
    expect(css).toContain('[data-theme="dark"] {');
    expect(css).toContain("--cc-background: #141413;");
    expect(css).toContain("--text-base: clamp(");
    expect(css).toContain("--measure-prose: 65ch;");
  });

  it("exports Tailwind v4 @theme tokens", () => {
    const tw = exportTailwindV4Theme(DEFAULT_PRESET.tokens, DEFAULT_TYPOGRAPHY);
    expect(tw).toContain("@theme {");
    expect(tw).toContain("--color-primary: #1D4ED8;");
    expect(tw).toContain("--text-xl: clamp(");
    expect(tw).toContain('[data-theme="dark"]');
  });

  it("exports valid W3C-style JSON tokens", () => {
    const raw = exportDesignTokensJson(DEFAULT_PRESET.tokens, DEFAULT_TYPOGRAPHY);
    const parsed = JSON.parse(raw);
    expect(parsed.light.primary.$type).toBe("color");
    expect(parsed.light.primary.$value).toBe("#1D4ED8");
    expect(parsed.dark.primary.$value).toBe("#60A5FA");
    expect(parsed.typography.base.$type).toBe("dimension");
    expect(parsed.typography.measure.$value).toBe("65ch");
  });
});
