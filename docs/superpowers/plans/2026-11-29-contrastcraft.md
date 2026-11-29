# ContrastCraft Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build ContrastCraft, a client-side accessibility and design token workbench with WCAG 2.2 and APCA contrast auditing, OKLCH Smart Fix, CVD simulation, fluid typography scaling, and CSS/Tailwind v4/JSON export.

**Architecture:** Pure TypeScript engine modules (`src/engine/*`) compute color conversions, gamut-mapped OKLCH Smart Fix, WCAG/APCA contrast, CVD simulation, fluid `clamp()` scales, token exports, and validated URL hash serialization independently from React UI components (`src/components/*`). UI primitives under `src/components/ui/` follow `cn()` + `cva` patterns, while the live component preview reads scoped CSS custom properties transformed through the active CVD simulation filter.

**Tech Stack:** React 19, TypeScript (strict), Vite, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React, `class-variance-authority`, `clsx`, `tailwind-merge`, Vitest, and Testing Library.

---

## File Map

- `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/index.css`, `src/lib/utils.ts`, `src/test/setup.ts`, `.gitignore`, `LICENSE`: Project toolchain, global tokens, fonts, and test setup.
- `src/engine/color.ts` + `src/engine/color.test.ts`: Hex/RGB/HSL/OKLCH parsing, opaque color validation, sRGB <-> OKLCH conversions, and binary-search chroma gamut mapping.
- `src/engine/contrast.ts` + `src/engine/contrast.test.ts`: WCAG 2.2 luminance/contrast ratios and APCA-W3 Lc calculation.
- `src/engine/solver.ts` + `src/engine/solver.test.ts`: OKLCH lightness binary-search Smart Fix solver with fallback reporting.
- `src/engine/cvd.ts` + `src/engine/cvd.test.ts`: Protanopia, deuteranopia, tritanopia, and grayscale simulation.
- `src/data/presets.ts` + `src/data/presets.test.ts`: 17-token schema, 16 audited pair definitions, and 3 verified accessible presets.
- `src/engine/typography.ts` + `src/engine/typography.test.ts`: Modular fluid `clamp()` generator and measure assessment.
- `src/engine/export.ts` + `src/engine/export.test.ts`: CSS custom properties, Tailwind v4 `@theme`, and W3C JSON token formatters.
- `src/engine/urlState.ts` + `src/engine/urlState.test.ts`: UTF-8 base64url `#s=` serializer and strict schema validator.
- `src/state/workspace.ts` + `src/state/workspace.test.ts`: Reducer, undo history stack, and initial URL hash loader.
- `src/components/ui/{button,card,input,tabs,slider,dialog}.tsx`: Reusable accessible UI primitives.
- `src/components/{HeaderBar,TokenEditor,ContrastMatrix,ComponentPreview,TypographyBuilder,ExportDrawer}.tsx`, `src/App.tsx`, `src/main.tsx`: Workbench UI panels and root app wiring.
- `src/App.test.tsx`: End-to-end jsdom UI and accessibility interaction tests.
- `README.md`, `.github/workflows/ci.yml`: Portfolio documentation and automated CI pipeline.

---

### Task 1: Project Scaffolding, Tooling, and Base Styles

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/index.css`, `src/lib/utils.ts`, `src/test/setup.ts`, `src/main.tsx`, `.gitignore`, `LICENSE`

- [ ] **Step 1: Create `.gitignore`, `LICENSE`, `package.json`, `tsconfig.json`, and `vite.config.ts`**

Create `.gitignore`:
```gitignore
node_modules
dist
coverage
.DS_Store
```

Create `LICENSE` (MIT License for 2026 hefeholuwa):
```text
MIT License

Copyright (c) 2026 hefeholuwa

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

Create `package.json`:
```json
{
  "name": "contrastcraft",
  "private": true,
  "version": "1.0.0",
  "description": "Accessibility and design token workbench for WCAG 2.2, APCA, OKLCH Smart Fix, and fluid typography",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc --noEmit"
  }
}
```

Create `tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src"]
}
```

Create `vite.config.ts`:
```ts
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  base: process.env.BASE_PATH || "/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    globals: true,
  },
});
```

- [ ] **Step 2: Install runtime and dev dependencies**

Run:
```bash
npm install react react-dom lucide-react class-variance-authority clsx tailwind-merge
npm install -D vite @vitejs/plugin-react tailwindcss @tailwindcss/vite vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event typescript @types/react @types/react-dom
```
Expected: Clean install with exit code 0 and populated `package-lock.json` and `node_modules/`.

- [ ] **Step 3: Create `index.html`, `src/index.css`, `src/lib/utils.ts`, and `src/test/setup.ts`**

Create `index.html` (UTF-8 charset first, responsive viewport, font preconnect, semantic title & description):
```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>ContrastCraft: Accessibility and Design Token Workbench</title>
    <meta
      name="description"
      content="Test semantic color palettes against WCAG 2.2 and APCA contrast, fix failing pairs in OKLCH space, simulate color vision deficiency, and export CSS or Tailwind v4 tokens."
    />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
      rel="stylesheet"
    />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

Create `src/index.css`:
```css
@import "tailwindcss";

@theme {
  --font-sans: "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
}

:root {
  color-scheme: light;
  --ui-bg: #f6f7f9;
  --ui-surface: #ffffff;
  --ui-surface-subtle: #eef0f4;
  --ui-text: #111318;
  --ui-text-muted: #4c5261;
  --ui-border: #d5d9e2;
  --ui-accent: #1d4ed8;
  --ui-accent-text: #ffffff;
  --ui-focus: #1d4ed8;
}

body {
  margin: 0;
  font-family: var(--font-sans);
  background-color: var(--ui-bg);
  color: var(--ui-text);
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
}

