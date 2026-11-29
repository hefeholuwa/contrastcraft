import { describe, expect, it } from "vitest";
import { contrastRatio } from "../engine/contrast";
import { CONTRAST_PAIRS, DEFAULT_PRESET, PRESETS, TOKEN_KEYS, TOKEN_METADATA } from "./presets";

describe("Semantic presets and contrast pair schema", () => {
  it("defines 17 tokens and 16 functional pairs", () => {
    expect(TOKEN_KEYS).toHaveLength(17);
    expect(CONTRAST_PAIRS).toHaveLength(16);
    expect(TOKEN_METADATA.map((item) => item.key)).toEqual([...TOKEN_KEYS]);
    expect(new Set(CONTRAST_PAIRS.map((pair) => pair.id)).size).toBe(16);
    expect(DEFAULT_PRESET.id).toBe(PRESETS[0].id);
    expect(DEFAULT_PRESET).toBe(PRESETS[0]);
  });

  it("ensures every built-in preset passes all 16 pairs at AA in both light and dark modes", () => {
    expect(PRESETS.length).toBeGreaterThanOrEqual(3);
    for (const preset of PRESETS) {
      for (const theme of ["light", "dark"] as const) {
        const tokens = preset.tokens[theme];
        for (const pair of CONTRAST_PAIRS) {
          const ratio = contrastRatio(tokens[pair.foreground], tokens[pair.background]);
          expect(
            ratio,
            `${preset.id} (${theme}) pair ${pair.id} ratio ${ratio.toFixed(2)} < ${pair.aaMinRatio}`,
          ).toBeGreaterThanOrEqual(pair.aaMinRatio);
        }
      }
    }
  });

  it("provides complete token sets, unique preset IDs, and valid pair definitions", () => {
    const keySet = new Set<string>(TOKEN_KEYS);
    expect(new Set(PRESETS.map((preset) => preset.id)).size).toBe(PRESETS.length);

    for (const meta of TOKEN_METADATA) {
      expect(meta.label.trim().length).toBeGreaterThan(0);
      expect(meta.description.trim().length).toBeGreaterThan(0);
    }

    for (const pair of CONTRAST_PAIRS) {
      expect(pair.id.trim().length).toBeGreaterThan(0);
      expect(pair.id).toBe(pair.id.trim());
      expect(pair.label.trim().length).toBeGreaterThan(0);
      expect(pair.label).toBe(pair.label.trim());
      expect(keySet.has(pair.foreground)).toBe(true);
      expect(keySet.has(pair.background)).toBe(true);
      if (pair.category === "ui") {
        expect(pair.aaMinRatio).toBe(3.0);
        expect(pair.aaaMinRatio).toBe(3.0);
      } else {
        expect(pair.aaMinRatio).toBe(4.5);
        expect(pair.aaaMinRatio).toBe(7.0);
      }
    }

    const sortedKeys = [...TOKEN_KEYS].sort();
    for (const preset of PRESETS) {
      expect(preset.id.trim().length).toBeGreaterThan(0);
      expect(preset.id).toBe(preset.id.trim());
      expect(preset.name.trim().length).toBeGreaterThan(0);
      expect(preset.name).toBe(preset.name.trim());
      expect(preset.description.trim().length).toBeGreaterThan(0);
      expect(preset.description).toBe(preset.description.trim());
      for (const theme of ["light", "dark"] as const) {
        expect(Object.keys(preset.tokens[theme]).sort()).toEqual(sortedKeys);
        for (const key of TOKEN_KEYS) {
          expect(
            preset.tokens[theme][key],
            `${preset.id} (${theme}).${key} must match canonical #RRGGBB`,
          ).toMatch(/^#[0-9A-F]{6}$/);
        }
      }
    }
  });
});
