# ContrastCraft Design Specification

Date: 2026-11-29
Repository path: `/data/data/com.termux/files/home/contrastcraft`
Target platform: Client-side static web application (Vite + React + TypeScript + Tailwind CSS v4 + shadcn-ui)

## 1. Purpose and Scope

ContrastCraft is a client-side accessibility and design token workbench. Designers and frontend engineers use it to author light and dark semantic color palettes, inspect WCAG 2.2 and APCA contrast across real UI states, build fluid typography scales, simulate color vision deficiencies, and export production CSS, Tailwind CSS v4, or W3C-style JSON design tokens.

### Non-Goals

- No backend server, user accounts, or paid API keys.
- No multi-user cloud storage; shareable links serialize state into `window.location.hash`.
- No alpha-channel transparency blending in contrast checks; all semantic palette tokens are opaque `#RRGGBB` sRGB colors so contrast math remains unambiguous.

## 2. Tech Stack and Directory Layout

- Runtime and build: Vite, React, TypeScript (strict mode), Tailwind CSS v4, shadcn-ui primitives, Lucide React icons.
- Testing and checks: Vitest, Testing Library (jsdom), TypeScript compiler check (`tsc --noEmit`), and Vite production build.
- CI and hosting: GitHub Actions running typecheck, tests, and production build; configurable `base` path for GitHub Pages.

```text
contrastcraft/
├── .github/workflows/ci.yml
├── docs/superpowers/specs/2026-11-29-contrastcraft-design.md
├── index.html
├── LICENSE
├── package.json
├── README.md
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css
    ├── data/
    │   └── presets.ts
    ├── engine/
    │   ├── color.ts
    │   ├── contrast.ts
    │   ├── solver.ts
    │   ├── cvd.ts
    │   ├── typography.ts
    │   ├── export.ts
    │   └── urlState.ts
    ├── state/
    │   └── workspace.ts
    └── components/
        ├── ui/                  # shadcn-ui primitives (Button, Tabs, Card, Input, Slider, Badge, Tooltip, etc.)
        ├── HeaderBar.tsx        # Preset picker, Light/Dark mode toggle, Undo Smart Fix, Copy Share URL, Export trigger
        ├── TokenEditor.tsx      # Semantic token list with Hex/RGB/OKLCH input, validation, and swatch picker
        ├── ContrastMatrix.tsx   # Semantic pair audit grid with WCAG 2.2 badges, APCA Lc, and Smart Fix buttons
        ├── ComponentPreview.tsx # Live UI widgets under active theme tokens + CVD simulation filter + viewport switcher
        ├── TypographyBuilder.tsx# Modular fluid type scale sliders, clamp() table, and measure warning preview
        └── ExportDrawer.tsx     # Tabbed CSS / Tailwind v4 / JSON output with copy and download actions
```

## 3. Data Model and Presets

### 3.1 Semantic Token Schema

Each theme (`light` and `dark`) defines 17 opaque `#RRGGBB` tokens:

- Surfaces: `background`, `surface`, `surfaceMuted`
- Text: `foreground`, `foregroundMuted`
- Brand actions: `primary`, `primaryForeground`, `secondary`, `secondaryForeground`
- Chrome and focus: `border`, `focusRing`
- Status: `success`, `successForeground`, `warning`, `warningForeground`, `danger`, `dangerForeground`

### 3.2 Checked Contrast Pairs

Rather than auditing meaningless combinations (such as `dangerForeground` on `secondary`), the Contrast Matrix audits 16 functional pairs per theme:

| Pair ID | Foreground Token | Background Token | Category | Default Target |
| :--- | :--- | :--- | :--- | :--- |
| `fg-bg` | `foreground` | `background` | Body text | AA Normal (4.5:1) |
| `fg-surface` | `foreground` | `surface` | Card text | AA Normal (4.5:1) |
| `fg-muted-bg` | `foregroundMuted` | `background` | Muted text | AA Normal (4.5:1) |
| `fg-muted-surface` | `foregroundMuted` | `surface` | Muted card text | AA Normal (4.5:1) |
| `fg-surface-muted` | `foreground` | `surfaceMuted` | Subtle panel text | AA Normal (4.5:1) |
| `primary-fg-fill` | `primaryForeground` | `primary` | Primary button | AA Normal (4.5:1) |
| `secondary-fg-fill` | `secondaryForeground` | `secondary` | Secondary button | AA Normal (4.5:1) |
| `primary-on-bg` | `primary` | `background` | Link / accent | AA Normal (4.5:1) |
| `primary-on-surface` | `primary` | `surface` | Card link / accent | AA Normal (4.5:1) |
| `border-on-bg` | `border` | `background` | UI boundary | AA Large/UI (3.0:1) |
| `border-on-surface` | `border` | `surface` | Input border | AA Large/UI (3.0:1) |
| `focus-on-bg` | `focusRing` | `background` | Focus indicator | AA Large/UI (3.0:1) |
| `focus-on-surface` | `focusRing` | `surface` | Focus indicator | AA Large/UI (3.0:1) |
| `success-fg-fill` | `successForeground` | `success` | Success badge | AA Normal (4.5:1) |
| `warning-fg-fill` | `warningForeground` | `warning` | Warning badge | AA Normal (4.5:1) |
| `danger-fg-fill` | `dangerForeground` | `danger` | Danger badge | AA Normal (4.5:1) |

Users can switch the global strictness level between AA (uses pair defaults or 4.5:1 text / 3.0:1 UI) and AAA (raises text pairs to 7.0:1 while keeping non-text UI boundaries at 3.0:1).

### 3.3 Typography Configuration

```ts
export interface TypographyConfig {
  minBasePx: number;      // 14..20, default 16
  maxBasePx: number;      // 16..24, default 18
  minRatio: number;       // 1.125..1.333, default 1.2
  maxRatio: number;       // 1.2..1.5, default 1.25
  minViewportPx: number;  // 320..480, default 375
  maxViewportPx: number;  // 1024..1600, default 1280
  measureCh: number;      // 40..90, default 65
}
```

### 3.4 WorkspaceState

```ts
export type ThemeMode = 'light' | 'dark';
export type ContrastLevel = 'AA' | 'AAA';
export type CvdMode = 'none' | 'deuteranopia' | 'protanopia' | 'tritanopia' | 'grayscale';

export interface WorkspaceState {
  activePresetId: string;
  activeTheme: ThemeMode;
  targetLevel: ContrastLevel;
  cvdMode: CvdMode;
  tokens: Record<ThemeMode, SemanticTokens>;
  typography: TypographyConfig;
}
```

### 3.5 Built-in Presets (`src/data/presets.ts`)

1. Editorial Paper: Warm off-white background (`#FAF8F5`) and deep ink (`#18181B`) in light mode; charcoal paper (`#141413`) and bone text (`#F4F1EA`) in dark mode, paired with cobalt primary.
2. Terminal Slate: Crisp zinc surfaces (`#FFFFFF` / `#09090B`) with emerald primary and high-contrast slate borders.
3. Warm Harbor: Coastal sand and deep navy palette with amber warning, teal success, and coral danger tokens, verified compliant across both light and dark modes.

## 4. Core Engine Specifications

### 4.1 Color Parsing and OKLCH Conversion (`src/engine/color.ts`)

- Accepts:
  - Hex: `#RGB` or `#RRGGBB` (case-insensitive). Rejects `#RGBA` / `#RRGGBBAA` with a message explaining that opaque colors are required for deterministic contrast scoring.
  - RGB: `rgb(r, g, b)` or `r g b` with integer or decimal channels `0..255`.
  - HSL: `hsl(h, s%, l%)` with `h` in `0..360`, `s` and `l` in `0%..100%`.
  - OKLCH: `oklch(L C H)` where `L` accepts `0..1` or `0%..100%`, `C >= 0`, `H` wraps modulo `360`.
- Internal canonical type stores `{ r, g, b }` integers (`0..255`), normalized `#RRGGBB`, and derived `oklch` `{ l, c, h }` using Bjorn Ottosson's standard linear-sRGB <-> LMS <-> Oklab matrices.
- Out-of-gamut OKLCH colors map smoothly back into sRGB `[0, 1]` via binary search on chroma `C` (down to `0` if needed) so hue and perceptual lightness stay faithful rather than clipping RGB channels independently.