*:focus-visible {
  outline: 2px solid var(--ui-focus);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

Create `src/lib/utils.ts`:
```ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
```

Create `src/test/setup.ts`:
```ts
import "@testing-library/jest-dom/vitest";
```

Create minimal placeholder `src/App.tsx` and `src/main.tsx` just to verify the toolchain compiles before TDD engine tasks:
`src/App.tsx`:
```tsx
export function App() {
  return <main>ContrastCraft</main>;
}
```
`src/main.tsx`:
```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

- [ ] **Step 4: Verify toolchain typecheck and build**

Run: `npm run typecheck && npm run build`
Expected: `tsc --noEmit` exits 0 and Vite outputs `dist/` bundle cleanly.

- [ ] **Step 5: Commit scaffold**

Run:
```bash
git add .gitignore LICENSE package.json package-lock.json tsconfig.json vite.config.ts index.html src/
git commit -m "chore: scaffold Vite, React, TypeScript, Tailwind v4, and Vitest setup"
```

---

### Task 2: Color Parsing, Conversion, and OKLCH Gamut Mapping

**Files:**
- Create: `src/engine/color.ts`
- Test: `src/engine/color.test.ts`

- [ ] **Step 1: Write the failing test (`src/engine/color.test.ts`)**

```ts
import { describe, expect, it } from "vitest";
import {
  formatOklch,
  formatRgb,
  hexToRgb,
  oklchToHex,
  oklchToRgb,
  parseColor,
  rgbToHex,
  rgbToOklch,
} from "./color";

describe("color parsing and conversion", () => {
  it("parses 3-digit and 6-digit hex codes and normalizes uppercase", () => {
    const short = parseColor("#0af");
    expect(short.ok).toBe(true);
    if (short.ok) {
      expect(short.value.hex).toBe("#00AAFF");
      expect(short.value.rgb).toEqual({ r: 0, g: 170, b: 255 });
    }

    const full = parseColor("  #1d4ed8 ");
    expect(full.ok).toBe(true);
    if (full.ok) {
      expect(full.value.hex).toBe("#1D4ED8");
      expect(full.value.rgb).toEqual({ r: 29, g: 78, b: 216 });
    }
  });

  it("rejects alpha hex and semi-transparent rgba with a clear error", () => {
    const hex8 = parseColor("#11223380");
    expect(hex8.ok).toBe(false);
    if (!hex8.ok) {
      expect(hex8.error.toLowerCase()).toContain("alpha");
    }

    const rgba = parseColor("rgba(10, 20, 30, 0.5)");
    expect(rgba.ok).toBe(false);
    if (!rgba.ok) {
      expect(rgba.error.toLowerCase()).toContain("alpha");
    }
  });

  it("parses rgb(), space-separated rgb, hsl(), and oklch() inputs", () => {
    const rgb = parseColor("rgb(255, 128, 0)");
    expect(rgb.ok).toBe(true);
    if (rgb.ok) expect(rgb.value.hex).toBe("#FF8000");

    const hsl = parseColor("hsl(120, 100%, 50%)");
    expect(hsl.ok).toBe(true);
    if (hsl.ok) expect(hsl.value.hex).toBe("#00FF00");

    const oklch = parseColor("oklch(0.62 0.21 260)");
    expect(oklch.ok).toBe(true);
    if (oklch.ok) {
      expect(oklch.value.hex).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it("returns validation errors for malformed or out-of-range inputs", () => {
    expect(parseColor("not-a-color").ok).toBe(false);
    expect(parseColor("rgb(300, 0, 0)").ok).toBe(false);
    expect(parseColor("hsl(0, 150%, 50%)").ok).toBe(false);
    expect(parseColor("#12345").ok).toBe(false);
  });

  it("preserves colors across sRGB -> OKLCH -> sRGB round-trip", () => {
    const samples = ["#000000", "#FFFFFF", "#1D4ED8", "#15803D", "#B91C1C", "#FAF8F5"];
    for (const hex of samples) {
      const rgb = hexToRgb(hex);
      const oklch = rgbToOklch(rgb);
      const back = oklchToHex(oklch);
      const backRgb = hexToRgb(back);
      expect(Math.abs(backRgb.r - rgb.r)).toBeLessThanOrEqual(1);
      expect(Math.abs(backRgb.g - rgb.g)).toBeLessThanOrEqual(1);
      expect(Math.abs(backRgb.b - rgb.b)).toBeLessThanOrEqual(1);
    }
  });

  it("gamut-maps out-of-gamut OKLCH colors back into valid sRGB channels", () => {
    const vivid = oklchToRgb({ l: 0.7, c: 0.4, h: 145 });
    expect(vivid.r).toBeGreaterThanOrEqual(0);
    expect(vivid.r).toBeLessThanOrEqual(255);
    expect(vivid.g).toBeGreaterThanOrEqual(0);
    expect(vivid.g).toBeLessThanOrEqual(255);
    expect(vivid.b).toBeGreaterThanOrEqual(0);
    expect(vivid.b).toBeLessThanOrEqual(255);
  });

  it("formats RGB and OKLCH display strings cleanly", () => {
    expect(formatRgb({ r: 29, g: 78, b: 216 })).toBe("rgb(29, 78, 216)");
    expect(formatOklch({ l: 0.51234, c: 0.19421, h: 263.72 })).toBe("oklch(0.512 0.194 263.7)");
    expect(rgbToHex({ r: 0, g: 15, b: 255 })).toBe("#000FFF");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/engine/color.test.ts`
Expected: FAIL because `./color` does not exist yet.

- [ ] **Step 3: Implement `src/engine/color.ts`**

```ts
export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface OklchColor {
  l: number;
  c: number;
  h: number;
}

export interface ParsedColor {
  hex: string;
  rgb: RgbColor;
  oklch: OklchColor;
}

export type ColorParseResult =
  | { ok: true; value: ParsedColor }
  | { ok: false; error: string };

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function srgbChannelToLinear(channel255: number): number {
  const c = channel255 / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearChannelToSrgb01(linear: number): number {
  if (linear <= 0.0031308) {
    return 12.92 * linear;
  }
  return 1.055 * Math.pow(linear, 1 / 2.4) - 0.055;
}

export function rgbToHex(rgb: RgbColor): string {
  const toHex = (n: number) => clampByte(n).toString(16).padStart(2, "0").toUpperCase();
  return `#${toHex(rgb.r)}${toHex(rgb.g)}${toHex(rgb.b)}`;
}

export function hexToRgb(hex: string): RgbColor {
  const clean = hex.trim().replace(/^#/, "");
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

  const c = Math.hypot(okA, okB);
  let h = (Math.atan2(okB, okA) * 180) / Math.PI;
  if (h < 0) h += 360;
  if (c < 1e-6) h = 0;

  return {
    l: Math.max(0, Math.min(1, okL)),
    c,
    h,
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

export function oklchToRgb(oklch: OklchColor): RgbColor {
  const clampedL = Math.max(0, Math.min(1, oklch.l));
  const clampedC = Math.max(0, oklch.c);
  const normH = ((oklch.h % 360) + 360) % 360;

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
    r: clampByte(linearChannelToSrgb01(Math.max(0, Math.min(1, candidate.r))) * 255),
    g: clampByte(linearChannelToSrgb01(Math.max(0, Math.min(1, candidate.g))) * 255),
    b: clampByte(linearChannelToSrgb01(Math.max(0, Math.min(1, candidate.b))) * 255),
  };
}

export function oklchToHex(oklch: OklchColor): string {
  return rgbToHex(oklchToRgb(oklch));
}

function hslToRgb(h: number, sPct: number, lPct: number): RgbColor {
  const s = sPct / 100;
  const l = lPct / 100;
  const hue = ((h % 360) + 360) % 360;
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

export function parseColor(raw: string): ColorParseResult {
  const input = raw.trim();
  if (!input) {
    return { ok: false, error: "Enter a Hex, RGB, HSL, or OKLCH color." };
  }

  if (/^#[0-9a-f]{4}$/i.test(input) || /^#[0-9a-f]{8}$/i.test(input)) {
    return {
      ok: false,
      error: "Alpha transparency is not supported; use an opaque #RGB or #RRGGBB color.",
    };
  }

  if (/^#[0-9a-f]{3}$/i.test(input) || /^#[0-9a-f]{6}$/i.test(input)) {
    const rgb = hexToRgb(input);
    return {
      ok: true,
      value: { hex: rgbToHex(rgb), rgb, oklch: rgbToOklch(rgb) },
    };
  }

  if (/^rgba\(/i.test(input) || /^hsla\(/i.test(input) || /\//.test(input)) {
    return {
      ok: false,
      error: "Alpha transparency is not supported; use an opaque color.",
    };
  }

  const rgbMatch = input.match(
    /^(?:rgb\(\s*)?(\d{1,3}(?:\.\d+)?)\s*(?:,|\s)\s*(\d{1,3}(?:\.\d+)?)\s*(?:,|\s)\s*(\d{1,3}(?:\.\d+)?)\s*\)?$/i
  );
  if (rgbMatch) {
    const r = Number(rgbMatch[1]);
    const g = Number(rgbMatch[2]);
    const b = Number(rgbMatch[3]);
    if (r > 255 || g > 255 || b > 255) {
      return { ok: false, error: "RGB channels must be between 0 and 255." };
    }
    const rgb = { r: clampByte(r), g: clampByte(g), b: clampByte(b) };
    return {
      ok: true,
      value: { hex: rgbToHex(rgb), rgb, oklch: rgbToOklch(rgb) },
    };
  }

  const hslMatch = input.match(
    /^hsl\(\s*(-?\d+(?:\.\d+)?)(?:deg)?\s*(?:,|\s)\s*(\d+(?:\.\d+)?)%\s*(?:,|\s)\s*(\d+(?:\.\d+)?)%\s*\)$/i
  );
  if (hslMatch) {
    const h = Number(hslMatch[1]);
    const s = Number(hslMatch[2]);
    const l = Number(hslMatch[3]);
    if (s > 100 || l > 100) {
      return { ok: false, error: "HSL saturation and lightness must be between 0% and 100%." };
    }
    const rgb = hslToRgb(h, s, l);
    return {
      ok: true,
      value: { hex: rgbToHex(rgb), rgb, oklch: rgbToOklch(rgb) },
    };
  }

  const oklchMatch = input.match(
    /^oklch\(\s*(\d+(?:\.\d+)?)(%?)\s+(\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)(?:deg)?\s*\)$/i
  );
  if (oklchMatch) {
    const rawL = Number(oklchMatch[1]);
    const isPct = oklchMatch[2] === "%";
    const l = isPct ? rawL / 100 : rawL;
    const c = Number(oklchMatch[3]);
    const h = Number(oklchMatch[4]);
    if (l < 0 || l > 1) {
      return { ok: false, error: "OKLCH lightness must be between 0 and 1 (or 0% to 100%)." };
    }
    if (c < 0 || c > 0.5) {
      return { ok: false, error: "OKLCH chroma must be between 0 and 0.5." };
    }
    const oklch = { l, c, h: ((h % 360) + 360) % 360 };
    const rgb = oklchToRgb(oklch);
    return {
      ok: true,
      value: { hex: rgbToHex(rgb), rgb, oklch: rgbToOklch(rgb) },
    };
  }

  return {
    ok: false,
    error: "Invalid color format. Try #1D4ED8, rgb(29, 78, 216), hsl(224, 76%, 48%), or oklch(0.51 0.19 264).",
  };
}

export function formatRgb(rgb: RgbColor): string {
  return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
}

export function formatOklch(oklch: OklchColor): string {
  return `oklch(${oklch.l.toFixed(3)} ${oklch.c.toFixed(3)} ${oklch.h.toFixed(1)})`;
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run src/engine/color.test.ts`
Expected: PASS (all 7 tests green).

- [ ] **Step 5: Commit**

Run:
```bash
git add src/engine/color.ts src/engine/color.test.ts
git commit -m "feat: add color parser, sRGB/OKLCH converters, and gamut mapping"
```

---

### Task 3: WCAG 2.2 Luminance, Contrast Ratios, and APCA Scoring

**Files:**
- Create: `src/engine/contrast.ts`
- Test: `src/engine/contrast.test.ts`

- [ ] **Step 1: Write the failing test (`src/engine/contrast.test.ts`)**

```ts
import { describe, expect, it } from "vitest";
import { apcaContrast, contrastRatio, evaluateContrast, relativeLuminance } from "./contrast";

describe("WCAG 2.2 and APCA contrast", () => {
  it("computes relative luminance for black and white", () => {
    expect(relativeLuminance({ r: 0, g: 0, b: 0 })).toBe(0);
    expect(relativeLuminance({ r: 255, g: 255, b: 255 })).toBe(1);
  });

  it("matches WCAG 2.2 boundary reference ratios", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#1D4ED8", "#1D4ED8")).toBeCloseTo(1, 5);
    expect(contrastRatio("#767676", "#FFFFFF")).toBeCloseTo(4.5422, 3);
    expect(contrastRatio("#777777", "#FFFFFF")).toBeCloseTo(4.4781, 3);
  });

  it("classifies AA, AA-Large, AAA, and Fail levels", () => {
    const aaa = evaluateContrast("#18181B", "#FAF8F5");
    expect(aaa.wcagLevel).toBe("AAA");
    expect(aaa.passesAAA).toBe(true);
    expect(aaa.passesAA).toBe(true);
    expect(aaa.passesAALarge).toBe(true);

    const aa = evaluateContrast("#767676", "#FFFFFF");
    expect(aa.wcagLevel).toBe("AA");
    expect(aa.passesAA).toBe(true);
    expect(aa.passesAAA).toBe(false);

    const largeOnly = evaluateContrast("#8E8E98", "#FAF8F5");
    expect(largeOnly.wcagLevel).toBe("AA-Large");
    expect(largeOnly.passesAALarge).toBe(true);
    expect(largeOnly.passesAA).toBe(false);

    const fail = evaluateContrast("#CCCCCC", "#FFFFFF");
    expect(fail.wcagLevel).toBe("Fail");
    expect(fail.passesAALarge).toBe(false);
  });

  it("computes signed APCA Lc values with correct polarity", () => {
    const blackOnWhite = apcaContrast("#000000", "#FFFFFF");
    const whiteOnBlack = apcaContrast("#FFFFFF", "#000000");
    expect(blackOnWhite).toBeGreaterThan(100);
    expect(whiteOnBlack).toBeLessThan(-100);

    const same = apcaContrast("#334455", "#334455");
    expect(same).toBe(0);

    const mid = apcaContrast("#767676", "#FFFFFF");
    expect(mid).toBeGreaterThan(60);
    expect(mid).toBeLessThan(85);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/engine/contrast.test.ts`
Expected: FAIL because `./contrast` does not exist.

- [ ] **Step 3: Implement `src/engine/contrast.ts`**

```ts
import { hexToRgb, type RgbColor } from "./color";

export type WcagLevel = "AAA" | "AA" | "AA-Large" | "Fail";

export interface ContrastMetrics {
  ratio: number;
  wcagLevel: WcagLevel;
  passesAA: boolean;
  passesAALarge: boolean;
  passesAAA: boolean;
  apcaLc: number;
}

export function relativeLuminance(rgb: RgbColor): number {
  const lin = (channel: number) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
}

export function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(hexToRgb(fgHex));
  const l2 = relativeLuminance(hexToRgb(bgHex));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// APCA-W3 0.0.98G-4g constants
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
  return y > BLK_THRS ? y : y + Math.pow(BLK_THRS - y, BLK_CLMP);
}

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
```

- [ ] **Step 4: Run test to verify pass**

Run: `npx vitest run src/engine/contrast.test.ts`
Expected: PASS (all 4 tests green).

- [ ] **Step 5: Commit**

Run:
```bash
git add src/engine/contrast.ts src/engine/contrast.test.ts
git commit -m "feat: add WCAG 2.2 contrast ratios and APCA scoring"
```

---

### Task 4: OKLCH Smart Fix Solver and CVD Simulation

**Files:**
- Create: `src/engine/solver.ts`, `src/engine/cvd.ts`
- Test: `src/engine/solver.test.ts`, `src/engine/cvd.test.ts`

- [ ] **Step 1: Write failing tests (`src/engine/solver.test.ts` and `src/engine/cvd.test.ts`)**

Create `src/engine/solver.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { hexToRgb, rgbToOklch } from "./color";
import { contrastRatio } from "./contrast";
import { solveSmartFix } from "./solver";

describe("OKLCH Smart Fix solver", () => {
  it("returns unchanged color when contrast already meets target", () => {
    const result = solveSmartFix("#18181B", "#FAF8F5", "foreground", 4.5);
    expect(result.hex).toBe("#18181B");
    expect(result.reachedTarget).toBe(true);
    expect(result.lightnessDelta).toBe(0);
    expect(result.ratio).toBeGreaterThanOrEqual(4.5);
  });

  it("darkens a too-light blue foreground on white while preserving hue", () => {
    const start = "#60A5FA";
    const beforeHue = rgbToOklch(hexToRgb(start)).h;
    const result = solveSmartFix(start, "#FFFFFF", "foreground", 4.5);

    expect(result.reachedTarget).toBe(true);
    expect(result.ratio).toBeGreaterThanOrEqual(4.5);
    const afterHue = rgbToOklch(hexToRgb(result.hex)).h;
    expect(Math.abs(afterHue - beforeHue)).toBeLessThan(8);
  });

  it("can lighten or darken background when background side is adjusted", () => {
    const result = solveSmartFix("#FFFFFF", "#60A5FA", "background", 4.5);
    expect(result.reachedTarget).toBe(true);
    expect(contrastRatio("#FFFFFF", result.hex)).toBeGreaterThanOrEqual(4.5);
  });

  it("reports reachedTarget=false and picks highest-contrast endpoint for impossible targets", () => {
    const result = solveSmartFix("#808080", "#808080", "foreground", 7.0);
    expect(result.reachedTarget).toBe(false);
    expect(result.hex === "#FFFFFF" || result.hex === "#000000").toBe(true);
    expect(result.ratio).toBeGreaterThan(3.5);
  });
});
```

Create `src/engine/cvd.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { simulateCvd } from "./cvd";

describe("Color vision deficiency simulation", () => {
  it("returns identical hex when mode is none", () => {
    expect(simulateCvd("#1D4ED8", "none")).toBe("#1D4ED8");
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
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/engine/solver.test.ts src/engine/cvd.test.ts`
Expected: FAIL because `./solver` and `./cvd` do not exist.

- [ ] **Step 3: Implement `src/engine/solver.ts` and `src/engine/cvd.ts`**

Create `src/engine/solver.ts`:
```ts
import { hexToRgb, oklchToHex, rgbToOklch } from "./color";
import { contrastRatio } from "./contrast";

export type AdjustableSide = "foreground" | "background";

export interface SmartFixResult {
  hex: string;
  ratio: number;
  reachedTarget: boolean;
  lightnessDelta: number;
}

function measurePair(
  candidateHex: string,
  fixedHex: string,
  side: AdjustableSide
): number {
  return side === "foreground"
    ? contrastRatio(candidateHex, fixedHex)
    : contrastRatio(fixedHex, candidateHex);
}

export function solveSmartFix(
  fgHex: string,
  bgHex: string,
  side: AdjustableSide,
  targetRatio: number
): SmartFixResult {
  const initialRatio = contrastRatio(fgHex, bgHex);
  const mutableHex = side === "foreground" ? fgHex : bgHex;
  const fixedHex = side === "foreground" ? bgHex : fgHex;

  if (initialRatio >= targetRatio) {
    return {
      hex: mutableHex.toUpperCase(),
      ratio: initialRatio,
      reachedTarget: true,
      lightnessDelta: 0,
    };
  }

  const baseOklch = rgbToOklch(hexToRgb(mutableHex));

  const searchDirection = (darker: boolean): { hex: string; l: number; ratio: number } | null => {
    const boundaryL = darker ? 0 : 1;
    const boundaryHex = oklchToHex({ l: boundaryL, c: baseOklch.c, h: baseOklch.h });
    if (measurePair(boundaryHex, fixedHex, side) < targetRatio) {
      return null;
    }

    let low = darker ? 0 : baseOklch.l;
    let high = darker ? baseOklch.l : 1;
    let bestHex = boundaryHex;
    let bestL = boundaryL;
    let bestRatio = measurePair(boundaryHex, fixedHex, side);

    for (let i = 0; i < 28; i++) {
      const mid = (low + high) / 2;
      const candHex = oklchToHex({ l: mid, c: baseOklch.c, h: baseOklch.h });
      const r = measurePair(candHex, fixedHex, side);
      if (r >= targetRatio) {
        bestHex = candHex;
        bestL = mid;
        bestRatio = r;
        if (darker) low = mid;
        else high = mid;
      } else {
        if (darker) high = mid;
        else low = mid;
      }
    }

    return { hex: bestHex, l: bestL, ratio: bestRatio };
  };

  const darkerResult = searchDirection(true);
  const lighterResult = searchDirection(false);

  const candidates = [darkerResult, lighterResult].filter(
    (item): item is NonNullable<typeof item> => item !== null
  );

  if (candidates.length > 0) {
    candidates.sort(
      (a, b) => Math.abs(a.l - baseOklch.l) - Math.abs(b.l - baseOklch.l)
    );
    const chosen = candidates[0];
    return {
      hex: chosen.hex,
      ratio: chosen.ratio,
      reachedTarget: true,
      lightnessDelta: Math.abs(chosen.l - baseOklch.l),
    };
  }

  const whiteRatio = measurePair("#FFFFFF", fixedHex, side);
  const blackRatio = measurePair("#000000", fixedHex, side);
  const fallbackHex = whiteRatio >= blackRatio ? "#FFFFFF" : "#000000";
  const fallbackRatio = Math.max(whiteRatio, blackRatio);

  return {
    hex: fallbackHex,
    ratio: fallbackRatio,
    reachedTarget: fallbackRatio >= targetRatio,
    lightnessDelta: Math.abs((fallbackHex === "#FFFFFF" ? 1 : 0) - baseOklch.l),
  };
}
```

Create `src/engine/cvd.ts`:
```ts
import { hexToRgb, rgbToHex } from "./color";

export type CvdMode =
  | "none"
  | "deuteranopia"
  | "protanopia"
  | "tritanopia"
  | "grayscale";

export const CVD_MODES: ReadonlyArray<{ id: CvdMode; label: string }> = [
  { id: "none", label: "Normal vision" },
  { id: "deuteranopia", label: "Deuteranopia" },
  { id: "protanopia", label: "Protanopia" },
  { id: "tritanopia", label: "Tritanopia" },
  { id: "grayscale", label: "Grayscale" },
];

type Matrix3x3 = readonly [
  readonly [number, number, number],
  readonly [number, number, number],
  readonly [number, number, number],
];

// Viénot / Machado severity 1.0 linear RGB simulation matrices
const CVD_MATRICES: Record<Exclude<CvdMode, "none" | "grayscale">, Matrix3x3> = {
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

function toLinear(channel255: number): number {
  const c = channel255 / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function toSrgb255(linear: number): number {
  const clamped = Math.max(0, Math.min(1, linear));
  const srgb =
    clamped <= 0.0031308
      ? 12.92 * clamped
      : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.max(0, Math.min(255, Math.round(srgb * 255)));
}

export function simulateCvd(hex: string, mode: CvdMode): string {
  if (mode === "none") return hex.toUpperCase();

  const rgb = hexToRgb(hex);
  const r = toLinear(rgb.r);
  const g = toLinear(rgb.g);
  const b = toLinear(rgb.b);

  if (mode === "grayscale") {
    const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const ch = toSrgb255(y);
    return rgbToHex({ r: ch, g: ch, b: ch });
  }

  const m = CVD_MATRICES[mode];
  return rgbToHex({
    r: toSrgb255(m[0][0] * r + m[0][1] * g + m[0][2] * b),
    g: toSrgb255(m[1][0] * r + m[1][1] * g + m[1][2] * b),
    b: toSrgb255(m[2][0] * r + m[2][1] * g + m[2][2] * b),
  });
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run src/engine/solver.test.ts src/engine/cvd.test.ts`
Expected: PASS (all 8 tests green).

- [ ] **Step 5: Commit**

Run:
```bash
git add src/engine/solver.ts src/engine/solver.test.ts src/engine/cvd.ts src/engine/cvd.test.ts
git commit -m "feat: add OKLCH Smart Fix solver and CVD simulation engine"
```

---

### Task 5: Semantic Presets and Fluid Typography Engine

**Files:**
- Create: `src/data/presets.ts`, `src/engine/typography.ts`
- Test: `src/data/presets.test.ts`, `src/engine/typography.test.ts`

- [ ] **Step 1: Write failing tests (`src/data/presets.test.ts` and `src/engine/typography.test.ts`)**

Create `src/data/presets.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { contrastRatio } from "../engine/contrast";
import { CONTRAST_PAIRS, PRESETS, TOKEN_KEYS } from "./presets";

describe("Semantic presets and contrast pair schema", () => {
  it("defines 17 tokens and 16 functional pairs", () => {
    expect(TOKEN_KEYS).toHaveLength(17);
    expect(CONTRAST_PAIRS).toHaveLength(16);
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
            `${preset.id} (${theme}) pair ${pair.id} ratio ${ratio.toFixed(2)} < ${pair.aaMinRatio}`
          ).toBeGreaterThanOrEqual(pair.aaMinRatio);
        }
      }
    }
  });
});
```

Create `src/engine/typography.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { assessMeasure, computeTypeScale, DEFAULT_TYPOGRAPHY } from "./typography";

describe("Fluid typography scale and measure checks", () => {
  it("generates all 7 scale steps with valid CSS clamp() strings", () => {
    const steps = computeTypeScale(DEFAULT_TYPOGRAPHY);
    expect(steps.map((s) => s.name)).toEqual(["xs", "sm", "base", "lg", "xl", "2xl", "3xl"]);

    const base = steps.find((s) => s.name === "base")!;
    expect(base.minPx).toBeCloseTo(16, 4);
    expect(base.maxPx).toBeCloseTo(18, 4);
    expect(base.clampCss).toMatch(/^clamp\(1rem, .*rem \+ .*vw, 1\.125rem\)$/);

    const xl = steps.find((s) => s.name === "xl")!;
    expect(xl.minPx).toBeCloseTo(16 * 1.2 * 1.2, 3);
    expect(xl.maxPx).toBeCloseTo(18 * 1.25 * 1.25, 3);
  });

  it("assesses line-length measure warnings cleanly", () => {
    expect(assessMeasure(38).status).toBe("narrow");
    expect(assessMeasure(65).status).toBe("optimal");
    expect(assessMeasure(82).status).toBe("wide");
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run src/data/presets.test.ts src/engine/typography.test.ts`
Expected: FAIL because files do not exist.

- [ ] **Step 3: Implement `src/data/presets.ts` and `src/engine/typography.ts`**

Create `src/data/presets.ts`:
```ts
export type ThemeMode = "light" | "dark";
export type ContrastLevel = "AA" | "AAA";

export const TOKEN_KEYS = [
  "background",
  "surface",
  "surfaceMuted",
  "foreground",
  "foregroundMuted",
  "primary",
  "primaryForeground",
  "secondary",
  "secondaryForeground",
  "border",
  "focusRing",
  "success",
  "successForeground",
  "warning",
  "warningForeground",
  "danger",
  "dangerForeground",
] as const;

export type TokenKey = (typeof TOKEN_KEYS)[number];
export type SemanticTokens = Record<TokenKey, string>;
export type TokenGroup = "surfaces" | "text" | "brand" | "chrome" | "status";

export interface TokenMetadata {
  key: TokenKey;
  label: string;
  group: TokenGroup;
  description: string;
}

export const TOKEN_METADATA: ReadonlyArray<TokenMetadata> = [
  { key: "background", label: "Background", group: "surfaces", description: "Main page canvas" },
  { key: "surface", label: "Surface", group: "surfaces", description: "Card and panel container" },
  { key: "surfaceMuted", label: "Muted surface", group: "surfaces", description: "Subtle inset block" },
  { key: "foreground", label: "Foreground", group: "text", description: "Primary reading ink" },
  { key: "foregroundMuted", label: "Muted text", group: "text", description: "Secondary metadata copy" },
  { key: "primary", label: "Primary", group: "brand", description: "Primary button and link accent" },
  { key: "primaryForeground", label: "Primary text", group: "brand", description: "Label inside primary button" },
  { key: "secondary", label: "Secondary", group: "brand", description: "Secondary control surface" },
  { key: "secondaryForeground", label: "Secondary text", group: "brand", description: "Label inside secondary control" },
  { key: "border", label: "Border", group: "chrome", description: "Input and card boundaries" },
  { key: "focusRing", label: "Focus ring", group: "chrome", description: "Keyboard focus outline" },
  { key: "success", label: "Success", group: "status", description: "Positive confirmation fill" },
  { key: "successForeground", label: "Success text", group: "status", description: "Text on success fill" },
  { key: "warning", label: "Warning", group: "status", description: "Caution banner fill" },
  { key: "warningForeground", label: "Warning text", group: "status", description: "Text on warning fill" },
  { key: "danger", label: "Danger", group: "status", description: "Destructive or error fill" },
  { key: "dangerForeground", label: "Danger text", group: "status", description: "Text on danger fill" },
];

export interface ContrastPairSpec {
  id: string;
  label: string;
  foreground: TokenKey;
  background: TokenKey;
  category: "text" | "ui";
  aaMinRatio: number;
  aaaMinRatio: number;
}

export const CONTRAST_PAIRS: ReadonlyArray<ContrastPairSpec> = [
  { id: "fg-bg", label: "Body text on background", foreground: "foreground", background: "background", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "fg-surface", label: "Card text on surface", foreground: "foreground", background: "surface", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "fg-muted-bg", label: "Muted text on background", foreground: "foregroundMuted", background: "background", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "fg-muted-surface", label: "Muted text on surface", foreground: "foregroundMuted", background: "surface", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "fg-surface-muted", label: "Body text on muted surface", foreground: "foreground", background: "surfaceMuted", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "primary-fg-fill", label: "Primary button text", foreground: "primaryForeground", background: "primary", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "secondary-fg-fill", label: "Secondary button text", foreground: "secondaryForeground", background: "secondary", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "primary-on-bg", label: "Primary link on background", foreground: "primary", background: "background", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "primary-on-surface", label: "Primary link on surface", foreground: "primary", background: "surface", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "border-on-bg", label: "Border on background", foreground: "border", background: "background", category: "ui", aaMinRatio: 3.0, aaaMinRatio: 3.0 },
  { id: "border-on-surface", label: "Input border on surface", foreground: "border", background: "surface", category: "ui", aaMinRatio: 3.0, aaaMinRatio: 3.0 },
  { id: "focus-on-bg", label: "Focus ring on background", foreground: "focusRing", background: "background", category: "ui", aaMinRatio: 3.0, aaaMinRatio: 3.0 },
  { id: "focus-on-surface", label: "Focus ring on surface", foreground: "focusRing", background: "surface", category: "ui", aaMinRatio: 3.0, aaaMinRatio: 3.0 },
  { id: "success-fg-fill", label: "Success status text", foreground: "successForeground", background: "success", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "warning-fg-fill", label: "Warning status text", foreground: "warningForeground", background: "warning", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
  { id: "danger-fg-fill", label: "Danger status text", foreground: "dangerForeground", background: "danger", category: "text", aaMinRatio: 4.5, aaaMinRatio: 7.0 },
];

export interface PresetDefinition {
  id: string;
  name: string;
  description: string;
  tokens: Record<ThemeMode, SemanticTokens>;
}

export const PRESETS: ReadonlyArray<PresetDefinition> = [
  {
    id: "editorial-paper",
    name: "Editorial Paper",
    description: "Warm paper surfaces with deep zinc ink and cobalt blue actions",
    tokens: {
      light: {
        background: "#FAF8F5",
        surface: "#FFFFFF",
        surfaceMuted: "#EFECE6",
        foreground: "#18181B",
        foregroundMuted: "#52525B",
        primary: "#1D4ED8",
        primaryForeground: "#FFFFFF",
        secondary: "#E4E4E7",
        secondaryForeground: "#18181B",
        border: "#8E8E98",
        focusRing: "#1D4ED8",
        success: "#15803D",
        successForeground: "#FFFFFF",
        warning: "#B45309",
        warningForeground: "#FFFFFF",
        danger: "#B91C1C",
        dangerForeground: "#FFFFFF",
      },
      dark: {
        background: "#141413",
        surface: "#1E1E1C",
        surfaceMuted: "#2A2A27",
        foreground: "#F4F1EA",
        foregroundMuted: "#B8B5AD",
        primary: "#60A5FA",
        primaryForeground: "#0B1220",
        secondary: "#32322E",
        secondaryForeground: "#F4F1EA",
        border: "#76766E",
        focusRing: "#93C5FD",
        success: "#4ADE80",
        successForeground: "#052E16",
        warning: "#FBBF24",
        warningForeground: "#1C1003",
        danger: "#F87171",
        dangerForeground: "#1F0707",
      },
    },
  },
  {
    id: "terminal-slate",
    name: "Terminal Slate",
    description: "Crisp neutral slate with high-visibility emerald accents",
    tokens: {
      light: {
        background: "#F4F4F5",
        surface: "#FFFFFF",
        surfaceMuted: "#E4E4E7",
        foreground: "#09090B",
        foregroundMuted: "#4B4B53",
        primary: "#047857",
        primaryForeground: "#FFFFFF",
        secondary: "#D4D4D8",
        secondaryForeground: "#09090B",
        border: "#7E7E87",
        focusRing: "#047857",
        success: "#047857",
        successForeground: "#FFFFFF",
        warning: "#A16207",
        warningForeground: "#FFFFFF",
        danger: "#BE123C",
        dangerForeground: "#FFFFFF",
      },
      dark: {
        background: "#09090B",
        surface: "#131316",
        surfaceMuted: "#1E1E24",
        foreground: "#FAFAFA",
        foregroundMuted: "#A1A1AA",
        primary: "#34D399",
        primaryForeground: "#022C22",
        secondary: "#27272A",
        secondaryForeground: "#FAFAFA",
        border: "#686873",
        focusRing: "#6EE7B7",
        success: "#34D399",
        successForeground: "#022C22",
        warning: "#FACC15",
        warningForeground: "#1A1402",
        danger: "#FB7185",
        dangerForeground: "#22050B",
      },
    },
  },
  {
    id: "warm-harbor",
    name: "Warm Harbor",
    description: "Coastal sand and deep navy paired with teal and amber tokens",
    tokens: {
      light: {
        background: "#F6F3EC",
        surface: "#FFFDF9",
        surfaceMuted: "#EAE3D5",
        foreground: "#102A43",
        foregroundMuted: "#486581",
        primary: "#0F528A",
        primaryForeground: "#FFFFFF",
        secondary: "#D9E2EC",
        secondaryForeground: "#102A43",
        border: "#728397",
        focusRing: "#0F528A",
        success: "#0E7490",
        successForeground: "#FFFFFF",
        warning: "#9A3412",
        warningForeground: "#FFFFFF",
        danger: "#9F1239",
        dangerForeground: "#FFFFFF",
      },
      dark: {
        background: "#0B192C",
        surface: "#12263F",
        surfaceMuted: "#1B3554",
        foreground: "#F0F4F8",
        foregroundMuted: "#BCCCDC",
        primary: "#63B3ED",
        primaryForeground: "#081C30",
        secondary: "#243B53",
        secondaryForeground: "#F0F4F8",
        border: "#627D98",
        focusRing: "#90CDF4",
        success: "#2DD4BF",
        successForeground: "#042F2E",
        warning: "#F59E0B",
        warningForeground: "#1E1102",
        danger: "#FDA4AF",
        dangerForeground: "#2B060F",
      },
    },
  },
];

export const DEFAULT_PRESET: PresetDefinition = PRESETS[0];
```

Create `src/engine/typography.ts`:
```ts
export interface TypographyConfig {
  minBasePx: number;
  maxBasePx: number;
  minRatio: number;
  maxRatio: number;
  minViewportPx: number;
  maxViewportPx: number;
  measureCh: number;
}

export const TYPOGRAPHY_BOUNDS = {
  minBasePx: { min: 14, max: 20 },
  maxBasePx: { min: 16, max: 24 },
  minRatio: { min: 1.125, max: 1.333 },
  maxRatio: { min: 1.2, max: 1.5 },
  minViewportPx: { min: 320, max: 480 },
  maxViewportPx: { min: 1024, max: 1600 },
  measureCh: { min: 40, max: 90 },
} as const;

export const DEFAULT_TYPOGRAPHY: TypographyConfig = {
  minBasePx: 16,
  maxBasePx: 18,
  minRatio: 1.2,
  maxRatio: 1.25,
  minViewportPx: 375,
  maxViewportPx: 1280,
  measureCh: 65,
};

export interface TypeStep {
  name: "xs" | "sm" | "base" | "lg" | "xl" | "2xl" | "3xl";
  exponent: number;
  minPx: number;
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

function round4(n: number): number {
  return Number(n.toFixed(4));
}

export function computeTypeScale(config: TypographyConfig): TypeStep[] {
  const viewportSpan = Math.max(1, config.maxViewportPx - config.minViewportPx);

  return STEPS.map(({ name, exponent }) => {
    const rawMinPx = config.minBasePx * Math.pow(config.minRatio, exponent);
    const rawMaxPx = config.maxBasePx * Math.pow(config.maxRatio, exponent);
    const minPx = Math.min(rawMinPx, rawMaxPx);
    const maxPx = Math.max(rawMinPx, rawMaxPx);

    const slope = (maxPx - minPx) / viewportSpan;
    const interceptRem = (minPx - slope * config.minViewportPx) / 16;
    const slopeVw = slope * 100;
    const minRem = round4(minPx / 16);
    const maxRem = round4(maxPx / 16);
    const sign = slopeVw >= 0 ? "+" : "-";

    const clampCss = `clamp(${minRem}rem, ${round4(interceptRem)}rem ${sign} ${round4(Math.abs(slopeVw))}vw, ${maxRem}rem)`;

    return {
      name,
      exponent,
      minPx: Number(minPx.toFixed(2)),
      maxPx: Number(maxPx.toFixed(2)),
      clampCss,
    };
  });
}

export interface MeasureAssessment {
  status: "narrow" | "optimal" | "wide";
  label: string;
}

export function assessMeasure(measureCh: number): MeasureAssessment {
  if (measureCh < 45) {
    return { status: "narrow", label: "Too narrow: causes frequent hyphenation or choppy line breaks." };
  }
  if (measureCh > 75) {
    return { status: "wide", label: "Too wide: harder for readers to track from line end back to start." };
  }
  return { status: "optimal", label: "Optimal measure: comfortable 45 to 75 characters per line." };
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run src/data/presets.test.ts src/engine/typography.test.ts`
Expected: PASS (all presets pass 16/16 AA checks in light & dark; typography tests pass).

- [ ] **Step 5: Commit**

Run:
```bash
git add src/data/presets.ts src/data/presets.test.ts src/engine/typography.ts src/engine/typography.test.ts
git commit -m "feat: add verified presets and fluid typography scale engine"
```

---

### Task 6: Token Exporters and URL Hash State Persistence

**Files:**
- Create: `src/engine/export.ts`, `src/engine/urlState.ts`
- Test: `src/engine/export.test.ts`, `src/engine/urlState.test.ts`

- [ ] **Step 1: Write failing tests (`src/engine/export.test.ts` and `src/engine/urlState.test.ts`)**

Create `src/engine/export.test.ts`:
```ts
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
```

Create `src/engine/urlState.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import {
  createDefaultWorkspaceState,
  decodeWorkspaceHash,
  encodeWorkspaceHash,
} from "./urlState";

describe("URL hash state encoding and validation", () => {
  it("round-trips a full WorkspaceState through base64url hash", () => {
    const initial = createDefaultWorkspaceState();
    initial.activeTheme = "dark";
    initial.targetLevel = "AAA";
    initial.cvdMode = "deuteranopia";
    initial.tokens.dark.primary = "#38BDF8";
    initial.typography.measureCh = 60;

    const hash = encodeWorkspaceHash(initial);
    expect(hash.startsWith("#s=")).toBe(true);

    const decoded = decodeWorkspaceHash(hash);
    expect(decoded.warning).toBeNull();
    expect(decoded.state).toEqual(initial);
  });

  it("returns default state with no warning when hash is empty", () => {
    const decoded = decodeWorkspaceHash("");
    expect(decoded.warning).toBeNull();
    expect(decoded.state).toEqual(createDefaultWorkspaceState());
  });

  it("falls back safely with warning on corrupted base64 or bad token hex", () => {
    const badBase64 = decodeWorkspaceHash("#s=not_valid_json!!!");
    expect(badBase64.warning).not.toBeNull();
    expect(badBase64.state).toEqual(createDefaultWorkspaceState());

    const invalidPayload = btoa(
      JSON.stringify({ v: 1, activeTheme: "light", tokens: { light: { primary: "bad" } } })
    )
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
    const badHex = decodeWorkspaceHash(`#s=${invalidPayload}`);
    expect(badHex.warning).not.toBeNull();
    expect(badHex.state).toEqual(createDefaultWorkspaceState());
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run src/engine/export.test.ts src/engine/urlState.test.ts`
Expected: FAIL because `./export` and `./urlState` do not exist.

- [ ] **Step 3: Implement `src/engine/export.ts` and `src/engine/urlState.ts`**

Create `src/engine/export.ts`:
```ts
import { TOKEN_KEYS, type SemanticTokens, type ThemeMode, type TokenKey } from "../data/presets";
import { computeTypeScale, type TypographyConfig } from "./typography";

function toKebabCase(key: TokenKey): string {
  return key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

export function exportCssVariables(
  tokens: Record<ThemeMode, SemanticTokens>,
  typography: TypographyConfig
): string {
  const scale = computeTypeScale(typography);
  const lightVars = TOKEN_KEYS.map(
    (k) => `  --cc-${toKebabCase(k)}: ${tokens.light[k]};`
  ).join("\n");
  const darkVars = TOKEN_KEYS.map(
    (k) => `  --cc-${toKebabCase(k)}: ${tokens.dark[k]};`
  ).join("\n");
  const typeVars = scale.map((s) => `  --text-${s.name}: ${s.clampCss};`).join("\n");

  return [
    ":root {",
    lightVars,
    typeVars,
    `  --measure-prose: ${typography.measureCh}ch;`,
    "}",
    "",
    '[data-theme="dark"] {',
    darkVars,
    "}",
  ].join("\n");
}

export function exportTailwindV4Theme(
  tokens: Record<ThemeMode, SemanticTokens>,
  typography: TypographyConfig
): string {
  const scale = computeTypeScale(typography);
  const lightThemeVars = TOKEN_KEYS.map(
    (k) => `  --color-${toKebabCase(k)}: ${tokens.light[k]};`
  ).join("\n");
  const typeThemeVars = scale.map((s) => `  --text-${s.name}: ${s.clampCss};`).join("\n");
  const darkOverrides = TOKEN_KEYS.map(
    (k) => `  --color-${toKebabCase(k)}: ${tokens.dark[k]};`
  ).join("\n");

  return [
    "@theme {",
    lightThemeVars,
    typeThemeVars,
    `  --spacing-prose-measure: ${typography.measureCh}ch;`,
    "}",
    "",
    '[data-theme="dark"] {',
    darkOverrides,
    "}",
  ].join("\n");
}

export function exportDesignTokensJson(
  tokens: Record<ThemeMode, SemanticTokens>,
  typography: TypographyConfig
): string {
  const scale = computeTypeScale(typography);

  const mapTheme = (themeTokens: SemanticTokens) => {
    const out: Record<string, { $type: "color"; $value: string }> = {};
    for (const key of TOKEN_KEYS) {
      out[key] = { $type: "color", $value: themeTokens[key] };
    }
    return out;
  };

  const typographyObj: Record<string, { $type: "dimension"; $value: string }> = {};
  for (const step of scale) {
    typographyObj[step.name] = { $type: "dimension", $value: step.clampCss };
  }
  typographyObj.measure = { $type: "dimension", $value: `${typography.measureCh}ch` };

  return JSON.stringify(
    {
      light: mapTheme(tokens.light),
      dark: mapTheme(tokens.dark),
      typography: typographyObj,
    },
    null,
    2
  );
}
```

Create `src/engine/urlState.ts`:
```ts
import {
  DEFAULT_PRESET,
  TOKEN_KEYS,
  type ContrastLevel,
  type SemanticTokens,
  type ThemeMode,
} from "../data/presets";
import type { CvdMode } from "./cvd";
import {
  DEFAULT_TYPOGRAPHY,
  TYPOGRAPHY_BOUNDS,
  type TypographyConfig,
} from "./typography";

export interface WorkspaceState {
  activePresetId: string;
  activeTheme: ThemeMode;
  targetLevel: ContrastLevel;
  cvdMode: CvdMode;
  tokens: Record<ThemeMode, SemanticTokens>;
  typography: TypographyConfig;
}

export interface UrlDecodeResult {
  state: WorkspaceState;
  warning: string | null;
}

const VALID_HEX_RE = /^#[0-9A-F]{6}$/i;
const VALID_CVD: ReadonlySet<string> = new Set([
  "none",
  "deuteranopia",
  "protanopia",
  "tritanopia",
  "grayscale",
]);

export function createDefaultWorkspaceState(): WorkspaceState {
  return {
    activePresetId: DEFAULT_PRESET.id,
    activeTheme: "light",
    targetLevel: "AA",
    cvdMode: "none",
    tokens: {
      light: { ...DEFAULT_PRESET.tokens.light },
      dark: { ...DEFAULT_PRESET.tokens.dark },
    },
    typography: { ...DEFAULT_TYPOGRAPHY },
  };
}

function toBase64Url(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (encoded.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeWorkspaceHash(state: WorkspaceState): string {
  const payload = { v: 1, ...state };
  return `#s=${toBase64Url(JSON.stringify(payload))}`;
}

function validateThemeTokens(raw: unknown): SemanticTokens | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const out = {} as SemanticTokens;
  for (const key of TOKEN_KEYS) {
    const val = obj[key];
    if (typeof val !== "string" || !VALID_HEX_RE.test(val)) {
      return null;
    }
    out[key] = val.toUpperCase();
  }
  return out;
}

function inRange(val: unknown, min: number, max: number): val is number {
  return typeof val === "number" && Number.isFinite(val) && val >= min && val <= max;
}

function validateTypography(raw: unknown): TypographyConfig | null {
  if (!raw || typeof raw !== "object") return null;
  const t = raw as Record<string, unknown>;
  if (
    !inRange(t.minBasePx, TYPOGRAPHY_BOUNDS.minBasePx.min, TYPOGRAPHY_BOUNDS.minBasePx.max) ||
    !inRange(t.maxBasePx, TYPOGRAPHY_BOUNDS.maxBasePx.min, TYPOGRAPHY_BOUNDS.maxBasePx.max) ||
    !inRange(t.minRatio, TYPOGRAPHY_BOUNDS.minRatio.min, TYPOGRAPHY_BOUNDS.minRatio.max) ||
    !inRange(t.maxRatio, TYPOGRAPHY_BOUNDS.maxRatio.min, TYPOGRAPHY_BOUNDS.maxRatio.max) ||
    !inRange(t.minViewportPx, TYPOGRAPHY_BOUNDS.minViewportPx.min, TYPOGRAPHY_BOUNDS.minViewportPx.max) ||
    !inRange(t.maxViewportPx, TYPOGRAPHY_BOUNDS.maxViewportPx.min, TYPOGRAPHY_BOUNDS.maxViewportPx.max) ||
    !inRange(t.measureCh, TYPOGRAPHY_BOUNDS.measureCh.min, TYPOGRAPHY_BOUNDS.measureCh.max)
  ) {
    return null;
  }
  if (t.maxViewportPx <= t.minViewportPx || t.maxBasePx < t.minBasePx) {
    return null;
  }
  return {
    minBasePx: t.minBasePx,
    maxBasePx: t.maxBasePx,
    minRatio: t.minRatio,
    maxRatio: t.maxRatio,
    minViewportPx: t.minViewportPx,
    maxViewportPx: t.maxViewportPx,
    measureCh: t.measureCh,
  };
}

export function decodeWorkspaceHash(hash: string): UrlDecodeResult {
  const trimmed = hash.trim();
  if (!trimmed || trimmed === "#") {
    return { state: createDefaultWorkspaceState(), warning: null };
  }
  if (!trimmed.startsWith("#s=")) {
    return {
      state: createDefaultWorkspaceState(),
      warning: "Unrecognized share link format; loaded the default Editorial Paper preset.",
    };
  }

  try {
    const rawJson = fromBase64Url(trimmed.slice(3));
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;

    if (parsed.v !== 1) {
      return {
        state: createDefaultWorkspaceState(),
        warning: "Unsupported share link version; loaded the default Editorial Paper preset.",
      };
    }

    const activeTheme = parsed.activeTheme === "light" || parsed.activeTheme === "dark"
      ? parsed.activeTheme
      : null;
    const targetLevel = parsed.targetLevel === "AA" || parsed.targetLevel === "AAA"
      ? parsed.targetLevel
      : null;
    const cvdMode = typeof parsed.cvdMode === "string" && VALID_CVD.has(parsed.cvdMode)
      ? (parsed.cvdMode as CvdMode)
      : null;

    const rawTokens = parsed.tokens as Record<string, unknown> | undefined;
    const light = validateThemeTokens(rawTokens?.light);
    const dark = validateThemeTokens(rawTokens?.dark);
    const typography = validateTypography(parsed.typography);

    if (!activeTheme || !targetLevel || !cvdMode || !light || !dark || !typography) {
      return {
        state: createDefaultWorkspaceState(),
        warning: "Share link contained invalid palette values; loaded the default Editorial Paper preset.",
      };
    }

    const activePresetId =
      typeof parsed.activePresetId === "string" && parsed.activePresetId.length > 0
        ? parsed.activePresetId
        : "custom";

    return {
      state: {
        activePresetId,
        activeTheme,
        targetLevel,
        cvdMode,
        tokens: { light, dark },
        typography,
      },
      warning: null,
    };
  } catch {
    return {
      state: createDefaultWorkspaceState(),
      warning: "Could not decode share link; loaded the default Editorial Paper preset.",
    };
  }
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run src/engine/export.test.ts src/engine/urlState.test.ts`
Expected: PASS (all 6 tests green).

- [ ] **Step 5: Commit**

Run:
```bash
git add src/engine/export.ts src/engine/export.test.ts src/engine/urlState.ts src/engine/urlState.test.ts
git commit -m "feat: add CSS/Tailwind/JSON exporters and validated URL hash state"
```

---

### Task 7: Workspace State Reducer and shadcn-Style UI Primitives

**Files:**
- Create: `src/state/workspace.ts`, `src/state/workspace.test.ts`
- Create: `src/components/ui/button.tsx`, `src/components/ui/card.tsx`, `src/components/ui/input.tsx`, `src/components/ui/tabs.tsx`, `src/components/ui/slider.tsx`, `src/components/ui/dialog.tsx`

- [ ] **Step 1: Write failing test (`src/state/workspace.test.ts`)**

```ts
import { describe, expect, it } from "vitest";
import { createInitialStoreState, workspaceReducer } from "./workspace";

describe("Workspace state reducer", () => {
  it("updates a token in the active theme and switches preset to custom", () => {
    const initial = createInitialStoreState("");
    const next = workspaceReducer(initial, {
      type: "UPDATE_TOKEN",
      key: "primary",
      hex: "#0F766E",
    });
    expect(next.workspace.tokens.light.primary).toBe("#0F766E");
    expect(next.workspace.activePresetId).toBe("custom");
  });

  it("applies Smart Fix with undo snapshot and restores on UNDO_FIX", () => {
    let state = createInitialStoreState("");
    state = workspaceReducer(state, {
      type: "UPDATE_TOKEN",
      key: "foreground",
      hex: "#CCCCCC",
    });
    const fixed = workspaceReducer(state, {
      type: "APPLY_SMART_FIX",
      key: "foreground",
      hex: "#52525B",
      note: "Adjusted foreground to #52525B (7.2:1)",
    });

    expect(fixed.workspace.tokens.light.foreground).toBe("#52525B");
    expect(fixed.undoStack).toHaveLength(1);
    expect(fixed.statusNotice).toContain("#52525B");

    const undone = workspaceReducer(fixed, { type: "UNDO_FIX" });
    expect(undone.workspace.tokens.light.foreground).toBe("#CCCCCC");
    expect(undone.undoStack).toHaveLength(0);
  });

  it("loads a named preset cleanly and clears undo stack", () => {
    const initial = createInitialStoreState("");
    const switched = workspaceReducer(initial, {
      type: "SELECT_PRESET",
      presetId: "terminal-slate",
    });
    expect(switched.workspace.activePresetId).toBe("terminal-slate");
    expect(switched.workspace.tokens.light.primary).toBe("#047857");
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run src/state/workspace.test.ts`
Expected: FAIL because `./workspace` does not exist.

- [ ] **Step 3: Implement `src/state/workspace.ts` and `src/components/ui/*`**

Create `src/state/workspace.ts`:
```ts
import {
  PRESETS,
  type ContrastLevel,
  type SemanticTokens,
  type ThemeMode,
  type TokenKey,
} from "../data/presets";
import type { CvdMode } from "../engine/cvd";
import type { TypographyConfig } from "../engine/typography";
import { decodeWorkspaceHash, type WorkspaceState } from "../engine/urlState";

export interface WorkspaceStoreState {
  workspace: WorkspaceState;
  undoStack: Array<Record<ThemeMode, SemanticTokens>>;
  warning: string | null;
  statusNotice: string | null;
}

export type WorkspaceAction =
  | { type: "SET_THEME"; theme: ThemeMode }
  | { type: "SET_TARGET_LEVEL"; level: ContrastLevel }
  | { type: "SET_CVD_MODE"; mode: CvdMode }
  | { type: "SELECT_PRESET"; presetId: string }
  | { type: "UPDATE_TOKEN"; key: TokenKey; hex: string }
  | { type: "APPLY_SMART_FIX"; key: TokenKey; hex: string; note: string }
  | { type: "UNDO_FIX" }
  | { type: "UPDATE_TYPOGRAPHY"; patch: Partial<TypographyConfig> }
  | { type: "RESET_FROM_HASH"; hash: string }
  | { type: "DISMISS_WARNING" };

export function createInitialStoreState(hash: string): WorkspaceStoreState {
  const { state, warning } = decodeWorkspaceHash(hash);
  return {
    workspace: state,
    undoStack: [],
    warning,
    statusNotice: null,
  };
}

function cloneTokens(
  tokens: Record<ThemeMode, SemanticTokens>
): Record<ThemeMode, SemanticTokens> {
  return {
    light: { ...tokens.light },
    dark: { ...tokens.dark },
  };
}

export function workspaceReducer(
  state: WorkspaceStoreState,
  action: WorkspaceAction
): WorkspaceStoreState {
  switch (action.type) {
    case "SET_THEME":
      return {
        ...state,
        workspace: { ...state.workspace, activeTheme: action.theme },
      };

    case "SET_TARGET_LEVEL":
      return {
        ...state,
        workspace: { ...state.workspace, targetLevel: action.level },
      };

    case "SET_CVD_MODE":
      return {
        ...state,
        workspace: { ...state.workspace, cvdMode: action.mode },
      };

    case "SELECT_PRESET": {
      const preset = PRESETS.find((p) => p.id === action.presetId);
      if (!preset) return state;
      return {
        ...state,
        workspace: {
          ...state.workspace,
          activePresetId: preset.id,
          tokens: cloneTokens(preset.tokens),
        },
        undoStack: [],
        statusNotice: `Loaded preset ${preset.name}.`,
      };
    }

    case "UPDATE_TOKEN": {
      const theme = state.workspace.activeTheme;
      const nextHex = action.hex.toUpperCase();
      if (state.workspace.tokens[theme][action.key] === nextHex) {
        return state;
      }
      const nextTokens = cloneTokens(state.workspace.tokens);
      nextTokens[theme][action.key] = nextHex;
      return {
        ...state,
        workspace: {
          ...state.workspace,
          activePresetId: "custom",
          tokens: nextTokens,
        },
      };
    }

    case "APPLY_SMART_FIX": {
      const theme = state.workspace.activeTheme;
      const snapshot = cloneTokens(state.workspace.tokens);
      const nextTokens = cloneTokens(state.workspace.tokens);
      nextTokens[theme][action.key] = action.hex.toUpperCase();
      return {
        ...state,
        workspace: {
          ...state.workspace,
          activePresetId: "custom",
          tokens: nextTokens,
        },
        undoStack: [...state.undoStack.slice(-19), snapshot],
        statusNotice: action.note,
      };
    }

    case "UNDO_FIX": {
      if (state.undoStack.length === 0) return state;
      const previous = state.undoStack[state.undoStack.length - 1];
      return {
        ...state,
        workspace: {
          ...state.workspace,
          activePresetId: "custom",
          tokens: previous,
        },
        undoStack: state.undoStack.slice(0, -1),
        statusNotice: "Reverted last Smart Fix change.",
      };
    }

    case "UPDATE_TYPOGRAPHY": {
      const nextTypo = { ...state.workspace.typography, ...action.patch };
      if (nextTypo.maxViewportPx <= nextTypo.minViewportPx) {
        nextTypo.maxViewportPx = Math.max(1024, nextTypo.minViewportPx + 100);
      }
      if (nextTypo.maxBasePx < nextTypo.minBasePx) {
        nextTypo.maxBasePx = nextTypo.minBasePx;
      }
      return {
        ...state,
        workspace: {
          ...state.workspace,
          typography: nextTypo,
        },
      };
    }

    case "RESET_FROM_HASH": {
      const { state: decoded, warning } = decodeWorkspaceHash(action.hash);
      return {
        workspace: decoded,
        undoStack: [],
        warning,
        statusNotice: null,
      };
    }

    case "DISMISS_WARNING":
      return { ...state, warning: null };
  }
}
```

Create `src/components/ui/button.tsx`:
```tsx
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 rounded-md text-sm font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-[var(--ui-accent)] text-[var(--ui-accent-text)] hover:opacity-90",
        outline:
          "border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text)] hover:bg-[var(--ui-surface-subtle)]",
        ghost: "text-[var(--ui-text)] hover:bg-[var(--ui-surface-subtle)]",
      },
      size: {
        default: "h-9 px-3.5 py-2",
        sm: "h-8 px-2.5 text-xs",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
```

Create `src/components/ui/card.tsx`:
```tsx
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text)]",
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-1 px-4 py-3 border-b border-[var(--ui-border)]", className)} {...props} />;
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("text-base font-semibold tracking-tight", className)} {...props} />;
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-4", className)} {...props} />;
}
```

Create `src/components/ui/input.tsx`:
```tsx
import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "flex h-9 w-full rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-sm text-[var(--ui-text)] placeholder:text-[var(--ui-text-muted)] disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-[#B91C1C]",
        className
      )}
      {...props}
    />
  );
}
```

Create `src/components/ui/tabs.tsx`:
```tsx
import {
  createContext,
  useContext,
  useId,
  useRef,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

interface TabsContextValue {
  value: string;
  onValueChange: (val: string) => void;
  baseId: string;
}

const TabsContext = createContext<TabsContextValue | null>(null);

export function Tabs({
  value,
  onValueChange,
  children,
  className,
}: {
  value: string;
  onValueChange: (val: string) => void;
  children: ReactNode;
  className?: string;
}) {
  const baseId = useId();
  return (
    <TabsContext.Provider value={{ value, onValueChange, baseId }}>
      <div className={cn("flex flex-col gap-4", className)}>{children}</div>
    </TabsContext.Provider>
  );
}

export function TabsList({
  children,
  className,
  "aria-label": ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  "aria-label": string;
}) {
  const listRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const tabs = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []
    );
    const currentIndex = tabs.findIndex((el) => el === document.activeElement);
    if (currentIndex === -1 || tabs.length === 0) return;
    const delta = e.key === "ArrowRight" ? 1 : -1;
    const next = tabs[(currentIndex + delta + tabs.length) % tabs.length];
    e.preventDefault();
    next.focus();
    next.click();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={cn(
        "inline-flex flex-wrap items-center gap-1 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-1",
        className
      )}
    >
      {children}
    </div>
  );
}

export function TabsTrigger({
  value,
  children,
  className,
}: {
  value: string;
  children: ReactNode;
  className?: string;
}) {
  const ctx = useContext(TabsContext)!;
  const selected = ctx.value === value;
  return (
    <button
      type="button"
      role="tab"
      id={`${ctx.baseId}-tab-${value}`}
      aria-controls={`${ctx.baseId}-panel-${value}`}
      aria-selected={selected}
      tabIndex={selected ? 0 : -1}
      onClick={() => ctx.onValueChange(value)}
      className={cn(
        "rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-150 cursor-pointer",
        selected
          ? "bg-[var(--ui-surface)] text-[var(--ui-text)] shadow-xs"
          : "text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]",
        className
      )}
    >
      {children}
    </button>
  );
}

export function TabsContent({
  value,
  children,
  className,
}: {
  value: string;
  children: ReactNode;
  className?: string;
}) {
  const ctx = useContext(TabsContext)!;
  if (ctx.value !== value) return null;
  return (
    <div
      role="tabpanel"
      id={`${ctx.baseId}-panel-${value}`}
      aria-labelledby={`${ctx.baseId}-tab-${value}`}
      tabIndex={0}
      className={className}
    >
      {children}
    </div>
  );
}
```

Create `src/components/ui/slider.tsx`:
```tsx
import { useId } from "react";
import { cn } from "@/lib/utils";

export interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  className?: string;
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
  className,
}: SliderProps) {
  const id = useId();
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-center justify-between text-sm">
        <label htmlFor={id} className="font-medium text-[var(--ui-text)]">
          {label}
        </label>
        <span className="font-mono text-sm tabular-nums text-[var(--ui-text-muted)]">
          {value}
          {unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--ui-accent)] cursor-pointer"
      />
    </div>
  );
}
```

Create `src/components/ui/dialog.tsx`:
```tsx
import { useEffect, useId, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className={cn(
          "w-full max-w-2xl rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] p-5 shadow-xl",
          className
        )}
      >
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[var(--ui-border)]">
          <div>
            <h2 id={titleId} className="text-lg font-semibold text-[var(--ui-text)]">
              {title}
            </h2>
            {description && (
              <p id={descId} className="text-sm text-[var(--ui-text-muted)]">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="rounded-md p-1.5 text-[var(--ui-text-muted)] hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-text)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="pt-4">{children}</div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run src/state/workspace.test.ts`
Expected: PASS (all 3 tests green).

- [ ] **Step 5: Commit**

Run:
```bash
git add src/state/ src/components/ui/
git commit -m "feat: add workspace state reducer and accessible UI primitives"
```

---

### Task 8: Workbench Panels (`HeaderBar`, `TokenEditor`, `ContrastMatrix`, `ComponentPreview`, `TypographyBuilder`, `ExportDrawer`, `App`)

**Files:**
- Create: `src/components/HeaderBar.tsx`, `src/components/TokenEditor.tsx`, `src/components/ContrastMatrix.tsx`, `src/components/ComponentPreview.tsx`, `src/components/TypographyBuilder.tsx`, `src/components/ExportDrawer.tsx`
- Modify: `src/App.tsx`

- [ ] **Step 1: Create `src/components/HeaderBar.tsx`**

```tsx
import { useState } from "react";
import { Check, Download, Link2, Moon, Sun, Undo2 } from "lucide-react";
import { PRESETS, type ThemeMode } from "@/data/presets";
import { Button } from "@/components/ui/button";

export interface HeaderBarProps {
  activePresetId: string;
  activeTheme: ThemeMode;
  canUndo: boolean;
  onSelectPreset: (presetId: string) => void;
  onSetTheme: (theme: ThemeMode) => void;
  onUndo: () => void;
  onCopyShareLink: () => Promise<void> | void;
  onOpenExport: () => void;
}

export function HeaderBar({
  activePresetId,
  activeTheme,
  canUndo,
  onSelectPreset,
  onSetTheme,
  onUndo,
  onCopyShareLink,
  onOpenExport,
}: HeaderBarProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await onCopyShareLink();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <header className="border-b border-[var(--ui-border)] bg-[var(--ui-surface)]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold tracking-tight text-[var(--ui-text)]">
            ContrastCraft
          </h1>
          <label htmlFor="preset-select" className="sr-only">
            Color preset
          </label>
          <select
            id="preset-select"
            value={activePresetId === "custom" ? "" : activePresetId}
            onChange={(e) => {
              if (e.target.value) onSelectPreset(e.target.value);
            }}
            className="h-9 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 text-sm text-[var(--ui-text)]"
          >
            {activePresetId === "custom" && <option value="">Custom palette</option>}
            {PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="radiogroup"
            aria-label="Theme mode"
            className="inline-flex rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-0.5"
          >
            <button
              type="button"
              role="radio"
              aria-checked={activeTheme === "light"}
              onClick={() => onSetTheme("light")}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-sm font-medium cursor-pointer ${
                activeTheme === "light"
                  ? "bg-[var(--ui-surface)] text-[var(--ui-text)]"
                  : "text-[var(--ui-text-muted)]"
              }`}
            >
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              Light
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={activeTheme === "dark"}
              onClick={() => onSetTheme("dark")}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-sm font-medium cursor-pointer ${
                activeTheme === "dark"
                  ? "bg-[var(--ui-surface)] text-[var(--ui-text)]"
                  : "text-[var(--ui-text-muted)]"
              }`}
            >
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              Dark
            </button>
          </div>

          <Button variant="outline" size="sm" onClick={onUndo} disabled={!canUndo}>
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            Undo fix
          </Button>

          <Button variant="outline" size="sm" onClick={handleCopy}>
            {copied ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copied ? "Copied link" : "Share link"}
          </Button>

          <Button size="sm" onClick={onOpenExport}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export tokens
          </Button>
        </div>
      </div>
    </header>
  );
}
```

- [ ] **Step 2: Create `src/components/TokenEditor.tsx`**

```tsx
import { useEffect, useState } from "react";
import {
  TOKEN_METADATA,
  type SemanticTokens,
  type ThemeMode,
  type TokenGroup,
  type TokenKey,
} from "@/data/presets";
import { formatOklch, hexToRgb, parseColor, rgbToOklch } from "@/engine/color";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const GROUPS: ReadonlyArray<{ id: TokenGroup; label: string }> = [
  { id: "surfaces", label: "Surfaces" },
  { id: "text", label: "Text" },
  { id: "brand", label: "Brand" },
  { id: "chrome", label: "Chrome" },
  { id: "status", label: "Status" },
];

function TokenFieldRow({
  tokenKey,
  label,
  description,
  hex,
  onCommit,
}: {
  tokenKey: TokenKey;
  label: string;
  description: string;
  hex: string;
  onCommit: (key: TokenKey, hex: string) => void;
}) {
  const [draft, setDraft] = useState(hex);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(hex);
    setError(null);
  }, [hex]);

  const oklchText = formatOklch(rgbToOklch(hexToRgb(hex)));
  const inputId = `token-input-${tokenKey}`;
  const pickerId = `token-picker-${tokenKey}`;
  const errorId = `token-error-${tokenKey}`;

  const handleTextChange = (nextRaw: string) => {
    setDraft(nextRaw);
    const parsed = parseColor(nextRaw);
    if (parsed.ok) {
      setError(null);
      onCommit(tokenKey, parsed.value.hex);
    } else {
      setError(parsed.error);
    }
  };

  return (
    <div className="flex flex-col gap-1.5 border-b border-[var(--ui-border)] pb-3 last:border-b-0 last:pb-0">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-sm font-medium text-[var(--ui-text)]">
          {label}
        </label>
        <span className="font-mono text-xs tabular-nums text-[var(--ui-text-muted)]">
          {oklchText}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <label htmlFor={pickerId} className="sr-only">
          {label} color picker
        </label>
        <input
          id={pickerId}
          type="color"
          value={hex}
          onChange={(e) => {
            const nextHex = e.target.value.toUpperCase();
            setDraft(nextHex);
            setError(null);
            onCommit(tokenKey, nextHex);
          }}
          className="h-9 w-10 shrink-0 cursor-pointer rounded border border-[var(--ui-border)] bg-transparent p-0.5"
        />
        <Input
          id={inputId}
          value={draft}
          onChange={(e) => handleTextChange(e.target.value)}
          aria-invalid={error !== null}
          aria-describedby={error ? errorId : undefined}
          className="font-mono"
        />
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-xs text-[#B91C1C]">
          {error}
        </p>
      ) : (
        <p className="text-xs text-[var(--ui-text-muted)]">{description}</p>
      )}
    </div>
  );
}

export function TokenEditor({
  activeTheme,
  tokens,
  onUpdateToken,
}: {
  activeTheme: ThemeMode;
  tokens: SemanticTokens;
  onUpdateToken: (key: TokenKey, hex: string) => void;
}) {
  const [group, setGroup] = useState<TokenGroup>("surfaces");
  const visibleTokens = TOKEN_METADATA.filter((item) => item.group === group);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Semantic tokens ({activeTheme})</CardTitle>
        </div>
        <div role="radiogroup" aria-label="Token group" className="flex flex-wrap gap-1 pt-1">
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              role="radio"
              aria-checked={group === g.id}
              onClick={() => setGroup(g.id)}
              className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                group === g.id
                  ? "bg-[var(--ui-accent)] text-[var(--ui-accent-text)]"
                  : "bg-[var(--ui-surface-subtle)] text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {visibleTokens.map((meta) => (
          <TokenFieldRow
            key={`${activeTheme}-${meta.key}`}
            tokenKey={meta.key}
            label={meta.label}
            description={meta.description}
            hex={tokens[meta.key]}
            onCommit={onUpdateToken}
          />
        ))}
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 3: Create `src/components/ContrastMatrix.tsx`**

```tsx
import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Wand2 } from "lucide-react";
import {
  CONTRAST_PAIRS,
  type ContrastLevel,
  type SemanticTokens,
  type ThemeMode,
  type TokenKey,
} from "@/data/presets";
import { evaluateContrast } from "@/engine/contrast";
import { solveSmartFix, type AdjustableSide } from "@/engine/solver";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function countPassing(tokens: SemanticTokens, level: ContrastLevel): number {
  let pass = 0;
  for (const pair of CONTRAST_PAIRS) {
    const target = level === "AAA" ? pair.aaaMinRatio : pair.aaMinRatio;
    const metrics = evaluateContrast(tokens[pair.foreground], tokens[pair.background]);
    if (metrics.ratio >= target) pass++;
  }
  return pass;
}

export function ContrastMatrix({
  activeTheme,
  targetLevel,
  tokensByTheme,
  statusNotice,
  onSetTargetLevel,
  onApplySmartFix,
}: {
  activeTheme: ThemeMode;
  targetLevel: ContrastLevel;
  tokensByTheme: Record<ThemeMode, SemanticTokens>;
  statusNotice: string | null;
  onSetTargetLevel: (level: ContrastLevel) => void;
  onApplySmartFix: (key: TokenKey, hex: string, note: string) => void;
}) {
  const [filterMode, setFilterMode] = useState<"all" | "failing">("all");
  const activeTokens = tokensByTheme[activeTheme];

  const lightPassing = useMemo(
    () => countPassing(tokensByTheme.light, targetLevel),
    [tokensByTheme.light, targetLevel]
  );
  const darkPassing = useMemo(
    () => countPassing(tokensByTheme.dark, targetLevel),
    [tokensByTheme.dark, targetLevel]
  );

  const rows = useMemo(() => {
    return CONTRAST_PAIRS.map((pair) => {
      const fgHex = activeTokens[pair.foreground];
      const bgHex = activeTokens[pair.background];
      const metrics = evaluateContrast(fgHex, bgHex);
      const targetRatio = targetLevel === "AAA" ? pair.aaaMinRatio : pair.aaMinRatio;
      const passes = metrics.ratio >= targetRatio;
      return { pair, fgHex, bgHex, metrics, targetRatio, passes };
    }).filter((row) => (filterMode === "all" ? true : !row.passes));
  }, [activeTokens, filterMode, targetLevel]);

  const handleFix = (
    pairLabel: string,
    fgKey: TokenKey,
    bgKey: TokenKey,
    fgHex: string,
    bgHex: string,
    side: AdjustableSide,
    targetRatio: number
  ) => {
    const result = solveSmartFix(fgHex, bgHex, side, targetRatio);
    const keyToUpdate = side === "foreground" ? fgKey : bgKey;
    const status = result.reachedTarget
      ? `Adjusted ${keyToUpdate} to ${result.hex} (${result.ratio.toFixed(2)}:1) for ${pairLabel}.`
      : `Best reachable endpoint for ${keyToUpdate} is ${result.hex} (${result.ratio.toFixed(2)}:1, below ${targetRatio}:1 target).`;
    onApplySmartFix(keyToUpdate, result.hex, status);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Contrast matrix ({activeTheme})</CardTitle>
            <p className="text-sm text-[var(--ui-text-muted)] tabular-nums">
              Light theme: {lightPassing} / {CONTRAST_PAIRS.length} passing. Dark theme: {darkPassing} /{" "}
              {CONTRAST_PAIRS.length} passing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="radiogroup"
              aria-label="Target level"
              className="inline-flex rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-0.5"
            >
              {(["AA", "AAA"] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  role="radio"
                  aria-checked={targetLevel === lvl}
                  onClick={() => onSetTargetLevel(lvl)}
                  className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    targetLevel === lvl
                      ? "bg-[var(--ui-surface)] text-[var(--ui-text)]"
                      : "text-[var(--ui-text-muted)]"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <div
              role="radiogroup"
              aria-label="Pair filter"
              className="inline-flex rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-0.5"
            >
              <button
                type="button"
                role="radio"
                aria-checked={filterMode === "all"}
                onClick={() => setFilterMode("all")}
                className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  filterMode === "all"
                    ? "bg-[var(--ui-surface)] text-[var(--ui-text)]"
                    : "text-[var(--ui-text-muted)]"
                }`}
              >
                All pairs
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={filterMode === "failing"}
                onClick={() => setFilterMode("failing")}
                className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  filterMode === "failing"
                    ? "bg-[var(--ui-surface)] text-[var(--ui-text)]"
                    : "text-[var(--ui-text-muted)]"
                }`}
              >
                Failing only
              </button>
            </div>
          </div>
        </div>
        {statusNotice && (
          <p role="status" aria-live="polite" className="text-xs font-medium text-[var(--ui-accent)] pt-1">
            {statusNotice}
          </p>
        )}
      </CardHeader>

      <CardContent className="overflow-x-auto p-0">
        {rows.length === 0 ? (
          <p className="p-6 text-sm text-[var(--ui-text-muted)]">
            All {CONTRAST_PAIRS.length} pairs pass the {targetLevel} target in {activeTheme} mode.
          </p>
        ) : (
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] text-xs font-semibold text-[var(--ui-text-muted)]">
                <th scope="col" className="px-4 py-2.5">Pair</th>
                <th scope="col" className="px-3 py-2.5">Swatches</th>
                <th scope="col" className="px-3 py-2.5">WCAG</th>
                <th scope="col" className="px-3 py-2.5">APCA Lc</th>
                <th scope="col" className="px-3 py-2.5">Status</th>
                <th scope="col" className="px-4 py-2.5 text-right">Smart Fix</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ pair, fgHex, bgHex, metrics, targetRatio, passes }) => (
                <tr key={pair.id} className="border-b border-[var(--ui-border)] last:border-b-0">
                  <th scope="row" className="px-4 py-2.5 font-medium text-[var(--ui-text)]">
                    <div>{pair.label}</div>
                    <div className="font-mono text-xs font-normal text-[var(--ui-text-muted)]">
                      {pair.foreground} on {pair.background}
                    </div>
                  </th>
                  <td className="px-3 py-2.5">
                    <span
                      className="inline-flex items-center rounded border px-2 py-0.5 font-mono text-xs"
                      style={{
                        color: fgHex,
                        backgroundColor: bgHex,
                        borderColor: "var(--ui-border)",
                      }}
                    >
                      Aa
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums">
                    {metrics.ratio.toFixed(2)}:1
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-[var(--ui-text-muted)]">
                    {metrics.apcaLc > 0 ? `+${metrics.apcaLc}` : metrics.apcaLc}
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold ${
                        passes
                          ? "bg-[#DCFCE7] text-[#14532D]"
                          : "bg-[#FEE2E2] text-[#7F1D1D]"
                      }`}
                    >
                      {passes ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {passes ? `Pass ${metrics.wcagLevel}` : `Fail (${targetRatio}:1)`}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {!passes ? (
                      <div className="inline-flex gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleFix(
                              pair.label,
                              pair.foreground,
                              pair.background,
                              fgHex,
                              bgHex,
                              "foreground",
                              targetRatio
                            )
                          }
                        >
                          <Wand2 className="h-3 w-3" aria-hidden="true" />
                          Fix FG
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleFix(
                              pair.label,
                              pair.foreground,
                              pair.background,
                              fgHex,
                              bgHex,
                              "background",
                              targetRatio
                            )
                          }
                        >
                          Fix BG
                        </Button>
                      </div>
                    ) : (
                      <span className="text-xs text-[var(--ui-text-muted)]">Compliant</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 4: Create `src/components/ComponentPreview.tsx`**

```tsx
import { useState, type CSSProperties } from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import type { SemanticTokens, ThemeMode } from "@/data/presets";
import { CVD_MODES, simulateCvd, type CvdMode } from "@/engine/cvd";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ComponentPreview({
  activeTheme,
  tokens,
  cvdMode,
  onSetCvdMode,
}: {
  activeTheme: ThemeMode;
  tokens: SemanticTokens;
  cvdMode: CvdMode;
  onSetCvdMode: (mode: CvdMode) => void;
}) {
  const [viewportWidth, setViewportWidth] = useState<"375px" | "768px" | "100%">("100%");
  const [forceFocusRing, setForceFocusRing] = useState(false);

  const sim = (hex: string) => simulateCvd(hex, cvdMode);

  const previewStyle = {
    backgroundColor: sim(tokens.background),
    color: sim(tokens.foreground),
    borderColor: sim(tokens.border),
    maxWidth: viewportWidth,
  } as CSSProperties;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>Component preview ({activeTheme})</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="cvd-select" className="text-xs font-medium text-[var(--ui-text-muted)]">
              Vision filter
            </label>
            <select
              id="cvd-select"
              value={cvdMode}
              onChange={(e) => onSetCvdMode(e.target.value as CvdMode)}
              className="h-8 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 text-xs text-[var(--ui-text)]"
            >
              {CVD_MODES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>

            <div
              role="radiogroup"
              aria-label="Preview viewport width"
              className="inline-flex rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-0.5"
            >
              {(["375px", "768px", "100%"] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  role="radio"
                  aria-checked={viewportWidth === w}
                  onClick={() => setViewportWidth(w)}
                  className={`rounded px-2 py-1 text-xs font-medium cursor-pointer ${
                    viewportWidth === w
                      ? "bg-[var(--ui-surface)] text-[var(--ui-text)]"
                      : "text-[var(--ui-text-muted)]"
                  }`}
                >
                  {w === "100%" ? "Full" : w}
                </button>
              ))}
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="bg-[var(--ui-surface-subtle)]">
        <div
          className="mx-auto rounded-lg border p-5 transition-[max-width] duration-200"
          style={previewStyle}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div
              className="rounded-lg border p-4 flex flex-col gap-3"
              style={{
                backgroundColor: sim(tokens.surface),
                borderColor: sim(tokens.border),
              }}
            >
              <h3 className="text-base font-semibold" style={{ color: sim(tokens.foreground) }}>
                Interactive controls
              </h3>
              <p className="text-sm" style={{ color: sim(tokens.foregroundMuted) }}>
                Preview buttons, links, and focus outlines against your active surface tokens.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="rounded-md px-3.5 py-2 text-sm font-medium cursor-pointer"
                  style={{
                    backgroundColor: sim(tokens.primary),
                    color: sim(tokens.primaryForeground),
                    outline: forceFocusRing ? `2px solid ${sim(tokens.focusRing)}` : undefined,
                    outlineOffset: forceFocusRing ? "2px" : undefined,
                  }}
                >
                  Primary action
                </button>
                <button
                  type="button"
                  className="rounded-md border px-3.5 py-2 text-sm font-medium cursor-pointer"
                  style={{
                    backgroundColor: sim(tokens.secondary),
                    color: sim(tokens.secondaryForeground),
                    borderColor: sim(tokens.border),
                  }}
                >
                  Secondary
                </button>
                <a
                  href="#preview-link"
                  onClick={(e) => e.preventDefault()}
                  className="text-sm font-medium underline underline-offset-4"
                  style={{ color: sim(tokens.primary) }}
                >
                  Inline link
                </a>
              </div>
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={forceFocusRing}
                  onChange={(e) => setForceFocusRing(e.target.checked)}
                />
                Show focus ring preview on primary button
              </label>
            </div>

            <div
              className="rounded-lg border p-4 flex flex-col gap-3"
              style={{
                backgroundColor: sim(tokens.surface),
                borderColor: sim(tokens.border),
              }}
            >
              <h3 className="text-base font-semibold" style={{ color: sim(tokens.foreground) }}>
                Form and status states
              </h3>
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="preview-email"
                  className="text-xs font-medium"
                  style={{ color: sim(tokens.foreground) }}
                >
                  Account email
                </label>
                <input
                  id="preview-email"
                  type="email"
                  readOnly
                  value="design@example.org"
                  className="h-9 rounded-md border px-3 text-sm"
                  style={{
                    backgroundColor: sim(tokens.surfaceMuted),
                    color: sim(tokens.foreground),
                    borderColor: sim(tokens.border),
                  }}
                />
              </div>

              <div className="flex flex-col gap-2">
                <div
                  className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium"
                  style={{
                    backgroundColor: sim(tokens.success),
                    color: sim(tokens.successForeground),
                  }}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Saved palette passes WCAG contrast
                </div>
                <div
                  className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium"
                  style={{
                    backgroundColor: sim(tokens.warning),
                    color: sim(tokens.warningForeground),
                  }}
                >
                  <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Warning notice keeps crisp label readability
                </div>
                <div
                  className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium"
                  style={{
                    backgroundColor: sim(tokens.danger),
                    color: sim(tokens.dangerForeground),
                  }}
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Validation error requires explicit icon and text
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 5: Create `src/components/TypographyBuilder.tsx` and `src/components/ExportDrawer.tsx`**

Create `src/components/TypographyBuilder.tsx`:
```tsx
import {
  assessMeasure,
  computeTypeScale,
  TYPOGRAPHY_BOUNDS,
  type TypographyConfig,
} from "@/engine/typography";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";

export function TypographyBuilder({
  typography,
  onUpdate,
}: {
  typography: TypographyConfig;
  onUpdate: (patch: Partial<TypographyConfig>) => void;
}) {
  const steps = computeTypeScale(typography);
  const measureInfo = assessMeasure(typography.measureCh);
  const h1Step = steps.find((s) => s.name === "2xl")!;
  const bodyStep = steps.find((s) => s.name === "base")!;

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Fluid scale parameters</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Slider
            label="Min base size"
            value={typography.minBasePx}
            min={TYPOGRAPHY_BOUNDS.minBasePx.min}
            max={TYPOGRAPHY_BOUNDS.minBasePx.max}
            unit="px"
            onChange={(minBasePx) => onUpdate({ minBasePx })}
          />
          <Slider
            label="Max base size"
            value={typography.maxBasePx}
            min={TYPOGRAPHY_BOUNDS.maxBasePx.min}
            max={TYPOGRAPHY_BOUNDS.maxBasePx.max}
            unit="px"
            onChange={(maxBasePx) => onUpdate({ maxBasePx })}
          />
          <Slider
            label="Min scale ratio"
            value={typography.minRatio}
            min={TYPOGRAPHY_BOUNDS.minRatio.min}
            max={TYPOGRAPHY_BOUNDS.minRatio.max}
            step={0.025}
            onChange={(minRatio) => onUpdate({ minRatio })}
          />
          <Slider
            label="Max scale ratio"
            value={typography.maxRatio}
            min={TYPOGRAPHY_BOUNDS.maxRatio.min}
            max={TYPOGRAPHY_BOUNDS.maxRatio.max}
            step={0.025}
            onChange={(maxRatio) => onUpdate({ maxRatio })}
          />
          <Slider
            label="Min viewport"
            value={typography.minViewportPx}
            min={TYPOGRAPHY_BOUNDS.minViewportPx.min}
            max={TYPOGRAPHY_BOUNDS.minViewportPx.max}
            step={5}
            unit="px"
            onChange={(minViewportPx) => onUpdate({ minViewportPx })}
          />
          <Slider
            label="Max viewport"
            value={typography.maxViewportPx}
            min={TYPOGRAPHY_BOUNDS.maxViewportPx.min}
            max={TYPOGRAPHY_BOUNDS.maxViewportPx.max}
            step={10}
            unit="px"
            onChange={(maxViewportPx) => onUpdate({ maxViewportPx })}
          />
          <Slider
            label="Prose measure"
            value={typography.measureCh}
            min={TYPOGRAPHY_BOUNDS.measureCh.min}
            max={TYPOGRAPHY_BOUNDS.measureCh.max}
            unit="ch"
            onChange={(measureCh) => onUpdate({ measureCh })}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Live measure and scale preview</CardTitle>
          <p
            className={`text-sm font-medium ${
              measureInfo.status === "optimal" ? "text-[#15803D]" : "text-[#B45309]"
            }`}
          >
            {measureInfo.label}
          </p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <article
            className="rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-4"
            style={{ maxWidth: `${typography.measureCh}ch` }}
          >
            <h3 className="font-bold tracking-tight mb-2" style={{ fontSize: `${h1Step.maxPx}px` }}>
              Readable hierarchy across viewports
            </h3>
            <p style={{ fontSize: `${bodyStep.maxPx}px` }}>
              Good line length keeps readers anchored across long technical pages without horizontal
              eye strain or awkward wrapping. Adjust the measure slider to test narrow and wide
              reading bounds in real time.
            </p>
          </article>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--ui-border)] text-xs text-[var(--ui-text-muted)]">
                  <th scope="col" className="py-2 pr-3">Step</th>
                  <th scope="col" className="py-2 px-3">Range</th>
                  <th scope="col" className="py-2 pl-3">CSS clamp()</th>
                </tr>
              </thead>
              <tbody>
                {steps.map((step) => (
                  <tr key={step.name} className="border-b border-[var(--ui-border)] last:border-b-0">
                    <th scope="row" className="py-2 pr-3 font-mono font-semibold">
                      --text-{step.name}
                    </th>
                    <td className="py-2 px-3 font-mono tabular-nums text-xs text-[var(--ui-text-muted)]">
                      {step.minPx}px to {step.maxPx}px
                    </td>
                    <td className="py-2 pl-3 font-mono text-xs">{step.clampCss}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
```

Create `src/components/ExportDrawer.tsx`:
```tsx
import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import type { SemanticTokens, ThemeMode } from "@/data/presets";
import {
  exportCssVariables,
  exportDesignTokensJson,
  exportTailwindV4Theme,
} from "@/engine/export";
import type { TypographyConfig } from "@/engine/typography";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function ExportDrawer({
  open,
  onClose,
  tokens,
  typography,
}: {
  open: boolean;
  onClose: () => void;
  tokens: Record<ThemeMode, SemanticTokens>;
  typography: TypographyConfig;
}) {
  const [format, setFormat] = useState<"css" | "tailwind" | "json">("css");
  const [copied, setCopied] = useState(false);

  const cssText = exportCssVariables(tokens, typography);
  const tailwindText = exportTailwindV4Theme(tokens, typography);
  const jsonText = exportDesignTokensJson(tokens, typography);

  const activeText =
    format === "css" ? cssText : format === "tailwind" ? tailwindText : jsonText;
  const filename =
    format === "css"
      ? "contrastcraft-tokens.css"
      : format === "tailwind"
        ? "contrastcraft-theme.css"
        : "contrastcraft-tokens.json";

  const handleCopy = async () => {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(activeText);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([activeText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Export design tokens"
      description="Copy or download production tokens for CSS variables, Tailwind v4, or JSON."
    >
      <Tabs value={format} onValueChange={(v) => setFormat(v as typeof format)}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList aria-label="Export format">
            <TabsTrigger value="css">CSS variables</TabsTrigger>
            <TabsTrigger value="tailwind">Tailwind v4</TabsTrigger>
            <TabsTrigger value="json">JSON tokens</TabsTrigger>
          </TabsList>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleCopy}>
              {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
              {copied ? "Copied" : "Copy"}
            </Button>
            <Button size="sm" onClick={handleDownload}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download {filename}
            </Button>
          </div>
        </div>

        {(["css", "tailwind", "json"] as const).map((tab) => (
          <TabsContent key={tab} value={tab}>
            <pre className="max-h-96 overflow-auto rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] p-3 font-mono text-xs leading-relaxed">
              <code>{tab === "css" ? cssText : tab === "tailwind" ? tailwindText : jsonText}</code>
            </pre>
          </TabsContent>
        ))}
      </Tabs>
    </Dialog>
  );
}
```

- [ ] **Step 6: Implement `src/App.tsx`**

```tsx
import { useEffect, useReducer, useState } from "react";
import { X } from "lucide-react";
import { encodeWorkspaceHash } from "@/engine/urlState";
import { createInitialStoreState, workspaceReducer } from "@/state/workspace";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HeaderBar } from "@/components/HeaderBar";
import { TokenEditor } from "@/components/TokenEditor";
import { ContrastMatrix } from "@/components/ContrastMatrix";
import { ComponentPreview } from "@/components/ComponentPreview";
import { TypographyBuilder } from "@/components/TypographyBuilder";
import { ExportDrawer } from "@/components/ExportDrawer";

export function App() {
  const [store, dispatch] = useReducer(
    workspaceReducer,
    typeof window !== "undefined" ? window.location.hash : "",
    createInitialStoreState
  );
  const [activeTab, setActiveTab] = useState<"matrix" | "preview" | "typography">("matrix");
  const [exportOpen, setExportOpen] = useState(false);

  const { workspace, undoStack, warning, statusNotice } = store;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const nextHash = encodeWorkspaceHash(workspace);
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, "", nextHash);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [workspace]);

  useEffect(() => {
    const onHashChange = () => {
      dispatch({ type: "RESET_FROM_HASH", hash: window.location.hash });
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const handleCopyShareLink = async () => {
    const nextHash = encodeWorkspaceHash(workspace);
    window.history.replaceState(null, "", nextHash);
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(window.location.href);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <HeaderBar
        activePresetId={workspace.activePresetId}
        activeTheme={workspace.activeTheme}
        canUndo={undoStack.length > 0}
        onSelectPreset={(presetId) => dispatch({ type: "SELECT_PRESET", presetId })}
        onSetTheme={(theme) => dispatch({ type: "SET_THEME", theme })}
        onUndo={() => dispatch({ type: "UNDO_FIX" })}
        onCopyShareLink={handleCopyShareLink}
        onOpenExport={() => setExportOpen(true)}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {warning && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-md border border-[#F59E0B] bg-[#FEF3C7] px-4 py-2.5 text-sm text-[#78350F]"
          >
            <span>{warning}</span>
            <button
              type="button"
              aria-label="Dismiss warning"
              onClick={() => dispatch({ type: "DISMISS_WARNING" })}
              className="rounded p-1 hover:bg-black/10 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[340px_1fr] items-start">
          <aside aria-label="Semantic color tokens">
            <TokenEditor
              activeTheme={workspace.activeTheme}
              tokens={workspace.tokens[workspace.activeTheme]}
              onUpdateToken={(key, hex) => dispatch({ type: "UPDATE_TOKEN", key, hex })}
            />
          </aside>

          <section aria-label="Workbench analysis">
            <Tabs
              value={activeTab}
              onValueChange={(v) => setActiveTab(v as typeof activeTab)}
            >
              <TabsList aria-label="Workbench views">
                <TabsTrigger value="matrix">Contrast Matrix</TabsTrigger>
                <TabsTrigger value="preview">Component Preview</TabsTrigger>
                <TabsTrigger value="typography">Fluid Type Scale</TabsTrigger>
              </TabsList>

              <TabsContent value="matrix">
                <ContrastMatrix
                  activeTheme={workspace.activeTheme}
                  targetLevel={workspace.targetLevel}
                  tokensByTheme={workspace.tokens}
                  statusNotice={statusNotice}
                  onSetTargetLevel={(level) => dispatch({ type: "SET_TARGET_LEVEL", level })}
                  onApplySmartFix={(key, hex, note) =>
                    dispatch({ type: "APPLY_SMART_FIX", key, hex, note })
                  }
                />
              </TabsContent>

              <TabsContent value="preview">
                <ComponentPreview
                  activeTheme={workspace.activeTheme}
                  tokens={workspace.tokens[workspace.activeTheme]}
                  cvdMode={workspace.cvdMode}
                  onSetCvdMode={(mode) => dispatch({ type: "SET_CVD_MODE", mode })}
                />
              </TabsContent>

              <TabsContent value="typography">
                <TypographyBuilder
                  typography={workspace.typography}
                  onUpdate={(patch) => dispatch({ type: "UPDATE_TYPOGRAPHY", patch })}
                />
              </TabsContent>
            </Tabs>
          </section>
        </div>
      </main>

      <ExportDrawer
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        tokens={workspace.tokens}
        typography={workspace.typography}
      />
    </div>
  );
}
```

- [ ] **Step 7: Verify typecheck and build**

Run: `npm run typecheck && npm run build`
Expected: PASS with zero TypeScript or Vite errors.

- [ ] **Step 8: Commit**

Run:
```bash
git add src/components/ src/App.tsx
git commit -m "feat: implement ContrastCraft workbench UI panels"
```

---

### Task 9: Component and Accessibility Integration Tests

**Files:**
- Create: `src/App.test.tsx`

- [ ] **Step 1: Write `src/App.test.tsx`**

```tsx
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "./App";

describe("ContrastCraft workbench integration", () => {
  beforeEach(() => {
    window.location.hash = "";
  });

  it("renders directly into the live workbench with passing preset summary", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "ContrastCraft" })).toBeInTheDocument();
    expect(screen.getByText(/Light theme: 16 \/ 16 passing/i)).toBeInTheDocument();
    expect(screen.getByText(/Dark theme: 16 \/ 16 passing/i)).toBeInTheDocument();
  });

  it("shows inline validation error on bad hex input and preserves valid contrast", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("radio", { name: "Text" }));
    const fgInput = screen.getByLabelText("Foreground");
    fireEvent.change(fgInput, { target: { value: "#ZZZZ" } });

    expect(fgInput).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent(/invalid color format/i);
    expect(screen.getByText(/Light theme: 16 \/ 16 passing/i)).toBeInTheDocument();
  });

  it("filters failing pairs, runs Smart Fix, and supports Undo", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("radio", { name: "Text" }));
    const fgInput = screen.getByLabelText("Foreground");
    fireEvent.change(fgInput, { target: { value: "#D4D4D8" } });

    fireEvent.click(screen.getByRole("radio", { name: "Failing only" }));
    const table = screen.getByRole("table");
    expect(within(table).getByText("Body text on background")).toBeInTheDocument();

    const fixButtons = within(table).getAllByRole("button", { name: /Fix FG/i });
    fireEvent.click(fixButtons[0]);

    expect(screen.getByRole("status")).toHaveTextContent(/Adjusted foreground/i);
    fireEvent.click(screen.getByRole("button", { name: /Undo fix/i }));
    expect(screen.getByRole("status")).toHaveTextContent(/Reverted last Smart Fix/i);
  });

  it("switches to Component Preview, Typography Builder, and opens Export dialog", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("tab", { name: "Component Preview" }));
    expect(screen.getByLabelText("Vision filter")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Fluid Type Scale" }));
    expect(screen.getByLabelText("Prose measure")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Export tokens/i }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/--cc-background/i)).toBeInTheDocument();
  });

  it("recovers safely with warning when initialized with a malformed URL hash", () => {
    window.location.hash = "#s=corrupted_hash_data";
    render(<App />);
    expect(screen.getByRole("alert")).toHaveTextContent(/Could not decode share link/i);
    expect(screen.getByText(/Light theme: 16 \/ 16 passing/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run full test suite**

Run: `npm test`
Expected: PASS (all unit + integration test files green).

- [ ] **Step 3: Commit**

Run:
```bash
git add src/App.test.tsx
git commit -m "test: add workbench UI and accessibility integration tests"
```

---

### Task 10: Documentation, CI Workflow, and Final Quality Audits

**Files:**
- Create: `README.md`, `.github/workflows/ci.yml`

- [ ] **Step 1: Create `.github/workflows/ci.yml`**

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run typecheck
      - run: npm test
      - run: npm run build
```

- [ ] **Step 2: Create concise `README.md`**

```markdown
# ContrastCraft

ContrastCraft is a client-side accessibility and design token workbench. It validates light and dark UI color palettes against WCAG 2.2 and APCA contrast, repairs failing pairs in OKLCH space, simulates color vision deficiencies, builds fluid CSS `clamp()` type scales, and exports CSS custom properties, Tailwind CSS v4 themes, or W3C-style JSON tokens.

## Features

- Semantic 17-token palette editor supporting Hex, RGB, HSL, and OKLCH inputs with opaque color validation.
- 16-pair Contrast Matrix checking WCAG 2.2 AA and AAA ratios plus signed APCA perceptual Lc scores across both light and dark modes.
- OKLCH Smart Fix solver that searches darker and lighter shades along the original hue to find the minimal lightness adjustment.
- Live shadcn-style component preview with Deuteranopia, Protanopia, Tritanopia, and Grayscale simulation plus viewport width controls.
- Modular fluid typography scale builder with `clamp()` generation and 45 to 75ch prose measure checks.
- Shareable `#s=` URL hash state and one-click CSS, Tailwind v4, and JSON export.

## Architecture

- `src/engine/`: Pure TypeScript modules for color conversion (`color.ts`), WCAG 2.2 and APCA contrast (`contrast.ts`), OKLCH Smart Fix (`solver.ts`), CVD matrices (`cvd.ts`), fluid typography (`typography.ts`), token exporters (`export.ts`), and validated URL serialization (`urlState.ts`).
- `src/data/`: Token metadata, audited contrast pairs, and verified built-in presets (`presets.ts`).
- `src/state/`: Immutable workspace reducer with Smart Fix undo history (`workspace.ts`).
- `src/components/`: Accessible UI primitives and workbench panels.

## Local Development

```bash
npm install
npm run dev
```

## Verification

```bash
npm run typecheck
npm test
npm run build
```

## GitHub Pages Deployment

Set `BASE_PATH` to your repository subpath when building for GitHub Pages:

```bash
BASE_PATH=/contrastcraft/ npm run build
```
```

- [ ] **Step 3: Run full verification and quality checks**

Run: `npm run typecheck && npm test && npm run build`
Expected:
- `tsc --noEmit` exits 0.
- `vitest run` passes 100% of unit and integration tests.
- `vite build` succeeds and prints compressed asset sizes under budget.

Verify static HTML/CSS quality checks against `accessibility`, `performance`, and `best-practices` checklists:
- `index.html` has `<html lang="en">`, `<meta charset="UTF-8">` as first head element, viewport meta tag, and `<title>`.
- `src/index.css` contains zero `transition: all` rules and includes `@media (prefers-reduced-motion: reduce)`.
- All form fields and icon buttons have accessible names, and `ContrastMatrix` uses `<th scope="col|row">` plus non-color-only pass/fail text.

- [ ] **Step 4: Commit documentation and CI workflow**

Run:
```bash
git add README.md .github/workflows/ci.yml
git commit -m "docs: add README and GitHub Actions CI workflow"
```