### 4.2 WCAG 2.2 and APCA Contrast (`src/engine/contrast.ts`)

- WCAG 2.2 Relative Luminance:
  - Normalize channel `c = channel / 255`.
  - Linearize `c_lin = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)`.
  - Luminance `L = 0.2126 * r_lin + 0.7152 * g_lin + 0.0722 * b_lin`.
  - Contrast ratio `ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05)`.
- APCA Lc (APCA-W3 0.0.98G-4g constants):
  - Standard sRGB piecewise exponent (`2.4`) luminance (`0.2126729 * R + 0.7151522 * G + 0.0721750 * B`), soft black clamp (`blkThrs = 0.022`, `blkClmp = 1.414`), normal vs reverse polarity exponents (`normBG = 0.56`, `normTXT = 0.57`, `revBG = 0.65`, `revTXT = 0.62`), and low-contrast clip (`loClip = 0.1`).
  - Returns signed Lc (`-108` to `+106`) so users can see polarity (dark-on-light positive, light-on-dark negative) alongside magnitude.

### 4.3 Smart Fix Solver (`src/engine/solver.ts`)

- Inputs: `foregroundHex`, `backgroundHex`, `adjustSide` (`'foreground' | 'background'`), `targetRatio`.
- Algorithm:
  1. Convert the adjustable color to OKLCH `{ l, c, h }`.
  2. Search darker (`[0, l]`, 28 iterations binary search finding the lightest `L` at or below original `l` that satisfies `ratio >= targetRatio`) and lighter (`[l, 1]`, 28 iterations binary search finding the darkest `L` at or above original `l` that satisfies `ratio >= targetRatio`), gamut-mapping chroma to sRGB at every candidate step.
  3. Among valid candidates, pick the one with minimum `Math.abs(candidateL - originalL)`.
  4. If neither candidate satisfies `targetRatio` (such as targeting `7.0:1` against mid-gray `#808080`), compare `#FFFFFF` and `#000000`, return whichever yields the higher contrast ratio, and set `reachedTarget: false` with `achievedRatio`.
- Undo history: Applying Smart Fix pushes the previous `tokens` snapshot onto an in-memory undo stack in workspace state so the user can revert in one click.

### 4.4 Color Vision Deficiency Simulation (`src/engine/cvd.ts`)

- Converts sRGB to linear RGB, applies 3x3 simulation matrices (Viénot / Machado severity 1.0) for `protanopia`, `deuteranopia`, and `tritanopia`, or luminance projection for `grayscale`, and converts back to `#RRGGBB`.
- Applied both visually in `ComponentPreview` and as an optional simulated-ratio readout on the preview cards.

### 4.5 Fluid Typography and Measure (`src/engine/typography.ts`)

- Scale steps: `xs` (`-2`), `sm` (`-1`), `base` (`0`), `lg` (`1`), `xl` (`2`), `2xl` (`3`), `3xl` (`4`).
- For step index `n`:
  - `minPx = minBasePx * Math.pow(minRatio, n)`
  - `maxPx = maxBasePx * Math.pow(maxRatio, n)`
  - `slope = (maxPx - minPx) / (maxViewportPx - minViewportPx)`
  - `interceptRem = (minPx - slope * minViewportPx) / 16`
  - `slopeVw = slope * 100`
  - Output string: `clamp(${round4(minPx / 16)}rem, ${round4(interceptRem)}rem + ${round4(slopeVw)}vw, ${round4(maxPx / 16)}rem)`
- Measure indicator: Marks `measureCh < 45` as narrow (`Too narrow: awkward line breaks`) and `measureCh > 75` as wide (`Too wide: harder eye tracking`), with `45..75ch` marked optimal.

### 4.6 Exporters (`src/engine/export.ts`)

- CSS Custom Properties: Outputs `:root` light variables, `[data-theme="dark"]` dark variables, and `--text-*` plus `--measure-prose` clamp variables.
- Tailwind CSS v4: Outputs an `@theme` block mapping `--color-*` and `--text-*` plus a `[data-theme="dark"]` override block.
- JSON Design Tokens: Outputs W3C-style nested object with `$type` (`"color"`, `"dimension"`, `"string"`) and `$value` fields for `light`, `dark`, and `typography`.

### 4.7 URL Hash Persistence (`src/engine/urlState.ts`)

- Encodes `{ v: 1, activePresetId, activeTheme, targetLevel, cvdMode, tokens, typography }` as UTF-8 base64url after `#s=`.
- On initial load and `hashchange`, decodes and validates every field:
  - Every token in both `light` and `dark` must match `/^#[0-9A-F]{6}$/i`.
  - Numeric typography properties must lie within their defined min/max bounds with `maxViewportPx > minViewportPx` and `maxBasePx >= minBasePx`.
  - `activeTheme`, `targetLevel`, and `cvdMode` must match valid enum values.
  - On invalid, truncated, or unsupported version hashes, falls back to the default preset (`Editorial Paper`) and displays a dismissible warning banner.

## 5. User Interface and Accessibility Design

- Primary layout uses a clean top bar and two-mode navigation or split desktop workspace:
  - Left column: Token Editor (group tabs for Surfaces, Text, Brand, Status; click swatch or type Hex/RGB/OKLCH; inline error message below invalid input without breaking active preview).
  - Center / Right workspace tabs:
    1. Contrast Matrix: Filterable audit table (All / Failing only), displays WCAG 2.2 ratio, AA/AAA pill, APCA Lc score, and one-click Fix Foreground / Fix Background buttons. Side-by-side Light vs Dark summary bar at top shows total passing pairs out of 16 for both themes simultaneously.
    2. Component Preview: Renders real shadcn-style components (primary/secondary/ghost buttons, text input with label + error state, status alert cards, badges, card layout, keyboard-focusable demo button showing `focusRing`) styled dynamically via scoped CSS variables on the preview root. Includes CVD simulation selector (`Normal`, `Deuteranopia`, `Protanopia`, `Tritanopia`, `Grayscale`) and viewport toggle (`375px`, `768px`, `1280px`).
    3. Fluid Type Scale: Interactive sliders for min/max base size, min/max ratio, viewport bounds, and prose measure, paired with a live preview block and copyable `clamp()` table.
- Accessibility requirements:
  - All tabs, swatches, sliders, and matrix action buttons are keyboard operable with visible `:focus-visible` indicators.
  - Contrast Matrix uses semantic `<table>`, `<th scope="col|row">`, and non-color-only text labels (`Pass AA`, `Pass AAA`, `Fail`) so screen readers and color-blind users get identical clarity.
  - Controls never rely on color alone; status badges combine icon, label, and numeric ratio.

## 6. Verification and Testing Plan

- Unit tests (`vitest`):
  - `color.test.ts`: Hex/RGB/HSL/OKLCH parsing, invalid alpha rejection, round-trip accuracy, out-of-gamut OKLCH clamping.
  - `contrast.test.ts`: Known WCAG endpoints (`#000000` vs `#FFFFFF` = `21`, `#767676` vs `#FFFFFF` >= `4.54`, identical colors = `1`), APCA reference polarities and magnitudes.
  - `solver.test.ts`: Smart Fix reaching `>= 4.5` and `>= 7.0` while preserving hue, minimal lightness delta selection, and graceful fallback (`reachedTarget: false`) on `#808080` mid-gray.
  - `cvd.test.ts`: Pure black/white invariance under CVD matrices, distinct confusion pair shifts.
  - `typography.test.ts`: `clamp()` formula values, negative exponent steps (`xs`, `sm`), and measure warning thresholds (`< 45`, `45..75`, `> 75`).
  - `export.test.ts` and `urlState.test.ts`: Valid CSS/Tailwind/JSON output, URL round-trip fidelity, and corrupted hash fallback.
- Component tests (`@testing-library/react` + `jsdom`):
  - Invalid hex input shows inline error and leaves preview tokens intact.
  - Smart Fix updates token, raises passing count, and Undo restores previous value.
  - Matrix filter (`Failing only`) updates visible rows cleanly.
- Quality checks after build:
  - `npx tsc --noEmit`
  - `npm test`
  - `npm run build`
  - Post-build review against `accessibility`, `performance`, `best-practices`, and `web-quality-audit` skills.
